"""Real wording from the feed, and what a driver should read."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
import parse  # noqa: E402

CASES = [
    ("M4 eastbound Jct 17 to 16 carriageway closed", "M4", "C", "Eastbound, junctions 17 to 16"),
    ("M25 clockwise Jct 23 to Jct 25 carriageway and slip road closure", "M25", "C", "Clockwise, junctions 23 to 25"),
    ("M25 Anti-clockwise Jct 29 to Jct 28 Carriageway closure", "M25", "C", "Anticlockwise, junctions 29 to 28"),
    ("A1M Jct 60 to Jct 61 Northbound Carriageway Closure", "A1(M)", "C", "Northbound, junctions 60 to 61"),
    ("A50 eastbound Jct 1 to Jct 24 (M1) carriageway closure", "A50", "C", "Eastbound, junction 1 to junction 24 (M1)"),
    ("M60 Anticlockwise Jct 11 Carriageway Closure between exit and entry slips", "M60", "C", "Anticlockwise, junction 11 between exit and entry slip roads"),
    ("A1M Jct 58 Northbound Entry Slip Road Carriageway Closure", "A1(M)", "S", "Northbound, junction 58 entry slip road"),
    ("M1 southbound Jct 35 entry slip road closure", "M1", "S", "Southbound, junction 35 entry slip road"),
    ("M56 Eastbound to M60 Anticlockwise link road closure ", "M56", "L", "Eastbound to M60 anticlockwise link road"),
    ("A282 Northbound Dartford Crossing East Tunnel closure No access over Dartford Crossing for vehicles over 4.8m", "A282", "R", "Northbound, Dartford Crossing East Tunnel"),
    ("M5 both directions Jct 8 roundabout partial closure", "M5", "R", "Both directions, junction 8 roundabout"),
    ("M4 eastbound Jct 20 exit slip to M5 southbound Jct 15 - carriageway closed", "M4", "S", "Eastbound, junction 20 exit slip road to M5 junction 15"),
    ("A27 eastbound Clapham between exit and entry slip carrageway", "A27", "C", "Eastbound, Clapham between exit and entry slip roads"),
    ("A500 both directions Campbell Road over bridge carriageway closure", "A500", "R", "Both directions, Campbell Road bridge (the road above, not the main road)"),
    ("A47 eastbound Links road to Rackhams corner carriageway closure", "A47", "C", "Eastbound, Links road to Rackhams corner"),
]


@pytest.mark.parametrize("text,road,kind,says", CASES)
def test_reads_the_feed_wording(text, road, kind, says):
    assert parse.road_name(parse.ROAD.search(text)) == road
    assert parse.kind(text) == kind
    assert parse.tidy(text, road) == says


def page(text, status="planned", what="carriagewayClosures", pts="51.6 -1.9 51.59 -1.8"):
    return {"situationRecord": [{"x": {
        "roadOrCarriagewayOrLaneManagementType": {"value": what}, "generalPublicComment": [{"comment": text}],
        "validity": {"validityStatus": status, "validityTimeSpecification": {"overallStartTime": "2027-01-09T21:00:00.00Z", "overallEndTime": "2027-01-10T06:00:00.00Z"}},
        "locationReference": {"locLinearLocation": {"gmlLineString": {"locGmlLineString": {"posList": pts}}}}}}]}


def test_lane_works_are_left_out_and_late_starts_are_marked():
    rows, bad, _ = parse.parse([page("M4 eastbound Jct 17 to 16 carriageway closed"), page("A1 southbound layby closure"), page("M4 eastbound lane 1 closure", what="other")], "2027-01-10T00:00Z")
    assert len(rows) == 1 and rows[0]["off"] == 1 and rows[0]["near"] and not bad


def test_unreadable_feed_stops_the_build():
    with pytest.raises(SystemExit):
        parse.parse([page("Something new with no road")])


def test_official_report_fills_the_gaps():
    rows, _, _ = parse.parse([page("M4 eastbound Jct 17 to 16 carriageway closed")])
    rows[0]["off"] = 1
    js = {"M25": {"5": [51.285, .148], "8": [51.26, -.2]}}
    rep = {"rows": [{"road": "M4", "text": "M4 eastbound Jct 17 to 16 carriageway closed", "s": "2027-01-09T21:00Z", "e": "2027-01-10T06:00Z", "more": "Diversion via A350 and A420"},
                    {"road": "M25", "text": "M25 Clockwise Jct 6 to Jct 7 carriageway closure", "s": "2027-01-04T22:00Z", "e": "2027-01-05T05:30Z", "more": "Diversion via National Highways network"}]}
    added, lost = parse.merge(rows, rep, js)
    new = next(r for r in rows if r["r"] == "M25")
    old = next(r for r in rows if r["r"] == "M4")
    assert added == 1 and not lost and new["t"] == "Clockwise, junctions 6 to 7" and 51.2 < new["p"][0] < 51.3 and "dv" not in new
    assert "off" not in old and old["dv"] == ["A350", "A420"]
