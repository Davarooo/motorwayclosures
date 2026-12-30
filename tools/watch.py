"""Is the live site still being updated? Read by .github/workflows/watch.yml.

python tools/watch.py  ->  prints hours=<age>, state=<ok|late|alarm>, made=<time of the data on the live site>
late: over 2 hours old, ask for a new publish. alarm: over 6 hours old (or unreadable), tell the owner.
"""
import os
import re
import time
import urllib.request
from datetime import datetime, timezone

URL = "https://motorwayclosures.co.uk/closures.js"
LATE, ALARM = 2, 6


def judge(text, now, alarm=ALARM):
    m = re.search(r'"made":"(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)Z"', text)
    if not m:
        return 999.0, "alarm", "unreadable"
    age = (now - datetime.strptime(m.group(1), "%Y-%m-%dT%H:%M:%S").replace(tzinfo=timezone.utc)).total_seconds() / 3600
    return age, "alarm" if age > alarm else "late" if age > LATE else "ok", m.group(1) + "Z"


def read(url=URL, tries=3, wait=30):
    for n in range(tries):
        try:
            with urllib.request.urlopen(f"{url}?t={int(time.time())}", timeout=30) as r:
                return r.read(2000).decode("utf-8", "replace")
        except OSError as x:
            print(f"# try {n + 1}: {x}")
            if n < tries - 1:
                time.sleep(wait)
    return ""


if __name__ == "__main__":
    age, state, made = judge(read(), datetime.now(timezone.utc), float(os.environ.get("ALARM_HOURS") or ALARM))
    print(f"hours={age:.1f}\nstate={state}\nmade={made}")
