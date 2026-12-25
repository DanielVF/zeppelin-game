"""Build src/landuse-data.js from the 1954 land use survey of Lombardy.

    .venv/bin/python scripts/build-landuse.py WORK [--fetch] [--preview FILE.png]

--fetch downloads about 21,000 polygons (20 MB) into WORK/gai.json. See data/plain.md for the
source and for how the 1954 classes stand in for 1900.
"""
import argparse,json,time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request,urlopen
from PIL import Image,ImageDraw

root=Path(__file__).resolve().parent.parent
service='https://www.cartografia.servizirl.it/arcgis1/rest/services/territorio/dusafgai/MapServer/2/query?'
region=json.loads((root/'src/region.json').read_text())
# 200 m cells, each decided by the 16 samples inside it.
cell,fine=200,50
top=-31000
cols,rows=(region['east']-region['west'])//cell,(top-region['south'])//cell+1

def fetch(target):
    area=dict(geometry='8.695,45.352,9.74,45.68',geometryType='esriGeometryEnvelope',inSR=4326,
        spatialRel='esriSpatialRelIntersects',where='1=1',f='json')
    def get(query):
        for attempt in range(4):
            try:
                reply=json.load(urlopen(Request(service+urlencode(query),headers={'User-Agent':'map-data-script/1.0'}),timeout=60))
                if 'error' in reply:raise RuntimeError(reply['error'])
                return reply
            except Exception:
                if attempt==3:raise
                time.sleep(2)
    count=get({**area,'returnCountOnly':'true'})['count']
    def page(offset):
        reply=get({**area,'outFields':'CODICE,DESCRIZIONE','outSR':4326,'orderByFields':'IDENTIFICATIVO_POLIGONO',
            'resultOffset':offset,'resultRecordCount':1000,'geometryPrecision':5,'maxAllowableOffset':.0003})
        return [(f['attributes']['CODICE'],f['attributes']['DESCRIZIONE'],f['geometry']['rings']) for f in reply['features'] if f.get('geometry')]
    with ThreadPoolExecutor(3) as pool:shapes=[s for part in pool.map(page,range(0,count,1000)) for s in part]
    if len(shapes)!=count:raise SystemExit(f'{len(shapes)} of {count} polygons arrived')
    target.write_text(json.dumps(shapes))

# a arable, t arable with tree rows, m meadow, w water meadow, r rice, f wood, h heath and scrub,
# g gravel and water. Everything built since is '?' and takes the use of the land around it.
def use(code,points):
    # Malpensa was the Gallarate heath before it was an airfield.
    if code=='124' and points[0][0]<8.86:return 'h'
    for start,letter in [('2112','t'),('2313','w'),('231','m'),('213','r'),('2241','f'),('2','a'),
            ('31','f'),('322','h'),('324','h'),('32','h'),('331','g'),('4','g'),('5','g')]:
        if code.startswith(start):return letter
    return '?'
letters='?atmwrfhg'

def main():
    options=argparse.ArgumentParser()
    options.add_argument('work',type=Path)
    options.add_argument('--fetch',action='store_true')
    options.add_argument('--preview')
    o=options.parse_args()
    source=o.work/'gai.json'
    if o.fetch:fetch(source)
    w,h=cols*cell//fine,rows*cell//fine
    image=Image.new('L',(w,h),255)
    draw=ImageDraw.Draw(image)
    def ring(points):
        return [(((x-9.218)*77540-region['west'])/fine,((y-45.945)*111150-region['south'])/fine) for x,y in points]
    # Largest first, so that small fields survive inside the holes of big ones.
    shapes=[(use(code,rings[0]),[ring(r) for r in rings]) for code,_,rings in json.loads(source.read_text())]
    shapes.sort(key=lambda s:-(max(p[0] for p in s[1][0])-min(p[0] for p in s[1][0]))*(max(p[1] for p in s[1][0])-min(p[1] for p in s[1][0])))
    for letter,rings in shapes:
        if len(rings[0])>2:draw.polygon(rings[0],fill=letters.index(letter))
    px=image.load()
    grid=[]
    for j in range(rows):
        line=[]
        for i in range(cols):
            votes={}
            for a in range(4):
                for b in range(4):
                    v=px[i*4+a,j*4+b]
                    votes[v]=votes.get(v,0)+1
            line.append(max(votes,key=votes.get))
        grid.append(line)
    # West of the Ticino the survey stops. The Novarese there was rice and irrigated arable.
    # farms.js mixes other crops into the rice.
    line_of=lambda j:next((i for i,v in enumerate(grid[j]) if v!=255),0)
    for j in range(rows):
        edge=line_of(j)
        for i in range(edge):
            if grid[j][i]==255 and i<60:grid[j][i]=letters.index('r' if j<60 else 'a')
    # Take built-up and missing cells from the nearest farmed neighbour, a ring at a time.
    open_=lambda v:v in (0,255)
    wanted='atmwr'
    while any(open_(v) for line in grid for v in line):
        new=[line[:] for line in grid]
        for j in range(rows):
            for i in range(cols):
                if not open_(grid[j][i]):continue
                near=[grid[b][a] for a,b in ((i-1,j),(i+1,j),(i,j-1),(i,j+1)) if 0<=a<cols and 0<=b<rows]
                farmed=[v for v in near if not open_(v) and letters[v] in wanted]
                if farmed:new[j][i]=max(set(farmed),key=farmed.count)
        # Pockets shut in by woods or water take whatever is next to them.
        if new==grid:wanted=letters
        grid=new
    # Runs of a letter followed by its length in base 36, rows from south to north.
    flat=[letters[v] for line in grid for v in line]
    runs,start=[],0
    for k in range(1,len(flat)+1):
        if k==len(flat) or flat[k]!=flat[start]:
            n,text=k-start,''
            while n:n,d=divmod(n,36);text='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'[d]+text
            runs.append(flat[start]+text);start=k
    (root/'src/landuse-data.js').write_text('// Generated by scripts/build-landuse.py from the 1954 land use survey of Lombardy. See data/plain.md.\n'
        f"export default {{cell:{cell},cols:{cols},rows:{rows},runs:'{''.join(runs)}'}}\n")
    print({c:round(flat.count(c)/len(flat),3) for c in letters[1:]},len(runs),'runs')
    if o.preview:
        colour=dict(a=(214,190,110),t=(170,160,70),m=(110,180,80),w=(40,150,90),r=(120,170,210),f=(30,80,30),h=(170,110,140),g=(90,110,130))
        p=Image.new('RGB',(cols,rows));p.putdata([colour[c] for c in flat])
        p.transpose(Image.FLIP_TOP_BOTTOM).resize((cols*3,rows*3),0).save(o.preview)
main()
