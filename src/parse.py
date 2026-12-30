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
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fetch  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
TOWNS = json.loads((ROOT / "data" / "towns.json").read_text(encoding="utf-8"))
SPOTS = {k: v for k, v in json.loads((ROOT / "data" / "spots.json").read_text(encoding="utf-8")).items() if "|" in k}
SAY = {"Saint Neots": "St Neots", "Ellesmere Port Town": "Ellesmere Port", "Kingston upon Hull": "Hull", "Newark on Trent": "Newark",
       "Great Gonerby": "Grantham", "Hethersett": "Norwich", "Tynemouth": "North Shields", "Borrowash": "Derby", "Chelmsley Wood": "Solihull", "Ross on Wye": "Ross-on-Wye", "Bishops Stortford": "Bishop's Stortford"}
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
    """The first direction named: "M4 eastbound exit slip to M5 southbound" is about the M4 eastbound."""
    found = [(m.start(), n, d) for n, (d, rx) in enumerate(DIRS) for m in [re.search(rx, t, re.I)] if m]
    return min(found)[2] if found else ""


def kind(t):
    slip = re.search(r"\bslips?\b", t, re.I)
    if re.search(r"roundabout partial|partial (roundabout )?closure|(east|west) tunnel|over ?bridge|turn(ing)? point", t, re.I):  # one tunnel of two, or the road above
        return "R"
    if re.search(r"\blinks? road\b|\blink\b(?! road)", t, re.I) and not re.search(r"links road", t, re.I) and not slip:
        return "L"
    if re.search(r"between (the )?(exit|entry) and (exit|entry)|\b(exit|entry) and (exit|entry) slips?( road)?s? car", t, re.I):
        return "C"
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
    s = re.sub(r"\bclosing\b|\bwith TVRS.*$", " ", s)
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
    s = re.sub(r"(between (?:the )?(?:exit|entry) and (?:exit|entry))( slips?( roads?)?)?( carr\w+)?$", r"\1 slip roads", s, flags=re.I)
    s = re.sub(r"\b(over ?bridge)\b", "bridge (the road above, not the main road)", s, flags=re.I)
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


def number(j):
    m = re.match(r"(\d+)([A-Z]?)", j)
    return int(m.group(1)) + ((ord(m.group(2)) - 64) * .1 if m.group(2) else 0)


def junctions(pages):
    """Where each motorway junction is, learnt from every place the feed mentions."""
    seen = {}
    for page in pages:
        for rec in fetch.records(page):
            for _, _, desc, pts in lines(next(iter(rec.values()))["locationReference"]):
                if re.search(r"exit|access|roundabout", desc):
                    for m in re.finditer(r"\b([AM]\d+(?:\(M\))?) J(\d+[A-Z]?)\b", desc):
                        seen.setdefault(m.group(1), {}).setdefault(m.group(2), []).append(pts[0])
    out = {r: {j: [sum(p[k] for p in v) / len(v) for k in (0, 1)] for j, v in js.items()} for r, js in seen.items()}
    for r, js in json.loads((ROOT / "data" / "junctions.json").read_text(encoding="utf-8")).items():
        out[r] = {**js, **out.get(r, {})}
    return out


def at_junction(js, j):
    if j in js:
        return js[j]
    n, known = number(j), sorted((number(k), v) for k, v in js.items())
    lo, hi = [k for k in known if k[0] < n][-1:], [k for k in known if k[0] > n][:1]
    if lo and hi and hi[0][0] - lo[0][0] <= 5:  # between two known neighbours
        f = (n - lo[0][0]) / (hi[0][0] - lo[0][0])
        return [lo[0][1][k] + f * (hi[0][1][k] - lo[0][1][k]) for k in (0, 1)]
    return None


NAMES = lambda t: {w for w in re.findall(r"[A-Z][a-z']+", t) if w not in ("Northbound", "Southbound", "Eastbound", "Westbound", "Clockwise", "Anticlockwise", "Both", "Junction", "Interchange", "Road", "Roundabout", "Services")}


