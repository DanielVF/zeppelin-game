"""Rebuild src/rivers-data.js, the river network and its water levels.

python3 scripts/build-rivers.py WORK [--fetch]

WORK holds the downloads. --fetch fills in whatever is missing (about 330 MB).
Needs numpy, scipy, shapely 2 and Pillow. See data/rivers.md for the choices.
"""
import json
import sys
import time
from base64 import b64encode
from collections import defaultdict, deque
from gzip import decompress
from math import hypot, sqrt
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import numpy as np
import shapely
from PIL import Image
from scipy.ndimage import map_coordinates, minimum_filter
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon, box
import shapely.ops
from shapely.ops import unary_union

root = Path(__file__).resolve().parents[1]
work = Path(sys.argv[1])
region = json.loads((root/'src/region.json').read_text())
west, east, south, north = (region[k] for k in ('west', 'east', 'south', 'north'))
frame = box(west, south, east, north)


def project(lon, lat):
    return (lon-9.218)*77540, (lat-45.945)*111150


def geographic(x, n):
    return 9.218+x/77540, 45.945+n/111150


# --- Sources -------------------------------------------------------------
bbox = '45.355,8.695,46.265,9.740'
area = '|'.join(('river', 'canal', 'stream'))
queries = {
    'lines': f'(way["waterway"~"^(river|canal)$"]({bbox});way["waterway"="stream"]["name"]({bbox}););',
    'areas': f'(way["natural"="water"]["water"~"^({area}|oxbow)$"]({bbox});'
             f'relation["natural"="water"]["water"~"^({area})$"]({bbox});'
             f'way["waterway"="riverbank"]({bbox});relation["waterway"="riverbank"]({bbox}););'}
service = ('https://www.cartografia.servizirl.it/arcgis2/rest/services/BaseMap/'
           'DTM5_RL_img/ImageServer/exportImage?')
chunk, cell = 20000, 10


def download(target, url, data=None):
    if target.exists():
        return
    if '--fetch' not in sys.argv:
        raise SystemExit(f'Missing {target}. Run again with --fetch.')
    target.parent.mkdir(parents=True, exist_ok=True)
    request = Request(url, data, {'User-Agent': 'map-data-script/1.0'})
    with urlopen(request, timeout=300) as response:
        body = response.read()
    target.write_bytes(body)
    time.sleep(1)


for name, body in queries.items():
    download(work/f'osm/{name}.json', 'https://overpass-api.de/api/interpreter',
             urlencode({'data': f'[out:json][timeout:90];{body}out geom;'}).encode())
osm = {name: json.loads((work/f'osm/{name}.json').read_text())['elements'] for name in queries}

