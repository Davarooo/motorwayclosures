"""The download must be complete or fail, and must never leak the key."""
import json
import sys
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
import fetch  # noqa: E402

KEY = "not-a-real-key-123"


@pytest.fixture
def server():
    state = {"mode": "ok", "calls": 0}

    class H(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def do_GET(self):
            state["calls"] += 1
            c = int(parse_qs(urlparse(self.path).query).get("pageCursor", ["0"])[0])
            code, nxt, body = 200, None, {"D2Payload": {"situation": [{"situationRecord": [{"id": f"{c}-{i}"} for i in range(3)]}]}}
            if state["mode"] == "denied":
                code, body = 401, {"message": "bad key " + self.headers["Ocp-Apim-Subscription-Key"]}
            elif state["mode"] == "breaks" and c == 1:
                code, body = 500, {}
            elif state["mode"] == "flaky" and state["calls"] == 2:
                code, body = 503, {}
            elif state["mode"] == "moved":
                code = 302
            if c < 2 or state["mode"] == "loop":
                nxt = f"https://x/closures?a=1&pageCursor={min(c + 1, 2)}" if c == 0 else str(min(c + 1, 2))
            self.send_response(code)
            if code == 302:
                self.send_header("Location", "https://example.com/")
            if nxt:
                self.send_header("x-next", nxt)
            self.end_headers()
            self.wfile.write(json.dumps(body).encode())

    s = HTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    state["run"] = lambda: fetch.fetch_all(KEY, "a", "b", f"http://127.0.0.1:{s.server_port}/", pause=0, tries=2, wait=0)
    yield state
    s.shutdown()


@pytest.mark.parametrize("mode", ["ok", "flaky"])
def test_reads_every_page(server, mode):
    server["mode"] = mode
    ids = [r["id"] for p in server["run"]() for r in fetch.records(p)]
    assert ids == [f"{p}-{i}" for p in range(3) for i in range(3)]


@pytest.mark.parametrize("mode", ["denied", "breaks", "loop", "moved"])
def test_stops_and_hides_the_key(server, mode):
    server["mode"] = mode
    with pytest.raises(SystemExit) as x:
        server["run"]()
    assert KEY not in str(x.value)
