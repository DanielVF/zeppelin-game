"""Warp the coloured S04 sheet onto C10 and sort its tints into outlines.

.venv/bin/python scripts/milan-colour.py AREA --out FILE [--picture FILE] [--grid 100]

AREA is a district, work area, feature ID or east,north,width[,height] in metres.
Measures S04's local offset from C10 every GRID metres, drops the poor matches,
fits a smooth warp and prints how well it holds. Then every tint becomes a layer
of outlines in project metres:
  built (brown)   yard (tan)   field (green)   street (white)   water (blue)
Lettering, tram lines and black outlines take the tint around them.
S04 dates from 1904. Check each outline against S94 and B99 before using it for 1898.
--picture saves the warped sheet, with C10 beside it.
"""
import argparse
import importlib.util
import json
import multiprocessing
import os
import re
import resource
import sys
import time

os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np
import shapely
from PIL import Image
from shapely.geometry import mapping

import milan_map as m

START = time.time()
REACH, HALF = 70, 130
# Mean colours read from the sheet. Lines and letters are left out of the vote.
TINTS = {'built': (199, 168, 147), 'yard': (238, 217, 170), 'field': (199, 222, 196), 'street': (246, 240, 234), 'water': (98, 138, 186)}
Image.MAX_IMAGE_PIXELS = None


