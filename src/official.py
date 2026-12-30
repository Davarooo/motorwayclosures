"""Read the 7-day closure report (a spreadsheet) from the National Highways website.

python src/official.py  ->  out/official.json
The data feed leaves some planned closures out; this report has them, with the
signed diversions. Contents are under the Open Government Licence v3.0.
"""
import io
import json
import re
import sys
import urllib.parse
import urllib.request
import zipfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
from xml.etree import ElementTree as ET
from zoneinfo import ZoneInfo

OUT = Path(__file__).resolve().parent.parent / "out"
PAGE = "https://nationalhighways.co.uk/roads-and-travel/live-travel-updates/road-closure-report/"
UK = ZoneInfo("Europe/London")
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; motorway-closures; +https://github.com/Davarooo/motorwayclosures)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def sheets(data):
    z = zipfile.ZipFile(io.BytesIO(data))
    text = lambda el: "".join(t.text or "" for t in el.iter(NS + "t"))
    shared = [text(si) for si in ET.fromstring(z.read("xl/sharedStrings.xml")).iter(NS + "si")] if "xl/sharedStrings.xml" in z.namelist() else []
    for name in sorted(n for n in z.namelist() if re.fullmatch(r"xl/worksheets/sheet\d+\.xml", n)):
        rows = []
        for row in ET.fromstring(z.read(name)).iter(NS + "row"):
            cells = {}
            for c in row.iter(NS + "c"):
                v = c.find(NS + "v")
                val = text(c) if c.get("t") == "inlineStr" else "" if v is None else shared[int(v.text)] if c.get("t") == "s" else v.text
                cells[re.match(r"[A-Z]+", c.get("r", "A")).group()] = val or ""
            rows.append(cells)
        yield rows


def when(serial):
    t = datetime(1899, 12, 30) + timedelta(minutes=round(float(serial) * 1440))
    return t.replace(tzinfo=UK).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")


def read(data):
    out, days = {}, []
    for rows in sheets(data):
        head = next(iter(rows[0].values()), "") if rows else ""
        if not head.startswith("Daily closure report"):
            continue
        days.append(head.split(": ")[-1])
        for r in rows[2:]:
            if r.get("C") and re.match(r"\d", r.get("D", "")) and re.match(r"\d", r.get("E", "")):
                row = {"road": r.get("A", "").strip(), "dir": r.get("B", "").strip(), "text": re.sub(r"\s+", " ", r["C"]).strip(), "s": when(r["D"]), "e": when(r["E"]), "more": r.get("F", "").strip()}
                out[(row["text"], row["s"])] = row
    if not days or not out:
        raise SystemExit("The official report has changed shape: nothing could be read.")
    return list(out.values()), days


def main():
    html = get(PAGE).decode("utf-8", "replace")
    m = re.search(r'["\']([^"\']*7-day-closure-report[^"\']*\.xlsx)', html) or re.search(r'["\']([^"\']*\.xlsx)', html)
    if not m:
        raise SystemExit("No spreadsheet link on the official page.")
    upd = re.search(r"Last updated\s*-\s*(\d\d\.\d\d\.\d{4} \d\d:\d\d)", re.sub(r"<[^>]+>", " ", html))
    rows, days = read(get(urllib.parse.urljoin(PAGE, m.group(1))))
    OUT.mkdir(exist_ok=True)
    (OUT / "official.json").write_text(json.dumps({"updated": upd.group(1) if upd else "", "read": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), "days": days, "rows": rows}, ensure_ascii=False, indent=0), encoding="utf-8")
    print("official report:", len(rows), "closures,", days[0], "to", days[-1], "| updated", upd.group(1) if upd else "?")


if __name__ == "__main__":
    main()
