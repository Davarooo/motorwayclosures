"""Put the site together with fresh closures.

python src/build.py            ->  dist/ (the real site)
python src/build.py --preview  ->  dist/ (flat files with relative links)
"""
import json
import re
import shutil
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pages  # noqa: E402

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
    return [[c["r"], c["d"], c["k"], c["t"], c["near"], *(c["p"] or [None, None]), mins(c["s"]), mins(c["e"]), [v for p in c["ends"] or [] for v in p], leads_to(c), c.get("off", 0), c.get("dv", [])] for c in closures]


def full_until(report, base):
    """Last day (counted from base) that the official 7-day report covers."""
    y = datetime.strptime(report["read"][:10], "%Y-%m-%d")
    d = datetime.strptime(report["days"][-1].split(", ")[1] + f" {y.year}", "%d %B %Y")
    if d < y - timedelta(days=30):
        d = d.replace(year=y.year + 1)
    return (d - base).days


def data_js(closures, meta, report):
    base = local(meta["from"][:16] + "Z").replace(hour=0, minute=0)
    last = local(meta["to"][:16] + "Z")
    days = (last.replace(hour=0, minute=0) - base).days
    made = meta["fetched"] + "Z"
    return "window.Feed=" + json.dumps({"made": made, "base": base.strftime("%Y-%m-%d"), "days": days, "full": full_until(report, base), "rows": rows(closures, base)}, ensure_ascii=False, separators=(",", ":")) + ";\n"


def build(preview=False):
    closures = json.loads((OUT / "closures.json").read_text(encoding="utf-8"))
    meta = json.loads((OUT / "meta.json").read_text(encoding="utf-8"))
    report = json.loads((OUT / "official.json").read_text(encoding="utf-8"))
    now = local(meta["fetched"][:16] + "Z")
    if len(closures) < 100:
        raise SystemExit(f"Only {len(closures)} closures: that looks wrong, not building.")
    shutil.rmtree(DIST, ignore_errors=True)
    shutil.copytree(ROOT / "site", DIST)
    (DIST / "closures.js").write_text(data_js(closures, meta, report), encoding="utf-8")
    for c in closures:
        c["S"], c["E"] = local(c["s"]), local(c["e"])
    base = local(meta["from"][:16] + "Z").replace(hour=0, minute=0)
    site = pages.Site(closures, now, base + timedelta(days=full_until(report, base)), preview)
    for s, (index, text) in site.build().items():
        f = DIST / f"{s}.html" if preview else DIST / s / "index.html"
        f.parent.mkdir(exist_ok=True)
        f.write_text(text, encoding="utf-8")
    home = (DIST / "index.html").read_text(encoding="utf-8")
    head = "" if preview else f'''<link rel="canonical" href="{pages.SITE}/"><link rel="icon" href="/favicon.svg"><meta property="og:title" content="Is your route shut tonight?"><meta property="og:description" content="Check your journey against England’s planned motorway closures."><meta property="og:url" content="{pages.SITE}/"><meta property="og:image" content="{pages.SITE}/og.png">
<script type="application/ld+json">{{"@context":"https://schema.org","@type":"WebSite","name":"Motorway Closures","url":"{pages.SITE}/"}}</script>{pages.BEACON}'''
    home = re.sub(r"@(\w+)@", lambda m: site.url(m.group(1)), home.replace("<!--HEAD-->", head))
    (DIST / "index.html").write_text(home, encoding="utf-8")
    if not preview:
        stamp = f"{now:%Y-%m-%d}"
        urls = [("", stamp)] + [(s + "/", stamp if s in ("tonight", "roads") or pages.re.match(r"[am]\d", s) else "") for s, (ix, _) in site.pages.items() if ix]
        (DIST / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{pages.SITE}/{u}</loc>{f'<lastmod>{d}</lastmod>' if d else ''}</url>" for u, d in urls) + "</urlset>\n", encoding="utf-8")
        (DIST / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {pages.SITE}/sitemap.xml\n", encoding="utf-8")
        (DIST / "CNAME").write_text(pages.SITE.split("//")[1] + "\n", encoding="utf-8")
        (DIST / ".nojekyll").write_text("", encoding="utf-8")
        site.page("404", "Page not found | Motorway Closures", "Page not found", f'<h1>This road’s shut</h1><p class="lede">There’s no page here. Try <a href="/">checking your journey</a> or <a href="/roads/">picking a road</a>.</p>', index=False)
        (DIST / "404.html").write_text(site.pages["404"][1], encoding="utf-8")
    print("dist ready:", len(closures), "closures,", len(site.pages), "pages,", meta["fetched"])


if __name__ == "__main__":
    build("--preview" in sys.argv)