# Bare-earth heights on the game's own grid, 10 m cells, decimetres ASL.
# Lombardy only. Elsewhere fall back to the regional 1 arc-second tiles.
cols, rows = (east-west)//cell, (north-south)//cell
dtm = np.full((rows, cols), -32768, np.int16)
for i in range((east-west)//chunk):
    for j in range((north-south)//chunk):
        a, b = geographic(west+i*chunk, south+j*chunk), geographic(west+(i+1)*chunk, south+(j+1)*chunk)
        file = work/f'dtm/c_{i}_{j}.tif'
        download(file, service+urlencode({
            'bbox': ','.join(f'{v:.9f}' for v in a+b), 'bboxSR': 4326, 'imageSR': 4326,
            'size': f'{chunk//cell},{round(chunk/cell*77540/111150)}', 'format': 'tiff', 'pixelType': 'F32',
            'interpolation': 'RSP_BilinearInterpolation', 'f': 'image'}))
        tile = np.asarray(Image.open(file))[::-1]
        # The server keeps pixels square in degrees about the centre of the
        # request, so rows are about 14.3 m apart. Resample to the 10 m grid.
        size = chunk//cell
        row = tile.shape[0]/2-.5+(np.arange(size)+.5-size/2)*77540/111150
        first = np.clip(np.floor(row).astype(int), 0, tile.shape[0]-2)
        t = np.clip(row-first, 0, 1)[:, None].astype(np.float32)
        good = (tile > 20) & (tile < 4100)
        good = good[first] & good[first+1]
        tile = tile[first]*(1-t)+tile[first+1]*t
        dtm[j*size:(j+1)*size, i*size:(i+1)*size] = np.where(good, np.round(np.where(good, tile, 0)*10), -32768)

hgt = {}
for name in ('N45E008', 'N45E009', 'N46E008', 'N46E009'):
    file = work/f'hgt/{name}.hgt.gz'
    download(file, f'https://s3.amazonaws.com/elevation-tiles-prod/skadi/{name[:3]}/{name}.hgt.gz')
    hgt[int(name[1:3]), int(name[4:])] = np.frombuffer(decompress(file.read_bytes()), '>i2').reshape(3601, 3601)


def coarse(x, n):
    lon, lat = geographic(np.asarray(x, float), np.asarray(n, float))
    out = np.zeros(lon.shape)
    for (la, lo), tile in hgt.items():
        mask = (np.floor(lat) == la) & (np.floor(lon) == lo)
        if mask.any():
            out[mask] = map_coordinates(tile, [3600-(lat[mask]-la)*3600, (lon[mask]-lo)*3600], order=1)
    return out


low = minimum_filter(np.where(dtm == -32768, 32767, dtm), 3)


def valley(x, n):
    """Lowest ground within about 15 m, metres above sea level."""
    x, n = np.asarray(x, float), np.asarray(n, float)
    i = np.clip(((n-south)/cell).astype(int), 0, rows-1)
    j = np.clip(((x-west)/cell).astype(int), 0, cols-1)
    fine = low[i, j]/10
    ring = np.min([coarse(x+a, n+b) for a in (-30, 0, 30) for b in (-30, 0, 30)], axis=0)
    return np.where(dtm[i, j] == -32768, ring, fine)


# --- Which water existed around 1898 --------------------------------------
# Working canals of the period and the width of the channel in metres.
canals = {'Naviglio Grande': 22, 'Naviglio Martesana': 12, 'Naviglio Pavese': 13, 'Canale Villoresi': 16,
          'Canale della Muzza': 34, 'Canale Vacchelli': 14, 'Naviglio di Bereguardo': 11, 'Naviglio Langosco': 14,
          'Naviglio Sforzesco': 14, 'Canale Cavour': 20, 'Roggia Cremasca': 7, 'Vettabbia': 7, 'Cavo Vettabbia': 7,
          'Cavo Redefossi': 8, 'Serio Morto': 8, 'Addetta': 9, 'Ticinello': 7, 'Roggia Molinara di Galliate': 7,
          'Darsena': 30, 'Canale Industriale': 18}
modern = ('Scolmatore', 'Deviatore', 'Diramatore', 'Derivatore', 'Scaricatore', "Via d'Acqua")
limit = Polygon(next(f for f in json.loads((root/'data/milan/extent.json').read_text())['features']
                     if f['id'] == 'milan-v1')['geometry']['coordinates'][0])


def points(geometry):
    return [project(p['lon'], p['lat']) for p in geometry]


length = defaultdict(float)
for way in osm['lines']:
    length[way['tags'].get('name')] += LineString(points(way['geometry'])).length
ways = []
for way in osm['lines']:
    tags, kind = way['tags'], way['tags']['waterway']
    name = tags.get('name', '')
    if any(word in name for word in modern):
        continue
    if kind == 'canal' and name not in canals:
        continue
    if kind == 'stream' and length[name] < 5000:
        continue
    if tags.get('usage') in ('headrace', 'tailrace', 'penstock', 'spillway') or tags.get('tunnel') == 'flooded':
        continue
    ways.append(dict(name=name, kind=kind, line=points(way['geometry']), width=canals.get(name),
                     tunnel=tags.get('tunnel', 'no') != 'no' or tags.get('covered') == 'yes'))

# The city drawn on the 1898 atlas replaces today's largely covered network.
# Trial scenery brings its own water, so leave those plots alone.
trials = unary_union([Polygon(f['geometry']['coordinates'][0]).buffer(0)
                      for f in json.loads((root/'data/milan/trials.json').read_text())['features']
                      if f['properties']['kind'] == 'extent'])
atlas = json.loads((root/'data/milan/water.json').read_text())['features']
# The atlas records axes, not flow. Run the Martesana through San Marco and
# around the open Cerchia to the Darsena as one waterway, then out by the Pavese.
by_id = {f['id']: f for f in atlas}
ring = []
for name, step in (('008', 1), ('007', -1), ('006', -1), ('005', -1), ('004', -1), ('003', 1)):
    part = by_id['canal-'+name]['geometry']['coordinates'][::step]
    ring += part[1:] if ring else part
by_id['canal-008']['geometry']['coordinates'] = ring
by_id['canal-002']['geometry']['coordinates'].reverse()
atlas = [f for f in atlas if f['id'] not in ('canal-003', 'canal-004', 'canal-005', 'canal-006', 'canal-007')]
city, basins = [], []
for f in atlas:
    p, shape = f['properties'], f['geometry']
    if shape['type'] == 'Polygon':
        basins.append(Polygon(shape['coordinates'][0]))
        continue
    line = [tuple(q) for q in shape['coordinates']]
    # Round the atlas's sparse corners by repeated corner cutting.
    curve = line
    for limit_m in (60, 30, 15):
        q = [curve[0]]
        for a, b in zip(curve, curve[1:]):
            cut = min(.25, limit_m/max(1, hypot(b[0]-a[0], b[1]-a[1])))
            q += [(a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t) for t in (cut, 1-cut)]
        curve = q+[curve[-1]]
    width = {'Naviglio Grande': 20, 'Naviglio Pavese': 13, 'Martesana': 12, 'San Marco': 12}.get(
        p['name'], 12 if p['kind'] == 'canal' else 8)
    city.append(dict(name=p['name'], kind='canal' if p['kind'] == 'canal' else 'river', line=curve,
                     width=width, tunnel=False, cut=p.get('cut', False)))
outside = []
for way in ways:
    rest = LineString(way['line']).difference(limit)
    for part in getattr(rest, 'geoms', [rest]):
        if part.length < 5:
            continue
        # Walk cut ends onto the atlas line that leaves the city there.
        line = list(part.coords)
        for end in (0, -1):
            if limit.exterior.distance(Point(line[end])) > 1:
                continue
            gates = [q for c in city if c['cut'] for q in (c['line'][0], c['line'][-1])
                     if limit.exterior.distance(Point(q)) < 25]
            gate = min(gates, key=lambda q: hypot(q[0]-line[end][0], q[1]-line[end][1]), default=None)
            if gate and hypot(gate[0]-line[end][0], gate[1]-line[end][1]) < 260:
                line.insert(0, gate) if end == 0 else line.append(gate)
        outside.append({**way, 'line': line})
ways = outside+city
print(len(ways), 'reaches,', round(sum(LineString(w['line']).length for w in ways)/1000), 'km')

# --- Mapped banks of the wide rivers ---------------------------------------
shapes = []
for item in osm['areas']:
    if item['type'] == 'way':
        ring = points(item['geometry'])
        if len(ring) > 3:
            shapes.append(shapely.make_valid(Polygon(ring)))
        continue
    lines = {'outer': [], 'inner': []}
    for m in item['members']:
        if m.get('geometry') and m.get('role') in ('outer', 'inner', ''):
            lines[m['role'] or 'outer'].append(LineString(points(m['geometry'])))
    outer, inner = (unary_union(list(shapely.polygonize(lines[r]).geoms)) for r in ('outer', 'inner'))
    shapes.append(shapely.make_valid(outer.difference(inner)))
shapes = [p for s in shapes for p in getattr(s, 'geoms', [s]) if p.geom_type == 'Polygon']
network = STRtree([LineString(w['line']) for w in ways])
used = [s for s in shapes if len(network.query(s, 'intersects'))]

data = (root/'src/lakes.js').read_text().split('export default ', 1)[1]
lakes = [shapely.make_valid(Polygon(r[0], r[1:])) for r in json.loads(data.strip().rstrip(';'))]
levels = [2, 0, 2, 0, 0, -5, 73, 73, 73, 40, 26, 26, 60, 61, 83, 176, 252]
open_water = unary_union([l.buffer(-45) for l in lakes])
wide = unary_union([s.buffer(.5) for s in used]+basins)
wide = wide.difference(limit.difference(unary_union(basins).buffer(1)))

# The game's shoreline is simplified and can lie a few hundred metres from the
# mapped mouth. Carry loose river ends, inflows and outlets, on into the lake.
starts, ends = {tuple(w['line'][0]) for w in ways}, {tuple(w['line'][-1]) for w in ways}
lake_tree = STRtree(lakes)
mouths = []
for w in ways:
    if w['kind'] == 'canal':
        continue
    for line, loose in ((w['line'], tuple(w['line'][-1]) not in starts),
                        (w['line'][::-1], tuple(w['line'][0]) not in ends)):
        tip = Point(line[-1])
        lake = lakes[lake_tree.nearest(tip)]
        gap = lake.distance(tip)
        if not loose or gap > 450 or lake.buffer(-45).contains(tip):
            continue
        course = LineString(line)
        back = course.interpolate(max(0, course.length-120))
        r = max(1, back.distance(tip))
        ray = LineString([tip, (tip.x+(tip.x-back.x)/r*700, tip.y+(tip.y-back.y)/r*700)])
        shore = shapely.ops.nearest_points(lake, tip)[0]
        hit = ray.intersection(lake)
        if not hit.is_empty and hit.distance(tip) < 1.7*gap+40:
            shore = shapely.ops.nearest_points(hit, tip)[0]
        r = max(1, shore.distance(tip))
        dx, dy = ((shore.x-tip.x)/r, (shore.y-tip.y)/r) if gap > 5 else ((tip.x-back.x)/120, (tip.y-back.y)/120)
        path = [line[-1], (shore.x+dx*70, shore.y+dy*70)]
        mouths.append({**w, 'line': path if line is w['line'] else path[::-1], 'mouth': True, 'tunnel': False})
ways += mouths
print(len(mouths), 'mouths carried to a simplified shore')

# --- Water levels ------------------------------------------------------------
# Densify, then share a node wherever two reaches meet.
nodes, index, edges = [], {}, []
for w in ways:
    line = shapely.segmentize(LineString(w['line']), 40).intersection(frame)
    for part in getattr(line, 'geoms', [line]):
        if part.geom_type != 'LineString' or part.length < 1:
            continue
        chain = []
        for q in part.coords:
            key = round(q[0]), round(q[1])
            if key not in index:
                index[key] = len(nodes)
                nodes.append(key)
            if not chain or chain[-1] != index[key]:
                chain.append(index[key])
        if len(chain) > 1:
            edges.append((w, chain))
xy = np.array(nodes, float)
ground = valley(xy[:, 0], xy[:, 1])-198
in_lake = np.full(len(nodes), np.nan)
spots = shapely.points(xy)
spot_tree = STRtree(spots)
for shape, level in zip(lakes, levels):
    in_lake[spot_tree.query(shape.buffer(10), 'contains')] = level
covered = np.zeros(len(nodes), bool)
down, up = defaultdict(set), defaultdict(set)
for w, chain in edges:
    if w['tunnel']:
        covered[chain[1:-1]] = True
    for a, b in zip(chain, chain[1:]):
        down[a].add(b)
        up[b].add(a)


def order():
    waiting = np.array([len(up[i]) for i in range(len(nodes))])
    queue, out, seen = deque(np.flatnonzero(waiting == 0).tolist()), [], np.zeros(len(nodes), bool)
    start = 0
    while len(out) < len(nodes):
        if not queue:  # Break the few mapped loops at their first node.
            while seen[start]:
                start += 1
            queue.append(start)
        i = queue.popleft()
        if seen[i]:
            continue
        seen[i] = True
        out.append(i)
        for b in down[i]:
            waiting[b] -= 1
            if waiting[b] == 0 and not seen[b]:
                queue.append(b)
    return out


flow = order()
rank = np.empty(len(nodes), int)
rank[flow] = range(len(nodes))
# Highest and lowest profiles that never run uphill. Their mean ignores both
# the odd pit and the road deck. A culvert contributes no height of its own.
fixed = ~np.isnan(in_lake)
upper = np.where(fixed, in_lake, np.where(covered, -1e9, ground))
for i in reversed(flow):
    ahead = [upper[b] for b in down[i] if rank[b] > rank[i]]
    if ahead and not fixed[i]:
        upper[i] = max([upper[i]]+ahead)
lower = np.where(fixed, in_lake, np.where(covered, 1e9, ground))
reach = np.zeros(len(nodes))
for i in flow:
    behind = [a for a in up[i] if rank[a] < rank[i]]
    if behind and not fixed[i]:
        lower[i] = min([lower[i]]+[lower[a] for a in behind])
    for a in behind:
        reach[i] += (reach[a]+hypot(*(xy[a]-xy[i])))/max(1, len(down[a]))
upper = np.where(upper < -1e8, lower, upper)
lower = np.where(lower > 1e8, upper, lower)
level = (upper+lower)/2
# A lake fixes its own end. Hold the reaches above it at least that high.
for i in reversed(flow):
    if not fixed[i]:
        level[i] = max([level[i]]+[level[b] for b in down[i] if rank[b] > rank[i]])
print('profile spread (m), 50/95/99/max', np.round(np.percentile(upper-lower, [50, 95, 99, 100]), 1))
np.savez(work/'network.npz', links=np.array([(a, b) for a in down for b in down[a]]), covered=covered, lake=in_lake, xy=xy, level=level, ground=ground, upper=upper, lower=lower, reach=reach)

# --- Channel shape -----------------------------------------------------------
# Mapped polygons under about 25 m become a centreline with the same width.
def breadth(p):
    return 2*p.area/p.length


wide = wide.intersection(frame.buffer(120)).difference(trials)
parts = [p for p in getattr(wide, 'geoms', [wide]) if p.geom_type == 'Polygon']
rivers = [p for p in parts if breadth(p) > 25 or p.area > 60000 or any(p.intersects(b) for b in basins)]
rivers = unary_union(rivers)
half = np.zeros(len(nodes))
for w, chain in edges:
    # Tributaries widen a small stream with the length gathered upstream.
    natural = {'stream': 3+.55*np.sqrt(reach[chain]/1000), 'river': 4.5+.95*np.sqrt(reach[chain]/1000)}
    size = w['width'] or np.clip(natural.get(w['kind'], 8), 5, 9 if w['kind'] == 'stream' else 17)
    half[chain] = np.maximum(half[chain], np.broadcast_to(size, len(chain))/2)
inside = np.zeros(len(nodes), bool)
inside[spot_tree.query(parts, 'contains')[1]] = True
shore = [LineString(pair) for p in parts for ring in (p.exterior, *p.interiors)
         for pair in zip(ring.coords, ring.coords[1:])]
bank = np.zeros(len(nodes))
bank[inside] = STRtree(shore).query_nearest(spots[inside], all_matches=False, return_distance=True)[1]
half = np.where(inside, np.maximum(3, bank-.5), half)
for w, chain in edges:
    if w.get('mouth'):  # Keep the width of the mapped reach.
        dry = [k for k in chain if not inside[k]]
        joint = max((half[a] for k in (chain[0], chain[-1]) for a in down[k] | up[k] | {k}), default=3)
        half[dry] = np.maximum(half[dry], min(joint, 60))

gorge = box(-4825-340, -3815-340, -4825+340, -3815+340)  # src/nesso.js models this one.
gone = [p for g in (open_water, trials, gorge) for p in getattr(g, 'geoms', [g])]
gone_tree = STRtree(gone)
naturals = [LineString(xy[c]) for w, c in edges if w['kind'] != 'canal' and len(c) > 1]
natural_tree = STRtree(naturals)
natural_chain = [c for w, c in edges if w['kind'] != 'canal' and len(c) > 1]


def crossings(line, chain):
    """Canals pass over or under a river in a short siphon. Cut them there."""
    out = []
    for k in natural_tree.query(line, 'crosses'):
        for q in getattr(line.intersection(naturals[k]), 'geoms', [line.intersection(naturals[k])]):
            if q.geom_type != 'Point':
                continue
            a = min(chain, key=lambda i: hypot(xy[i][0]-q.x, xy[i][1]-q.y))
            b = min(natural_chain[k], key=lambda i: hypot(xy[i][0]-q.x, xy[i][1]-q.y))
            if abs(level[a]-level[b]) > 2:
                out.append(q.buffer(half[b]+16))
    return out


def reduce(p):
    """Douglas-Peucker on position, level and half width together."""
    keep = {0, len(p)-1}
    stack = [(0, len(p)-1)]
    while stack:
        a, b = stack.pop()
        if b-a < 2:
            continue
        d = p[b]-p[a]
        t = np.clip(((p[a+1:b, 0]-p[a, 0])*d[0]+(p[a+1:b, 1]-p[a, 1])*d[1])/max(1e-9, d[0]**2+d[1]**2), 0, 1)
        off = p[a+1:b]-p[a]-t[:, None]*d
        error = np.maximum.reduce([np.hypot(off[:, 0], off[:, 1])/2.2,
                                   abs(off[:, 2])/(.4+.02*abs(d[2])), abs(off[:, 3])/1.2])
        k = int(error.argmax())
        if error[k] > 1:
            keep.add(a+1+k)
            stack += [(a, a+1+k), (a+1+k, b)]
    return sorted(keep)


lines = []
for w, chain in edges:
    canal = w['kind'] == 'canal'
    line = LineString(xy[chain])
    cut = [gone[k] for k in gone_tree.query(line, 'intersects')]+(crossings(line, chain) if canal else [])
    run = np.r_[0, np.cumsum(np.hypot(*np.diff(xy[chain], axis=0).T))]
    lev, hw = np.maximum.accumulate(level[chain][::-1])[::-1], half[chain]
    fall = np.array([max(0, np.interp(s-150, run, lev)-np.interp(s+150, run, lev))
                     / max(1, min(s+150, run[-1])-max(s-150, 0)) for s in run])
    speed = np.clip(np.sqrt(fall)*4.2, 0, 1)
    rest = line.difference(unary_union(cut)) if cut else line
    for part in getattr(rest, 'geoms', [rest]):
        if part.geom_type != 'LineString' or part.length < 12:
            continue
        p = np.array(part.coords)
        at = np.array([line.project(Point(q)) for q in p])
        table = np.column_stack([p]+[np.interp(at, run, v) for v in (lev, hw, speed)])
        lines.append((canal, table[reduce(table)]))

# Bank vertices take their level from the closest point of a centreline.
segments, owner = [], []
for canal, t in lines:
    for a, b in zip(t, t[1:]):
        segments.append(LineString([a[:2], b[:2]]))
        owner.append((canal, a, b))
tree = STRtree(segments)
banks = []
for p in getattr(rivers, 'geoms', [rivers]):
    p = p.simplify(2)
    if p.is_empty or p.area < 3000 or not len(tree.query(p, 'intersects')):
        continue
    p = shapely.geometry.polygon.orient(p)
    for ring in [p.exterior]+[r for r in p.interiors if Polygon(r).area > 1200]:
        c = np.array(ring.coords)
        near = tree.nearest(shapely.points(c))
        table, votes = [], 0
        for k, (q, s) in enumerate(zip(c, near)):
            canal, a, b = owner[s]
            t = segments[s].project(Point(q))/segments[s].length
            ahead = c[k+1]-q if k+1 < len(c) else q-c[k-1]
            along = np.dot(ahead, b[:2]-a[:2]) > 0
            votes += canal
            table.append([*q, a[2]+(b[2]-a[2])*t, along, a[4]+(b[4]-a[4])*t])
        banks.append((votes*2 > len(c), np.array(table)))

# --- Encode --------------------------------------------------------------------
out = bytearray()


def uint(v):
    v = int(v)
    while v > 127:
        out.append(v & 127 | 128)
        v >>= 7
    out.append(v)


def signed(v):
    v = int(v)
    uint(2*v if v >= 0 else -2*v-1)


for group, is_line in ((lines, True), (banks, False)):
    uint(len(group))
    for canal, t in group:
        q = np.round(t[:, :4]*[1, 1, 10, 10 if is_line else 1]).astype(int)
        uint(1 if canal else 0)
        uint(len(q))
        last = np.zeros(4, int)
        for row, s in zip(q, t[:, 4]):
            for k in range(3):
                signed(row[k]-last[k])
            signed(row[3]-last[3]) if is_line else uint(row[3])
            uint(round(s*15))
            last = row
target = root/'src/rivers-data.js'
target.write_text('// © OpenStreetMap contributors, ODbL. Levels: Regione Lombardia DTM5, CC BY 4.0. See data/rivers.md.\n'
                  "export default '"+b64encode(out).decode()+"'\n")
print(len(lines), 'centrelines,', sum(len(t) for _, t in lines), 'points;', len(banks), 'bank rings,',
      sum(len(t) for _, t in banks), 'points;', target.stat().st_size, 'bytes')
