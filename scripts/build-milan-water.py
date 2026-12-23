"""Rebuild the canals and streams inside the Milan limit in src/rivers-data.js.

python3 scripts/build-milan-water.py [--write]

Reads data/milan/water.json, where each new course carries `half`, its half
width in metres. No download is needed. The rest of the region is unchanged,
except that reaches joining the city are eased to its levels.

Every reach is held DROP metres below the street and never runs uphill. The
Darsena is one flat pool, so all that ends in it ends at its level, and the
Naviglio Pavese leaves from there.
"""
import base64
import importlib.util
import json
import sys
from collections import defaultdict
from pathlib import Path

from shapely.geometry import LineString, Point, Polygon, shape

ROOT = Path(__file__).resolve().parents[1]
DROP, EASE = 22, 4000
# The ring keeps its measured widths and levels. Only its two ends follow water.json.
NEW = ('canal-001', 'canal-002', 'canal-008', 'stream-001', 'stream-002', 'stream-003')


def rivers():
    spec = importlib.util.spec_from_file_location('rivers', ROOT/'scripts/splice-milan-rivers.py')
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    m.GROUND = json.loads((ROOT/'data/milan/ground.json').read_text())
    m.PADS = json.loads((ROOT/'data/milan/grades.json').read_text())['pads']
    m.HEIGHTS = memoryview(base64.b64decode(m.GROUND['heights'])).cast('h')
    return m


def dense(p, step=50):
    out = [p[0]]
    for a, b in zip(p, p[1:]):
        k = max(1, round(LineString([a, b]).length/step))
        out += [tuple(a[j]+(b[j]-a[j])*i/k for j in (0, 1)) for i in range(1, k+1)]
    return out


