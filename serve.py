"""Live preview: serves the dashboard at http://localhost:8765 and refreshes the
browser tab by itself whenever something changes.

- Page design or scoring code changed (src folder, config.json, run_daily.py):
  the dashboard is rebuilt from saved data in a few seconds, no downloads.
- The daily run finished: the open tab picks up the new dashboard.

Start it with preview.bat. Close the black window to stop it.
Only this computer can open the page (it listens on 127.0.0.1).
"""
import http.server
import subprocess
import sys
import threading
import time
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DEMO = "--demo" in sys.argv
OUT = ROOT / ("output_demo" if DEMO else "output")
PAGE = OUT / "dashboard.html"
PORT = 8765

RELOAD = b"""<script>
(function(){
  var KEY = "idx-preview-scroll";
  try { var y = sessionStorage.getItem(KEY); if (y) { window.scrollTo(0, +y); sessionStorage.removeItem(KEY); } } catch (e) {}
  var seen = null;
  setInterval(function(){
    fetch("/__version", {cache: "no-store"}).then(function(r){ return r.text(); }).then(function(v){
      if (seen === null) { seen = v; return; }
      if (v !== seen) { try { sessionStorage.setItem(KEY, String(window.scrollY)); } catch (e) {} location.reload(); }
    }).catch(function(){});
  }, 1000);
})();
</script>"""



def version():
    try:
        return str(PAGE.stat().st_mtime_ns)
    except FileNotFoundError:
        return "none"


def watched():
    files = list((ROOT / "src").glob("*.py")) + list((ROOT / "src").glob("*.html"))
    files += [ROOT / "config.json", ROOT / "run_daily.py"]
    return {f: f.stat().st_mtime_ns for f in files if f.exists()}


def rebuild():
    args = [sys.executable, str(ROOT / "run_daily.py"), "--offline"] + (["--demo"] if DEMO else [])
    print(time.strftime("%H:%M:%S"), "Change found, rebuilding the dashboard...", flush=True)
    t = time.time()
    r = subprocess.run(args, cwd=ROOT, capture_output=True, text=True)
    if r.returncode == 0:
        print(time.strftime("%H:%M:%S"), f"Updated in {time.time() - t:.1f} s. The browser tab refreshes by itself.", flush=True)
    else:
        tail = (r.stdout + r.stderr).strip().splitlines()[-15:]
        print(time.strftime("%H:%M:%S"), "Rebuild FAILED. The browser keeps showing the last good version.", flush=True)
        print("\n".join(tail), flush=True)


def watch():
    last = watched()
    while True:
        time.sleep(1)
        now = watched()
        if now != last:
            time.sleep(0.5)  # let all files finish saving
            last = watched()
            rebuild()


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(OUT), **kw)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/__version":
            body = version().encode()
        elif path in ("/", "/dashboard.html"):
            if not PAGE.exists():
                body = (b"<p style='font:20px sans-serif;padding:2em'>No dashboard yet. "
                        b"Run run_now.bat once, then reload this page.</p>" + RELOAD)
            else:
                html = PAGE.read_bytes()
                i = html.rfind(b"</body>")
                body = html[:i] + RELOAD + html[i:] if i >= 0 else html + RELOAD
        else:
            return super().do_GET()
        self.send_response(200)
        self.send_header("Content-Type", "text/plain" if path == "/__version" else "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def main():
    try:
        server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    except OSError:
        print(f"Port {PORT} is busy. The preview is probably already running: open http://localhost:{PORT}")
        webbrowser.open(f"http://localhost:{PORT}")
        input("Press Enter to close.")
        return
    if not PAGE.exists() and (ROOT / ("data_demo" if DEMO else "data") / "idx.sqlite").exists():
        rebuild()
    threading.Thread(target=watch, daemon=True).start()
    url = f"http://localhost:{PORT}"
    print(f"IDX Screener preview running at {url}")
    print("Leave this window open. Any change to the page or scoring shows up in the browser within a few seconds.")
    print("Close this window to stop the preview.\n", flush=True)
    if "--no-browser" not in sys.argv:
        webbrowser.open(url)
    server.serve_forever()


if __name__ == "__main__":
    main()