def locate(row, rows, js):
    """Coordinates for a closure that only comes with words."""
    road, t = row["r"], row["t"]
    pts = [q for q in (at_junction(js.get(road, {}), j.upper()) for j in re.findall(r"\b(\d+[A-Z]?)\b", t.split(" to M")[0].split(" to A")[0]) if "junction" in t) if q]
    if not pts:
        mine = NAMES(t)
        for o in rows:
            both = mine & NAMES(o["t"])
            if o["r"] == road and o.get("p") and both and (len(both) >= 2 or both == mine or both == NAMES(o["t"])):
                return o["p"], o["ends"]
        pts = [v for k, v in SPOTS.items() if k.split("|")[0] == road and k.split("|")[1].lower() in t.lower()]
    if not pts:
        pts = [[c[1], c[2]] for c in TOWNS if len(c[0]) > 4 and re.search(r"\b" + re.escape(c[0]) + r"\b", t)][:2]
    if not pts:
        return None, None
    mid = [round(sum(p[k] for p in pts) / len(pts), 4) for k in (0, 1)]
    return mid, [[round(v, 4) for v in p] for p in (pts[0], pts[-1])]


def diversion(more):
    m = re.search(r"diver\w*(.*)", more, re.I | re.S)
    roads = list(dict.fromkeys(re.findall(r"\b[ABM]\d+(?:\(M\))?", m.group(1)))) if m else []
    return roads[:7]


def merge(rows, report, js):
    """Add what only the official report has, and its signed diversions."""
    key = lambda r: (r["r"], r["t"].lower(), r["s"][:10])
    have, added, lost = {key(r): r for r in rows}, 0, []
    for o in report["rows"]:
        if SKIP.search(o["text"]):
            continue
        m = ROAD.search(o["text"])
        road = road_name(m) if m else o["road"]
        row = {"r": road, "d": direction(o["text"]), "k": kind(o["text"]), "t": tidy(o["text"], road), "near": "", "s": o["s"], "e": o["e"]}
        old = have.get(key(row))
        if old:
            old.pop("off", None)   # both lists have it, so it is on
        else:
            row["p"], row["ends"] = locate(row, rows, js)
            if row["p"]:
                row["near"] = near(row["p"])
            else:
                lost.append(f"{road} {row['t']}")
            rows.append(row)
            have[key(row)] = old = row
            added += 1
        dv = [x for x in diversion(o["more"]) if x != road] and diversion(o["more"])
        if dv and old["k"] == "C":
            old["dv"] = dv
    rows.sort(key=lambda c: (c["s"], c["r"], c["t"]))
    return added, lost


def parse(pages, now=None):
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
            if now and v["validity"]["validityStatus"] == "planned" and row["s"] < now:
                row["off"] = 1   # should have begun but has not: left out unless the official report has it
            out[(row["r"], row["t"], row["s"], row["e"])] = row
    rows = sorted(out.values(), key=lambda c: (c["s"], c["r"], c["t"]))
    if total and len(bad) > total * .03:
        raise SystemExit(f"{len(bad)} of {total} closures could not be read, for example: {bad[:5]}")
    print(f"{total} full or slip closures read, {skipped} lay-bys and lane works skipped, {total - len(bad) - len(rows)} repeats merged")
    return rows, bad, missed


def main():
    pages = json.load(gzip.open(fetch.OUT / "raw.json.gz", "rt", encoding="utf-8"))
    meta = json.loads((fetch.OUT / "meta.json").read_text(encoding="utf-8"))
    late = (datetime.strptime(meta["fetched"], "%Y-%m-%dT%H:%M:%S") - timedelta(hours=6)).strftime("%Y-%m-%dT%H:%MZ")
    rows, bad, missed = parse(pages, late)
    report = json.loads((fetch.OUT / "official.json").read_text(encoding="utf-8"))
    added, lost = merge(rows, report, junctions(pages))
    print("only in the official report:", added, "| could not place:", lost)
    (fetch.OUT / "closures.json").write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(rows), "closures", dict(Counter(r["k"] for r in rows)), "roads", len({r["r"] for r in rows}), "unread", len(bad), bad[:5], "other-type closures", len(missed), missed[:8])


if __name__ == "__main__":
    main()
