"""Derive render geometry from the reviewed Milan trial features.

Reads data/milan/trials.json. Writes data/milan/trial-geometry.json.
Requires Shapely 2.1. Every random choice is seeded by feature ID, so an
unchanged feature always produces the same lots, roofs and planting.
"""
import json
import math
import random
import zlib
from pathlib import Path

import shapely
from shapely.geometry import LineString, MultiPoint, Point, Polygon, shape
from shapely.ops import split, unary_union

DATA = Path(__file__).resolve().parents[1] / 'data/milan'
SLOPE = .42
FRONT, COURT, PARTY = 0, 1, 2


def polygons(g):
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > .2]


def seeded(name):
    return random.Random(zlib.crc32(name.encode()))


def flat(ring, rise=None):
    """Decimetre integers: east, north and, for roofs, height above the eave."""
    out = []
    for x, n in list(ring.coords)[:-1]:
        out += [round(x * 10), round(n * 10)]
        if rise:
            out.append(round(rise(x, n) * 10))
    return out


def lots(mass, width, rng):
    """Divide a perimeter block by street frontage. Courts belong to the lots around them."""
    ring = mass.exterior
    count = max(1, round(ring.length / width))
    if count < 2:
        return [mass]
    # Vary neighbouring frontages, then close the ring exactly.
    cuts = [rng.uniform(.72, 1.28) for _ in range(count)]
    total = sum(cuts)
    limits, at = [], 0
    for c in cuts:
        at += c * ring.length / total
        limits.append(at)
    points, owner, lot = [], [], 0
    samples = int(ring.length / 3)
    for i in range(samples):
        d = (i + .5) * ring.length / samples
        while d > limits[lot] and lot < count - 1:
            lot += 1
        points.append(ring.interpolate(d))
        owner.append(lot)
    cells = shapely.voronoi_polygons(MultiPoint(points), extend_to=mass.buffer(30), ordered=True)
    groups = [[] for _ in range(count)]
    for cell, k in zip(cells.geoms, owner):
        groups[k].append(cell)
    merged = [unary_union(g) for g in groups if g]
    merged = list(shapely.coverage_simplify(merged, 3))
    result = []
    for g in merged:
        for part in polygons(shapely.set_precision(g.intersection(mass), .1)):
            if part.area > 45:
                result.append(part)
    return result


def edges(ring, mass):
    """Classify each wall as street front, court side or shared party wall."""
    out = []
    pts = list(ring.coords)
    courts = [LineString(r.coords) for r in mass.interiors]
    for a, b in zip(pts, pts[1:]):
        m = Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if mass.exterior.distance(m) < .3:
            out.append(FRONT)
        elif any(c.distance(m) < .3 for c in courts):
            out.append(COURT)
        else:
            out.append(PARTY)
    return out


def hipped(lot, mass, depth):
    """Pitch up from streets and courts to a ridge zone. Party walls become gables."""
    border = mass.boundary
    zones, rest, top = [], lot, 0
    for d in (depth * .5, depth):
        inner = shapely.set_precision(lot.intersection(mass.buffer(-d, join_style='mitre')), .1)
        if inner.area < 8:
            break
        zones += polygons(shapely.set_precision(rest.difference(inner), .1))
        rest, top = inner, d
    zones += polygons(rest)
    rise = lambda x, n: min(top, border.distance(Point(x, n))) * SLOPE
    return zones, rise


