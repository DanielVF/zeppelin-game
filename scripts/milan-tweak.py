"""Adjust Milan features by ID. The tool works out the numbers that depend on the change.

  python3 scripts/milan-tweak.py show ID...              properties, position, clearances
  python3 scripts/milan-tweak.py set ID height=18 lot=14 change properties (key= removes one)
  python3 scripts/milan-tweak.py move ID 9 -2            shift by metres east and north
  python3 scripts/milan-tweak.py bridge ID [--at E,N] [--along E,N] [--width W]
      Place a bridge by its middle. Both ends are put on dry land by themselves.
      --along is any second point on the street, so the deck follows the street.
  python3 scripts/milan-tweak.py clear ID...             cut houses back from quays and bridge landings
  python3 scripts/milan-tweak.py street 9 E,N E,N...     cut a 9 m street through the blocks on its line
  python3 scripts/milan-tweak.py tram [ID...]            pull lines to the open middle of their streets
  python3 scripts/milan-tweak.py check                   canal, bridges, trams and limits of the whole city
  python3 scripts/milan-tweak.py undo                    take back the last written change

Every change is only shown until you add --write. With --build the districts that
changed are rebuilt as well. IDs may be shortened: "ponte-croce", "b065" if unique.
Look at the result with milan-overlay.py (map) or milan-preview.mjs (model).
Limits and the canal course are shared by neighbours, so this tool only checks them.
A barge or lock may lie in the water: give it "afloat": true.
"""
import argparse
import heapq
import importlib.util
import json
import math
import re
import subprocess
import sys
import tempfile
from hashlib import sha1
from pathlib import Path

import numpy as np
import shapely
from shapely.affinity import translate
from shapely.geometry import LineString, Point, Polygon, mapping, shape
from shapely.ops import nearest_points

import milan_map as m

FOLDER = m.DATA/'districts'
UNDO = Path(tempfile.gettempdir())/f'milan-tweak-{sha1(str(m.ROOT).encode()).hexdigest()[:8]}.json'
QUAY, LANDING, ABUTMENT, CORRIDOR = .75, 6, 1.2, 45

spec = importlib.util.spec_from_file_location('districts', m.ROOT/'scripts/build-milan-districts.py')
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


class City:
    """The district files, one feature per line, so that a change touches one line."""
    def __init__(self):
        self.lines, self.at, self.features = {}, {}, {}
        for name in (*builder.NAMES, 'shared'):
            file = FOLDER/f'{name}.json'
            text = file.read_text()
            rows = text.split('\n')
            for k, row in enumerate(rows):
                if re.match(r'\s*\{"type":\s*"Feature",', row):
                    f = json.loads(row.rstrip().rstrip(','))
                    self.at[f['id']] = name, k
                    self.features[f['id']] = dict(f, g=shape(f['geometry']))
            # A file on one line would be changed without anyone noticing which part.
            if sum(v[0] == name for v in self.at.values()) != len(json.loads(text)['features']):
                raise SystemExit(f'{file} does not hold one feature per line')
            self.lines[name] = rows
        self.water = builder.waterways()
        self.touched = {}

    def find(self, text):
        if text in self.features:
            return self.features[text]
        ids = [i for i in self.features if i.endswith('-'+text)]
        if len(ids) != 1:
            raise SystemExit(f'{text}: '+(f'matches {", ".join(ids[:8])}' if ids else 'no such feature'))
        return self.features[ids[0]]

    def of(self, *kinds):
        return [f for f in self.features.values() if f['properties']['kind'] in kinds]

    def solids(self):
        return [f for f in self.of(*builder.SOLID) if f['g'].geom_type.endswith('Polygon')]

    def change(self, f, g=None, **props):
        if g is not None:
            f['g'], f['geometry'] = g, mapping(g)
        for k, v in props.items():
            if v is None:
                f['properties'].pop(k, None)
            else:
                f['properties'][k] = v
        name, k = self.at[f['id']]
        old = self.lines[name][k]
        row = json.dumps({a: b for a, b in f.items() if a != 'g'}, ensure_ascii=False)
        self.lines[name][k] = row+(',' if old.rstrip().endswith(',') else '')
        self.touched.setdefault(name, []).append(f)

    def write(self):
        UNDO.write_text(json.dumps({n: (FOLDER/f'{n}.json').read_text() for n in self.touched}))
        for n in self.touched:
            text = '\n'.join(self.lines[n])
            json.loads(text)
            (FOLDER/f'{n}.json').write_text(text)

    def districts(self, before):
        """Districts to rebuild. A shared line belongs to every district it passes, before and after."""
        out = {n for n in self.touched if n != 'shared'}
        for f in self.touched.get('shared', ()):
            for _, p, g in m.read('districts/limits'):
                if g.distance(f['g']) < 10 or f['id'] in before and g.distance(before[f['id']]) < 10:
                    out.add(p['district'])
        return [n for n in builder.NAMES if n in out]


