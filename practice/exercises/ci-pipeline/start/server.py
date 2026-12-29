from http.server import BaseHTTPRequestHandler, HTTPServer

from calculator import add


class Calculator(BaseHTTPRequestHandler):
    def do_GET(self):
        _, _, a, b = self.path.split("/")
        self.send_response(200)
        self.end_headers()
        self.wfile.write(f"{add(int(a), int(b))}\n".encode())


HTTPServer(("", 8000), Calculator).serve_forever()
