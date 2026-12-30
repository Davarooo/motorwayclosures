"""Put the site together with fresh closures.

python src/build.py  ->  dist/   (reads out/closures.json and out/meta.json)
"""
import json
import re
import shutil
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
OUT, DIST = ROOT / "out", ROOT / "dist"
UK = ZoneInfo("Europe/London")


def local(iso):
    return datetime.strptime(iso, "%Y-%m-%dT%H:%MZ").replace(tzinfo=timezone.utc).astimezone(UK).replace(tzinfo=None)


def leads_to(c):
    """For a link road, the road (and direction) you would be joining."""
    m = re.search(r"\bto (.+)$", c["t"]) if c["k"] == "L" else None
    if not m:
        return []
    r = re.search(r"\b([AM]\d+(?:\(M\))?)", m.group(1))
    ds = [k for k, w in (("n", "north"), ("s", "south"), ("e", "east"), ("w", "west"), ("a", "anti"), ("c", r"(?<!anti)(?<!anti-)clock")) if re.search(w, m.group(1), re.I)]
    return [r.group(1), "".join(ds)] if r and r.group(1) != c["r"] else []


def rows(closures, base):
    mins = lambda iso: round((local(iso) - base).total_seconds() / 60)
    return [[c["r"], c["d"], c["k"], c["t"], c["near"], *c["p"], mins(c["s"]), mins(c["e"]), [v for p in c["ends"] for v in p], leads_to(c), c.get("off", 0)] for c in closures]


def data_js(closures, meta):
    base = local(meta["from"][:16] + "Z").replace(hour=0, minute=0)
    last = local(meta["to"][:16] + "Z")
    days = (last.replace(hour=0, minute=0) - base).days
    made = meta["fetched"] + "Z"
    return "window.Feed=" + json.dumps({"made": made, "base": base.strftime("%Y-%m-%d"), "days": days, "rows": rows(closures, base)}, ensure_ascii=False, separators=(",", ":")) + ";\n"


def build():
    closures = json.loads((OUT / "closures.json").read_text(encoding="utf-8"))
    meta = json.loads((OUT / "meta.json").read_text(encoding="utf-8"))
    if len(closures) < 100:
        raise SystemExit(f"Only {len(closures)} closures: that looks wrong, not building.")
    shutil.rmtree(DIST, ignore_errors=True)
    shutil.copytree(ROOT / "site", DIST)
    (DIST / "closures.js").write_text(data_js(closures, meta), encoding="utf-8")
    print("dist ready:", len(closures), "closures,", meta["fetched"])


if __name__ == "__main__":
    build()