def gabled(hall, a, b):
    """A single longitudinal ridge, as on the works and railway sheds."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dy)
    dx, dy = dx / length, dy / length
    offsets = [(x - a[0]) * -dy + (n - a[1]) * dx for x, n in hall.exterior.coords]
    mid, half = (min(offsets) + max(offsets)) / 2, (max(offsets) - min(offsets)) / 2
    cx, cy = a[0] - dy * mid, a[1] + dx * mid
    ridge = LineString([(cx - dx * 900, cy - dy * 900), (cx + dx * 900, cy + dy * 900)])
    zones = polygons(split(hall, ridge))
    return zones, lambda x, n: max(0, half - abs((x - a[0]) * -dy + (n - a[1]) * dx - mid)) * SLOPE


def building(out, fid, style, eave, footprint, zones, rise, mass, rng, sill=0, tint=None):
    """Store the walls with every ridge point that touches them."""
    nodes = {(round(x, 1), round(n, 1)) for z in zones for x, n in z.exterior.coords}
    rings = []
    for ring in [footprint.exterior, *footprint.interiors]:
        pts, coords = [], list(ring.coords)
        for a, b in zip(coords, coords[1:]):
            line = LineString([a, b])
            on = [p for p in nodes if line.distance(Point(p)) < .06]
            on.sort(key=lambda p: line.project(Point(p)))
            for p in [(round(a[0], 1), round(a[1], 1)), *on]:
                if not pts or p != pts[-1]:
                    pts.append(p)
        if pts[0] != pts[-1]:
            pts.append(pts[0])
        if len(pts) > 3:
            wall = LineString(pts)
            rings.append(dict(p=flat(wall, rise), t=edges(wall, mass)))
    roof = [[flat(r, rise) for r in [z.exterior, *z.interiors]] for z in zones]
    out.append(dict(id=fid, s=style, e=round(eave, 1), sill=round(sill, 1), c=rng.randrange(1000) if tint is None else tint,
                    walls=rings, roof=roof))


def block(out, f, g):
    p, rng = f['properties'], seeded(f['id'])
    mass = shapely.set_precision(g, .1)
    regular = p['style'] in ('portico', 'palace', 'civic')
    parts = lots(mass, p['lot'], rng)
    eaves = [p['height'] * (rng.uniform(.985, 1.015) if regular else rng.uniform(.80, 1.10)) for _ in parts]
    if p['style'] in ('portico', 'civic'):
        eaves = [p['height']] * len(parts)
    low, tint = min(eaves), rng.randrange(1000) if regular else None
    for lot, eave in zip(parts, eaves):
        zones, rise = hipped(lot, mass, 5.5)
        building(out, f['id'], p['style'], eave, lot, zones, rise, mass, rng, max(0, low - 1), tint)


def works(out, f, g):
    """Perimeter ranges around parallel halls and service lanes."""
    p, rng = f['properties'], seeded(f['id'])
    if p.get('round'):
        c = g.centroid
        zones = [Polygon([a, b, (c.x, c.y)]) for a, b in zip(g.exterior.coords, g.exterior.coords[1:])]
        g = shapely.set_precision(g, .1)
        zones = [shapely.set_precision(z, .1) for z in zones]
        building(out, f['id'], 'works', p['height'], g, zones,
                 lambda x, n: 5 * max(0, 1 - c.distance(Point(x, n)) / 25), g, rng)
        return
    ax = p['axis']
    a, b = ax[:2], ax[2:]
    if p.get('single'):
        hall = shapely.set_precision(g, .1)
        building(out, f['id'], 'works', p['height'], hall, *gabled(hall, a, b), hall, rng)
        return
    # Offices and stores along the plot edge, leaving vehicle gates.
    ring = g.difference(g.buffer(-10.5, join_style='mitre'))
    pts, gates = list(g.exterior.coords), []
    for u, v in zip(pts, pts[1:]):
        if math.dist(u, v) > 70:
            t = rng.uniform(.35, .65)
            gates.append(Point(u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t).buffer(4.5))
    # Mitred corners keep each range a simple long shed.
    for u, v in zip(pts, pts[1:]):
        if math.dist(u, v) < 16:
            continue
        dx, dy = (v[0] - u[0]) / math.dist(u, v), (v[1] - u[1]) / math.dist(u, v)
        side = 1 if g.contains(Point((u[0] + v[0]) / 2 - dy, (u[1] + v[1]) / 2 + dx)) else -1
        band = Polygon([u, v, (v[0] - dy * side * 10.5, v[1] + dx * side * 10.5), (u[0] - dy * side * 10.5, u[1] + dx * side * 10.5)])
        nearer = [LineString([c, d]) for c, d in zip(pts, pts[1:]) if (c, d) != (u, v) and math.dist(c, d) >= 16]
        band = band.intersection(ring).difference(unary_union(gates))
        for other in out[f['_start']:]:
            band = band.difference(other['_g'].buffer(.4))
        for part in polygons(shapely.set_precision(band.buffer(-.8).buffer(.8, join_style='mitre'), .1)):
            if part.area < 90:
                continue
            building(out, f['id'], 'works', p['height'] * rng.uniform(.8, 1), part, *gabled(part, u, v), part, rng)
            out[-1]['_g'] = part
    # Halls run away from the reference street, across its axis.
    yard = g.buffer(-17, join_style='mitre')
    dx, dy = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dy)
    dx, dy = dx / length, dy / length
    stacks = [q.buffer(4) for q in f['_stacks']]
    at = -400
    while at < 700:
        width = rng.uniform(12, 17)
        q = [(a[0] + dx * s - dy * t, a[1] + dy * s + dx * t) for s, t in
             ((at, -300), (at + width, -300), (at + width, 300), (at, 300))]
        strip = yard.intersection(Polygon(q))
        for hall in polygons(strip):
            hall = hall.minimum_rotated_rectangle.intersection(hall)
            long = LineString([(q[0][0], q[0][1]), (q[3][0], q[3][1])])
            # Lanes divide long rows, as in the 1888 and 1893 views.
            pieces = [hall]
            if hall.area / width > 60:
                c = hall.centroid
                t = rng.uniform(-9, 9)
                c = (c.x - dy * t, c.y + dx * t)
                lane = LineString([(c[0] - dx * 40, c[1] - dy * 40), (c[0] + dx * 40, c[1] + dy * 40)]).buffer(3)
                pieces = polygons(hall.difference(lane))
            for piece in pieces:
                piece = piece.difference(unary_union(stacks)) if stacks else piece
                for part in polygons(shapely.set_precision(piece.buffer(-1.5).buffer(1.5, join_style='mitre'), .1)):
                    if part.area > 110:
                        part = Polygon(part.exterior)
                        building(out, f['id'], 'works', p['height'] * rng.uniform(.62, .95), part,
                                 *gabled(part, q[0], q[3]), part, rng)
        at += width + rng.choice((.8, 5, 6.5))


def planting(f, g, avoid, crest):
    """Return trees as east, north, radius, height, base lift, kind."""
    p, rng = f['properties'], seeded(f['id'] + 'trees')
    out = []

    def tree(x, n, r, h, kind=0):
        if avoid.distance(Point(x, n)) > r * .55:
            out.append([round(x, 1), round(n, 1), round(r, 1), round(h, 1), round(crest(x, n), 1), kind])

    if p['kind'] == 'avenue':
        if f['id'] == 't2-bastione-trees':
            return out
        # Long, regular rows with occasional losses. Follow a bend by placing
        # the rows inside the reviewed outline.
        ring = list(g.exterior.coords)
        longest = max(zip(ring, ring[1:]), key=lambda e: math.dist(*e))
        rows = p['rows']
        for u, v in zip(ring, ring[1:]):
            if math.dist(u, v) < 45 or len(ring) > 6 and u[0] < v[0] and u[1] < v[1]:
                continue
            if len(ring) <= 6 and (u, v) != longest:
                continue
            d = math.dist(u, v)
            dx, dy = (v[0] - u[0]) / d, (v[1] - u[1]) / d
            s = 1 if g.contains(Point((u[0] + v[0]) / 2 - dy * 2, (u[1] + v[1]) / 2 + dx * 2)) else -1
            wide = max(g.exterior.distance(Point(u[0] + dx * d / 2 - dy * s * w, u[1] + dy * d / 2 + dx * s * w)) for w in range(1, 25)) * 2
            for row in range(rows):
                w = 1.5 + (wide - 3) * (row + .0) / max(1, rows - 1)
                t = 3
                while t < d:
                    x, n = u[0] + dx * t - dy * s * w, u[1] + dy * t + dx * s * w
                    if g.buffer(.6).contains(Point(x, n)) and rng.random() > .05 and all(math.hypot(x - q[0], n - q[1]) > 5 for q in out):
                        tree(x, n, rng.uniform(3, 4.1), rng.uniform(11, 14.5))
                    t += p['spacing']
        return out
    villa = f['id'] == 't2-villa-lawn'
    if p.get('low'):
        # Palms and clipped shrubs near the outer corners, as in M01.
        for _ in range(16):
            q = g.exterior.interpolate(rng.random() * g.length)
            c = g.centroid
            x, n = q.x + (c.x - q.x) * .16, q.y + (c.y - q.y) * .16
            out.append([round(x, 1), round(n, 1), round(rng.uniform(.8, 1.5), 1), round(rng.uniform(1.3, 2.6), 1), 0, 2])
        return out
    formal = g.area < 420 and g.centroid.x > -1262 and f['id'].startswith('t2-bed')
    x0, n0, x1, n1 = g.bounds
    for _ in range(int(g.area / 7)):
        x, n = rng.uniform(x0, x1), rng.uniform(n0, n1)
        q = Point(x, n)
        if not g.contains(q):
            continue
        edge = g.exterior.distance(q)
        # Groves frame the larger lawns. Keep their centres open.
        if formal:
            chance, r = .10, rng.uniform(1.4, 2.6)
        elif villa:
            open_lawn = math.hypot(x + 1462, n + 52556) < 34
            chance, r = .02 if open_lawn else .75, rng.uniform(3.4, 5.8)
        elif f['properties']['trial'] == 'north':
            chance, r = .5 if edge < 7 else .05, rng.uniform(2.4, 3.6)
        else:
            chance, r = .85 if edge < 10 else .55 if edge < 17 else .05, rng.uniform(3.2, 5.6)
        if edge < r * .35 or rng.random() > chance:
            continue
        if any((x - q[0]) ** 2 + (n - q[1]) ** 2 < (.80 * (r + q[2])) ** 2 for q in out):
            continue
        tree(x, n, r, r * rng.uniform(2.9, 3.7) if r > 2.7 else r * 2.4, 1 if rng.random() < .11 and r > 3 else 0)
    return out


def main():
    source = json.loads((DATA / 'trials.json').read_text())
    result = {}
    for trial in ('duomo', 'venezia', 'north'):
        feats = [dict(f) for f in source['features'] if f['properties']['trial'] == trial]
        geo = {f['id']: shape(f['geometry']) for f in feats}
        kind = lambda *k: [f for f in feats if f['properties']['kind'] in k]
        extent = geo[kind('extent')[0]['id']]
        out, start = [], 0
        stacks = [geo[f['id']] for f in kind('stack')]
        for f in kind('block'):
            block(out, f, geo[f['id']])
        for f in kind('works', 'station'):
            f['_start'], f['_stacks'] = len(out), [s for s in stacks if geo[f['id']].contains(s)]
            if f['properties']['kind'] == 'station':
                hall = shapely.set_precision(geo[f['id']], .1)
                a = f['properties']['axis']
                building(out, f['id'], 'civic', f['properties']['height'], hall, *hipped(hall, hall, 6), hall, seeded(f['id']), tint=120)
            else:
                works(out, f, geo[f['id']])
        solid = unary_union([geo[f['id']] for f in kind('block', 'station', 'landmark') if geo[f['id']].area > 1]
                            + [geo[f['id']] for f in kind('works')])
        water = unary_union([geo[f['id']] for f in kind('water')] or [Polygon()])
        blocks = unary_union([geo[f['id']] for f in kind('block', 'station') if geo[f['id']].area > 1])
        paving = []

        def surface(name, g):
            for p in polygons(shapely.set_precision(g.intersection(extent), .1)):
                if p.area > 1.5:
                    paving.append(dict(k=name, r=[flat(r) for r in [p.exterior, *p.interiors]]))
        surface('street', extent)
        for f in kind('garden'):
            surface('gravel', geo[f['id']])
        for f in kind('works'):
            surface('yard', geo[f['id']])
        surface('kerb', blocks.buffer(3, join_style='mitre', mitre_limit=2).difference(blocks.buffer(-.5)))
        for f in kind('ballast'):
            surface('ballast', geo[f['id']])
        for f in kind('avenue'):
            if f['id'] in ('t2-boschetti',):
                surface('gravel', geo[f['id']])
        if trial == 'duomo':
            surface('square', shape(dict(type='Polygon', coordinates=[[[-2278, -53397], [-2170, -53400], [-2170, -53491], [-2278, -53491]]])).buffer(-6).buffer(6))
            surface('kerb', geo['t1-duomo'].buffer(5, join_style='mitre'))
        for f in kind('platform'):
            surface('pale', geo[f['id']])
        for f in kind('lawn'):
            surface('edge', geo[f['id']].buffer(.35))
            surface('lawn', geo[f['id']].difference(water))
        for f in kind('path'):
            surface('gravel', geo[f['id']])
        for f in kind('water'):
            surface('bank', geo[f['id']].buffer(1.1))
            surface('water', geo[f['id']])
        if trial == 'north':
            # Existing approach streets cross Railway land at the station throat.
            surface('street', LineString([(-1571, -51500), (-1600, -51560), (-1655, -51640)]).buffer(6).intersection(geo['t3-ballast']))
        terraces = kind('terrace')

        def crest(x, n):
            for f in terraces:
                g, p = geo[f['id']], f['properties']
                q = Point(x, n)
                if g.distance(q) > p['width'] / 2:
                    continue
                heights, pts, at = p['crest'], list(g.coords), g.project(q)
                run = 0
                for i, (a, b) in enumerate(zip(pts, pts[1:])):
                    d = math.dist(a, b)
                    if at <= run + d or i == len(pts) - 2:
                        t = min(1, max(0, (at - run) / d))
                        return heights[i] + (heights[i + 1] - heights[i]) * t
                    run += d
            return 0
        avoid = unary_union([solid, water])
        trees = []
        for f in kind('avenue', 'lawn'):
            trees += planting(f, geo[f['id']], avoid, crest)
        for f in terraces:
            g = geo[f['id']]
            rng = seeded(f['id'])
            for off in (-19, -12, 12, 19):
                line = g.offset_curve(off)
                t = 4
                while t < line.length:
                    q = line.interpolate(t)
                    if rng.random() > .05 and extent.contains(q):
                        trees.append([round(q.x, 1), round(q.y, 1), round(rng.uniform(3, 4), 1), round(rng.uniform(11, 14), 1), round(crest(q.x, q.y), 1), 0])
                    t += 8
        for b in out:
            b.pop('_g', None)
        result[trial] = dict(buildings=out, surfaces=paving, trees=trees)
        print(trial, len(out), 'buildings', len(paving), 'surfaces', len(trees), 'trees')
    path = DATA / 'trial-geometry.json'
    path.write_text(json.dumps(result, separators=(',', ':')) + '\n')
    print(path.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
