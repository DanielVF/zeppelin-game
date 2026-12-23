"""Build streamed scenery tiles for the Milan districts.

python3 scripts/build-milan-districts.py [heart castello brera ambrogio senato monforte ospedale magenta genova ticinese romana centrale monumentale pagano lazzaretto]

Reads data/milan/districts/*.json. Writes data/milan/tiles/<district>_<i>_<j>.json,
one per 500 m cell. Uses the block and roof rules of build-milan-trials.py.
Neighbouring districts and the trials take part in every kerb, tram line and
canal, so a line that crosses a district limit continues exactly.
Prints problems. The exit code is 1 if any would show.
"""
import hashlib
import importlib.util
import json
import math
import multiprocessing
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import shapely
import shapely.affinity
from shapely.geometry import LineString, Point, Polygon, box, shape
from shapely.ops import linemerge, unary_union

HERE = Path(__file__).resolve().parent
DATA = HERE.parent/'data/milan'
CACHE = Path(tempfile.gettempdir())/'milan-blocks'
RULES = hashlib.sha1((HERE/'build-milan-trials.py').read_bytes()).hexdigest()


def module(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), HERE/f'{name}.py')
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


trials, rivers = module('build-milan-trials'), module('splice-milan-rivers')
divide = trials.lots
# A thin range can lose every lot to the minimum size. Keep it whole.
trials.lots = lambda mass, width, rng: divide(mass, width, rng) or [mass]
polygons, flat, seeded = trials.polygons, trials.flat, trials.seeded
NAMES, SIZE, GRID = ('heart', 'castello', 'brera', 'ambrogio', 'senato', 'monforte', 'ospedale', 'magenta', 'genova', 'ticinese', 'romana', 'centrale', 'monumentale', 'pagano', 'lazzaretto'), 500, 50
ROOF = .05
SOLID = ('block', 'landmark', 'station', 'works')


def features(name):
    fs = json.loads((DATA/f'districts/{name}.json').read_text())['features']
    return [dict(f, g=shape(f['geometry'])) for f in fs]


def lines(g):
    return [q for q in getattr(g, 'geoms', [g]) if q.geom_type in ('LineString', 'LinearRing') and q.length > .05]


def waterways(zone=box(-4950, -56050, -250, -50450)):
    """The channel exactly as the terrain cuts it."""
    _, (centre, banks) = rivers.load(HERE.parent/'src/rivers-data.js')
    parts = []
    for canal, p in centre:
        for a, b in zip(p, p[1:]):
            line = LineString([a[:2], b[:2]])
            if canal and zone.intersects(line):
                ends = [Point(q[:2]).buffer(q[3]/10, quad_segs=6) for q in (a, b)]
                parts.append(unary_union(ends).convex_hull)
    for _, p in banks:
        ring = Polygon([q[:2] for q in p])
        if zone.contains(ring):
            parts.append(ring)
    return unary_union(parts).simplify(.3)


def block(f):
    """Roof geometry is slow, so keep finished blocks until their outline or style changes."""
    p = f['properties']
    key = json.dumps([f['id'], f['geometry'], p['style'], p['height'], p['lot'], RULES])
    file = CACHE/(hashlib.sha1(key.encode()).hexdigest()+'.json')
    if file.exists():
        return json.loads(file.read_text())
    out = []
    if f['g'].is_valid and f['g'].area > 60:
        for part in polygons(shapely.set_precision(f['g'], .1)):
            if part.area > 60:
                trials.block(out, f, part)
    CACHE.mkdir(parents=True, exist_ok=True)
    # Replace in one step, in case two builds meet.
    part = file.with_suffix(f'.{os.getpid()}')
    part.write_text(json.dumps(out))
    part.replace(file)
    return out


def roof_quality(made):
    """Shares of flat and wrongly pitched roof, by block ID, on the triangles the game draws."""
    text = json.dumps({k: [dict(roof=b['roof']) for b in v] for k, v in made.items() if v})
    done = subprocess.run(['node', str(HERE/'milan-roofs.mjs')], input=text, capture_output=True, text=True)
    if done.returncode:
        raise SystemExit('Roof check failed:\n'+done.stderr)
    return json.loads(done.stdout)


