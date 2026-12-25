"""Rebuild src/stars.js, the night sky catalogue.

python3 scripts/build-stars.py WORK [--fetch]

WORK holds the downloads. --fetch fills in whatever is missing (about 34 MB).
Keeps every star to magnitude 4.5, plus the fainter ones that the figures of the
88 IAU constellations need.
"""
import csv
import json
import sys
from pathlib import Path
from urllib.request import urlretrieve

LIMIT = 4.5
SOURCES = {
    'hygdata_v41.csv': 'https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv',
    'modern_iau.json': 'https://raw.githubusercontent.com/Stellarium/stellarium/master/skycultures/modern_iau/index.json',
}
# HYG lists Xi Ursae Majoris, a foot of the Great Bear, without its Hipparcos number.
UNNUMBERED = {'98231': 55203}

root = Path(__file__).resolve().parents[1]
work = Path(sys.argv[1])
for name, url in SOURCES.items():
    if '--fetch' in sys.argv and not (work/name).exists():
        urlretrieve(url, work/name)

figures = {}
for constellation in json.loads((work/'modern_iau.json').read_text())['constellations']:
    code = constellation['id'].split()[-1]
    for line in constellation['lines']:
        for hip in line:
            if isinstance(hip, int):
                figures.setdefault(hip, set()).add(code)

stars = []
found = set()
with open(work/'hygdata_v41.csv', newline='') as f:
    for s in csv.DictReader(f):
        if s['proper'] == 'Sol':
            continue
        hip = int(s['hip'] or UNNUMBERED.get(s['hd'], 0))
        magnitude = float(s['mag'])
        if hip in figures:
            found.add(hip)
        elif magnitude > LIMIT:
            continue
        name = s['proper'] or s['bf'] or (f'HIP {hip}' if hip else s['gl'])
        star = [round(float(s['ra']), 5), round(float(s['dec']), 4), magnitude, float(s['ci'] or .3), name]
        if hip in figures:
            star.append(' '.join(sorted(figures[hip])))
        stars.append(star)

if missing := figures.keys() - found:
    sys.exit(f'Not in HYG: {sorted(missing)}')
stars.sort(key=lambda s: s[2])
rows = '\n'.join(f"  {json.dumps(s, ensure_ascii=False, separators=(',', ':'))}," for s in stars)
(root/'src/stars.js').write_text(f'''\
// HYG v4.1, David Nash / Astronexus, https://github.com/astronexus/HYG-Database
// Constellation figures from Stellarium's modern_iau sky culture, https://github.com/Stellarium/stellarium
// Selected and rounded under CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/
// Built by scripts/build-stars.py
// J2000 RA (hours), declination (degrees), V magnitude, B−V, identifier, constellation figures it belongs to
export default [
{rows}
]
''')
print(len(stars), 'stars,', len(set().union(*figures.values())), 'constellations')
