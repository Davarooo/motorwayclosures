"""Download every page of planned closures from National Highways.

NH_API_KEY=... python src/fetch.py [days]  ->  out/raw.json.gz, out/sample.json, out/meta.json

Stops with an error, and writes nothing, if any page is missing: a partial list
would make the site say a road is open when it is not. The key is only ever sent
as a request header and is never printed.
"""
import gzip
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

URL = "https://api.data.nationalhighways.co.uk/roads/v2.0/closures"
OUT = Path(__file__).resolve().parent.parent / "out"
PAUSE = 7        # the feed allows 10 calls a minute
MAX_PAGES = 60


class NoRedirect(urllib.request.HTTPRedirectHandler):
    """Never follow a redirect, so the key cannot travel to another address."""
    def redirect_request(self, *a, **k):
        return None


def get(params, key, url=URL, tries=4, wait=20):
    req = urllib.request.Request(url + "?" + urllib.parse.urlencode(params), headers={
        "Ocp-Apim-Subscription-Key": key, "X-Response-MediaType": "application/json", "Accept": "application/json"})
    opener = urllib.request.build_opener(NoRedirect)
    for n in range(tries):
        try:
            with opener.open(req, timeout=90) as r:
                return json.loads(r.read().decode("utf-8-sig")), r.headers.get("x-next")
        except urllib.error.HTTPError as x:
            body = x.read(400).decode("utf-8", "replace").replace(key, "***")
            if x.code not in (429, 500, 502, 503, 504) or n == tries - 1:
                raise SystemExit(f"National Highways answered {x.code}: {body}")
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as x:
            if n == tries - 1:
                raise SystemExit(f"No usable answer from National Highways: {type(x).__name__}")
        time.sleep(wait * (n + 1))


def cursor(nxt):
    """x-next holds either a whole address or just the cursor."""
    if not nxt or not nxt.strip():
        return None
    q = {k.lower(): v for k, v in urllib.parse.parse_qs(urllib.parse.urlparse(nxt).query).items()}
    if "pagecursor" in q:
        return q["pagecursor"][0]
    return urllib.parse.unquote(nxt.strip().split("ageCursor=")[-1])


def fetch_all(key, start, end, url=URL, pause=PAUSE, kind="planned", **kw):
    params = {"closureType": kind, "startDateTime": start, "endDateTime": end}
    pages, seen = [], set()
    while True:
        page, nxt = get(params, key, url, **kw)
        pages.append(page)
        c = cursor(nxt)
        if not c:
            return pages
        if c in seen or len(pages) >= MAX_PAGES:
            raise SystemExit(f"The page list did not end after {len(pages)} pages")
        seen.add(c)
        params["pageCursor"] = c
        time.sleep(pause)


def records(x):
    """Every situationRecord in a page, wherever it is nested."""
    if isinstance(x, dict):
        for k, v in x.items():
            if k.split(":")[-1] == "situationRecord":
                yield from (v if isinstance(v, list) else [v])
            else:
                yield from records(v)
    elif isinstance(x, list):
        for v in x:
            yield from records(v)


def main():
    key = os.environ.get("NH_API_KEY", "").strip()
    if not key:
        raise SystemExit("NH_API_KEY is empty. Add it in Settings > Secrets and variables > Actions.")
    days = int(sys.argv[1]) if len(sys.argv) > 1 else 14
    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    fmt = "%Y-%m-%dT%H:%M:%S"  # the feed rejects a trailing Z
    start, end = (now - timedelta(days=1)).strftime(fmt), (now + timedelta(days=days)).strftime(fmt)
    pages = fetch_all(key, start, end)
    recs = [r for p in pages for r in records(p)]
    if not recs:
        raise SystemExit("The feed came back with no closures at all, so nothing was saved.")
    OUT.mkdir(exist_ok=True)
    with gzip.open(OUT / "raw.json.gz", "wt", encoding="utf-8") as f:
        json.dump(pages, f)
    (OUT / "sample.json").write_text(json.dumps(recs[:: max(1, len(recs) // 40)][:40], indent=1), encoding="utf-8")
    meta = {"fetched": datetime.now(timezone.utc).strftime(fmt), "from": start, "to": end, "pages": len(pages), "records": len(recs)}
    (OUT / "meta.json").write_text(json.dumps(meta, indent=1), encoding="utf-8")
    print(meta)
    if "--probe" in sys.argv:  # what does the feed say about accidents and other sudden closures?
        time.sleep(PAUSE)
        try:
            live = [r for p in fetch_all(key, start, end, kind="unplanned") for r in records(p)]
            (OUT / "unplanned.json").write_text(json.dumps(live[:60], indent=1), encoding="utf-8")
            print("unplanned records:", len(live))
        except SystemExit as x:
            print("unplanned not available:", x)


if __name__ == "__main__":
    main()
