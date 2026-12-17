"""Single-user loopback web server. Each launch starts a fresh game."""
import json
import mimetypes
import secrets
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from game import Case

ROOT = Path(__file__).parent
LOCK = threading.Lock()
case = Case(1948)


class Handler(BaseHTTPRequestHandler):
    def reply(self, data, status=200, kind="application/json"):
        if kind == "application/json":
            data = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; object-src 'none'")
        self.end_headers()
        self.wfile.write(data)

    def allowed(self):
        host = f"127.0.0.1:{self.server.server_port}"
        return self.headers.get("Host") == host and self.headers.get("Origin", "http://"+host) == "http://"+host

    def do_GET(self):
        if not self.allowed():
            return self.reply({"error": "Use the printed address."}, 403)
        if self.path == "/state":
            with LOCK:
                return self.reply(case.public())
        file = {"/": "index.html", "/app.js": "app.js", "/style.css": "style.css",
                "/ridge.svg": "ridge.svg"}.get(self.path)
        if not file:
            return self.reply({}, 404)
        self.reply((ROOT / file).read_bytes(), kind=mimetypes.guess_type(file)[0])

    def do_POST(self):
        global case
        if not self.allowed() or self.path != "/act" or self.headers.get("Content-Type") != "application/json":
            return self.reply({"error": "Invalid request."}, 403)
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if not 0 < n <= 4096:
                raise ValueError("Invalid payload length.")
            data = json.loads(self.rfile.read(n))
            if not isinstance(data, dict):
                raise ValueError("Expected a JSON object.")
            with LOCK:
                if data.get("op") == "new":
                    seed = data.get("seed")
                    if seed is None:
                        seed = secrets.randbelow(9000) + 1000
                    if type(seed) is not int or not 1000 <= seed <= 9999:
                        raise ValueError("Choose a four-digit case number.")
                    case = Case(seed)
                else:
                    case.act(**data)
                self.reply(case.public())
        except (TypeError, ValueError) as e:
            self.reply({"error": str(e)}, 400)


if __name__ == "__main__":
    import argparse
    import webbrowser
    parser = argparse.ArgumentParser()
    parser.add_argument("--open", action="store_true")
    parser.add_argument("--port", default=8019, type=int)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), Handler) as server:
        url = f"http://127.0.0.1:{server.server_port}"
        print("Alibi Lab running at", url, flush=True)
        if args.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
