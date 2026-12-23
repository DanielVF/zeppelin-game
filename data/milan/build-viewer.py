"""Rebuild the offline review copy from the editable layers, using Python 3."""
from pathlib import Path
import json
root = Path(__file__).resolve().parent
library = root.parents[2] / "milan-library"
layers = "registration extent bastions areas rail streets frontages water crossings sites grounds blocks fabric courts gaps".split()
data = {key: json.loads((root / (key + ".json")).read_text()) for key in layers}
ids = set()
for key in layers[1:]:
    for feature in data[key]["features"]:
        uid = feature["id"]
        assert uid not in ids, uid
        ids.add(uid)
        assert feature["properties"]["sources"], uid
for key in data["registration"].values():
    assert (library / key["registered"]).is_file(), key["registered"]
template = (root / "viewer.html.in").read_text()
(library / "atlas.html").write_text(template.replace("__ATLAS__", json.dumps(data, separators=(",", ":")).replace("</", "<\\/")))
print(f"{len(ids)} features in {library / 'atlas.html'}")
