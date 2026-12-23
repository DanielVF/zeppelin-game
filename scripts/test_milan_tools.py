"""python3 scripts/test_milan_tools.py. Cutter and checker rules on small made-up plans."""
import importlib.util

import shapely
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

import milan_map as m


def tool(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), m.ROOT/f'scripts/{name}.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


streets, lint = tool('milan-streets'), tool('milan-lint')
block, zone = [('B', {}, box(0, 0, 100, 60))], box(-50, -50, 150, 150)
road = lambda i, *p, width=8, **k: (i, dict(width=width, **k), LineString(p))
cut = lambda *roads, water=Polygon(): streets.cut(block, roads, zone, water)

pieces, problems = cut(road('through', (50, -5), (50, 65)))
assert not problems and [(p[1], round(p[3].area)) for p in pieces] == [('a', 46*60), ('b', 46*60)]
assert cut(road('through', (50, -5), (50, 65)))[0][0][3].equals(pieces[0][3]), 'cuts repeat exactly'
pieces, problems = cut(road('short', (50, -5), (50, 40)))
assert len(pieces) == 1 and 'short stops inside B' in problems[0]
assert not cut(road('court', (50, -5), (50, 40), deadEnd=True))[1]
# Two streets that meet in the middle are both complete.
pieces, problems = cut(road('a', (50, -5), (50, 30)), road('b', (-5, 30), (105, 30)))
assert len(pieces) == 3 and not problems
assert cut(road('away', (-40, -40), (-20, -40)))[1] == ['away cuts no block here']
assert all(not p[3].intersects(box(0, 0, 100, 9.9)) for p in cut(water=box(0, 0, 100, 10))[0])

for name, (x, n) in {'Duomo': (-2053.59, -53446.02), 'Arena': (-3020.74, -52145.17)}.items():
    want = {'Duomo': (3500, 3448), 'Arena': (2522, 2150)}[name]
    assert abs(m.pixels([(x, n)])[0]-want).max() < .05, name

f = lambda i, g, kind='block', **p: dict(id=i, g=g, properties=dict(kind=kind, **p))
canal = box(0, 0, 100, 10)
got = [(q[0]['id'], q[2]) for q in lint.quay([f('on', box(0, 10.2, 9, 20)), f('near', box(0, 11, 9, 20)), f('clear', box(0, 13, 9, 20))], canal)]
assert got == [('on', False), ('near', True)]
over = [dict(id='p', g=LineString([(50, -2), (50, 12)]), properties=dict(width=8))]
got = [q[0]['id'] for q in lint.bridge([f('blocks', box(40, 13, 60, 30)), f('beside', box(55, 12, 70, 30)), f('beyond', box(40, 18.5, 60, 30))], over)]
assert got == ['blocks']
got = [q[0]['id'] for q in lint.limit([f('cut', box(5, 0, 25, 10)), f('back', box(5, 5, 25, 10)), f('in', box(5, 0, 25, 10), infill=True)], box(0, 0, 90, 90), None)]
assert got == ['cut']
a = f('a', box(0, 0, 20, 10))
slot = lambda *o: [(q[0]['id'], q[2]) for q in lint.gap([a, *o], [])]
assert slot(f('b', box(0, 11, 20, 20))) == [('a', False)]
assert slot(f('b', box(0, 11, 20, 20), 'landmark')) == [('a', True)]
assert not slot(f('b', box(0, 10, 20, 20))) and not slot(f('b', box(0, 13, 20, 20))) and not slot(f('b', box(21, 11, 40, 20)))

# Roofs: one plane per wall, true ridges, and no block deeper than its houses.
trials = tool('build-milan-trials')


def height(faces, x, n):
    return [round(rise(x, n), 2) for g, rise in faces if g.buffer(1e-6).contains(Point(x, n))]


def covers(mass):
    faces, _ = trials.slopes(mass)
    joined = unary_union([g for g, _ in faces])
    assert mass.symmetric_difference(joined).area < .2 and abs(sum(g.area for g, _ in faces)-joined.area) < .2
    for g, rise in faces:
        for x, n in g.exterior.coords:
            at = height(faces, x, n)
            assert max(at)-min(at) < .02, (x, n, at)
    return faces