def build(name, all_features, limits, trial, canal):
    feats, extent, problems = all_features[name], limits[name], []
    shared = [f for f in all_features['shared'] if f['g'].distance(extent) < 10]
    kind = lambda *k: [f for f in feats if f['properties']['kind'] in k]
    tiles = {}

    def tile(x, n):
        key = math.floor(x/SIZE), math.floor(n/SIZE)
        return tiles.setdefault(key, {})

    def put(x, n, key, value):
        tile(x, n).setdefault(key, []).append(value)

    standing = unary_union([f['g'] for f in all_features['trials'] if f['properties']['kind'] in SOLID
                            and f['g'].geom_type == 'Polygon'])

    # Check the reviewed outlines before spending time on roofs.
    solids = [f for f in kind(*SOLID) if f['g'].geom_type == 'Polygon']
    for f in feats:
        if not f['g'].is_valid:
            problems.append(f"{f['id']}: invalid outline")
        # Infill completes a block that a trial paved but never built.
        room = extent.union(trial) if f['properties'].get('infill') else extent
        out = f['g'].difference(room.buffer(.3))
        if f['properties'].get('infill') and f['g'].intersection(standing).area > 3:
            problems.append(f"{f['id']}: overlaps a trial building")
        if (out.area if f['g'].geom_type == 'Polygon' else out.length) > 1 or f['g'].geom_type == 'Point' and not out.is_empty:
            problems.append(f"{f['id']}: leaves the district by {out.area or out.length:.0f}")
        if f['properties']['kind'] in SOLID and f['g'].intersection(canal).area > 1:
            problems.append(f"{f['id']}: stands in the canal")
    # The ridge of a single hall follows its axis. Across the hall it makes a huge tent.
    for f in kind('works'):
        if f['properties'].get('single'):
            a, b, c, d = f['properties']['axis']
            u = math.atan2(d-b, c-a)
            x0, y0, x1, y1 = shapely.affinity.rotate(f['g'], -u, origin=(0, 0), use_radians=True).bounds
            if y1-y0 > 1.3*(x1-x0):
                problems.append(f"{f['id']}: the ridge runs across the hall, turn its axis along the long side")
    tree = shapely.STRtree([f['g'] for f in solids])
    for i, f in enumerate(solids):
        for j in tree.query(f['g'], 'intersects'):
            if j > i and f['g'].intersection(solids[j]['g']).area > 3:
                problems.append(f"{f['id']} overlaps {solids[j]['id']}")

    out = []
    # Fill the store on every core first. Finished blocks return at once.
    with multiprocessing.get_context('fork').Pool() as pool:
        pool.map(block, sorted(kind('block'), key=lambda f: -f['g'].area), chunksize=1)
    made_by = {}
    for f in kind('block'):
        made = made_by[f['id']] = block(f)
        for b in made:
            b['col'] = f['properties'].get('colour')
        out += made
    for k, q in roof_quality(made_by).items():
        if max(q['flat'], q['off']) > ROOF:
            problems.append(f"{k}: roof {q['flat']:.0%} flat, {q['off']:.0%} off pitch")
    for f in kind('station'):
        hall = shapely.set_precision(f['g'], .1)
        trials.building(out, f['id'], f['properties'].get('style', 'civic'), f['properties']['height'], hall,
                        trials.hipped(hall, hall, 6), hall, seeded(f['id']), tint=120)
    for f in kind('works'):
        f['_start'], f['_stacks'] = len(out), [s['g'] for s in kind('stack') if f['g'].contains(s['g'])]
        trials.works(out, f, f['g'])
    for b in out:
        b.pop('_g', None)
        if not b.get('col'):
            b.pop('col', None)
        put(b['walls'][0]['p'][0]/10, b['walls'][0]['p'][1]/10, 'buildings', b)

    # Paving, cut into the 50 m squares of the ground grid so that it follows
    # every gentle slope and each piece belongs to one tile.
    x0, n0, x1, n1 = (math.floor(v/GRID)*GRID for v in extent.bounds)
    squares = [box(x, n, x+GRID, n+GRID) for x in range(x0, x1+GRID, GRID) for n in range(n0, n1+GRID, GRID)]
    paved = extent.difference(canal)

    def surface(k, g, zone=paved, **extra):
        g = g.intersection(zone)
        if g.is_empty:
            return
        shapely.prepare(g)
        for s in squares:
            if not g.intersects(s):
                continue
            for p in polygons(shapely.set_precision(g.intersection(s), .1)):
                if p.area > .8:
                    c = s.centroid
                    put(c.x, c.y, 'surfaces', dict(k=k, r=[flat(r) for r in (p.exterior, *p.interiors)], **extra))

    everyone = [f for fs in all_features.values() for f in fs]
    near = extent.buffer(12)
    built = unary_union([f['g'] for f in everyone if f['properties']['kind'] in ('block', 'station', 'landmark')
                         and f['g'].geom_type == 'Polygon' and f['g'].intersects(near)])
    surface('street', paved)
    for f in kind('garden'):
        surface('gravel', f['g'])
    for f in kind('works'):
        surface('yard', f['g'])
    infill = unary_union([f['g'] for f in feats if f['properties'].get('infill') and f['g'].geom_type == 'Polygon'])
    if not infill.is_empty:
        surface('kerb', infill.buffer(2.6, join_style='mitre', mitre_limit=2).difference(unary_union([infill.buffer(-.5), standing])),
                trial)
    # Quays carry the same pale stone as the footways.
    surface('kerb', unary_union([built.buffer(2.6, join_style='mitre', mitre_limit=2).difference(built.buffer(-.5)),
                                 canal.buffer(2.2).difference(canal)]))
    for k in ('ballast', 'square', 'yard'):
        for f in kind(k):
            surface(k, f['g'])
    for f in kind('avenue'):
        surface('gravel', f['g'])
    for f in kind('platform'):
        surface('pale', f['g'])
    ponds = unary_union([f['g'] for f in kind('water')] or [Polygon()])
    for f in kind('lawn'):
        # Only a rim. A full sheet under the grass shows through where the ground twists.
        surface('edge', f['g'].buffer(.35).difference(f['g'].buffer(-.4)))
        surface('lawn', f['g'].difference(ponds))
    for f in kind('path'):
        surface('gravel', f['g'])
    for f in kind('water'):
        surface('bank', f['g'].buffer(1.1))
        surface('water', f['g'])
    surface('water', canal, extent, canal=1)

    # Quay walls, bridges and the retained edge where the paving ends.
    dm = lambda line: [round(v*10) for q in line.coords for v in q[:2]]

    def cut(key, g, **extra):
        """Split a line at tile borders. Both halves share the end point."""
        for i in range(math.floor(extent.bounds[0]/SIZE), math.floor(extent.bounds[2]/SIZE)+1):
            for j in range(math.floor(extent.bounds[1]/SIZE), math.floor(extent.bounds[3]/SIZE)+1):
                part = g.intersection(box(i*SIZE, j*SIZE, (i+1)*SIZE, (j+1)*SIZE))
                if part.geom_type == 'MultiLineString':
                    part = linemerge(part)
                for q in lines(part):
                    tiles.setdefault((i, j), {}).setdefault(key, []).append(dict(p=dm(shapely.segmentize(q, 25)), **extra))
    cut('quays', canal.boundary.intersection(extent))
    others = unary_union([g for k, g in limits.items() if k != name]+[trial]).buffer(.6)
    cut('skirts', extent.boundary.difference(others))
    for f in shared+feats:
        p, g = f['properties'], f['g']
        if p['kind'] in ('tram', 'track'):
            cut('lines', g.intersection(extent), k=p['kind'])
        elif p['kind'] == 'fence':
            put(*g.representative_point().coords[0], 'fences', dict(
                p=dm(g if g.geom_type == 'LineString' else g.exterior), h=p['height'], t=p.get('thick', .4),
                c=p.get('colour', '#cdb48c'), **({'rail': 1} if p.get('rail') else {})))
        elif p['kind'] == 'bridge' and name == min(limits, key=lambda k: limits[k].distance(g.centroid)):
            a, b = g.coords[0], g.coords[-1]
            for q in (a, b):
                if canal.contains(Point(q)):
                    problems.append(f"{f['id']}: abutment in the water")
            if not g.intersects(canal):
                problems.append(f"{f['id']}: crosses no water")
            put(*g.centroid.coords[0], 'bridges', dict(a=a, b=b, w=p['width'], rise=p.get('rise', .6)))
    for f in kind('model'):
        x, n = f['g'].coords[0]
        put(x, n, 'models', dict(f['properties'].get('props', {}), m=f['properties']['model'], e=x, n=n,
                                 a=f['properties'].get('angle', 0)))
    # A stack stands in its own model and smokes black. One wide plume per works takes
    # over at a distance. "idle": true leaves the smoke out.
    complexes = []
    for f in kind('stack'):
        p, (x, n) = f['properties'], f['g'].coords[0]
        put(x, n, 'models', dict(m='works/stack', e=x, n=n, h=p['height'], r=p['radius']))
        if p.get('idle'):
            continue
        put(x, n, 'smoke', dict(kind='works', e=x, n=n, up=p['height']+.6, strength=1 if p['height'] > 40 else .72, seed=round(-3*x-n)))
        group = next((c for c in complexes if any(math.dist(q[:2], (x, n)) < 160 for q in c)), None)
        if group is None:
            complexes.append(group := [])
        group.append((x, n, p['height']))
    for c in complexes:
        x, n, h = (sum(q[i] for q in c)/len(c) for i in range(3))
        put(x, n, 'smoke', dict(kind='complex', e=round(x, 1), n=round(n, 1), up=round(h, 1), strength=round(min(1, .5+.17*len(c)), 2), seed=round(-x-n)))
    for f in kind('lamps'):
        for x, n in (q.coords[0] for q in f['g'].geoms):
            put(x, n, 'lamps', [x, n])
    for f in kind('tramcar'):
        x, n = f['g'].coords[0]
        put(x, n, 'trams', [x, n, f['properties']['angle'], f['properties'].get('colour', '#c98a2f')])

    solid = unary_union([f['g'] for f in kind(*SOLID) if f['g'].geom_type == 'Polygon']+[ponds, canal.buffer(1)])
    for f in kind('avenue', 'lawn'):
        for t in planting(f, solid):
            put(t[0], t[1], 'trees', t)
    # One tree per point, for rows, courts and private gardens.
    for f in kind('trees'):
        rng = seeded(f['id'])
        for x, n in (q.coords[0] for q in f['g'].geoms):
            if solid.distance(Point(x, n)) < 1:
                problems.append(f"{f['id']}: tree at {x:.0f} {n:.0f} inside a building or water")
                continue
            r = f['properties'].get('radius', 3.4)*rng.uniform(.88, 1.12)
            put(x, n, 'trees', [round(x, 1), round(n, 1), round(r, 1), round(r*rng.uniform(3, 3.7), 1), 0,
                                1 if f['properties'].get('conifer') else 0])

    for old in (DATA/'tiles').glob(f'{name}_*.json'):
        old.unlink()
    size = 0
    for (i, j), t in sorted(tiles.items()):
        text = json.dumps(t, separators=(',', ':'))+'\n'
        size += len(text)
        (DATA/f'tiles/{name}_{i}_{j}.json').write_text(text)
    count = lambda k: sum(len(t.get(k, ())) for t in tiles.values())
    print(name, f'{extent.area/1e6:.2f} km2', len(kind('block')), 'blocks', *(f'{count(k)} {k}' for k in (
        'buildings', 'surfaces', 'trees', 'bridges', 'models', 'smoke')), f'{size/1e6:.1f} MB in {len(tiles)} tiles', sep=' · ')
    return problems


