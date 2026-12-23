"""Rebuild data/milan/ground.json, the street level under the whole city.

python3 scripts/build-milan-ground.py WORK

The game's regional elevation includes roofs, so the raw ground in Milan rises
up to 16 m above the streets. This smooths the bare-earth DTM5 that
build-rivers.py --fetch leaves in WORK. Needs numpy, scipy, shapely, Pillow.
"""
import json
import sys
from base64 import b64encode
from pathlib import Path

import numpy as np
import shapely
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, median_filter
from shapely.geometry import shape

root = Path(__file__).resolve().parents[1]
limit = shape(next(f for f in json.loads((root/'data/milan/extent.json').read_text())['features']
                   if f['id'] == 'milan-v1')['geometry'])
# One 20 km download holds the city, 10 m cells from E -20000, N -65100.
tile = np.asarray(Image.open(Path(sys.argv[1])/'dtm/c_1_0.tif'))[::-1]
row = tile.shape[0]/2-.5+(np.arange(2000)+.5-1000)*77540/111150
first = np.clip(np.floor(row).astype(int), 0, tile.shape[0]-2)
t = np.clip(row-first, 0, 1)[:, None]
dtm = tile[first]*(1-t)+tile[first+1]*t
# Drop cuttings, mounds and embankments up to about 100 m across, then smooth
# so that 50 m terrain triangles stay within a centimetre or two of the grid.
smooth = gaussian_filter(median_filter(dtm[700:1650, 1400:2050], 21), 9)
step, blend, full = 50, 220, 60
west, south, east, north = (int(np.floor(v/step))*step for v in limit.buffer(full+blend+step).bounds)
x, n = np.meshgrid(np.arange(west, east+step, step), np.arange(south, north+step, step))
height = map_coordinates(smooth, [(n+65100)/10-.5-700, (x+20000)/10-.5-1400], order=1)
away = np.maximum(0, shapely.distance(limit, shapely.points(x, n))-full)/blend
w = np.clip(1-away, 0, 1)
w = w*w*(3-2*w)
out = dict(source='Regione Lombardia DTM 5X5, CC BY 4.0. Median and Gaussian filtered street level, centimetres above sea level.',
           west=west, south=south, step=step, cols=x.shape[1], rows=x.shape[0],
           heights=b64encode(np.round(height*100).astype('<i2').tobytes()).decode(),
           weights=b64encode(np.round(w*255).astype('u1').tobytes()).decode())
(root/'data/milan/ground.json').write_text(json.dumps(out)+'\n')
print(x.shape, round(height[w == 1].min(), 1), round(height[w == 1].max(), 1))
