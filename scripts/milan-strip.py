"""Straighten a canal, street or railway on a registered sheet, to read its edges in metres.

  .venv/bin/python scripts/milan-strip.py LINE [--sheet C10] [--reach 40] [--from 0] [--to 500] [--out FILE]

LINE is a feature ID (canal-001, s-belt-1a) or "e,n e,n ...". The red line is the
course itself. Blue lines lie every 10 m: positive numbers to the left of the
direction of travel, negative to the right. The ruler below counts metres along
the line. Read the two banks at a few places and write the middle as
--offsets "0:13 270:7.5 900:8.5": the tool prints the corrected course.

A jump of several metres at one place is a join between two scans, not a bend.
"""
import argparse
import re
import sys

import numpy as np
from PIL import Image, ImageDraw
from shapely.geometry import LineString

import milan_map as m

ALONG, ACROSS, WIDE = 2, 5, 1600


def course(text):
    if ',' in text:
        return LineString([tuple(float(v) for v in q.split(',')) for q in text.split()])
    g = m.area(text)
    if g.geom_type != 'LineString':
        raise SystemExit(f'{text} is not a line')
    return g


def frame(line, s, span=1):
    """Point and unit normal to the left at each distance."""
    at = lambda v: np.array([line.interpolate(min(max(q, 0), line.length)).coords[0] for q in v])
    p, t = at(s), at(s+span)-at(s-span)
    t /= np.linalg.norm(t, axis=1)[:, None]
    return p, np.c_[-t[:, 1], t[:, 0]]


def sample(im, x, y):
    x, y = np.clip(x, 0, im.shape[1]-1.001), np.clip(y, 0, im.shape[0]-1.001)
    i, j = y.astype(int), x.astype(int)
    u, v = y-i, x-j
    return (im[i, j]*(1-v)+im[i, j+1]*v)*(1-u)+(im[i+1, j]*(1-v)+im[i+1, j+1]*v)*u


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('line')
    ap.add_argument('--sheet', default='C10', choices=m.SHEETS)
    ap.add_argument('--reach', type=int, default=40)
    ap.add_argument('--from', dest='start', type=float, default=0)
    ap.add_argument('--to', dest='end', type=float)
    ap.add_argument('--offsets', help='distance:metres pairs, prints the corrected course')
    ap.add_argument('--out')
    a = ap.parse_args([' '+v if re.match(r'-\d', v) else v for v in sys.argv[1:]])
    line = course(a.line.strip())
    if a.offsets:
        s, d = np.array([[float(v) for v in q.split(':')] for q in a.offsets.split()]).T
        every = np.unique(np.r_[s, np.arange(s[0], s[-1], 60)])
        p, n = frame(line, every, 15)
        print([[round(float(v), 1) for v in q] for q in p+n*np.interp(every, s, d)[:, None]])
        return
    Image.MAX_IMAGE_PIXELS = None
    im = np.asarray(Image.open(m.LIBRARY/f'{m.SHEETS[a.sheet]}.jpg').convert('L')).astype(float)
    s = np.arange(a.start, min(a.end or line.length, line.length), 1/ALONG)
    d = np.arange(a.reach, -a.reach, -1/ACROSS)
    p, n = frame(line, s)
    px = m.pixels((p[None]+d[:, None, None]*n[None]).reshape(-1, 2))
    v = sample(im, px[:, 0]-.5, px[:, 1]-.5).reshape(len(d), len(s))
    low, high = np.percentile(v, 2), np.percentile(v, 98)
    v = (np.clip((v-low)/max(high-low, 1), 0, 1)**.6*255).astype('u1')
    rows = [v[:, k:k+WIDE] for k in range(0, len(s), WIDE)]
    tall = len(d)+16
    out = Image.new('RGB', (WIDE+40, tall*len(rows)), 'white')
    draw = ImageDraw.Draw(out)
    for r, part in enumerate(rows):
        out.paste(Image.fromarray(part), (40, r*tall))
        for off in range(-a.reach, a.reach+1, 10):
            y = r*tall+(a.reach-off)*ACROSS
            draw.line([(30, y), (40+part.shape[1], y)], fill=(255, 0, 0) if off == 0 else (90, 160, 255))
            draw.text((2, max(0, y-6)), str(off), fill='black')
        for q in range(0, part.shape[1], 50*ALONG):
            draw.text((42+q, r*tall+len(d)+2), f'{a.start+(r*WIDE+q)/ALONG:.0f}', fill='black')
    file = a.out or m.ROOT/f'scenery-previews/shots/strip-{re.sub("[^a-z0-9-]+", "_", a.line.strip().lower())[:40]}-{a.sheet}.png'
    out.save(file)
    print(file)


if __name__ == '__main__':
    main()
