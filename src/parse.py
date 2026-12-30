"""Turn the National Highways feed into short, plain closure rows.

python src/parse.py  ->  out/closures.json

Kinds: C carriageway shut (blocks through traffic), L link road between two
motorways, S slip road, R part of a roundabout or one of two tunnels. Lane closures are ignored.
Anything we cannot read is reported and, past a small share, stops the build.
"""
import gzip
import json
import math
import re
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fetch  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
TOWNS = json.loads((ROOT / "data" / "towns.json").read_text(encoding="utf-8"))
SAY = {"Saint Neots": "St Neots", "Ellesmere Port Town": "Ellesmere Port", "Kingston upon Hull": "Hull", "Newark on Trent": "Newark",
       "Great Gonerby": "Grantham", "Hethersett": "Norwich", "Tynemouth": "North Shields", "Borrowash": "Derby", "Chelmsley Wood": "Solihull"}
ROAD = re.compile(r"\b([AB]\d{1,4}|M\d{1,3})\s?(\(M\)|M\b)?")
DIRS = [("b", r"both directions|clockwise and anti-?clockwise|east and west ?bound|north and south ?bound"),
        ("a", r"anti-?\s?clockwise"), ("c", r"clockwise"), ("n", r"north\s?bound"), ("s", r"south\s?bound"),
        ("e", r"east\s?bou?u?nd"), ("w", r"west\s?bound")]
WORD = {"n": "Northbound", "s": "Southbound", "e": "Eastbound", "w": "Westbound", "c": "Clockwise", "a": "Anticlockwise", "b": "Both directions", "": ""}
J = r"(?:jcts?|junctions?|j)\.?\s?(\d+[a-z]?)\b"
SKIP = re.compile(r"lay-?\s?by|traffic lights|service road|\blanes? \d|hard ?shoulder", re.I)


def road_name(m):
    return m.group(1) + ("(M)" if m.group(2) else "")


def direction(t):
    for d, rx in DIRS:
        if re.search(rx, t, re.I):
            return d
    return ""


def kind(t):
    slip = re.search(r"\bslips?\b", t, re.I)
    if re.search(r"roundabout partial|partial (roundabout )?closure|(east|west) tunnel", t, re.I):  # the other tunnel stays open
        return "R"
    if re.search(r"\blinks? road\b|\blink\b(?! road)", t, re.I) and not re.search(r"links road", t, re.I) and not slip:
        return "L"
    if slip and not re.search(r"between .*\bslip|carriageway and slip|carriageway closure (including|between)", t, re.I):
        return "S"
    if re.search(r"\bservices\b", t, re.I) and not re.search(r"carriageway", t, re.I):
        return "S"
    return "C"


def tidy(t, road):
    """'M25 clockwise Jct 23 to Jct 25 carriageway closure' -> 'Clockwise, junctions 23 to 25'."""
    d, k, s = direction(t), kind(t), t
    if k == "C":
        m = re.search(J + r"\s*(?:to|-)\s*(?:" + J + r"|(\d+[a-z]?)\b)", s, re.I)
        if m and not re.search(r"between .*slip", s, re.I) and not re.match(r"\s*\([AM]\d", s[m.end():]):  # "Jct 1 to Jct 24 (M1)" is two roads
            a, b = m.group(1).upper(), (m.group(2) or m.group(3)).upper()
            return f"{WORD[d]}, junctions {a} to {b}".lstrip(", ")
    s = re.sub(r"^\s*" + re.escape(road).replace(r"\(M\)", r"\s?\(?M\)?") + r"\b\)?[.,]?", "", s, count=1, flags=re.I)
    for _, rx in (DIRS if k != "L" else DIRS[:1]):
        s = re.sub(rx + r"[.,]?", " ", s, count=1, flags=re.I)
    s = re.sub(r"\(\w+( and \w+)?\)\s*$|no access over.*$|24/7|for structure works", " ", s, flags=re.I)
    s = re.sub(r"[-,\s]*\b(dedicated )?(partial )?(carriageway( and slip road)?|slip road)?\s*(closures?|closed)\b\.?", " " if k in "CR" else r" \3", s, flags=re.I)
    s = re.sub(J, lambda m: "junction " + m.group(1).upper(), s, flags=re.I)
    s = re.sub(r"\bRBT\b", "roundabout", re.sub(r"\bcarriageway\b", " ", s, flags=re.I) if k != "R" else s)
    if k == "S":
        s = re.sub(r"\bslips?( roads?)?\b", "slip road", s, flags=re.I)
    s = re.sub(r"\s+([,.])", r"\1", re.sub(r"\s+", " ", s)).strip(" ,.-")
    if k == "L":
        s = s[:1].lower() + s[1:] if re.match(r"(north|south|east|west|clock|anti)", s, re.I) else s
        s = re.sub(r"\b(North|South|East|West)(bound)\b|\b(Clock|Anti-?clock)(wise)\b", lambda m: m.group(0).lower(), s)
        return s[:1].upper() + s[1:]
    s = re.sub(r"\b(Entry|Exit|Slip|Slip Road|Between|And|Including)\b", lambda m: m.group(0).lower(), s)
    s = re.sub(r"^/ (A\d+) ", r"\1 junction, ", s)
    s = re.sub(r"\b(junction \w+)\. ", r"\1, ", s)
    return (f"{WORD[d]}, {s}" if d and s else WORD[d] or s[:1].upper() + s[1:]) or "Carriageway"


