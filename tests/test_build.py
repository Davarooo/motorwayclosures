"""The site is complete, honest about gaps, and has no dead links. Runs after src/parse.py."""
import re
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))
if not (ROOT / "out" / "closures.json").exists():
    pytest.skip("no data downloaded yet", allow_module_level=True)
import build  # noqa: E402
import pages  # noqa: E402

build.build()
FILES = sorted((ROOT / "dist").rglob("*.html"))


def test_every_link_goes_somewhere():
    dead = set()
    for f in FILES:
        for h in re.findall(r'(?:href|src)="(/[^"#?]*)', f.read_text(encoding="utf-8")):
            t = ROOT / "dist" / h.lstrip("/")
            if not (t.is_file() or (t / "index.html").is_file()) and h != "/og.png":
                dead.add((f.name, h))
    assert not dead


def test_each_page_has_its_own_title_and_description():
    t = [re.search(r"<title>(.*?)</title>", f.read_text(encoding="utf-8")).group(1) for f in FILES]
    assert len(set(t)) == len(t) and all(20 < len(x) < 75 for x in t if "found" not in x)


def test_no_placeholders_left():
    for f in FILES:
        s = f.read_text(encoding="utf-8")
        assert not re.search(r"@\w+@|<!--HEAD|\bNone\b|undefined|\{[a-z]+\}</", s.split("<script")[0]), f


def test_meets_only_known_roads():
    assert not {m for r in pages.ROADS.values() for m in r["meets"] if m not in pages.ROADS and m not in ("A550", "A44", "A1089", "A666", "A174", "M26", "A15")}


def test_pages_about_tonight_say_so_when_they_are_old():
    for s in ("tonight", "roads", "m25"):
        t = (ROOT / "dist" / s / "index.html").read_text(encoding="utf-8")
        assert 'id="late" hidden' in t and re.search(r"p>'\d{4}-\d\d-\d\d'", t)
    assert 'id="late"' not in (ROOT / "dist" / "about" / "index.html").read_text(encoding="utf-8")
