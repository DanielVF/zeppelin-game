"""Cut traced blocks along shared street centrelines.

  python3 scripts/milan-streets.py report [AREA...]
      Blocks over 15,000 m2, with the atlas streets that cross them. Some hide
      streets, others are true gardens or works. Look before cutting.
  python3 scripts/milan-streets.py add ID "e,n e,n ..." --width 8 --name "Via X" --sources C10,S94
      Store or replace one centreline in data/milan/districts/streets.json.
  python3 scripts/milan-streets.py cut AREA --prefix a8 --district magenta --out FILE
      Write the cut blocks as district features. Prints ! for every fault.

AREA is a work area (A08), a district (brera), a feature ID or east,north,width[,height].
Options for cut:
  --base blocks          atlas layers or feature files to cut, first one wins
                         where they overlap, for example blocks,fabric
  --streets FILE         other centrelines
  --setback 2.2          metres kept clear beside the canal
  --height 16 --lot 14   values for new blocks

A centreline is the middle of the street, width the clear distance between the
fronts. One file serves the whole city, so districts that share a street use the
same line. The atlas and base files are never changed, so a cut can be repeated
after any correction. Check the result with milan-overlay.py --layers FILE,cuts.
"""
import argparse
import importlib.util
import json
import re
import sys
from pathlib import Path

import shapely
from shapely.geometry import LineString, Point, mapping, shape
from shapely.ops import unary_union

import milan_map as m

STREETS = m.DATA/'districts/streets.json'
BIG, SMALL = 15000, 60
MARK = 'milan-streets.py'


def polygons(g):
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']


def load(path):
    if not path.exists():
        return []
    return [(f['id'], f['properties'], shape(f['geometry'])) for f in json.loads(path.read_text())['features']]


def save(path, features, **extra):
    path.parent.mkdir(parents=True, exist_ok=True)
    body = ',\n'.join(json.dumps(f, ensure_ascii=False) for f in features)
    head = json.dumps(dict(type='FeatureCollection', coordinateSystem='project east,north metres', **extra), ensure_ascii=False)
    path.write_text(head[:-1]+', "features": [\n'+body+'\n]}\n')


def report(areas):
    axes = m.read('streets')
    for name in areas or [i for i, _, _ in m.read('areas')]:
        zone = m.area(name)
        for layer in ('blocks', 'fabric'):
            for i, p, g in sorted(m.pick(layer, zone), key=lambda f: -f[2].area):
                if g.area > BIG:
                    c = g.representative_point()
                    over = [f'{k} {q["name"]}' for k, q, line in axes if line.intersection(g).length > 20]
                    print(f'{name}  {i:<16} {g.area:8.0f} m2 at {c.x:.0f},{c.y:.0f}  crossed by: {"; ".join(over) or "no atlas street"}')


def add(a):
    points = [tuple(float(v) for v in q.split(',')) for q in a.points.split()]
    if len(points) < 2 or any(len(q) != 2 for q in points):
        raise SystemExit('Give at least two points as "east,north east,north"')
    if not 1.5 <= a.width <= 80:
        raise SystemExit('Width must be 1.5–80 m')
    sources = [s for s in a.sources.split(',') if s]
    if not sources:
        raise SystemExit('Name the sheets the line was read from with --sources')
    line = LineString(points)
    limit = next(g for i, _, g in m.read('extent') if i == 'milan-v1')
    if not limit.covers(line):
        raise SystemExit('The line leaves the city limit')
    path = Path(a.streets)
    fs = json.loads(path.read_text())['features'] if path.exists() else []
    old = [f for f in fs if f['id'] == a.id]
    new = dict(type='Feature', id=a.id, properties=dict(kind='street', name=a.name, width=a.width, sources=sources, targetYear=1898,
               status='existing', confidence=a.confidence, **({'deadEnd': True} if a.dead_end else {})), geometry=mapping(line))
    save(path, sorted([f for f in fs if f['id'] != a.id]+[new], key=lambda f: f['id']))
    print(f'{"Replaced" if old else "Added"} {a.id}: {line.length:.0f} m long, {a.width:g} m wide')


