"""Repairs that turn mapped waterways into natural, connected rivers.

Used by build-rivers.py. Reaches are dicts with a downstream `line` and a
`kind`. Coordinates are project metres.
"""
from collections import defaultdict
from functools import lru_cache
from heapq import heappop, heappush
from math import hypot

import numpy as np
import shapely
from scipy.ndimage import gaussian_filter, gaussian_filter1d, maximum_filter1d, minimum_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from shapely.geometry import LineString, Point

# Ditches carry on a stream whose name or tag stops, but only if they must.
EFFORT = {'river': 1, 'stream': 1, 'ditch': 2, 'drain': 2, 'canal': 3}


def key(q):
    return round(q[0]), round(q[1])


def loose_ends(ways, settled):
    """Natural reaches from whose last point no water flows on, one for each point."""
    onward = {key(q) for w in ways for q in w['line'][:-1]}
    tips = {key(w['line'][-1]): w for w in ways if w['kind'] != 'canal'}
    return [w for k, w in tips.items() if k not in onward and not settled(w['line'][-1])]


def water_graph(every):
    """Every mapped step downstream, with its cost."""
    after = defaultdict(list)
    for w in every:
        line = [key(q) for q in w['line']]
        for a, b in zip(line, line[1:]):
            if a != b:
                after[a].append((b, hypot(b[0]-a[0], b[1]-a[1])*EFFORT[w['kind']]))
    return after


def follow_map(ways, after, settled, blocked, farthest=12000):
    """Carry each loose end on along the mapped water it runs into."""
    have = {key(q) for w in ways for q in w['line']}
    added, stopped = [], []
    for w in loose_ends(ways, settled):
        start, own = key(w['line'][-1]), {key(q) for q in w['line']}
        best, back, queue, goal = {start: 0}, {}, [(0, start)], None
        while queue:
            cost, a = heappop(queue)
            if cost > best[a]:
                continue
            if a != start and (a in have and a not in own or settled(a)):
                goal = a
                break
            for b, step in after[a]:
                if cost+step < min(farthest, best.get(b, 1e9)) and b not in own:
                    best[b], back[b] = cost+step, a
                    heappush(queue, (cost+step, b))
        if goal is None:
            continue
        path = [goal]
        while path[-1] != start:
            path.append(back[path[-1]])
        path = path[::-1]
        if blocked(LineString(path)):
            stopped.append(w)
            continue
        added.append({**w, 'line': path, 'width': None, 'tunnel': False})
        have.update(path)
    return added, stopped


