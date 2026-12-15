#!/usr/bin/env python3
"""The local API the web app talks to. Port 8787, this machine only.

  GET  /api/managers   data/managers.json
  GET  /api/run        the current run, in the shape of data/mock_run.json
  POST /api/run        {"mode": "fog" | "sim" | "replay"} starts a run. 409 if one is already running.
                       "replay" is always accepted: it stops a live run and plays the saved Fog run.

Start it with:  python3 run/serve.py
"""
import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import pipeline

PORT = 8787
MODES = ("fog", "sim", "replay")
worker = None
worker_lock = threading.Lock()


def current_run():
    if pipeline.RUN_FILE.exists():
        return json.loads(pipeline.RUN_FILE.read_text())
    return pipeline.new_run(None)


def start(mode):
    """Returns (status, run). Only one run at a time: they all use out/work."""
    global worker
    with worker_lock:
        if mode == "replay":
            pipeline.cancel()  # the fallback must work while a Fog run is stuck
        elif (worker and worker.is_alive()) or pipeline.busy():
            return 409, current_run()
        first = pipeline.new_run(mode, "running")
        pipeline.write_run(first)
        worker = threading.Thread(target=pipeline.replay if mode == "replay" else lambda: pipeline.run(mode), daemon=True)
        worker.start()
        return 202, first


class Api(BaseHTTPRequestHandler):
    def reply(self, status, body):
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Access-Control-Allow-Origin", "*")  # the web app's dev server is another port
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.reply(204, {})

    def do_GET(self):
        path = self.path.split("?")[0].rstrip("/")
        if path == "/api/managers":
            self.reply(200, pipeline.load_managers())
        elif path == "/api/run":
            self.reply(200, current_run())
        else:
            self.reply(404, {"error": "unknown path"})

    def do_POST(self):
        if self.path.split("?")[0].rstrip("/") != "/api/run":
            return self.reply(404, {"error": "unknown path"})
        try:
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length") or 0)) or b"{}")
            mode = body.get("mode", "fog")
        except (ValueError, AttributeError):
            return self.reply(400, {"error": "the body must be JSON like {\"mode\": \"fog\"}"})
        if mode not in MODES:
            return self.reply(400, {"error": f"mode must be one of {', '.join(MODES)}"})
        self.reply(*start(mode))

    def log_message(self, fmt, *args):
        if self.command != "GET":  # the web app polls GET /api/run twice a second
            super().log_message(fmt, *args)


if __name__ == "__main__":
    stale = current_run()
    if stale["state"] == "running":  # left behind by a run that was killed
        stale["state"], stale["error"] = "failed", "The run was interrupted."
        pipeline.write_run(stale)
    print(f"Umbra API on http://localhost:{PORT}  (GET /api/managers, GET /api/run, POST /api/run)")
    try:
        ThreadingHTTPServer(("127.0.0.1", PORT), Api).serve_forever()
    except KeyboardInterrupt:
        pipeline.cancel()  # the run's program has its own session, so Ctrl-C does not reach it (or its Fog job)
