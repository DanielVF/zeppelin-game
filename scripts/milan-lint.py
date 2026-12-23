"""Check reviewed Milan districts by number, before anyone opens a picture.

python3 scripts/milan-lint.py [heart castello brera ambrogio senato monforte ospedale magenta genova ticinese romana centrale monumentale pagano lazzaretto] [--skip roofs] [--all]

Faults, marked !, set the exit code:
  quay     a wall within 0.55 m of the canal, on the coping of the quay
  bridge   a building across the landing of a bridge
  limit    a wall that runs along a district limit, where the limit cut it flat
  gap      a slot under 2.5 m between two buildings, too narrow for an alley
  roofs    over 5% of a block's roof flat, or over 5% off its pitch
Points to confirm on the map, marked ?, counted unless --all lists them:
  quay     a building 0.55-2 m from the canal, which leaves no quay to walk on
  gap      a slot beside a landmark, where the block was cleared for a model
  size     a block over 15,000 m2, which usually hides a street
The five worst roofs are listed unless --all is given.

Overlaps, buildings in the water and features outside the limit are reported by
build-milan-districts.py. A reviewed exception goes in the feature's properties:
"accept": {"quay": "Stands on the water in S94"}. Exit code 1 if anything shows.
"""
import argparse
import importlib.util
import json
import sys

import shapely
from shapely.geometry import LineString, Point
from shapely.ops import unary_union

import milan_map as m

CHECKS = ('quay', 'bridge', 'limit', 'gap', 'size', 'roofs')
COPING, QUAY, GAP, LANDING, BIG = .55, 2, 2.5, 6, 15000


def builder():
    spec = importlib.util.spec_from_file_location('districts', m.ROOT/'scripts/build-milan-districts.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def quay(solids, canal):
    for f in solids:
        d = f['g'].distance(canal)
        if d < QUAY:
            yield f, f'{d:.2f} m from the canal', d >= COPING


def bridge(solids, bridges):
    for b in bridges:
        c = b['g'].coords
        for a, z in ((c[1], c[0]), (c[-2], c[-1])):
            d = Point(a).distance(Point(z))
            end = z[0]+(z[0]-a[0])/d*LANDING, z[1]+(z[1]-a[1])/d*LANDING
            landing = LineString([z, end]).buffer(b['properties']['width']/2-.3, cap_style='flat')
            for f in solids:
                area = f['g'].intersection(landing).area
                if area > 1:
                    yield f, f'covers {area:.0f} m2 of the landing of {b["id"]} at {z[0]:.0f},{z[1]:.0f}', False


def limit(solids, extent, trial):
    """Walls within 0.4 m of the limit. Infill may meet the trial it completes."""
    border = extent.boundary
    band = border.buffer(.4, cap_style='flat')
    for f in solids:
        if f['properties'].get('infill') or f['g'].distance(border) > .4:
            continue
        run = f['g'].boundary.intersection(band)
        length = sum(q.length for q in getattr(run, 'geoms', [run]) if q.length > 3)
        if length > 4:
            p = run.representative_point()
            yield f, f'{length:.0f} m of wall lies on the district limit at {p.x:.0f},{p.y:.0f}', False


def gap(solids, others):
    everyone = solids+others
    tree = shapely.STRtree([f['g'] for f in everyone])
    for i, f in enumerate(solids):
        for j in tree.query(f['g'], 'dwithin', GAP):
            if j <= i:
                continue
            o = everyone[j]
            d = f['g'].distance(o['g'])
            # Touching houses share a wall. A corner alone does not make a slot.
            slot = f['g'].buffer(GAP/2, join_style='mitre').intersection(o['g'].buffer(GAP/2, join_style='mitre'))
            if d > .05 and slot.length/2 > 6:
                p = slot.representative_point()
                yield f, f'{d:.1f} m from {o["id"]} for about {slot.length/2:.0f} m at {p.x:.0f},{p.y:.0f}', 'landmark' in (f['properties']['kind'], o['properties']['kind'])


def size(blocks):
    for f in blocks:
        if f['g'].area > BIG:
            yield f, f'{f["g"].area:.0f} m2', True


def roofs(blocks, build):
    return build.roof_quality({f['id']: build.block(f) for f in blocks})


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('names', nargs='*')
    ap.add_argument('--all', action='store_true', help='list every point and every roof')
    ap.add_argument('--skip', default='', help='checks to leave out, separated by commas')
    a = ap.parse_args()
    skip = set(filter(None, a.skip.split(',')))
    build = builder()
    names = a.names or list(build.NAMES)
    if skip-set(CHECKS) or set(names)-set(build.NAMES):
        raise SystemExit(f'Checks: {" ".join(CHECKS)}. Districts: {" ".join(build.NAMES)}')
    every = {k: build.features(k) for k in (*build.NAMES, 'shared')}
    limits = {f['properties']['district']: f['g'] for f in build.features('limits')}
    trial = [dict(f, g=m.shape(f['geometry'])) for f in json.loads((m.DATA/'trials.json').read_text())['features']]
    edge = unary_union([f['g'] for f in trial if f['properties']['kind'] == 'extent'])
    solid = lambda fs: [f for f in fs if f['properties']['kind'] in build.SOLID and f['g'].geom_type == 'Polygon']
    bridges = [f for fs in every.values() for f in fs if f['properties']['kind'] == 'bridge']
    canal = build.waterways(unary_union([limits[n] for n in names]).buffer(50))
    shown = 0
    for at, name in enumerate(names):
        mine = solid(every[name])
        # Report a pair of districts once.
        others = [f for n in build.NAMES if n != name and n not in names[:at] for f in solid(every[n])]+solid(trial)
        blocks = [f for f in mine if f['properties']['kind'] == 'block']
        found = {
            'quay': lambda: quay(mine, canal), 'bridge': lambda: bridge(mine, bridges), 'limit': lambda: limit(mine, limits[name], edge),
            'gap': lambda: gap(mine, others), 'size': lambda: size(blocks)}
        accepted, lines, doubts = 0, [], []

        def note(check, f, text, doubt=False):
            nonlocal accepted
            if check in f['properties'].get('accept', {}):
                accepted += 1
            else:
                (doubts if doubt else lines).append(f'  {"?" if doubt else "!"} {check:<6} {f["id"]}: {text}')
        for check, run in found.items():
            if check not in skip:
                for f, text, doubt in run():
                    note(check, f, text, doubt)
        total = ''
        if 'roofs' not in skip:
            q = roofs(blocks, build)
            area = sum(v['area'] for v in q.values())
            total = ' · roofs {:.0%} flat, {:.0%} off pitch'.format(*(sum(v['area']*v[k] for v in q.values())/area for k in ('flat', 'off')))
            worst = sorted((f for f in blocks if f['id'] in q), key=lambda f: -q[f['id']]['flat']-q[f['id']]['off'])
            for f in worst:
                v = q[f['id']]
                if max(v['flat'], v['off']) > build.ROOF:
                    note('roofs', f, f'{v["flat"]:.0%} flat, {v["off"]:.0%} off pitch')
        print(f'{name} · {len(mine)} buildings and blocks · {len(lines)} faults · {len(doubts)} to confirm · {accepted} accepted{total}')
        if a.all:
            print('\n'.join(lines+doubts))
        else:
            bad = [t for t in lines if t.startswith('  ! roofs')]
            print('\n'.join([t for t in lines if t not in bad]+bad[:5]+([f'    and {len(bad)-5} more roofs'] if len(bad) > 5 else [])))
        shown += len(lines)
    sys.exit(bool(shown))


if __name__ == '__main__':
    main()