# A 10 m deep house rises to 2.1 m on its ridge, with a hip at each end.
faces = covers(box(0, 0, 30, 10))
assert len(faces) == 4 and set(height(faces, 15, 5)) == {2.1} and height(faces, 15, 2) == [.84] and height(faces, 1, 5) == [.42]
# An L has one valley and one long hip. Both wings share a level ridge.
faces = covers(Polygon([(0, 0), (30, 0), (30, 10), (10, 10), (10, 30), (0, 30)]))
assert len(faces) == 6 and set(height(faces, 20, 5)) == set(height(faces, 5, 20)) == {2.1}
# Round a court the hips stay straight: the ridge corner is as high as the ridge.
faces = covers(box(0, 0, 40, 40).difference(box(10, 10, 30, 30)))
assert len(faces) == 8 and set(height(faces, 5, 5)) == set(height(faces, 20, 5)) == {2.1}
for odd in (Polygon([(0, 0), (40, 3), (38, 25), (20, 14), (6, 28)]), Point(0, 0).buffer(12, quad_segs=5).difference(box(-3, -2, 4, 3))):
    covers(shapely.set_precision(odd, .1))

for name, plan in dict(deep=box(0, 0, 90, 70), thin=box(0, 0, 60, 11), small=box(0, 0, 9, 9), court=box(0, 0, 60, 60).difference(box(20, 20, 40, 40))).items():
    parts, whole = trials.houses(plan, 14, trials.seeded(name))
    assert shapely.maximum_inscribed_circle(whole).length <= trials.DEEPEST+.3, name
    assert whole.difference(unary_union(parts).buffer(.06)).area < 1 and plan.buffer(.01).covers(whole), name
    # Street fronts stay complete, and a shallow house keeps its plan.
    assert whole.exterior.equals(plan.exterior) or whole.exterior.symmetric_difference(plan.exterior).length < .1, name
    if name in ('thin', 'small'):
        assert whole.area == plan.area, name
again = trials.houses(box(0, 0, 90, 70), 14, trials.seeded('deep'))
assert again[1].equals(trials.houses(box(0, 0, 90, 70), 14, trials.seeded('deep'))[1])
# milan-tweak.py works on the real city here, but never writes to it.
tweak = tool('milan-tweak')
canal = box(-6, -100, 6, 100)
deck = tweak.span(canal, (1, 0), (11, 0), 8)
assert deck.equals(LineString([(-7.2, 0), (7.2, 0)])), 'ends are on dry land'
skew = tweak.span(canal, (0, 0), (10, 10), 8)
assert skew.buffer(4, cap_style='flat').boundary.intersection(canal).length > 0
assert all(LineString([c, c]).distance(canal) > 1 for c in skew.coords)
city = tweak.City()
files = {n: (tweak.FOLDER/f'{n}.json').read_text() for n in city.lines}
assert all('\n'.join(city.lines[n]) == t for n, t in files.items())
b = next(f for f in city.of('block') if f['g'].geom_type == 'Polygon' and not f['g'].interiors and f['g'].area > 2000)
name, area = city.at[b['id']][0], b['g'].area
x0, n0, x1, n1 = b['g'].bounds
c = b['g'].centroid
tweak.street(city, 4, [(c.x, n0-1), (c.x, n1+1)])
rows = tweak.json.loads('\n'.join(city.lines[name]))['features']
parts = [f for f in rows if f['id'] == b['id'] or f['id'].startswith(b['id']+'-')]
assert len(parts) >= 2 and len({f['id'] for f in rows}) == len(rows)
assert area*.8 < sum(tweak.shape(f['geometry']).area for f in parts) < area
assert all((tweak.FOLDER/f'{n}.json').read_text() == t for n, t in files.items()), 'nothing is written without --write'
print('ok')

# The warp in milan-colour.py gives a plain shift back, also between its points.
import numpy as np
colour = tool('milan-colour')
spots = np.array([(x, y) for x in range(5) for y in range(4)], float)/10
bend = colour.spline(spots, np.stack([12+30*spots[:, 0], -8+0*spots[:, 0]], 1), .004)
assert np.abs(bend(np.array([[.15, .25]]))-[16.5, -8]).max() < .01, 'warp bends a straight shift'