def planting(f, solid):
    """Avenue rows along the outline, or groves at a stated density."""
    p, g, rng, out = f['properties'], f['g'], seeded(f['id']+'trees'), []
    if p['kind'] == 'avenue':
        rows = p.get('rows', 2)
        box_ = list(g.minimum_rotated_rectangle.exterior.coords)
        # Rows follow the longest side of the outline.
        sides = sorted(zip(box_, box_[1:]), key=lambda e: -math.dist(*e))
        (u, v), wide = sides[0], math.dist(*sides[2])
        d = math.dist(u, v)
        dx, dy = (v[0]-u[0])/d, (v[1]-u[1])/d
        s = 1 if g.minimum_rotated_rectangle.buffer(.1).contains(Point((u[0]+v[0])/2-dy, (u[1]+v[1])/2+dx)) else -1
        for row in range(rows):
            w = wide/2 if rows == 1 else 1.5+(wide-3)*row/(rows-1)
            t = 3
            while t < d:
                x, n = u[0]+dx*t-dy*s*w, u[1]+dy*t+dx*s*w
                r = rng.uniform(3, 4)
                if g.buffer(.6).contains(Point(x, n)) and rng.random() > .05 and solid.distance(Point(x, n)) > r*.55:
                    out.append([round(x, 1), round(n, 1), round(r, 1), round(rng.uniform(10, 14), 1), 0, 0])
                t += p.get('spacing', 8)
        return out
    # density: expected share of the lawn under trees, 0 for open grass.
    density, edge = p.get('density', 0), p.get('edge', 0)
    if not density and not edge:
        return out
    x0, n0, x1, n1 = g.bounds
    for _ in range(int((x1-x0)*(n1-n0)/9)):
        x, n = rng.uniform(x0, x1), rng.uniform(n0, n1)
        q, r = Point(x, n), rng.uniform(*p.get('crown', (2.8, 4.8)))
        if not g.contains(q):
            continue
        rim = g.exterior.distance(q)
        if rim < r*.35 or rng.random() > (max(density, edge) if rim < 9 else density) or solid.distance(q) < r*.55:
            continue
        if any((x-t[0])**2+(n-t[1])**2 < (.8*(r+t[2]))**2 for t in out):
            continue
        out.append([round(x, 1), round(n, 1), round(r, 1), round(r*rng.uniform(2.8, 3.6), 1), 0, 1 if rng.random() < .1 else 0])
    return out


def main():
    names = sys.argv[1:] or NAMES
    every = {k: features(k) for k in (*NAMES, 'shared')}
    limits = {f['properties']['district']: f['g'] for f in features('limits')}
    trial = [dict(f, g=shape(f['geometry'])) for f in json.loads((DATA/'trials.json').read_text())['features']]
    every['trials'] = [f for f in trial if f['properties']['kind'] != 'extent']
    edge = unary_union([f['g'] for f in trial if f['properties']['kind'] == 'extent'])
    canal, bad = waterways(), 0
    for name in names:
        for p in build(name, every, limits, edge, canal):
            print('  !', p)
            bad = 1
    sys.exit(bad)


if __name__ == '__main__':
    main()
