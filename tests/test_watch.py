import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import watch  # noqa: E402

NOW = datetime(2027, 1, 1, 2, 0, tzinfo=timezone.utc)
feed = lambda t: f'window.Feed={{"made":"{t}","base":"2026-12-30"'


def test_states():
    assert watch.judge(feed("2027-01-01T01:00:00Z"), NOW)[1] == "ok"
    assert watch.judge(feed("2026-12-31T23:00:00Z"), NOW)[1] == "late"
    assert watch.judge(feed("2026-12-31T19:00:00Z"), NOW)[:2] == (7.0, "alarm")


def test_a_site_that_cannot_be_read_is_an_alarm():
    assert watch.judge("", NOW)[1] == "alarm" and watch.judge("<html>404</html>", NOW)[1] == "alarm"
