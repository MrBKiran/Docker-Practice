from http.server import BaseHTTPRequestHandler, HTTPServer


class Page(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"Hello from my first image!\n")


print("Listening on port 8000", flush=True)
HTTPServer(("", 8000), Page).serve_forever()