def polygons(g):
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']


def biggest(g):
    return max(polygons(g), key=lambda p: p.area)


def landings(f):
    """The ground in front of both ends of a bridge."""
    a, b = f['g'].coords[0], f['g'].coords[-1]
    d, out = math.dist(a, b), []
    for z, o in ((a, b), (b, a)):
        end = z[0]+(z[0]-o[0])/d*LANDING, z[1]+(z[1]-o[1])/d*LANDING
        out.append(LineString([z, end]).buffer(f['properties']['width']/2-.3, cap_style='flat'))
    return out


def fouled(city, f):
    return [(s['id'], a) for q in landings(f) for s in city.solids() if (a := s['g'].intersection(q).area) > 1]


def span(water, at, along, width):
    """The deck through a point that clears the water over its full width."""
    d = math.dist(at, along)
    if not d:
        raise SystemExit('--along must differ from the middle of the bridge')
    u = (along[0]-at[0])/d, (along[1]-at[1])/d
    ends = []
    for s in (-1, 1):
        reach = 0
        for o in np.linspace(-width/2, width/2, 7):
            p = at[0]-u[1]*o, at[1]+u[0]*o
            ray = LineString([p, (p[0]+s*u[0]*40, p[1]+s*u[1]*40)]).intersection(water)
            for q in getattr(ray, 'geoms', [ray]):
                if not q.is_empty and q.distance(Point(p)) < 8:
                    reach = max(reach, *((x-p[0])*s*u[0]+(n-p[1])*s*u[1] for x, n in q.coords))
        if not reach:
            raise SystemExit(f'No water at {at[0]:.1f},{at[1]:.1f} in this direction')
        ends.append((round(at[0]+s*u[0]*(reach+ABUTMENT), 2), round(at[1]+s*u[1]*(reach+ABUTMENT), 2)))
    return LineString(ends)


def bridge(city, f, a):
    if f['properties']['kind'] != 'bridge':
        raise SystemExit(f'{f["id"]} is a {f["properties"]["kind"]}, not a bridge')
    c = f['g'].interpolate(.5, normalized=True)
    at = a.at or (c.x, c.y)
    b, e = f['g'].coords[0], f['g'].coords[-1]
    along = a.along or (at[0]+e[0]-b[0], at[1]+e[1]-b[1])
    width = a.width or f['properties']['width']
    city.change(f, span(city.water, at, along, width), width=width)


def clear(city, f):
    """Cut a building back from the quay and from every landing it covers."""
    if f['properties']['kind'] not in builder.SOLID:
        raise SystemExit(f'{f["id"]} is not a building')
    g = f['g']
    if g.distance(city.water) < QUAY-.05:
        g = g.difference(city.water.buffer(QUAY))
    for b in city.of('bridge'):
        for q in landings(b):
            if g.intersection(q).area > 1:
                g = g.difference(q.buffer(.3, join_style='mitre'))
    if g.equals(f['g']):
        return False
    g = shapely.set_precision(g.buffer(-.3, join_style='mitre').buffer(.3, join_style='mitre').intersection(g), .1)
    city.change(f, biggest(g))
    return True


def street(city, width, points):
    """Open a street that map lettering closed. A block on both sides becomes two."""
    way = LineString(points).buffer(width/2, cap_style='flat', join_style='mitre')
    for f in city.of('block'):
        if f['g'].intersection(way).area < .5:
            continue
        g = shapely.set_precision(f['g'].difference(way), .1)
        parts = sorted((q for q in polygons(g) if q.area > 40), key=lambda q: -q.area)
        if not parts:
            raise SystemExit(f'{f["id"]} would disappear')
        print(f'  {f["id"]}: {f["g"].area-sum(q.area for q in parts):.0f} m2 cut away, {len(parts)} part(s)')
        name, k = city.at[f['id']]
        rows, n = [], 1
        for q in parts[1:]:
            n += 1
            while f'{f["id"]}-{n}' in city.features:
                n += 1
            new = dict(f, id=f'{f["id"]}-{n}', properties=dict(f['properties']), geometry=mapping(q), g=q)
            city.features[new['id']] = new
            rows.append(json.dumps({a: b for a, b in new.items() if a != 'g'}, ensure_ascii=False))
        city.change(f, parts[0])
        # The new parts go before the old row, whose comma or lack of one stays right.
        city.lines[name][k] = ''.join(row+',\n' for row in rows)+city.lines[name][k]