def overlay():
    spec = importlib.util.spec_from_file_location('overlay', m.ROOT/'scripts/milan-overlay.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def stage(name):
    print(f'  {name}: {time.time()-START:.0f} s, peak {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024:.0f} MB', file=sys.stderr, flush=True)


def match(job):
    """Offset of S04 at one place, as (x, y, right, down, score, lead)."""
    x, y = job
    n, s, w = 512, REACH, 2*HALF
    i, j = x-ORIGIN[0], y-ORIGIN[1]
    a, b = A[j-HALF:j+HALF, i-HALF:i+HALF], B[j-HALF-s:j+HALF+s, i-HALF-s:i+HALF+s]
    if a.shape != (w, w) or b.shape != (w+2*s, w+2*s) or a.std() < 1 or b.std() < 1:
        return None
    a = a-a.mean()
    dot = np.fft.irfft2(np.fft.rfft2(b, (n, n))*np.conj(np.fft.rfft2(a, (n, n))), (n, n))[:2*s+1, :2*s+1]
    total = lambda v: np.pad(v.astype(float).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    win = lambda t: t[w:w+2*s+1, w:w+2*s+1]-t[:2*s+1, w:w+2*s+1]-t[w:w+2*s+1, :2*s+1]+t[:2*s+1, :2*s+1]
    var = win(total(b*b))-win(total(b))**2/w/w
    r = dot/np.sqrt(np.maximum(var, 1e-6)*(a*a).sum())
    j, i = np.unravel_index(r.argmax(), r.shape)
    yy, xx = np.mgrid[:2*s+1, :2*s+1]
    return x, y, i-s, j-s, r[j, i], r[j, i]-r[np.hypot(yy-j, xx-i) > 12].max()


def spline(p, v, smooth):
    """Smoothed thin-plate spline through values at points, in kilometres."""
    def kernel(a, b):
        d = ((a[:, None]-b[None])**2).sum(2)
        return d*np.log(d+1e-12)/2
    n = len(p)
    top = np.hstack([kernel(p, p)+smooth*np.eye(n), np.ones((n, 1)), p])
    low = np.hstack([np.vstack([np.ones(n), p.T]), np.zeros((3, 3))])
    c = np.linalg.solve(np.vstack([top, low]), np.vstack([v, np.zeros((3, 2))]))
    return lambda q: kernel(q, p)@c[:n]+np.hstack([np.ones((len(q), 1)), q])@c[n:]


def main():
    global A, B, ORIGIN
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('area')
    ap.add_argument('--out', required=True)
    ap.add_argument('--picture')
    ap.add_argument('--grid', type=int, default=100)
    args = ap.parse_args([' '+a if re.match(r'-\d', a) else a for a in sys.argv[1:]])
    zone = m.area(args.area.strip())
    x0, n0, x1, n1 = zone.buffer(30).bounds
    p = m.pixels([(x0, n0), (x0, n1), (x1, n0), (x1, n1)])
    u0, v0 = np.maximum(p.min(0).astype(int), 0)
    u1, v1 = np.minimum(np.ceil(p.max(0)).astype(int), m.SIZE)

    # Openness of both sheets around the area only.
    ov, edge = overlay(), HALF+REACH+130
    crop = max(0, u0-edge), max(0, v0-edge), min(m.SIZE[0], u1+edge), min(m.SIZE[1], v1+edge)
    ORIGIN = crop[:2]
    sheets = {k: Image.open(m.LIBRARY/f'{m.SHEETS[k]}.jpg').convert('RGB').crop(crop) for k in ('C10', 'S04')}
    A, B = (ov.openness(sheets[k]).astype('f4') for k in ('C10', 'S04'))
    stage('sheets')
    jobs = [(int(x), int(y)) for x in range(u0, u1+1, args.grid) for y in range(v0, v1+1, args.grid)]
    with multiprocessing.get_context('fork').Pool() as pool:
        found = np.array([r for r in pool.map(match, jobs, chunksize=4) if r])
    good = found[(found[:, 4] > .27) & (found[:, 5] > .035) & (np.abs(found[:, 2:4]).max(1) < REACH-2)]
    # Drop matches that disagree with their neighbours, then with the fit.
    keep = []
    for r in good:
        near = good[(np.hypot(*(good[:, :2]-r[:2]).T) < args.grid*2.6)]
        keep.append(len(near) > 3 and np.hypot(*(np.median(near[:, 2:4], 0)-r[2:4])) < 9)
    good = good[np.array(keep)]
    for _ in range(4):
        fit = spline(good[:, :2]/1000, good[:, 2:4], .004)
        off = np.hypot(*(fit(good[:, :2]/1000)-good[:, 2:4]).T)
        if off.max() < 6:
            break
        good = good[off < 6]
    print(f'{len(good)} of {len(found)} matches kept, residual {np.sqrt((off**2).mean()):.1f} m RMS, {off.max():.1f} m at most', flush=True)

    stage('warp fitted')
    # Warp by a coarse grid of offsets, bilinear between nodes.
    w, h, step = u1-u0, v1-v0, 20
    gx, gy = np.arange(0, w+step, step), np.arange(0, h+step, step)
    nodes = fit(np.stack(np.meshgrid(u0+gx, v0+gy), 2).reshape(-1, 2)/1000).reshape(len(gy), len(gx), 2)
    fx, fy = np.arange(w)/step, np.arange(h)/step
    ix, iy = fx.astype(int), fy.astype(int)
    tx, ty = (fx-ix)[None, :, None], (fy-iy)[:, None, None]
    at = lambda a, b: nodes[iy+a][:, ix+b]
    d = (at(0, 0)*(1-tx)+at(0, 1)*tx)*(1-ty)+(at(1, 0)*(1-tx)+at(1, 1)*tx)*ty
    src = np.asarray(sheets['S04'])
    sx = np.clip((np.arange(w)[None]+u0-crop[0]+d[..., 0]).round().astype(int), 0, src.shape[1]-1)
    sy = np.clip((np.arange(h)[:, None]+v0-crop[1]+d[..., 1]).round().astype(int), 0, src.shape[0]-1)
    warped = src[sy, sx]
    if args.picture:
        both = Image.new('RGB', (2*w+6, h), 'white')
        both.paste(sheets['C10'].crop((u0-crop[0], v0-crop[1], u1-crop[0], v1-crop[1])), (0, 0))
        both.paste(Image.fromarray(warped), (w+6, 0))
        both.save(args.picture, quality=88)

    stage('warped')
    # Each pixel votes for its nearest tint. A 9 m window then decides.
    # One tint at a time in small types: the machine this runs on has little memory.
    A = B = sheets = src = None
    kind, near = np.zeros((h, w), 'u1'), np.full((h, w), 1e9, 'f4')
    for i, c in enumerate(TINTS.values()):
        dist = sum((warped[..., k].astype('f4')-c[k])**2 for k in range(3))
        kind[dist < near] = i
        near = np.minimum(near, dist)
    kind[near > 45**2] = 255
    del near, dist, warped
    def vote(mask, r):
        t = np.pad(mask, ((r+1, r), (r+1, r))).astype('i4').cumsum(0, dtype='i4').cumsum(1, dtype='i4')
        k = 2*r+1
        return (t[k:, k:]-t[:-k, k:]-t[k:, :-k]+t[:-k, :-k]).astype('f4')
    best, top = np.zeros((h, w), 'u1'), np.full((h, w), -1, 'f4')
    for i in range(len(TINTS)):
        v = vote(kind == i, 3)+.05*vote(kind == i, 7)
        best[v > top] = i
        top = np.maximum(top, v)
    del kind, top, v

    stage('sorted')
    # Outlines, through the inverse of the metre transform on a local grid.
    corner = np.array([[x0-50, n0-50], [x1+50, n0-50], [x0-50, n1+50], [x1+50, n1+50], [(x0+x1)/2, (n0+n1)/2], [x0, (n0+n1)/2], [x1, (n0+n1)/2], [(x0+x1)/2, n0], [(x0+x1)/2, n1]])
    q = m.pixels(corner)
    mid, c0 = q.mean(0), corner.mean(0)
    back = np.linalg.lstsq(m.terms(q, mid), corner-c0, rcond=None)[0]
    world = lambda a: m.terms(a, mid)@back+c0
    out = []
    for i, name in enumerate(TINTS):
        parts = []
        for y in range(0, h, 150):
            for x in range(0, w, 150):
                runs = np.diff(np.pad((best[y:y+150, x:x+150] == i).astype('i1'), ((0, 0), (1, 1))), axis=1)
                (ya, xa), (_, xb) = np.nonzero(runs == 1), np.nonzero(runs == -1)
                if len(ya):
                    parts.append(shapely.union_all(shapely.box(xa+x, ya+y, xb+x, ya+y+1)))
        g = shapely.union_all(parts)
        # Straighten the pixel steps first. Rounding each of them takes gigabytes.
        g = shapely.simplify(g, 1.1).buffer(0)
        g = g.buffer(-1.2, join_style='mitre').buffer(1.2, join_style='mitre', mitre_limit=2).simplify(1.3)
        g = shapely.transform(g, lambda a: world(a+(u0, v0))).buffer(0).intersection(zone)
        for part in shapely.get_parts(g):
            if part.geom_type == 'Polygon' and part.area > 40:
                out.append(dict(type='Feature', id=f'{name}-{len(out)}', properties=dict(kind=name, name=name),
                                geometry=mapping(shapely.set_precision(part, .1))))
        stage(name)
        print(f'{name:7s} {sum(1 for f in out if f["properties"]["kind"] == name):4d} outlines {g.area/1e4:7.1f} ha', flush=True)
    with open(args.out, 'w') as f:
        json.dump(dict(type='FeatureCollection', features=out), f)


if __name__ == '__main__':
    main()