class Slope:
    """Finds the way down over bare ground, keeping to the hollows.

    Hollows are faint on the plain, so there it follows the general fall of
    the land, with some chance in it so that the course is not ruled.
    """

    def __init__(self, height, west, south, cell):
        self.h, self.west, self.south, self.cell = height, west, south, cell
        self.floor = minimum_filter(height, 2*round(120/cell)+1)
        chance = gaussian_filter(np.random.default_rng(1898).standard_normal(height.shape, np.float32), 90/cell)
        self.chance = np.clip(chance/chance.std(), -2, 2)
        # The general fall, from 100 m blocks smoothed over about a kilometre.
        k = round(100/cell)
        self.k, self.gentle = k, np.gradient(gaussian_filter(height[::k, ::k], 6), 100)

    def at(self, q):
        rows, cols = self.h.shape
        return (min(rows-1, max(0, int((q[1]-self.south)/self.cell))),
                min(cols-1, max(0, int((q[0]-self.west)/self.cell))))

    def flat(self, q):
        i, j = self.at(q)
        return hypot(*(g[i//self.k, j//self.k] for g in self.gentle)) < .03

    def descend(self, tip, goals, reach, cut):
        """The easiest path from tip to a goal point, or None if it must cut deeper."""
        if not len(goals):
            return None
        i, j = self.at(tip)
        r = int(reach/self.cell)
        i0, j0 = max(0, i-r), max(0, j-r)
        view = slice(i0, i+r+1), slice(j0, j+r+1)
        h = self.h[view].astype(float)
        high = np.clip(h-self.floor[view], 0, 40)
        chance = 1+.45*self.chance[view]
        ii, jj = np.ogrid[i0:i0+h.shape[0], j0:j0+h.shape[1]]
        north, east = (g[ii//self.k, jj//self.k] for g in self.gentle)
        steep = np.maximum(1e-6, np.hypot(north, east))
        plain = 4*np.clip((.05-steep)/.03, 0, 1)*np.clip(steep/.002, 0, 1)
        rows, cols = h.shape
        ids = np.arange(rows*cols).reshape(rows, cols)
        src, dst, cost = [], [], []
        for di, dj in ((0, 1), (1, 0), (1, 1), (1, -1), (0, -1), (-1, 0), (-1, -1), (-1, 1)):
            a = (slice(max(0, -di), rows-max(0, di)), slice(max(0, -dj), cols-max(0, dj)))
            b = (slice(max(0, di), rows-max(0, -di)), slice(max(0, dj), cols-max(0, -dj)))
            src.append(ids[a].ravel())
            dst.append(ids[b].ravel())
            across = 1+(di*north[a]+dj*east[a])/steep[a]/hypot(di, dj)
            cost.append((hypot(di, dj)*self.cell*chance[b]*(1+high[b]/4+plain[a]*across)
                         + 60*np.maximum(0, h[b]-h[a])).ravel())
        graph = coo_matrix((np.concatenate(cost), (np.concatenate(src), np.concatenate(dst))),
                           shape=(rows*cols, rows*cols)).tocsr()
        dist, back = dijkstra(graph, indices=ids[i-i0, j-j0], return_predecessors=True)
        best = None
        for q in goals:
            a, b = self.at(q)
            if 0 <= a-i0 < rows and 0 <= b-j0 < cols:
                d = dist[ids[a-i0, b-j0]]
                if np.isfinite(d) and (best is None or d < best[0]):
                    best = d, q, ids[a-i0, b-j0]
        if best is None:
            return None
        cells, k = [], best[2]
        while k >= 0:
            cells.append(k)
            k = back[k]
        cells = cells[::-1]
        bed = h.ravel()[cells]
        if (bed-np.minimum.accumulate(bed)).max() > cut:
            return None
        path = np.array([[self.west+(j0+k % cols+.5)*self.cell, self.south+(i0+k//cols+.5)*self.cell] for k in cells])
        path[0] = tip
        path = np.vstack([path[:-1], best[1]]) if len(path) > 1 else np.array([tip, best[1]], float)
        if len(path) > 4:  # Round off the grid.
            smooth = gaussian_filter1d(path, 45/self.cell, axis=0, mode='nearest')
            t = np.minimum(np.arange(len(path)), np.arange(len(path))[::-1])/4
            path = path+(smooth-path)*np.clip(t, 0, 1)[:, None]
        return [tuple(q) for q in path]


@lru_cache(None)
def shore_samples(lake):
    at = np.arange(0, lake.exterior.length, 15)
    corners = np.array(lake.exterior.coords)
    run = np.r_[0, np.cumsum(np.hypot(*np.diff(corners, axis=0).T))]
    return np.column_stack([np.interp(at, run, corners[:, k]) for k in (0, 1)])


def mouth(line, lake, gap):
    """A curve from the end of a river into a lake whose drawn shore lies further on.

    It leaves along the river and turns to meet the shore squarely.
    """
    course = LineString(line)
    tip = np.array(line[-1], float)
    back = np.array(course.interpolate(max(0, course.length-120)).coords[0])
    ahead = (tip-back)/max(1, np.hypot(*(tip-back)))
    # Prefer a near shore that the river already points to.
    q = shore_samples(lake)
    far = np.hypot(*(q-tip).T)
    turn = 1-(q-tip)@ahead/np.maximum(1, far) if gap > 15 else 0
    k = np.where(far > gap*1.8+60, np.inf, far*(1+.5*turn)).argmin()
    shore, a, b = q[k], q[k-4], q[(k+4) % len(q)]
    inward = np.array([a[1]-b[1], b[0]-a[0]])/max(1, np.hypot(*(b-a)))
    if not lake.contains(Point(shore+inward*8)):
        inward = -inward
    end = shore+inward*70
    if not lake.contains(Point(end)):
        end = shore+(shore-tip)/max(1, np.hypot(*(shore-tip)))*70
    pull = np.hypot(*(end-tip))*.9
    t = np.linspace(0, 1, max(3, int(np.hypot(*(end-tip))/20)+2))[:, None]
    curve = ((2*t**3-3*t**2+1)*tip+(t**3-2*t**2+t)*pull*ahead
             + (3*t**2-2*t**3)*end+(t**3-t**2)*pull*inward)
    curve[0] = line[-1]
    return [tuple(q) for q in curve]


def stems(links, size):
    """Chain (from, to) links into the longest reaches.

    At a confluence the bigger branch runs through and the others end there.
    """
    into, out = defaultdict(list), defaultdict(list)
    for a, b in links:
        into[b].append(a)
        out[a].append(b)
    after = {}
    for k in into:
        if out[k]:
            a, b = max(into[k], key=lambda i: size[i]), max(out[k], key=lambda i: size[i])
            if a != b:
                after[a, k] = k, b
    chains, seen, led = [], set(), set(after.values())
    for start in sorted(links, key=lambda link: link in led):
        if start in seen:
            continue
        chain, link = [start[0]], start
        while link and link not in seen:
            seen.add(link)
            chain.append(link[1])
            link = after.get(link)
        chains.append(chain)
    return chains


def relax(chains, xy, held, half):
    """Round off corners and give ruled reaches a natural wander.

    `held` runs from 0, free, to 1, fixed, for each node.
    """
    moved, done = xy.copy(), np.zeros(len(xy), bool)
    for chain in sorted(chains, key=len, reverse=True):
        p = xy[chain]
        run = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        if run[-1] < 30:
            continue
        s = np.linspace(0, run[-1], max(3, int(run[-1]/5)+1))
        line = np.column_stack([np.interp(s, run, p[:, k]) for k in (0, 1)])
        step = s[1]
        # Wander: a slow sideways drift where the map draws a ruler line.
        wide = 80/step
        ends = np.minimum(s, run[-1]-s)
        ang = np.unwrap(np.arctan2(*np.gradient(gaussian_filter1d(line, 25/step, axis=0, mode='nearest'), axis=0).T[::-1]))
        bend = np.abs(ang-gaussian_filter1d(ang, wide, mode='nearest'))
        turn = gaussian_filter1d(bend, wide, mode='nearest')
        ruled = np.clip(1-turn/.05, 0, 1)
        seed = (p[0, 0]*12.9898+p[0, 1]*78.233) % 6.283
        width = float(np.median(half[chain]))
        wave = np.clip(width*22, 110, 420)
        drift = (np.sin(s*6.283/wave+seed)+.6*np.sin(s*6.283/(wave*1.73)+2.1*seed)
                 + .35*np.sin(s*6.283/(wave*.61)+3.7*seed))
        drift *= gaussian_filter1d(ruled, wide/2, mode='nearest')*np.clip(width*1.7, 4.5, 16)*np.clip(ends/100, 0, 1)
        # Long ruled channels are modern. Let them swing more widely as well.
        long = np.clip(gaussian_filter1d(ruled, 150/step, mode='nearest')*2.2-1.1, 0, 1)
        drift += (np.sin(s*6.283/640+1.3*seed)+.55*np.sin(s*6.283/1110+2.9*seed))*long*24*np.clip(ends/350, 0, 1)
        sigma = np.clip(width*2, 9, 40)/step
        smooth = gaussian_filter1d(line, sigma, axis=0, mode='nearest')
        # Open out hairpins, where the course doubles back within 60 m, and
        # the square corners of diverted streams.
        for arm, soft, bend, whole in ((30, 38, .4, 0), (110, 75, .75, .97)):
            n = max(1, int(arm/step))
            k = np.arange(len(s))
            a, b = line-line[np.maximum(0, k-n)], line[np.minimum(len(s)-1, k+n)]-line
            la, lb = np.hypot(*a.T), np.hypot(*b.T)
            cos = (a*b).sum(1)/np.maximum(1e-9, la*lb)
            sharp = np.clip((bend-cos)/.4, 0, 1)*(ends > n*step)*(np.minimum(la, lb) >= whole*n*step)
            sharp = maximum_filter1d(sharp, 2*int(1.5*soft/step)+1, mode='nearest')
            sharp = gaussian_filter1d(sharp, soft/2/step, mode='nearest')[:, None]
            smooth = smooth*(1-sharp)+gaussian_filter1d(line, soft/step, axis=0, mode='nearest')*sharp
        smooth = line+(smooth-line)*np.clip(ends/(3*sigma*step), 0, 1)[:, None]
        along = np.gradient(smooth, axis=0)
        along /= np.maximum(1e-9, np.hypot(*along.T))[:, None]
        smooth += np.column_stack([-along[:, 1], along[:, 0]])*drift[:, None]
        new = np.column_stack([np.interp(run, s, smooth[:, k]) for k in (0, 1)])
        # A confluence belongs to the main river. Side streams bend to reach it.
        shift = new-p
        for end in (0, -1):
            if done[chain[end]]:
                want = moved[chain[end]]-p[end]
                near = np.clip(1-(run if end == 0 else run[-1]-run)/120, 0, 1)
                near = near*near*(3-2*near)
                shift += (want-shift[end])*near[:, None]
        new = p+shift*(1-held[chain])[:, None]
        for i, k in enumerate(chain):
            if not done[k]:
                moved[k] = new[i]
                done[k] = True
    return moved
