"""Draw Milan features, numbered, over crops of the registered map sheets.

.venv/bin/python scripts/milan-overlay.py AREA [options]

AREA is a district (brera), a work area (A08), any feature ID, or
east,north,width[,height] in metres.

  --sheets C10,S94,B99   side by side, in this order (default C10)
  --layers blocks,limits what to draw. blocks fabric courts streets water rail
                         crossings sites grounds, a district name, limits, canal
                         (the channel as built), cuts (districts/streets.json), or a
                         .json file. The first polygon layer is numbered.
  --align                measure each sheet's local offset from C10 and shift it to fit
  --scale 2              pixels per metre
  --margin 40            metres around the area
  --raw                  leave the contrast alone
  --out FILE             default scenery-previews/shots/overlay-AREA.jpg

Prints the number, ID and area of each block and marks those over 15,000 m2,
which usually hide a street.
"""
import argparse
import functools
import json
import math
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps
from shapely.geometry import box, shape

import milan_map as m

COLOURS = {'blocks': '#e0218a', 'fabric': '#e0218a', 'courts': '#ff8c00', 'streets': '#0067ff', 'water': '#00a5c8', 'rail': '#5a2ca0',
           'crossings': '#ff0000', 'sites': '#007a3d', 'grounds': '#3f9b0b', 'limits': '#ff2a00', 'canal': '#00a5c8', 'cuts': '#0067ff'}
BIG = 15000
SEARCH = 60
Image.MAX_IMAGE_PIXELS = None


@functools.lru_cache(1)
def sheet(name):
    with Image.open(m.LIBRARY/f'{m.SHEETS[name]}.jpg') as im:
        return im.convert('RGB')


def layer(name, zone):
    if name.endswith('.json'):
        fs = [(f['id'], f['properties'], shape(f['geometry'])) for f in json.loads(Path(name).read_text())['features']]
    elif name == 'canal':
        fs = [('canal', {}, builder().waterways(zone.buffer(700)))]  # basins must lie wholly inside
    else:
        fs = m.read({'limits': 'districts/limits', 'shared': 'districts/shared', 'cuts': 'districts/streets'}.get(name, name if name not in m.DISTRICTS else f'districts/{name}'))
    return [(i, p, g) for i, p, g in fs if g.intersects(zone)]


