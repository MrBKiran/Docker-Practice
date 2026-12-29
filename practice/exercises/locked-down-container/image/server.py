import os
import time
from http.server import BaseHTTPRequestHandler, HTTPServer


class Page(BaseHTTPRequestHandler):
    def do_GET(self):
        with open("/tmp/last-visit", "w") as f:
            f.write(str(time.time()))
        self.send_response(200)
        self.end_headers()
        self.wfile.write(f"The gate is open. I am user {os.getuid()}.\n".encode())


HTTPServer(("", 8000), Page).serve_forever()
