from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

COUNT = Path("/data/visits")


class Page(BaseHTTPRequestHandler):
    def do_GET(self):
        n = int(COUNT.read_text()) + 1 if COUNT.exists() else 1
        COUNT.write_text(str(n))
        self.send_response(200)
        self.end_headers()
        self.wfile.write(f"Visit number {n}\n".encode())


HTTPServer(("", 8000), Page).serve_forever()
