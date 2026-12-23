"""Run with Python 3, Shapely 2 and Pillow. No network access needed."""
from pathlib import Path
import json
from shapely import union_all
from shapely.geometry import shape
from PIL import Image

root = Path(__file__).resolve().parent
library = root.parents[2] / "milan-library"
layers = {}
records = {}
for path in sorted(root.glob("*.json")):
    # Reviewed construction features have their own checks in test/milanTrials.test.js.
    if path.stem == "trials":
        continue
    obj = json.loads(path.read_text())
    if obj.get("type") != "FeatureCollection":
        continue
    layer = layers[path.stem] = []
    for f in obj["features"]:
        uid, p, g = f["id"], f["properties"], shape(f["geometry"])
        assert uid not in records and g.is_valid and not g.is_empty, uid
        assert p["sources"] and p["targetYear"] == 1898 and len(p["at"]) == 2, uid
        assert all(0 <= x <= size for x, size in zip(p["at"], (6000,6500))), uid
        layer.append(g)
        records[uid] = (p, g)

limit = records["milan-v1"][1]
assert limit.covers(layers["extent"][1])
assert abs(limit.area - 19684879.3501) < .01
for uid, (p, g) in records.items():
    assert limit.buffer(.04).covers(g), uid
    if p["kind"] == "gate":
        assert min(g.distance(r) for r in layers["streets"]) < .02, uid
    for link in ("block", "axis", "parent"):
        if p.get(link):
            assert p[link] in records, uid
    if p.get("block"):
        assert records[p["block"]][1].boundary.covers(g)
    for link in p.get("intersect", []):
        assert g.distance(records[link][1]) < .03, uid

for key in ("blocks", "courts", "fabric", "areas"):
    joined = union_all(layers[key])
    assert abs(joined.area - sum(g.area for g in layers[key])) < .01, key
    if key == "areas":
        assert joined.symmetric_difference(limit).area < .01

for k, row in json.loads((root/"registration.json").read_text()).items():
    with Image.open(library / row["registered"]) as im:
        assert im.size == (6000,6500)
        im.verify()
    tests = [a["errorM"] for a in row["controls"] if a["heldOut"]]
    rms = (sum(e*e for e in tests)/len(tests))**.5
    assert len(tests) >= 4 and abs(rms - row["checkRms"]) < .12
    print(f"{row['id']}   {len(tests)} check points   {rms:.1f} m RMS")
print(f"{len(records)} features checked · {len(layers['areas'])} areas · {limit.area/1e6:.4f} km²")
