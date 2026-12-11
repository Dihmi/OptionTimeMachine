"""Vercel serverless function: GET /api/history?ticker=AAPL"""

import json
import os
import sys
import urllib.parse
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from server import api_response  # noqa: E402


class handler(BaseHTTPRequestHandler):
    def do_GET(self):  # noqa: N802
        status, body = api_response(urllib.parse.urlparse(self.path).query)
        raw = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "s-maxage=60" if status == 200 else "no-store")
        self.end_headers()
        self.wfile.write(raw)
