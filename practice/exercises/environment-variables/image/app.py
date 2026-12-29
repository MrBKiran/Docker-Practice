import os
from http.server import BaseHTTPRequestHandler, HTTPServer

GREETING = os.environ.get("GREETING", "Hello")
COLOR = os.environ.get("COLOR", "black")


class Page(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/html")
        self.end_headers()
        self.wfile.write(f'<h1 style="color:{COLOR}">{GREETING}</h1>\n'.encode())


print("Listening on port 8000", flush=True)
HTTPServer(("", 8000), Page).serve_forever()
