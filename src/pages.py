"""One page per road, tonight's list, and the plain pages (about, privacy, contact)."""
import html
import json
import re
from collections import Counter
from datetime import datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://motorwayclosures.co.uk"
MAIL = "calendars261@gmail.com"
# Public by design: Cloudflare Web Analytics site token.
BEACON = """<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "3678d94da20149b3acee5ec2ab43ff2f"}'></script>"""
# Shown by the browser only when the night on the page is over (nights end at 5am, British time).
LATE = """<p id="late" hidden><b>This page is from %s.</b> We haven’t been able to update it since, so check the <a href="%s">official list</a> too.</p><script>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now()-5*36e5);if(p>'%s')document.getElementById('late').hidden=false}</script>"""
OFFICIAL = "https://nationalhighways.co.uk/roads-and-travel/live-travel-updates/road-closure-report/"
e = html.escape
ROADS = {r: {"runs": a, "meets": m.split()} for r, a, m in (l.split("|") for l in (ROOT / "data" / "roads.txt").read_text(encoding="utf-8").splitlines() if l)}
ORDER = lambda r: (r[0] != "M", int(re.search(r"\d+", r).group()), "(M)" in r)
TRIPS = {"M1": [("leeds", "central london"), ("nottingham", "luton")], "M6": [("birmingham", "preston"), ("manchester", "birmingham")], "M25": [("heathrow", "stansted airport"), ("gatwick", "cambridge")], "M4": [("bristol", "heathrow"), ("reading", "swindon")],
         "M5": [("birmingham", "exeter"), ("bristol", "worcester")], "M62": [("leeds", "manchester"), ("liverpool", "hull")], "M3": [("southampton", "central london")], "M40": [("birmingham", "central london"), ("oxford", "warwick")], "M11": [("cambridge", "central london")],
         "M20": [("dover", "central london")], "A1(M)": [("newcastle", "leeds"), ("peterborough", "stevenage")], "A1": [("newcastle", "peterborough")], "A14": [("cambridge", "ipswich"), ("felixstowe", "birmingham")], "A303": [("exeter", "basingstoke")], "A30": [("penzance", "exeter")],
         "M42": [("birmingham airport", "nottingham")], "M60": [("manchester airport", "leeds")], "M56": [("chester", "manchester")], "A19": [("sunderland", "york")], "A64": [("scarborough", "leeds")], "A38": [("plymouth", "exeter"), ("derby", "birmingham")], "A34": [("southampton", "oxford")],
         "A27": [("brighton", "portsmouth")], "A3": [("portsmouth", "central london")], "A12": [("colchester", "central london")], "A47": [("norwich", "king's lynn")], "M27": [("southampton", "portsmouth")], "A66": [("darlington", "penrith")], "A46": [("leicester", "lincoln")], "A282": [("maidstone", "chelmsford")]}


def slug(road):
    return road.lower().replace("(m)", "m")


def clock(t):
    if t.minute == 0 and t.hour in (0, 12):
        return "midnight" if t.hour == 0 else "noon"
    return f"{t.hour % 12 or 12}{f':{t.minute:02d}' if t.minute else ''}{'am' if t.hour < 12 else 'pm'}"


def day(d, month=True):
    return f"{d:%A} {d.day}" + (f" {d:%B}" if month else "")


def low(t):
    return t[:1].lower() + t[1:]


def and_(xs):
    xs = list(xs)
    return xs[0] if len(xs) == 1 else ", ".join(xs[:-1]) + " and " + xs[-1]


def sign(r):
    return f'<span class="sh{"" if r[0] == "M" or "(M)" in r else " a"}">{r}</span>'