class Streets:
    """Ground a tram may use."""
    def __init__(self, city):
        trial = [g for _, p, g in m.read('trials') if p['kind'] in builder.SOLID and g.geom_type.endswith('Polygon')]
        # Monuments are points. Pass them at a distance.
        monuments = [f['g'].buffer(8) for f in city.of('model') if re.search('monument|statue|fountain|column', f['properties']['model'], re.I)]
        self.solid = [f['g'] for f in city.solids()]+trial+monuments
        self.tree = shapely.STRtree(self.solid)
        decks = shapely.union_all([f['g'].buffer(f['properties']['width']/2-.3, cap_style='flat').buffer(1) for f in city.of('bridge')])
        self.water = city.water.difference(decks)

    def inside(self, line):
        return sum(self.solid[i].intersection(line).length for i in self.tree.query(line))

    def clearance(self, line):
        return min((self.solid[i].distance(line) for i in self.tree.query(line.buffer(20))), default=20)

    def middle(self, line):
        """Cheapest walk near the traced course, where narrow ground costs more. None if closed."""
        x0, n0, x1, n1 = (int(v) for v in line.buffer(CORRIDOR+3).bounds)
        xs, ns = np.meshgrid(np.arange(x0, x1+1), np.arange(n0, n1+1))
        points = shapely.points(xs, ns)
        away = shapely.distance(line, points)
        cost = np.full(xs.shape, np.inf)
        near = away < CORRIDOR
        zone = shapely.box(x0, n0, x1, n1)
        wall = shapely.union_all([self.solid[i] for i in self.tree.query(zone)]+[self.water.intersection(zone)])
        shapely.prepare(wall)
        room = shapely.distance(wall, points[near])
        cost[near] = np.where(room > 0, 1+30/np.maximum(room, .5)**1.5+(away[near]/14)**2, np.inf)

        def cell(q):
            d = np.hypot(xs-q[0], ns-q[1])+np.where(np.isfinite(cost), 0, 1e6)
            return tuple(int(v) for v in np.unravel_index(d.argmin(), d.shape))
        start, goal = cell(line.coords[0]), cell(line.coords[-1])
        value = cost.tolist()
        rows, cols = cost.shape
        steps = [(i, j, math.hypot(i, j)/2) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j]
        best, back, heap = {start: 0}, {}, [(0, start)]
        while heap:
            d, c = heapq.heappop(heap)
            if c == goal:
                break
            if d > best[c]:
                continue
            here = value[c[0]][c[1]]
            for i, j, l in steps:
                r, s = c[0]+i, c[1]+j
                if 0 <= r < rows and 0 <= s < cols and value[r][s] < math.inf:
                    e = d+l*(value[r][s]+here)
                    if e < best.get((r, s), math.inf):
                        best[r, s] = e
                        back[r, s] = c
                        heapq.heappush(heap, (e, (r, s)))
        if goal not in back:
            return None
        path = [goal]
        while path[-1] != start:
            path.append(back[path[-1]])
        p = np.array([(xs[c], ns[c]) for c in path[::-1]], float)
        # Keep the traced ends, where lines join, unless a building stands on them.
        first, last = (tuple(e) if wall.distance(Point(q)) == 0 else q
                       for q, e in ((line.coords[0], p[0]), (line.coords[-1], p[-1])))
        # Smooth over 18 m, the tightest curve a tram takes well. Turn tighter only at a narrow corner.
        for size in (19, 11, 5):
            w = np.hanning(size)/np.hanning(size).sum()
            q = np.stack([np.convolve(np.pad(p[:, k], size//2, 'edge'), w, 'valid') for k in (0, 1)], 1)
            out = LineString([first, *q[1:-1], last]).simplify(.35 if size > 5 else .15)
            if self.clearance(out) > .4:
                break
        return LineString([(round(x, 1), round(n, 1)) for x, n in out.coords])


def tram(city, ids):
    streets = Streets(city)
    for f in [city.find(i) for i in ids] or city.of('tram'):
        if f['properties']['kind'] != 'tram':
            raise SystemExit(f'{f["id"]} is not a tram line')
        old = f['g']
        # Do not disturb a line that is already good.
        if streets.inside(old) < .5 and streets.clearance(old) >= 2:
            print(f'  {f["id"]}: already clear')
            continue
        new = streets.middle(old)
        if new is None:
            print(f'! {f["id"]}: no open way within {CORRIDOR} m, left alone')
            continue
        if streets.inside(old) < .5 and streets.clearance(old) >= streets.clearance(new)-.2:
            print(f'  {f["id"]}: already as clear as the street allows')
            continue
        print(f'  {f["id"]}: {streets.inside(old):.0f} m inside buildings before, {streets.inside(new):.0f} m after. '
              f'Moved up to {new.hausdorff_distance(old):.0f} m')
        city.change(f, new)


def show(city, f):
    p, g = f['properties'], f['g']
    c = g.representative_point()
    print(f'{f["id"]} in {city.at[f["id"]][0]} at {c.x:.1f},{c.y:.1f}')
    print('  '+', '.join(f'{k}={v}' for k, v in p.items() if k not in ('district', 'targetYear')))
    if g.geom_type.endswith('Polygon'):
        print(f'  {g.area:.0f} m2, {sum(len(q.interiors) for q in polygons(g))} courts')
    elif g.length:
        print(f'  {g.length:.1f} m from {g.coords[0]} to {g.coords[-1]}')
    if g.distance(city.water) < 30:
        print(f'  {g.distance(city.water):.2f} m from the canal')
    near = sorted((s['g'].distance(g), s['id']) for s in city.solids() if s['id'] != f['id'] and s['g'].distance(g) < 15)[:4]
    if near:
        print('  near '+', '.join(f'{i} {d:.1f} m' for d, i in near))
    if p['kind'] == 'bridge':
        print('  landings '+(', '.join(f'fouled by {i}, {a:.0f} m2' for i, a in fouled(city, f)) or 'clear'))


def check(city):
    faults = []
    decks = shapely.union_all([f['g'].buffer(f['properties']['width']/2, cap_style='flat') for f in city.features.values()
                               if f['properties']['kind'] == 'bridge'])
    for f in city.solids():
        d = f['g'].distance(city.water)
        if d < .55:
            faults.append(f'quay    {f["id"]} is {d:.2f} m from the canal. Try: clear {f["id"]}')
    for f in city.features.values():
        p, g = f['properties'], f['g']
        if p['kind'] in builder.SOLID or p['kind'] in ('extent', 'tramcar', 'bridge') or p.get('afloat'):
            continue
        wet = g.intersection(city.water)
        if p['kind'] in ('tram', 'track') and not wet.is_empty:
            wet = wet.difference(decks)
        if wet.area > .5 or wet.length > .5 or not wet.is_empty and 'Point' in g.geom_type:
            faults.append(f'water   {f["id"]} ({p["kind"]}) reaches into the canal')
    for f in city.of('bridge'):
        a, b = (Point(q) for q in (f['g'].coords[0], f['g'].coords[-1]))
        if not f['g'].intersects(city.water) or min(a.distance(city.water), b.distance(city.water)) < .3:
            faults.append(f'bridge  {f["id"]} does not reach from bank to bank. Try: bridge {f["id"]}')
        faults += [f'bridge  {i} covers {a:.0f} m2 of the landing of {f["id"]}. Try: clear {i}' for i, a in fouled(city, f)]
    limits = {p['district']: g for _, p, g in m.read('districts/limits')}
    built = shapely.union_all([*limits.values(), *(g for _, p, g in m.read('trials') if p['kind'] == 'extent')])
    streets = Streets(city)
    for f in city.of('tram'):
        # Trials draw their own lines, so only the part inside a district is laid.
        n = streets.inside(f['g'].intersection(shapely.union_all(list(limits.values()))))
        if n > .5:
            faults.append(f'tram    {f["id"]} runs {n:.0f} m through buildings. Try: tram {f["id"]}')
    for f in city.of('tram'):
        for i, (n, a) in enumerate(limits.items()):
            for k, b in list(limits.items())[i+1:]:
                both = f['g'].intersection(a).intersection(b).length
                if both > 1:
                    faults.append(f'tram    {f["id"]} runs {both:.0f} m on the limit of {n} and {k}, so both draw it. Try: move {f["id"]}')
    names = list(limits)
    for i, a in enumerate(names):
        for b in names[i+1:]:
            n = limits[a].intersection(limits[b]).area
            if n > 1:
                faults.append(f'limit   {a} and {b} overlap by {n:.0f} m2')
    for part in polygons(built):
        for r in part.interiors:
            q = Polygon(r)
            if q.area > 5:
                c = q.representative_point()
                faults.append(f'limit   a hole of {q.area:.0f} m2 between districts at {c.x:.0f},{c.y:.0f}')
    for t in faults:
        print('!', t)
    print(f'{len(city.solids())} buildings and blocks, {len(city.of("bridge"))} bridges, {len(city.of("tram"))} tram lines, {len(faults)} faults')
    return bool(faults)


def pair(text):
    v = [float(q) for q in text.split(',')]
    if len(v) != 2:
        raise argparse.ArgumentTypeError('give east,north')
    return tuple(v)


def rebuild(names):
    if names:
        print('Building', *names, flush=True)
        return subprocess.run([sys.executable, str(m.ROOT/'scripts/build-milan-districts.py'), *names]).returncode
    return 0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='do', required=True)
    both = argparse.ArgumentParser(add_help=False)
    both.add_argument('--write', action='store_true')
    both.add_argument('--build', action='store_true')
    for name in ('show', 'clear'):
        sub.add_parser(name, parents=[both]).add_argument('ids', nargs='+')
    sub.add_parser('tram', parents=[both]).add_argument('ids', nargs='*')
    s = sub.add_parser('set', parents=[both])
    s.add_argument('id')
    s.add_argument('values', nargs='+')
    s = sub.add_parser('move', parents=[both])
    s.add_argument('id')
    s.add_argument('east', type=float)
    s.add_argument('north', type=float)
    s = sub.add_parser('bridge', parents=[both])
    s.add_argument('id')
    s.add_argument('--at', type=pair)
    s.add_argument('--along', type=pair)
    s.add_argument('--width', type=float)
    s = sub.add_parser('street', parents=[both])
    s.add_argument('width', type=float)
    s.add_argument('points', nargs='+', type=pair)
    sub.add_parser('check')
    sub.add_parser('undo', parents=[both])
    # "--at -2673,-54274" starts with a minus sign, which argparse would read as an option.
    argv = sys.argv[1:]
    for k in range(len(argv)-1, 0, -1):
        if argv[k-1] in ('--at', '--along'):
            argv[k-1:k+1] = [argv[k-1]+'='+argv[k]]
    # A leading space keeps "-2673,-54274" from being read as an option. float() ignores it.
    a = ap.parse_args([' '+v if re.match(r'-[\d.]+,', v) else v for v in argv])

    if a.do == 'undo':
        if not UNDO.exists():
            raise SystemExit('Nothing to undo')
        old = json.loads(UNDO.read_text())
        for n, text in old.items():
            (FOLDER/f'{n}.json').write_text(text)
        UNDO.unlink()
        print('Restored', *old)
        names = builder.NAMES if 'shared' in old else [n for n in builder.NAMES if n in old]
        if a.build:
            return rebuild(names)
        print('Rebuild:', *names)
        return 0
    city = City()
    if a.do == 'check':
        return check(city)
    before = {i: f['g'] for i, f in city.features.items()}
    if a.do == 'show':
        for i in a.ids:
            show(city, city.find(i))
        return 0
    if a.do == 'set':
        f, props = city.find(a.id), {}
        for v in a.values:
            k, eq, text = v.partition('=')
            if not eq or k in ('kind', 'district', 'targetYear'):
                raise SystemExit(f'{v}: give key=value. The kind, district and year stay fixed')
            try:
                props[k] = json.loads(text) if text else None
            except ValueError:
                props[k] = text
            print(f'  {f["id"]} {k}: {f["properties"].get(k)} -> {props[k]}')
        city.change(f, **props)
    elif a.do == 'move':
        f = city.find(a.id)
        city.change(f, shapely.set_precision(translate(f['g'], a.east, a.north), .01))
    elif a.do == 'bridge':
        bridge(city, city.find(a.id), a)
    elif a.do == 'clear':
        for i in a.ids:
            f = city.find(i)
            area = f['g'].area
            print(f'  {f["id"]}: '+(f'{area-f["g"].area:.1f} m2 cut away' if clear(city, f) else 'already clear'))
    elif a.do == 'street':
        if len(a.points) < 2:
            raise SystemExit('Give at least two points on the street')
        street(city, a.width, a.points)
    elif a.do == 'tram':
        tram(city, a.ids)
    if a.do in ('move', 'bridge'):
        show(city, f if a.do == 'move' else city.find(a.id))
    if not city.touched:
        return 0
    names = city.districts(before)
    if not a.write and not a.build:
        print('Nothing written. Add --write to keep this, or --build to keep and rebuild', *names)
        return 0
    city.write()
    print('Wrote', *(f'{n}.json' for n in city.touched))
    if a.build:
        return rebuild(names)
    print('Rebuild: python3 scripts/build-milan-districts.py', *names)
    return 0


if __name__ == '__main__':
    sys.exit(main())
