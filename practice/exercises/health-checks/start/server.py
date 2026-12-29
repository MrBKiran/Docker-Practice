import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

frozen = False


class App(BaseHTTPRequestHandler):
    def do_GET(self):
        global frozen
        if self.path == "/freeze":
            frozen = True
        while frozen and self.path != "/freeze":
            time.sleep(1)
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"ok\n")


ThreadingHTTPServer(("", 8000), App).serve_forever()