def main():
    m, path = rivers(), ROOT/'src/rivers-data.js'
    head, (lines, banks) = m.load(path)
    water = {f['id']: f for f in json.loads((ROOT/'data/milan/water.json').read_text())['features']}
    limit = shape(next(f for f in json.loads((ROOT/'data/milan/extent.json').read_text())['features']
                       if f['id'] == 'milan-v1')['geometry'])
    course = lambda i: [tuple(q) for q in water[i]['geometry']['coordinates']]
    low = lambda q: round(m.street(*q[:2]))-DROP
    ring = Polygon(water['basin-001']['geometry']['coordinates'][0])
    pool = min(low(q) for q in dense(list(ring.exterior.coords)))

    kept, old = [], None
    area = limit.buffer(EASE+500).bounds
    local = lambda p: any(area[0] < q[0] < area[2] and area[1] < q[1] < area[3] for q in p)
    # Only the neighbourhood of the city can change. Everything else passes through.
    far = [r for r in lines if not local(r[1])]
    for c, p in (r for r in lines if local(r[1])):
        inside = LineString([q[:2] for q in p])
        if inside.intersection(limit).length > .9*inside.length and len(p) > 3:
            if len(p) > 60:
                old = p
            continue
        line = LineString([q[:2] for q in p])
        if not c and len(p) < 6 and line.distance(limit) < 60:
            # The modern Olona skirts the limit above street level. Keep it below, and drop its stub inside.
            if line.length < 30:
                continue
            last, low_ = 0, []
            for q in p:
                last = min(last, q[2], low(q)) if limit.distance(Point(q[:2])) < 400 else min(last, q[2])
                low_.append((*q[:2], last, *q[3:]))
            c, p = 1, low_
        kept.append((c, p))

    def reach(points, half, start=None, floor=None):
        """Downstream nodes in decimetre units."""
        out, last = [], start
        for x, n in dense(points):
            v = low((x, n)) if last is None else min(last, low((x, n)))
            last = v if floor is None else max(v, floor)
            out.append((round(x), round(n), last, round(half*10), 2))
        return out

    made = {i: reach(course(i), water[i]['properties']['half'],
                     start=pool if i == 'canal-002' else None,
                     floor=pool if i in ('canal-001', 'stream-001') else None) for i in NEW if i != 'canal-008'}
    made['stream-001'][-1] = (*made['stream-001'][-1][:2], pool, *made['stream-001'][-1][3:])
    # Martesana, then the ring from the Tombon on. Old Martesana nodes at its head go.
    martesana = reach(course('canal-008'), water['canal-008']['properties']['half'])
    gate = course('canal-007')[-2]
    k = min(range(len(old)), key=lambda i: Point(old[i][:2]).distance(Point(gate)))
    tail = [(round(gate[0]), round(gate[1]), *old[k][2:])]+[q for q in old[k+1:]]
    joined, last = [], None
    for x, n, v, h, s in martesana+tail:
        v = v if last is None else min(last, v)
        last = max(v, pool)
        joined.append((x, n, last, h, s))
    made['canal-008'] = joined

    # Follow the outside reaches that touch the city: ease those above, lower those below.
    nodes = defaultdict(list)
    for i, (_, p) in enumerate(kept):
        nodes['end'].append((Point(p[-1][:2]), i))
        nodes['start'].append((Point(p[0][:2]), i))
    touch = lambda side, q, gap=45: [i for a, i in nodes[side] if a.distance(Point(q[:2])) < gap]
    # Meet the city course at the same point, without the jog of the old join.
    for p in made.values():
        for q in (p[0], p[-1]):
            for side, step in (('end', -1), ('start', 1)):
                for i in touch(side, q):
                    c, r = kept[i]
                    r = r[::step]
                    r = [(*q[:2], *r[0][2:])]+[v for k, v in enumerate(r[1:]) if k > 1 or k == len(r)-2 or Point(v[:2]).distance(Point(q[:2])) > 20]
                    kept[i] = c, r[::step]
    moved = {}

    def upstream(q, delta, far):
        for i in touch('end', q):
            if i in moved or delta <= 0 or far >= EASE:
                continue
            c, p = kept[i]
            out, s = [], far
            for j in range(len(p)-1, -1, -1):
                if j < len(p)-1:
                    s += Point(p[j][:2]).distance(Point(p[j+1][:2]))
                out.append((*p[j][:2], p[j][2]-round(delta*max(0, 1-s/EASE)), *p[j][3:]))
            moved[i] = c, out[::-1]
            upstream(p[0], delta, s)

    def downstream(q, level, gap=45):
        for i in touch('start', q, gap):
            c, p = kept[i]
            p = moved.get(i, (c, p))[1]
            if p[0][2] <= level:
                continue
            moved[i] = c, [(*r[:2], min(level, r[2]), *r[3:]) for r in p]
            downstream(p[-1], min(level, p[-1][2]))

    for i, p in made.items():
        for j in touch('end', p[0]):
            upstream(p[0], kept[j][1][-1][2]-p[0][2], 0)
        if i in ('canal-002', 'stream-002', 'stream-003'):
            # The Redefossi passes under the railway, so its next reach starts about 80 m on.
            downstream(p[-1], p[-1][2], 90 if i == 'stream-003' else 45)
    for i, r in moved.items():
        kept[i] = r

    near = [(LineString([q[:2] for q in p]), p) for _, p in kept]
    def lowered(q):
        best = min(((l.distance(Point(q[:2])), p) for l, p in near), key=lambda v: v[0])
        if best[0] > 40:
            return q
        node = min(best[1], key=lambda r: Point(r[:2]).distance(Point(q[:2])))
        return (*q[:2], min(q[2], node[2]), *q[3:])
    city = []
    for c, p in banks:
        if not local(p):
            city.append((c, p))
            continue
        shape_ = Polygon([q[:2] for q in p])
        if shape_.distance(Point(ring.centroid)) < 60:
            # The basin, counterclockwise so that the water lies on its left.
            r = list(Polygon(ring).exterior.coords)
            r = r if Polygon(ring).exterior.is_ccw else r[::-1]
            city.append((c, [(round(x), round(n), pool, 1, 2) for x, n in r]))
        elif shape_.distance(limit) < 100 and not limit.covers(shape_):
            city.append((c, [lowered(q) for q in p]))
        else:
            city.append((c, p))
    if not any(c and len(p) == len(ring.exterior.coords) and p[0][2] == pool for c, p in city):
        raise SystemExit('The Darsena was not replaced')
    for i, p in made.items():
        drops = [m.street(*q[:2])-q[2] for q in p]
        print(f'{i}: {len(p)} nodes, level {p[0][2]/10:.1f} to {p[-1][2]/10:.1f}, {min(drops)/10:.1f}-{max(drops)/10:.1f} m below the street')
    print(f'Darsena {pool/10:.1f}. {len(moved)} outside reaches eased')
    if '--write' in sys.argv:
        path.write_text(f"{head}\nexport default '{m.encode([far+kept+[(1, p) for p in made.values()], city])}'\n")


if __name__ == '__main__':
    main()
