"""Replace only the Milan reaches in src/rivers-data.js.

python3 scripts/splice-milan-rivers.py COMMITTED REBUILT

build-rivers.py redraws the whole region from live OpenStreetMap data. After
changing data/milan/water.json, run it, then use this to carry over only the
reaches that lie wholly inside the city limit. Writes src/rivers-data.js.

The valley-floor levels of build-rivers.py can touch the paving in a flat city.
Here the inner ring, which never reaches the limit, is held DROP metres below
the street and never runs uphill. Basins take the level of the canal beside them.
"""
import base64
import json
import re
import sys
from pathlib import Path

from shapely.geometry import LineString, Point, Polygon, shape

root = Path(__file__).resolve().parents[1]
DROP = 2.2


def load(path):
    text = Path(path).read_text()
    data, at = base64.b64decode(re.search(r"export default '([^']+)'", text).group(1)), 0

    def uint():
        nonlocal at
        value, scale = 0, 1
        while True:
            byte = data[at]
            at += 1
            value += (byte & 127)*scale
            scale *= 128
            if not byte & 128:
                return value

    def signed():
        v = uint()
        return -(v+1)//2 if v % 2 else v//2

    groups = []
    for is_line in (True, False):
        group = []
        for _ in range(uint()):
            canal, row, points = uint(), [0, 0, 0, 0], []
            for _ in range(uint()):
                for k in range(3):
                    row[k] += signed()
                row[3] = row[3]+signed() if is_line else uint()
                points.append((*row, uint()))
            group.append((canal, points))
        groups.append(group)
    assert at == len(data)
    return text.split('\n', 1)[0], groups


def encode(groups):
    out = bytearray()

    def uint(v):
        while v > 127:
            out.append(v & 127 | 128)
            v >>= 7
        out.append(v)

    def signed(v):
        uint(2*v if v >= 0 else -2*v-1)

    for is_line, group in zip((True, False), groups):
        uint(len(group))
        for canal, points in group:
            uint(canal)
            uint(len(points))
            last = (0, 0, 0, 0)
            for p in points:
                for k in range(3):
                    signed(p[k]-last[k])
                signed(p[3]-last[3]) if is_line else uint(p[3])
                uint(p[4])
                last = p
    return base64.b64encode(out).decode()


def street(x, n):
    """City street level in decimetres above the lake, from ground.json and the trial planes."""
    u, v = (x-GROUND['west'])/GROUND['step'], (n-GROUND['south'])/GROUND['step']
    i, j = int(u), int(v)
    at = lambda a, b: HEIGHTS[(j+b)*GROUND['cols']+i+a]
    s, t = u-i, v-j
    height = ((at(0, 0)*(1-s)+at(1, 0)*s)*(1-t)+(at(0, 1)*(1-s)+at(1, 1)*s)*t)/100
    for p in PADS:
        if Polygon(p['hull']).distance(Point(x, n)) < 180:
            height = min(height, p['asl']+(x-p['origin'][0])*p['slope'][0]+(n-p['origin'][1])*p['slope'][1])
    return height*10-1980


def bank(points):
    """Lower one downstream centreline below its streets, with a node every 50 m."""
    dense = [points[0]]
    for a, b in zip(points, points[1:]):
        k = max(1, round(LineString([a[:2], b[:2]]).length/50))
        dense += [tuple(round(p+(q-p)*i/k) for p, q in zip(a, b)) for i in range(1, k+1)]
    out, last = [], None
    for x, n, level, half, speed in dense:
        level = min(level, round(street(x, n)-DROP*10))
        last = level if last is None else min(last, level)
        out.append((x, n, last, half, speed))
    return out


if __name__ == '__main__':
    GROUND = json.loads((root/'data/milan/ground.json').read_text())
    PADS = json.loads((root/'data/milan/grades.json').read_text())['pads']
    HEIGHTS = memoryview(base64.b64decode(GROUND['heights'])).cast('h')
    limit = shape(next(f for f in json.loads((root/'data/milan/extent.json').read_text())['features']
                       if f['id'] == 'milan-v1')['geometry']).buffer(5)
    head, old = load(sys.argv[1])
    _, new = load(sys.argv[2])
    inside = lambda r: limit.covers(LineString([p[:2] for p in r[1]]))
    groups = []
    for a, b in zip(old, new):
        kept, fresh = [r for r in a if not inside(r)], [r for r in b if inside(r)]
        print(len(a)-len(kept), 'reaches out,', len(fresh), 'in,', len(kept), 'unchanged')
        if not groups:
            inner = lambda p: all(limit.exterior.distance(Point(q[:2])) > 200 for q in (p[0], p[-1]))
            fresh = [(c, bank(p)) if c and inner(p) else (c, p) for c, p in fresh]
            canals = [(LineString([q[:2] for q in p]), p) for c, p in fresh if c]
        else:
            # The level of a basin follows the nearest canal node.
            fresh = [(c, [(*q[:2], min((Point(r[:2]).distance(Point(q[:2])), r[2]) for _, p2 in canals for r in p2)[1], *q[3:])
                          for q in p]) for c, p in fresh]
        groups.append(kept+fresh)
    (root/'src/rivers-data.js').write_text(f"{head}\nexport default '{encode(groups)}'\n")
