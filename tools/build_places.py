"""Rebuild site/places.js: English towns, airports and postcode districts.

python tools/build_places.py path/to/uk-address.json.gz
The file is data/uk-address.json.gz inside the npm package uk-address-lookup
(ONS Postcode Directory, Open Government Licence). Only England is kept.
"""
import gzip
import json
import re
import statistics
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))
from parse import SAY  # noqa: E402

d = json.load(gzip.open(sys.argv[1], "rt", encoding="utf-8"))
S, C = d["streets"], d["countries"]
eng = C.index("England")
pts = defaultdict(list)
for code, la, lo, st in d["postcodes"]:
    if la and st and S[st[0]][4] == eng:
        pts[code.split()[0]].append((la, lo))
out = {k: (statistics.median(p[0] for p in v), statistics.median(p[1] for p in v)) for k, v in pts.items() if len(v) >= 5 and re.fullmatch(r"[A-Z]{1,2}\d[A-Z\d]?", k)}
AIR = [("Stansted Airport", 51.889, .262), ("Manchester Airport", 53.365, -2.273), ("Birmingham Airport", 52.452, -1.743), ("East Midlands Airport", 52.829, -1.332), ("Luton Airport", 51.879, -.376),
       ("Leeds Bradford Airport", 53.867, -1.661), ("Newcastle Airport", 55.038, -1.711), ("Liverpool Airport", 53.337, -2.855), ("Bristol Airport", 51.383, -2.714)]
seen, towns = set(), []
KEEP = {"Hethersett", "Tynemouth", "Great Gonerby", "Borrowash", "Chelmsley Wood"}  # real places, only renamed in "near ..."
for n, la, lo, pop in json.loads((ROOT / "data" / "towns.json").read_text(encoding="utf-8")):
    n = n if n in KEEP else SAY.get(n, n)
    if n.lower() not in seen and n != "London":
        seen.add(n.lower())
        towns.append((n, la, lo))
f = lambda rows: ";".join(f"{n}|{la:.3f}|{lo:.3f}" for n, la, lo in rows)
js = "// Towns: GeoNames, CC BY 4.0. Postcode districts: ONS, contains OS data and Royal Mail data (c) Crown copyright 2026, OGL v3.0.\n"
js += "window.Places=" + json.dumps({"towns": f(towns), "air": f(AIR), "post": f((k, *v) for k, v in sorted(out.items()))}, ensure_ascii=False, separators=(",", ":")) + ";\n"
(ROOT / "site" / "places.js").write_text(js, encoding="utf-8")
print(len(towns), "towns", len(out), "districts", len(js), "bytes", out.get("LS1"), out.get("SW1A"), "CF10" in out)
