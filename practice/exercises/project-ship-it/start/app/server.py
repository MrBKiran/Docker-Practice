import hashlib
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

VERSION = os.environ.get("APP_VERSION", "unknown")


def answer(version, key):
    return f"ship version {version}, signed {hashlib.sha256(key).hexdigest()[:8]}\n"


class Ship(BaseHTTPRequestHandler):
    def do_GET(self):
        body = "ok\n" if self.path == "/health" else answer(VERSION, self.server.key)
        self.send_response(200)
        self.end_headers()
        self.wfile.write(body.encode())


if __name__ == "__main__":
    server = HTTPServer(("", 8000), Ship)
    server.key = Path("/run/secrets/ship_key").read_bytes()
    server.serve_forever()