class Site:
    def __init__(self, closures, now, full, preview=False):
        """closures: rows with local start/end as datetimes in S and E; full: last date the official list covers."""
        self.all, self.now, self.full, self.preview = closures, now, full, preview
        self.today = datetime(now.year, now.month, now.day) - (timedelta(days=1) if now.hour < 5 else timedelta())
        self.pages = {}

    def url(self, s, q=""):
        if self.preview:
            return (f"{s}.html" if s else "index.html") + q
        return f"/{s}/{q}" if s else f"/{q}"

    def asset(self, f):
        return f if self.preview else "/" + f

    def night(self, d, road=None):
        a, b = d + timedelta(hours=12), d + timedelta(hours=29)
        seen, out = set(), []
        for c in self.all:
            if c.get("off") or (road and c["r"] != road) or not (c["S"] < b and c["E"] > a) or (c["r"], c["t"]) in seen:
                continue
            seen.add((c["r"], c["t"]))
            out.append(c)
        return sorted(out, key=lambda c: ("CLRS".index(c["k"]), ORDER(c["r"]), c["S"]))

    def span(self, c):
        if c["E"] - c["S"] > timedelta(days=1):
            return f"day and night until {day(c['E'])}" + (f" {c['E'].year}" if c["E"].year > self.now.year + (self.now.month == 12) else "")
        return f"{clock(c['S'])} to {clock(c['E'])}"

    def item(self, c, road=False):
        dv = f'<small>Signed diversion: {", ".join(c["dv"])}</small>' if c.get("dv") else ""
        name = c["near"] or c["t"]
        what = f'<small>{e(c["t"])}</small>' if c["near"] else ""
        badge = (f'<a href="{self.url(slug(c["r"]))}">{sign(c["r"])}</a>' if c["r"] in ROADS else sign(c["r"])) if road else ""
        return f'<li>{badge}<div><b>{e(name)}</b>{what}{dv}</div><span>{self.span(c)}</span></li>'

    def items(self, cs, road=False):
        return f'<ul class="cl{" r" if road else ""}">{"".join(self.item(c, road) for c in cs)}</ul>'

    def slips(self, cs, road=False):
        s = [c for c in cs if c["k"] == "S"]
        return f'<details><summary>{len(s)} slip road{"s" if len(s) > 1 else ""} shut too</summary>{self.items(s, road)}</details>' if s else ""

    def page(self, s, title, desc, body, index=True, kind=""):
        nav = "".join(f'<a href="{self.url(u)}"{" aria-current=page" if u == s else ""}>{t}</a>' for u, t in (("tonight", "Tonight"), ("roads", "Check a road"), ("about", "About")))
        canon = f"{SITE}/{s + '/' if s else ''}"
        crumbs = json.dumps({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate([("Motorway Closures", SITE + "/")] + ([("Roads", SITE + "/roads/")] if kind == "road" else []) + [(re.sub("<.*?>", "", title.split(" | ")[0]), canon)])]}, ensure_ascii=False)
        late = LATE % (day(self.today), OFFICIAL, f"{self.today:%Y-%m-%d}") if kind == "road" or s in ("tonight", "roads") else ""
        made = f"Last updated {day(self.now)} at {clock(self.now)}."
        self.pages[s] = (index, f'''<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{canon}">{'' if index else '<meta name="robots" content="noindex,follow">'}
<link rel="icon" href="{self.asset('favicon.svg')}"><link rel="preload" href="{self.asset('text.woff2')}" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="{self.asset('pages.css')}">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{canon}"><meta property="og:image" content="{SITE}/og.png">
<script type="application/ld+json">{crumbs}</script>{"" if self.preview else BEACON}</head>
<body><header class="bar"><a href="{self.url('')}"><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="13" fill="#cc2229"/><path d="M6 10.5h14v5H6z" fill="#fff"/></svg>Motorway Closures</a>{nav}</header>
<main class="wrap">{late}{body}</main>
<footer><div class="wrap"><p>{made} Works get moved and cancelled, so trust the signs.</p>
<p><a href="{self.url('')}">Check your journey</a> <a href="{self.url('tonight')}">Tonight</a> <a href="{self.url('roads')}">All roads</a> <a href="{self.url('about')}">About</a> <a href="{self.url('privacy')}">Privacy</a> <a href="{self.url('contact')}">Contact</a></p>
<small>Powered by National Highways’ Transport Data Feeds. We’re independent and not linked to National Highways. Contains public sector information licensed under the Open Government Licence v3.0. Town names: GeoNames, CC BY 4.0. Map: Natural Earth.</small></div></footer></body></html>
''')

    def trip(self, a, b):
        cap = lambda s: re.sub(r"(^|[ -])([a-z])", lambda m: m.group(1) + m.group(2).upper(), s)
        q = f"?from={a}&to={b}".replace(" ", "+")
        return f'<li><a href="{self.url("", e(q))}">{e(cap(a))} to {e(cap(b))}</a></li>'

    def road(self, r):
        info, tn = ROADS[r], self.today
        nights = [(tn + timedelta(days=i), self.night(tn + timedelta(days=i), r)) for i in range(14)]
        big = lambda cs: [c for c in cs if c["k"] in "CL"]
        week = nights[:7]
        first = next(((d, big(cs)) for d, cs in nights if big(cs)), None)
        now_ = big(nights[0][1])
        if now_:
            lede = f"<b>Yes, part of the {r} is shut tonight.</b> " + " ".join(f"{e(c['near'] + ': ' if c['near'] else '')}{e(low(c['t']) if c['near'] else c['t'])}, {self.span(c)}." for c in now_[:3])
        elif first:
            c = first[1][0]
            lede = f"<b>Nothing is planned to shut the {r} tonight.</b> The next closure is {day(first[0])}{', near ' + e(c['near']) if c['near'] else ''}: {e(low(c['t']))}, {self.span(c)}."
        else:
            lede = f"<b>Nothing is planned to shut the {r} tonight</b>, or in the two weeks after that, as far as the list goes."
        out = []
        for d, cs in week:
            full = [c for c in cs if c["k"] != "S"]
            head = "Tonight, " + low(day(d)).replace(f"{d:%A}".lower(), f"{d:%A}") if d == tn else day(d)
            note = "" if d <= self.full else '<p class="soft">The full list for this night isn’t out yet.</p>'
            out.append(f'<section><h3>{head}</h3>{self.items(full) if full else "<p>Open all night, apart from any slip roads below.</p>" if cs else "<p>Nothing planned.</p>"}{self.slips(cs)}{note}</section>')
        later = [(d, [c for c in cs if c["k"] in "CL" and c["E"] - c["S"] < timedelta(days=1)]) for d, cs in nights[7:]]
        later = [(d, cs) for d, cs in later if cs]
        lat = f'<h2>Later on</h2><p>Early plans. These often change.</p><ul class="pl">' + "".join(f"<li><b>{day(d)}</b> {e('; '.join(sorted({(c['near'] + ', ' if c['near'] else '') + low(c['t']) for c in cs})))}</li>" for d, cs in later) + "</ul>" if later else ""
        cs = [c for _, q in nights for c in q]
        facts = ""
        full = {(c["t"], c["S"]): c for c in cs if c["k"] in "CL" and c["E"] - c["S"] < timedelta(days=1)}.values()
        if full:
            hrs = Counter((clock(c["S"]), clock(c["E"])) for c in full).most_common(1)[0][0]
            where = Counter(c["near"] for c in full if c["near"]).most_common(3)
            nn = len({d for d, q in nights if big(q)})
            facts = f"<h2>What to expect</h2><p>Over the next two weeks there’s a full closure somewhere on the {r} on {nn} night{'s' if nn != 1 else ''}. Most run from {hrs[0]} to {hrs[1]}.{f' The works are mainly near {and_([w for w, _ in where])}.' if where else ''}</p>"
            dv = [c for c in full if c.get("dv")]
            if dv:
                facts += f"<p>For the closure near {e(dv[0]['near'])}, the signed way round is the {and_(dv[0]['dv'])}.</p>"
        meets = [m for m in info["meets"] if m in ROADS]
        trips = f'<h2>Check a whole journey</h2><p>We’ll tell you if you’d hit a closure at the time you get there.</p><ul class="tr">{"".join(self.trip(a, b) for a, b in TRIPS.get(r, []))}<li><a href="{self.url("")}">Type your own</a></li></ul>'
        body = f'''<p class="cr"><a href="{self.url('roads')}">All roads</a></p><h1>{sign(r)} {r} closures</h1><p class="lede">{lede}</p>
<div id="rmap" data-road="{r}" role="img" aria-label="Map of the {r} with this week’s closures"></div>
<h2>Night by night</h2>{''.join(out)}{facts}{lat}{trips}
<h2>About the {r}</h2><p>The {r} is {info['runs'][1:] if info['runs'][0] == '=' else ('the motorway from ' if r[0] == 'M' else 'the road from ') + info['runs']}. {f"It meets the {and_(f'<a href={chr(34)}{self.url(slug(m))}{chr(34)}>{m}</a>' for m in meets)}." if meets else ''}</p>
<script src="{self.asset('geo.js')}" defer></script><script src="{self.asset('net.js')}" defer></script><script src="{self.asset('closures.js')}" defer></script><script src="{self.asset('roadmap.js')}" defer></script>'''
        nxt = f"{r} closures tonight and this week, night by night: which junctions are shut, when, and the way round. Updated {day(self.now)}."
        self.page(slug(r), f"{r} closures tonight and this week | Motorway Closures", nxt, body, index=bool(cs) or r[0] == "M", kind="road")

    def tonight(self):
        t, n = self.today, self.today + timedelta(days=1)
        a, b = self.night(t), self.night(n)
        big = [c for c in a if c["k"] in "CL"]
        mw = sorted({c["r"] for c in big if c["r"][0] == "M" or "(M)" in c["r"]}, key=ORDER)
        lede = f"<b>{len(big)} stretch{'es' if len(big) != 1 else ''} of England’s motorways and main A-roads {'are' if len(big) != 1 else 'is'} shut tonight, {day(t)}.</b> " + (f"On the motorways, that’s the {and_(mw)}." if mw else "None of them is a motorway.")
        if not big:
            lede = f"<b>No stretch of England’s motorways or main A-roads is fully shut tonight, {day(t)}, as far as the list goes.</b>"
        part = sum(c["k"] == "R" for c in a)  # listed below, but not a full closure of the road itself
        if part:
            lede += f" The list also has {part} {'spots' if part != 1 else 'spot'}, such as a roundabout, a bridge or one side of a tunnel, where the main road isn’t fully shut."

        def block(cs):
            M = [c for c in cs if c["k"] != "S" and (c["r"][0] == "M" or "(M)" in c["r"])]
            A = [c for c in cs if c["k"] != "S" and c not in M]
            return (f"<h3>Motorways</h3>{self.items(M, True)}" if M else "<p>No motorways are shut.</p>") + (f"<h3>A-roads</h3>{self.items(A, True)}" if A else "") + self.slips(cs, True)
        body = f'''<h1>Motorway closures tonight</h1><p class="lede">{lede}</p><p class="go"><a href="{self.url('')}">Will it affect my journey?</a></p>
<h2>Tonight, {day(t)}</h2>{block(a)}<h2>Tomorrow night, {day(n)}</h2>{block(b)}
<h2>Good to know</h2><p>Most closures start between 8pm and 10pm and finish by 6am. If you’re setting off before breakfast, look at the night before. The official list comes out on working days, so the weekend’s closures are fixed by Friday unless something changes.</p>
<p>This page covers planned works, not accidents. National Highways has <a href="https://nationalhighways.co.uk/roads-and-travel/live-travel-updates/current-incidents-disruptions-and-delays/">current incidents</a> and its own <a href="{OFFICIAL}">closures list</a>.</p>'''
        self.page("tonight", "Motorway closures tonight | Motorway Closures", f"Every planned motorway and A-road closure in England tonight, {day(t)}, and tomorrow, with times and the way round.", body)

    def roads(self):
        def row(r):
            n = [d for d in (self.today + timedelta(days=i) for i in range(7)) if any(c["k"] in "CL" for c in self.night(d, r))]
            when = "Shut tonight" if self.today in n else f"Next: {day(n[0], False)}" if n else "Clear this week"
            return f'<li><a href="{self.url(slug(r))}">{sign(r)}<span>{e((lambda t: t[:1].upper() + t[1:])(ROADS[r]["runs"].lstrip("=")))}</span></a><b class="{"no" if self.today in n else ""}">{when}</b></li>'
        rs = sorted(ROADS, key=ORDER)
        M, A = [r for r in rs if r[0] == "M"], [r for r in rs if r[0] != "M"]
        self.page("roads", "Road closures by road: motorways and A-roads | Motorway Closures", "Pick a motorway or A-road in England to see which parts are shut this week and when.",
                  f'<h1>Check a road</h1><p class="lede">Pick the one you use and see its week.</p><h2>Motorways</h2><ul class="rl">{"".join(map(row, M))}</ul><h2>A-roads</h2><ul class="rl">{"".join(map(row, A))}</ul>')

    def plain(self):
        self.page("about", "About | Motorway Closures", "Where the closures come from, which roads are covered and how the journey check works.", f'''<h1>About</h1>
<p class="lede">Lots of England’s motorways shut at night for roadworks. The plans are public, but they’re long lists of junction numbers. We built this so you can type where you’re going and get a yes or a no.</p>
<h2>Where the closures come from</h2><p>National Highways plans the works and publishes them twice: in a data feed and in a seven-day report. Each has closures the other leaves out, so we read both every few hours and put them together. For nights the report doesn’t reach yet, we say so.</p>
<h2>Which roads we check</h2><p>Motorways and the main A-roads in England that National Highways looks after. We don’t check council roads, most roads inside London, Wales or Scotland, and we don’t show accidents or live traffic.</p>
<h2>How the journey check works</h2><p>We find the main-road route between your two places, work out roughly when you’d reach each stretch, and compare that with the closing times. The times are estimates for normal traffic. If a closure is in your way, we look for the last time you could leave and miss it, and for a way round that’s open.</p>
<h2>When we’ll be wrong</h2><p>Roadworks get cancelled, moved and overrun. If a sign on the road says something different, trust the sign. Before a trip that matters, look at the <a href="{OFFICIAL}">official list</a> too. And please check before you set off, never at the wheel.</p>
<p>Spotted a mistake? <a href="{self.url('contact')}">Tell us</a>.</p>''')
        self.page("privacy", "Privacy | Motorway Closures", "What this site keeps about you, which is very little.", f'''<h1>Privacy</h1><p class="lede">There are no accounts here and we don’t ask who you are.</p>
<h2>Your journeys</h2><p>The places you type are checked on your own phone or computer. We don’t receive them. Your last three journeys are saved in your browser so you can tap them next time. Clear your browser’s site data and they’re gone.</p>
<h2>Your location</h2><p>Only if you tap “Start from where I am”, and only after your browser asks you. It’s used on your device to find the nearest main road. It isn’t sent to us or saved.</p>
<h2>Shared links</h2><p>A link you copy contains the start, the destination, the day and the time. Anyone you send it to can see them. If you started from your location, the link leaves that out.</p>
<h2>Hosting</h2><p>The site is hosted on GitHub Pages. Like any web server, GitHub receives your IP address when your browser asks for a page. See <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub’s privacy statement</a>.</p>
<h2>Visitor counts</h2><p>We use Cloudflare Web Analytics to see how many people visit, which pages they open, the site they came from, and their country, browser and type of device. It doesn’t use cookies or follow you to other websites. Your browser contacts Cloudflare to send this, so Cloudflare receives your IP address. See <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare’s privacy policy</a>.</p>
<h2>Cookies and ads</h2><p>We don’t set cookies and there are no ads at the moment. If that changes, this page will change first and you’ll be asked before anything that needs your permission.</p>
<h2>Questions</h2><p>Email <a href="mailto:{MAIL}">{MAIL}</a>.</p>''')
        self.page("contact", "Contact | Motorway Closures", "Report a mistake or ask a question.", f'''<h1>Contact</h1><p class="lede">Found a closure we’ve missed, or one that isn’t there?</p><p>Email <a href="mailto:{MAIL}">{MAIL}</a> with the road, the junctions and the night.</p>
<p>We can’t help with claims, tolls or the works themselves. For those, <a href="https://nationalhighways.co.uk/contact-us/">contact National Highways</a>.</p>''')

    def build(self):
        self.tonight()
        self.roads()
        for r in ROADS:
            self.road(r)
        self.plain()
        return self.pages
