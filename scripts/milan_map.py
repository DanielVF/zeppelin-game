"""Shared by the Milan tools: feature files, areas and the registered map sheets."""
import functools
import importlib.util
import json
from pathlib import Path

import numpy as np
from shapely import union_all
from shapely.geometry import box, shape

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT/'data/milan'
LIBRARY = ROOT.parent/'milan-library/maps/registered'
SHEETS = {'C10': '1910full', 'C84': '1884full', 'S94': 's94', 'S04': 's04', 'B95': 'b95', 'B99': 'b99'}
DISTRICTS = ('heart', 'castello', 'brera', 'ambrogio', 'senato', 'monforte', 'ospedale', 'magenta', 'genova', 'ticinese', 'romana', 'centrale', 'monumentale', 'pagano', 'lazzaretto')
SIZE = 6000, 6500


@functools.lru_cache(None)
def read(name):
    """Features of data/milan/<name>.json with their shapes, as (id, properties, geometry)."""
    return [(f['id'], f['properties'], shape(f['geometry'])) for f in json.loads((DATA/f'{name}.json').read_text())['features']]


@functools.lru_cache(None)
def transform():
    """A quadratic from project kilometres to registered pixels, through the 18 stored controls."""
    controls = {c['name']: c for r in json.loads((DATA/'registration.json').read_text()).values() for c in r['controls']}
    world = np.array([c['world'] for c in controls.values()])
    frame = np.array([c['frame'] for c in controls.values()])-(1500, 1000)
    origin = world.mean(0)
    fit = np.linalg.lstsq(terms(world, origin), frame, rcond=None)[0]
    assert np.abs(terms(world, origin)@fit-frame).max() < .05, 'the controls no longer fit'
    return origin, fit


def terms(p, origin):
    x, n = ((np.asarray(p, float).reshape(-1, 2)-origin)/1000).T
    return np.stack([np.ones(len(x)), x, n, x*x, x*n, n*n], 1)


def pixels(points):
    """East and north metres to pixels of any registered sheet, one pixel to the metre."""
    origin, fit = transform()
    return terms(points, origin)@fit


def area(text):
    """The outline meant by a district, a work area such as A08, a feature ID or east,north,width[,height]."""
    if text.lstrip('-')[:1].isdigit():
        v = [float(t) for t in text.split(',')]
        if len(v) not in (3, 4) or min(v[2:]) <= 0:
            raise SystemExit(f'{text}: give east,north,width[,height] in metres')
        w, h = v[2], v[-1]
        return box(v[0]-w/2, v[1]-h/2, v[0]+w/2, v[1]+h/2)
    for i, p, g in read('districts/limits'):
        if text == p['district']:
            return g
    names = ['areas', 'blocks', 'fabric', 'streets', 'water', 'crossings', 'sites', 'grounds', 'rail']
    names += [f'districts/{d}' for d in (*DISTRICTS, 'shared', 'streets') if (DATA/f'districts/{d}.json').exists()]
    for name in names:
        for i, p, g in read(name):
            if i == text:
                return g
    raise SystemExit(f'{text}: no such district, area or feature')


def pick(name, zone):
    """Features of a layer that belong to a zone, by a point inside each."""
    return [(i, p, g) for i, p, g in read(name) if zone.contains(g.representative_point())]


def polygons(g, min_area=0):
    """All Polygon parts of a geometry or collection."""
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > min_area]


@functools.lru_cache(None)
def load_script(name):
    """Load a sibling hyphenated script from scripts/<name>.py."""
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), ROOT/f'scripts/{name}.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod
