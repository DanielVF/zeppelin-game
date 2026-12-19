"""Run with the extracted DTM5_RL.img and .ige together (numpy, scipy, pyproj, rasterio)."""
from base64 import b64encode
from pathlib import Path
import sys
import numpy as np
from pyproj import Transformer
import rasterio
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter, median_filter

# Project directly from the game's metric grid to UTM 32N. Include a filter halo.
with rasterio.open(sys.argv[1]) as src:
    n, x = np.mgrid[-4130:-3499:5, -5140:-4509:5]
    e, y = Transformer.from_crs(4326, src.crs, always_xy=True).transform(
        9.218 + x/77540, 45.945 + n/111150)
    col, row = ~src.transform * (e, y)
    i, j = int(col.min())-2, int(row.min())-2
    tile = src.read(1, window=rasterio.windows.Window(i,j,140,140), masked=True)
    assert not np.ma.getmaskarray(tile).any()
    raw = map_coordinates(tile, [row-j-.5, col-i-.5], order=1)
    assert 180 < raw.min() < 210 and 300 < raw.max() < 1000

# Look for abrupt, isolated departures from the surrounding slope before encoding.
median = median_filter(raw, size=5)
diff = raw-median
print('5x5 median residual (m), min/median/99th/max:', np.percentile(diff,[0,50,99,100]))
print('Samples over 3 m above the local median:', (diff>3).sum())
peaks = (raw==maximum_filter(raw,5)) & (raw>201) & (diff>1)
for i,j in np.argwhere(peaks[3:-3,3:-3])+3:
    print('Inspect local high at east/north', x[i,j], n[i,j], 'relative metres')
    print(np.round(raw[i-2:i+3,j-2:j+3]-198,1))
clean = gaussian_filter(np.clip(raw,median-3,median+3), .65)
h = np.rint((clean[3:-3,3:-3]-198)*4).astype(int)
# A planar hillside predicts exactly. Unary magnitude and optional sign keep small errors cheap.
bits = []
for r,c in np.ndindex(h.shape):
    pred = (h[r-1,c] if r else 0) + (h[r,c-1] if c else 0) - (h[r-1,c-1] if r and c else 0)
    delta = h[r,c]-pred
    bits.extend([0]*int(abs(delta)))
    bits.append(1)
    if delta:
        bits.append(int(delta<0))
payload = b64encode(np.packbits(bits)).decode()
print(h.shape, h.min(), h.max(), len(payload), 'base64 bytes')
out = Path(__file__).resolve().parents[1]/'src/nesso-data.js'
out.write_text(f"// Regione Lombardia, DTM5 (2015), CC BY 4.0. See public/elevation-credits.txt.\nexport default '{payload}'\n")
