"""Start the prebuilt BRO desktop locally without installing npm packages."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from webbrowser import open_new_tab

class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".wasm": "application/wasm", ".js": "text/javascript"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Permissions-Policy", "camera=(self), microphone=()")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)
        return None

if __name__ == "__main__":
    folder = Path(__file__).resolve().parent / "web" / "dist"
    if not (folder / "index.html").is_file():
        raise SystemExit("Please run npm ci && npm run build first.")
    handler = partial(Handler, directory=str(folder))
    with ThreadingHTTPServer(("127.0.0.1", 4173), handler) as server:
        url = "http://127.0.0.1:4173/"
        print(f"BRO · {url}  (Ctrl+C to stop)", flush=True)
        open_new_tab(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
