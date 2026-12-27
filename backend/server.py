"""Serves the frontend, the list of files and the scan"""

import json
import os
import signal
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from scan import LIBRARY, Scanner

FRONTEND = Path(__file__).parent.parent / "frontend"
scanner = Scanner()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=FRONTEND)

    def do_GET(self):
        if self.path == "/api/library":
            self.send(LIBRARY.read_bytes() if LIBRARY.exists() else b'{"files": []}')
        elif self.path == "/api/scan":
            self.send(json.dumps(scanner.status()).encode())
        else:
            super().do_GET()

    def do_POST(self):
        if self.path != "/api/scan":
            return self.send_error(404)
        scanner.start()
        self.send(b"{}")

    def send(self, body):
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(os.getenv("PORT", "8080"))
    signal.signal(signal.SIGTERM, lambda *_: os._exit(0))  # containers don't stop without it
    threading.Thread(target=scanner.daily, daemon=True).start()
    print(f"Open port {port}", flush=True)
    ThreadingHTTPServer(("", port), Handler).serve_forever()