def lines(x):
    """(road name, direction, description, points) for every stretch in a record."""
    if isinstance(x, list):
        for v in x:
            yield from lines(v)
    elif isinstance(x, dict):
        if "locLinearLocation" in x:
            g = x["locLinearLocation"]
            nums = [float(n) for n in g["gmlLineString"]["locGmlLineString"]["posList"].split()]
            lin = ((x.get("locSingleRoadLinearLocation") or {}).get("linearWithinLinearElement") or [{}])[0]
            code = (lin.get("linearElement") or {}).get("locLinearElementByCode") or {}
            yield (code.get("roadName", ""), lin.get("directionOnLinearSection", ""),
                   (g.get("supplementaryPositionalDescription") or {}).get("locationDescription", ""), list(zip(nums[::2], nums[1::2])))
        else:
            for v in x.values():
                yield from lines(v)


def km(a, b):
    f = math.cos(math.radians(a[0]))
    return math.hypot(a[0] - b[0], (a[1] - b[1]) * f) * 111.2


def near(p):
    """The town people would know: a big one a little further off beats a village next door."""
    best = min(TOWNS, key=lambda t: km(p, (t[1], t[2])) + (0 if t[3] >= 60000 else 3 if t[3] >= 20000 else 6))
    return SAY.get(best[0], best[0]) if km(p, (best[1], best[2])) < 22 else ""


def middle(ls, road):
    own = [l for l in ls if l[0] == road] or ls
    main = [l for l in own if re.search(r"between|within", l[2])] or own
    pts = [p for l in main for p in l[3]]
    c = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
    return min(pts, key=lambda p: km(p, c)), pts


def ends(pts):
    far = max(pts, key=lambda p: km(p, pts[0]))
    return [far, max(pts, key=lambda p: km(p, far))]


def parse(pages):
    out, bad, missed = {}, [], []
    total = skipped = 0
    for page in pages:
        for rec in fetch.records(page):
            v = next(iter(rec.values()))
            text = " / ".join(c["comment"].strip() for c in v.get("generalPublicComment", []))
            if v["roadOrCarriagewayOrLaneManagementType"]["value"] != "carriagewayClosures":
                if re.search(r"carriageway clos|road clos|link road clos", text, re.I) and not re.search(r"lane|shoulder", text, re.I):
                    missed.append(text)
                continue
            if SKIP.search(text):
                skipped += 1
                continue
            total += 1
            ls = [l for l in lines(v["locationReference"]) if l[3]]
            m = ROAD.search(text)
            road = road_name(m) if m else Counter(l[0] for l in ls).most_common(1)[0][0] if ls else ""
            tv = v["validity"]["validityTimeSpecification"]
            if not road or not ls or tv["overallEndTime"] <= tv["overallStartTime"]:
                bad.append(text)
                continue
            mid, pts = middle(ls, road)
            r5 = lambda p: [round(p[0], 4), round(p[1], 4)]
            row = {"r": road, "d": direction(text), "k": kind(text), "t": tidy(text, road), "near": near(mid),
                   "s": tv["overallStartTime"][:16] + "Z", "e": tv["overallEndTime"][:16] + "Z", "p": r5(mid), "ends": [r5(p) for p in ends(pts)]}
            if v["validity"]["validityStatus"] == "suspended":
                row["off"] = 1   # on hold: shown with a note, never used to say a road is shut
            out[(row["r"], row["t"], row["s"], row["e"])] = row
    rows = sorted(out.values(), key=lambda c: (c["s"], c["r"], c["t"]))
    if total and len(bad) > total * .03:
        raise SystemExit(f"{len(bad)} of {total} closures could not be read, for example: {bad[:5]}")
    print(f"{total} full or slip closures read, {skipped} lay-bys and lane works skipped, {total - len(bad) - len(rows)} repeats merged")
    return rows, bad, missed


def main():
    pages = json.load(gzip.open(fetch.OUT / "raw.json.gz", "rt", encoding="utf-8"))
    rows, bad, missed = parse(pages)
    (fetch.OUT / "closures.json").write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(rows), "closures", dict(Counter(r["k"] for r in rows)), "roads", len({r["r"] for r in rows}), "unread", len(bad), bad[:5], "other-type closures", len(missed), missed[:8])


if __name__ == "__main__":
    main()