def canal(zone):
    spec = importlib.util.spec_from_file_location('districts', m.ROOT/'scripts/build-milan-districts.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.waterways(zone)


def cut(base, streets, zone, water):
    """Return (pieces, problems). A piece is (base id, letter or '', properties, polygon)."""
    pieces, problems = [], []
    roads = [(i, p, g, g.buffer(p['width']/2, cap_style='flat', join_style='mitre', mitre_limit=2)) for i, p, g in streets
             if g.distance(zone) < p['width']/2]
    used = set()
    for i, p, g in base:
        g = shapely.make_valid(g).intersection(zone)
        if g.area < SMALL:
            continue
        mine = [r for r in roads if r[3].intersection(g).area > 1]
        for sid, q, line, road in mine:
            used.add(sid)
            # A line that ends inside leaves the block in one piece round its tip.
            others = unary_union([r[3] for r in mine if r[0] != sid]).buffer(.5)
            for end in (line.coords[0], line.coords[-1]):
                e = Point(end)
                depth = g.boundary.distance(e)
                if g.contains(e) and depth > .5 and not others.contains(e) and not q.get('deadEnd'):
                    problems.append(f'{sid} stops inside {i}, {depth:.1f} m from its edge at {e.x:.1f},{e.y:.1f}. '
                                    'Extend it, or mark it --dead-end')
        rest = g.difference(unary_union([r[3] for r in mine]+[water]))
        # Clean cuts to the centimetre, without the threads left along nearly parallel edges.
        rest = shapely.set_precision(rest.buffer(-.4, join_style='mitre').buffer(.4, join_style='mitre').intersection(rest), .01)
        parts = polygons(rest)
        keep = [q for q in parts if q.area >= SMALL]
        lost = sum(q.area for q in parts)-sum(q.area for q in keep)
        if lost > 20:
            problems.append(f'{i}: dropped {lost:.0f} m2 of scraps under {SMALL} m2')
        if not keep:
            problems.append(f'{i}: nothing is left after cutting')
        keep.sort(key=lambda q: (q.centroid.x, q.centroid.y))
        for k, q in enumerate(keep):
            letter = '' if len(keep) == 1 else chr(97+k) if k < 26 else f'z{k}'
            pieces.append((i, letter, p, q))
    for sid, *_ in roads:
        if sid not in used:
            problems.append(f'{sid} cuts no block here')
    for i, letter, _, q in pieces:
        if q.area > BIG:
            c = q.representative_point()
            problems.append(f'{i}{letter and "-"+letter}: still {q.area:.0f} m2 at {c.x:.0f},{c.y:.0f}')
    return pieces, problems


def ours(path):
    try:
        return json.loads(path.read_text()).get('generatedBy') == MARK
    except (ValueError, AttributeError):
        return False


def run(a):
    out = Path(a.out)
    if out.exists() and not ours(out):
        raise SystemExit(f'{out} was not written by this tool, so it is left alone. Choose another --out')
    zone, base = m.area(a.area), []
    for name in a.base.split(','):
        fs = load(Path(name)) if name.endswith('.json') else m.read(name)
        fs = [f for f in fs if f[2].geom_type.endswith('Polygon') and f[1].get('kind') in ('block', 'fabric')
              and zone.contains(f[2].representative_point())]
        taken = unary_union([g for _, _, g in base])
        # A later layer only fills the places the earlier ones leave empty.
        base += [f for f in fs if f[2].intersection(taken).area < .2*f[2].area]
    if not base:
        raise SystemExit(f'No blocks in {a.area}')
    # Neighbouring traces of different layers may still overlap at an edge.
    clear, clean = None, []
    for i, p, g in base:
        clean.append((i, p, g if clear is None else g.difference(clear)))
        clear = g if clear is None else clear.union(g)
    water = canal(zone).buffer(a.setback)
    pieces, problems = cut(clean, load(Path(a.streets)), zone, water)
    features = []
    for i, letter, p, g in pieces:
        features.append(dict(type='Feature', id=f'{a.prefix}-{re.sub("^[A-Z0-9]+-", "", i)}{letter and "-"+letter}', properties=dict(
            district=a.district, kind='block', name='', sources=p['sources'], targetYear=1898, status=p['status'],
            confidence='low', height=a.height, style='house', lot=a.lot, base=i), geometry=mapping(g)))
    ids = [f['id'] for f in features]
    assert len(set(ids)) == len(ids), 'two pieces share an ID'
    save(out, features, name=f'{a.district} · draft blocks', generatedBy=MARK)
    print(f'{len(clean)} traced blocks became {len(features)} in {out}')
    for p in problems:
        print('!', p)
    return bool(problems)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='do', required=True)
    r = sub.add_parser('report')
    r.add_argument('areas', nargs='*')
    n = sub.add_parser('add')
    n.add_argument('id')
    n.add_argument('points')
    n.add_argument('--width', type=float, required=True)
    n.add_argument('--name', default='')
    n.add_argument('--sources', default='')
    n.add_argument('--confidence', default='medium', choices=('low', 'medium', 'high'))
    n.add_argument('--dead-end', action='store_true')
    n.add_argument('--streets', default=str(STREETS))
    c = sub.add_parser('cut')
    c.add_argument('area')
    c.add_argument('--prefix', required=True)
    c.add_argument('--district', required=True)
    c.add_argument('--out', required=True)
    c.add_argument('--base', default='blocks')
    c.add_argument('--streets', default=str(STREETS))
    c.add_argument('--setback', type=float, default=2.2)
    c.add_argument('--height', type=float, default=16)
    c.add_argument('--lot', type=float, default=14)
    # Positions start with a minus sign, which argparse would read as an option.
    a = ap.parse_args([' '+v if re.match(r'-\d', v) else v for v in sys.argv[1:]])
    if a.do == 'report':
        report([v.strip() for v in a.areas])
    elif a.do == 'add':
        add(a)
    else:
        a.area = a.area.strip()
        sys.exit(run(a))


if __name__ == '__main__':
    main()