@functools.lru_cache(1)
def builder():
    import importlib.util
    spec = importlib.util.spec_from_file_location('districts', m.ROOT/'scripts/build-milan-districts.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def openness(im):
    """Streets and courts: pale paper against its surroundings, blurred past lettering and hatching.
    Every sheet leaves streets pale, while it may fill, tint or hatch the blocks."""
    v = Image.fromarray(np.asarray(im).min(2))
    return np.asarray(v.filter(ImageFilter.GaussianBlur(5)), float)-np.asarray(v.filter(ImageFilter.GaussianBlur(40)), float)


def offset(name, rect):
    """Where C10's streets lie on another sheet: (right, down) metres and the match quality.

    Quality is the best correlation and how far it stands above the best match
    more than 12 m away. Both must be clear before the shift is worth using.
    """
    x0, y0, x1, y1 = rect
    s = SEARCH
    a = openness(sheet('C10').crop(rect))
    b = openness(sheet(name).crop((x0-s, y0-s, x1+s, y1+s)))
    a = a-a.mean()
    shape_ = [int(2**math.ceil(math.log2(n))) for n in b.shape]
    F = np.fft.rfft2(b, shape_)
    dot = np.fft.irfft2(F*np.conj(np.fft.rfft2(a, shape_)), shape_)[:2*s+1, :2*s+1]
    # Local mean and energy of b under every position of a.
    total = lambda v: np.pad(v.cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    h, w = a.shape
    win = lambda t: t[h:h+2*s+1, w:w+2*s+1]-t[:2*s+1, w:w+2*s+1]-t[h:h+2*s+1, :2*s+1]+t[:2*s+1, :2*s+1]
    var = win(total(b*b))-win(total(b))**2/(h*w)
    r = dot/np.sqrt(np.maximum(var, 1e-6)*(a*a).sum())
    j, i = np.unravel_index(r.argmax(), r.shape)
    yy, xx = np.mgrid[:2*s+1, :2*s+1]
    rest = r[np.hypot(yy-j, xx-i) > 12].max()
    return i-s, j-s, r[j, i], r[j, i]-rest


def trusted(dx, dy, score, lead):
    return score > .18 and lead > .02 and max(abs(dx), abs(dy)) < SEARCH


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('area')
    ap.add_argument('--sheets', default='C10')
    ap.add_argument('--layers', default='blocks,limits')
    ap.add_argument('--align', action='store_true')
    ap.add_argument('--scale', type=float, default=2)
    ap.add_argument('--margin', type=float, default=40)
    ap.add_argument('--raw', action='store_true')
    ap.add_argument('--out')
    argv = sys.argv[1:]
    # A position starts with a minus sign, which argparse would read as an option.
    args = ap.parse_args([' '+a if re.match(r'-\d', a) else a for a in argv])
    args.area = args.area.strip()
    names = [s.upper() for s in args.sheets.split(',')]
    for s in names:
        if s not in m.SHEETS:
            raise SystemExit(f'{s}: choose sheets from {" ".join(m.SHEETS)}')

    zone = m.area(args.area)
    x0, n0, x1, n1 = zone.buffer(args.margin).bounds
    p = m.pixels([(x0, n0), (x0, n1), (x1, n0), (x1, n1)])
    rect = [math.floor(p[:, 0].min()), math.floor(p[:, 1].min()), math.ceil(p[:, 0].max()), math.ceil(p[:, 1].max())]
    rect = [max(0, rect[0]), max(0, rect[1]), min(m.SIZE[0], rect[2]), min(m.SIZE[1], rect[3])]
    w, h = rect[2]-rect[0], rect[3]-rect[1]
    if w <= 0 or h <= 0:
        raise SystemExit('The area lies off the map sheets')
    k = args.scale
    if w*h*k*k*len(names) > 40e6:
        raise SystemExit(f'{w*k:.0f} x {h*k:.0f} pixels a sheet is too large. Use a smaller --scale or area')
    frame = box(x0, n0, x1, n1)
    layers = [(name, layer(name, frame)) for name in args.layers.split(',') if name]

    # One numbering for every sheet: rows from the north, then west to east.
    numbered = next((fs for _, fs in layers if any(g.geom_type.endswith('Polygon') and p.get('kind') in ('block', 'fabric') for _, p, g in fs)), [])
    numbered = [f for f in numbered if f[1].get('kind') in ('block', 'fabric')]
    numbered.sort(key=lambda f: (-round(f[2].centroid.y/60), f[2].centroid.x))
    font = ImageFont.load_default(max(12, 7*k))

    panels = []
    for name in names:
        dx = dy = 0
        title = name
        if args.align and name != 'C10':
            # Work on up to 600 m around the middle. Offsets are local.
            cx, cy = (rect[0]+rect[2])//2, (rect[1]+rect[3])//2
            a, b = min(300, max(200, w//2)), min(300, max(200, h//2))
            cx = min(max(cx, a+SEARCH), m.SIZE[0]-a-SEARCH)
            cy = min(max(cy, b+SEARCH), m.SIZE[1]-b-SEARCH)
            dx, dy, score, lead = offset(name, (cx-a, cy-b, cx+a, cy+b))
            good = trusted(dx, dy, score, lead)
            print(f'{name}: {dx:+d} m east, {-dy:+d} m north of C10, match {score:.2f}, lead {lead:.2f}'
                  + ('' if good else '. Too weak to use, so it is not shifted'))
            if good:
                title += f' shifted {-dx:+d} E {dy:+d} N'
            else:
                dx = dy = 0
                title += ' not aligned'
        im = sheet(name).crop((rect[0]+dx, rect[1]+dy, rect[2]+dx, rect[3]+dy))
        if not args.raw:
            im = ImageOps.autocontrast(im, cutoff=(1, 5))
        im = im.resize((round(w*k), round(h*k)), Image.LANCZOS)
        d = ImageDraw.Draw(im)
        at = lambda g: [tuple(q) for q in (m.pixels(np.array(g.coords)[:, :2])-rect[:2])*k]
        for lname, fs in layers:
            colour = COLOURS.get(lname, '#e0218a')
            for _, prop, g in fs:
                for q in getattr(g, 'geoms', [g]):
                    if q.geom_type == 'Point':
                        x, y = at(q)[0]
                        d.ellipse((x-4, y-4, x+4, y+4), outline=colour, width=2)
                    elif q.geom_type == 'Polygon':
                        for r in (q.exterior, *q.interiors):
                            d.line(at(r), fill=colour, width=2)
                    elif q.geom_type == 'LineString':
                        d.line(at(q), fill=colour, width=2)
        for i, (_, _, g) in enumerate(numbered, 1):
            x, y = at(g.representative_point())[0]
            d.text((x, y), str(i), font=font, anchor='mm', fill='#b00020' if g.area > BIG else '#101010', stroke_width=3, stroke_fill='white')
        # Project coordinates along the edges, every 100 m.
        small = ImageFont.load_default(13)
        for e in range(math.ceil(x0/100)*100, int(x1)+1, 100):
            x = at(box(e, n1, e+1, n1+1).exterior)[0][0]
            d.line((x, 0, x, 8), fill='black', width=2)
            d.text((x, 10), str(e), font=small, anchor='mt', fill='black', stroke_width=2, stroke_fill='white')
        for n in range(math.ceil(n0/100)*100, int(n1)+1, 100):
            y = (m.pixels([(x0, n)])[0][1]-rect[1])*k
            d.line((0, y, 8, y), fill='black', width=2)
            d.text((11, y), str(n), font=small, anchor='lm', fill='black', stroke_width=2, stroke_fill='white')
        d.text((im.width-8, im.height-8), title, font=ImageFont.load_default(20), anchor='rs', fill='black', stroke_width=4, stroke_fill='white')
        panels.append(im)

    out = Image.new('RGB', (sum(p.width for p in panels)+6*(len(panels)-1), panels[0].height), 'white')
    x = 0
    for p in panels:
        out.paste(p, (x, 0))
        x += p.width+6
    file = Path(args.out or m.ROOT/f'scenery-previews/shots/overlay-{re.sub(r"[^A-Za-z0-9]+", "_", args.area).strip("_")}.jpg')
    file.parent.mkdir(parents=True, exist_ok=True)
    out.save(file, quality=90)
    for i, (fid, prop, g) in enumerate(numbered, 1):
        print(f'{i:4d}  {fid:<18} {g.area:8.0f} m2  {prop.get("name", "")}{"  << oversized" if g.area > BIG else ""}')
    print(file)


if __name__ == '__main__':
    main()
