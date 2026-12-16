#!/usr/bin/env python3
"""The Umbra pipeline: one encrypted check, from key generation to decrypted counts.

Each party gets its own folder under out/work:
  pension/        the keys. The only place sk.bin exists.
  manager_<id>/   one manager's ten slots and its encrypted list.
  evaluator/      the encrypted lists and the pension's public key. No secret key, no evaluation key.

The run is written to out/run.json after every change, in the shape of data/mock_run.json.
"""
import fcntl
import hashlib
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
from contextlib import contextmanager
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NB = Path(os.environ.get("NIOBIUM_CLIENT_DIR", ROOT.parent / "niobium-client"))
BUILD = ROOT / "fhe" / "build"
OUT = ROOT / "out"
WORK = OUT / "work"
RUN_FILE = OUT / "run.json"
LAST_FOG = OUT / "last_fog_run.json"
# A real Fog run kept in the repo, so replay also works on a computer that has never reached the Fog.
SAVED_FOG = ROOT / "data" / "saved_fog_run.json"

# How the server step runs in each mode. "fog" also wraps the command in `fog submit`.
SERVER_FLAGS = {"fog": ["--hollow", "--target=FOG"], "sim": ["--hollow"], "sim-full": [], "cpu": ["--cpu"]}

# The compute step is named after where it really ran, so a local run is never shown as a Fog run.
COMPUTE = {"fog": ("fog", "Fog"), "replay": ("fog", "Fog"), "sim": ("simulator", "The local simulator"),
           "sim-full": ("simulator", "The local simulator"), "cpu": ("cpu", "This computer")}
# The longest the server step may take before the run is marked failed. The Fog queue length is not ours to control.
COMPUTE_LIMIT_S = int(os.environ.get("UMBRA_COMPUTE_LIMIT_S", "300"))
# A replay shows the saved step times but waits at most this long per step.
REPLAY_STEP_CAP_S = 3.0


def steps_for(mode):
    who, name = COMPUTE.get(mode, COMPUTE["fog"])
    return [
        ("keygen", "pension", "Pension makes its keys"),
        ("encrypt", "managers", "Each manager encrypts its top ten"),
        ("send", "evaluator", "Encrypted lists go to the evaluator"),
        ("compute", who, f"{name} compares the lists while they stay encrypted"),
        ("decrypt", "pension", "Pension decrypts three counts"),
    ]


# Only the newest run may publish. cancel() moves the counter on, so a stopped run's last words are dropped.
_generation = 0
_live = None  # the program running right now, so cancel() can stop it
_live_job = None  # its Fog job, so a stopped run does not keep a Fog worker waiting
_guard = threading.Lock()


def _claim(publish):
    """Returns (publish, current). publish drops a run's words once a newer run starts; current() says
    whether this run is still the newest, so a stopped run also stops doing work, not only talking."""
    global _generation
    with _guard:
        _generation += 1
        mine = _generation
    current = lambda: mine == _generation  # noqa: E731
    return (lambda run: publish(run) if current() else None), current


def cancel():
    """Stop the run in this process, if there is one. Used when the presenter switches to Replay."""
    global _generation
    with _guard:
        _generation += 1
        proc = _live
    if proc:
        _stop(proc)


def _stop(proc):
    """Stop a program and everything it started. The server starts the Fog upload as a child process."""
    global _live_job
    job, _live_job = _live_job, None  # read it first: the run's own thread clears it once the program dies
    try:
        os.killpg(proc.pid, signal.SIGTERM)
    except (ProcessLookupError, PermissionError):
        pass
    if job:  # tell the Fog too, without waiting for its answer
        subprocess.Popen(fog_cmd() + ["cancel", job], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def busy():
    """True while any run, from the command line or the API, is using out/work."""
    OUT.mkdir(exist_ok=True)
    with open(OUT / ".lock", "w") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return True
    return False


def load_managers():
    return json.loads((ROOT / "data" / "managers.json").read_text())


def new_run(mode, state="idle"):
    return {
        "run_id": time.strftime("%Y%m%d-%H%M%S"), "mode": mode, "state": state, "error": None, "job_id": None,
        "steps": [{"id": i, "who": who, "label": label, "state": "waiting", "seconds": None} for i, who, label in steps_for(mode)],
        "managers": [], "up_bytes": None, "down_bytes": None, "total_seconds": None,
        "review_at": load_managers()["review_at"], "pairs": [], "max_abs_error": None,
    }


def write_run(run):
    OUT.mkdir(exist_ok=True)
    tmp = RUN_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(run, indent=2) + "\n")
    os.replace(tmp, RUN_FILE)  # readers never see a half-written file


def fog_cmd():
    found = shutil.which("fog")
    return [found] if found else [sys.executable, str(NB / "scripts" / "fog")]


def call(cmd, log_name, on_line=None, limit_s=None, current=None):
    """Run one program inside out/work. Raises with the end of its output if it fails or runs past limit_s.
    current() is the run's own "am I still the newest run" check, from _claim."""
    global _live
    proc = subprocess.Popen([str(c) for c in cmd], cwd=WORK, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                            start_new_session=True)  # its own process group, so _stop reaches its children too
    _live = proc
    if current and not current():  # cancel() ran before _live pointed here, so it could not stop this program
        _stop(proc)
    timer = threading.Timer(limit_s, _stop, [proc]) if limit_s else None
    if timer:
        timer.start()
    lines = []
    try:
        for line in proc.stdout:
            lines.append(line)
            if on_line:
                on_line(line)
        code = proc.wait()
    except BaseException:  # Ctrl-C lands here. The program has its own session, so the terminal's signal never reaches it
        if timer:
            timer.cancel()  # a waiting timer would keep the command line from returning for up to limit_s
        _stop(proc)
        raise
    finally:
        _live = None
        globals()["_live_job"] = None
    if timer:
        timed_out = not timer.is_alive()
        timer.cancel()
        if timed_out and code != 0:
            raise RuntimeError(f"{Path(str(cmd[0])).name} gave no result within {limit_s} seconds")
    with open(OUT / f"{log_name}.log", "a") as log:
        log.writelines(lines)
    if code != 0:
        tail = "".join(lines[-6:]).strip() or f"exit {code}"
        raise RuntimeError(f"{Path(str(cmd[0])).name} failed: {tail}")
    return "".join(lines)


def fog_parts(seconds, start, marks):
    """Where a Fog step's seconds went, from the moments its own lines arrived. The parts add up to the step.
    Returns None unless every mark is there and in order, so a part is never guessed."""
    try:
        at = [marks[k] - start for k in ("assigned", "recorded", "uploaded")]
    except KeyError:
        return None
    if not 0 <= at[0] <= at[1] <= at[2] <= seconds:
        return None
    first = [round(at[0], 3), round(at[1] - at[0], 3), round(at[2] - at[1], 3)]
    names = [("Fog worker", "Asking for a Fog worker and getting one"), ("Record job", "Recording the job on this computer"),
             ("Upload", "Packing and uploading the encrypted files"), ("Fog + results", "Fog computes and sends the results back")]
    return [{"short": short, "label": label, "seconds": s}
            for (short, label), s in zip(names, first + [round(seconds - sum(first), 3)])]


@contextmanager
def timed(run, step_id, publish):
    step = next(s for s in run["steps"] if s["id"] == step_id)
    step["state"] = "running"
    publish(run)
    start = time.perf_counter()
    try:
        yield
    except BaseException:  # Ctrl-C too
        step["state"] = "failed"
        raise
    step["seconds"] = round(time.perf_counter() - start, 3)
    step["state"] = "done"
    publish(run)


def twin_counts(data):
    """The plaintext answer per pair. Uses the Data role's twin when it exists."""
    script = ROOT / "twin" / "twin.py"
    if script.exists():
        try:
            subprocess.run([sys.executable, str(script)], cwd=ROOT, check=True, capture_output=True, timeout=60)
            return {(p["a"], p["b"]): p["count"] for p in json.loads((OUT / "twin.json").read_text())["pairs"]}
        except Exception as e:  # a broken twin script must not stop a run
            print(f"twin/twin.py did not give counts ({e}); counting from data/managers.json", file=sys.stderr)
    slots = {m["id"]: {t["slot"] for t in m["top10"]} for m in data["managers"]}
    return {(a, b): len(slots[a] & slots[b]) for a, b in data["pairs"]}


def run(mode, publish=write_run):
    """One full run. Returns the finished run. A failure ends with state "failed" and the reason in "error"."""
    OUT.mkdir(exist_ok=True)
    lock = open(OUT / ".lock", "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:  # say so without touching the other run's out/run.json
        lock.close()
        blocked = new_run(mode, "failed")
        blocked["error"] = "Another run is using out/work. Wait for it to finish."
        return blocked
    publish, current = _claim(publish)
    data = load_managers()
    ids = [m["id"] for m in data["managers"]]
    result = new_run(mode, "running")
    started = time.perf_counter()

    def step(step_id):
        """A step of this run. A run that Replay took over stops here instead of going on to the next step."""
        if not current():
            raise RuntimeError("Stopped: the saved Fog run is being replayed instead.")
        return timed(result, step_id, publish)

    def run_program(cmd, log_name, on_line=None, limit_s=None):
        return call(cmd, log_name, on_line, limit_s, current)
    try:
        for name in ("keygen", "encrypt", "server", "decrypt"):
            if not (BUILD / name).exists():
                raise RuntimeError(f"missing program {BUILD / name}. Run fhe/build.sh first.")
        shutil.rmtree(WORK, ignore_errors=True)
        WORK.mkdir(parents=True)
        for log in OUT.glob("*.log"):
            log.unlink()

        with step("keygen"):
            run_program([BUILD / "keygen", "pension"], "keygen")

        with step("encrypt"):
            for m in data["managers"]:
                home = WORK / f"manager_{m['id']}"
                home.mkdir()
                for f in ("cc.bin", "pk.bin"):  # public material only
                    shutil.copy(WORK / "pension" / f, home)
                (home / "top10.txt").write_text("".join(f"{t['slot']}\n" for t in m["top10"]))
                run_program([BUILD / "encrypt", home.name, f"{home.name}/top10.txt"], "encrypt")
                ct = (home / "ct.bin").read_bytes()
                result["managers"].append({"id": m["id"], "ciphertext_bytes": len(ct), "fingerprint": hashlib.sha256(ct).hexdigest()[:8]})

        with step("send"):
            ev = WORK / "evaluator"
            ev.mkdir()
            # The encrypted lists go to the evaluator, never to the pension: the pension's key could open them.
            for i in ids:
                shutil.copy(WORK / f"manager_{i}" / "ct.bin", ev / f"ct_{i}.bin")
            for f in ("cc.bin", "pk.bin"):  # public material only
                shutil.copy(WORK / "pension" / f, ev)
            (ev / "pairs.txt").write_text("".join(f"{a} {b}\n" for a, b in data["pairs"]))
            result["up_bytes"] = sum(f.stat().st_size for f in ev.glob("*.bin"))

        marks, compute_start = {}, time.perf_counter()
        with step("compute"):
            server = [BUILD / "server", "evaluator", "evaluator/pairs.txt"] + SERVER_FLAGS[mode]
            if mode == "fog":
                server = fog_cmd() + ["submit"] + server

            def watch(line):
                for mark, text in (("assigned", "[fog] assigned"), ("recorded", "Recording stopped"), ("uploaded", "upload complete")):
                    if text in line:
                        marks.setdefault(mark, time.perf_counter())
                queued = re.search(r"\[fog\] queued as ([^\s;]+)", line)
                if queued:  # no worker yet, but the Fog already holds the job: a stop must be able to cancel it
                    globals()["_live_job"] = queued.group(1)
                job = re.search(r"\[fog\] assigned (\S+) ->", line)
                if job:
                    result["job_id"] = job.group(1)
                    globals()["_live_job"] = job.group(1)
                    publish(result)

            log = run_program(server, "server", watch, COMPUTE_LIMIT_S)
            sent = re.search(r"POSTing (\d+) bytes", log)
            if sent:  # what really left for the Fog: the lists, the noise and the recorded job
                result["up_bytes"] = int(sent.group(1))
            if result["job_id"]:  # the job record is bookkeeping: fetch it without making the run wait
                with open(OUT / "job.json", "w") as record:
                    subprocess.Popen(fog_cmd() + ["get", result["job_id"]], stdout=record, stderr=subprocess.DEVNULL)

        compute = next(s for s in result["steps"] if s["id"] == "compute")
        parts = fog_parts(compute["seconds"], compute_start, marks) if mode == "fog" else None
        if parts:  # optional: only a Fog run has these moments
            compute["parts"] = parts

        with step("decrypt"):
            answers = sorted(ev.glob("result_*.bin"))
            for f in answers:
                shutil.copy(f, WORK / "pension")
            result["down_bytes"] = sum(f.stat().st_size for f in answers)
            run_program([BUILD / "decrypt", "pension", "evaluator/pairs.txt", "counts.json"], "decrypt")

        twin = twin_counts(data)
        for p in json.loads((WORK / "counts.json").read_text())["pairs"]:
            expected, got = twin[(p["a"], p["b"])], p["decrypted"]
            result["pairs"].append({
                "a": p["a"], "b": p["b"], "decrypted": round(got, 6), "count": round(got), "twin": expected,
                "abs_error": float(f"{abs(got - expected):.2g}"), "match": abs(got - expected) < 0.01,
                "largest_slot": round(p["largest_slot"], 2),  # one slot on its own is noise, not a 0 or 1
            })
        result["max_abs_error"] = max(p["abs_error"] for p in result["pairs"])
        result["total_seconds"] = round(time.perf_counter() - started, 3)
        result["state"] = "done"
        if mode == "fog" and all(p["match"] for p in result["pairs"]):
            LAST_FOG.write_text(json.dumps(result, indent=2) + "\n")
    except Exception as e:
        result["state"] = "failed"
        result["error"] = str(e)
    except KeyboardInterrupt:  # Ctrl-C on the command line: do not leave out/run.json saying "running"
        result["state"], result["error"] = "failed", "The run was interrupted."
        publish(result)
        raise
    finally:
        lock.close()
    publish(result)
    return result


def replay(publish=write_run):
    """Play the last good Fog run back with its real step times. Marked as a replay throughout."""
    source = LAST_FOG if LAST_FOG.exists() else SAVED_FOG
    if not source.exists():
        failed = new_run("replay", "failed")
        failed["error"] = "No saved Fog run to replay yet."
        publish(failed)
        return failed
    publish, _ = _claim(publish)
    saved = json.loads(source.read_text())
    result = new_run("replay", "running")
    result["replay_of"] = saved["run_id"]
    for step, old in zip(result["steps"], saved["steps"]):
        step["state"] = "running"
        if step["id"] == "compute":
            result["job_id"] = saved["job_id"]
        publish(result)
        time.sleep(min(old["seconds"] or 0, REPLAY_STEP_CAP_S))
        step["seconds"], step["state"] = old["seconds"], "done"
        if old.get("parts"):
            step["parts"] = old["parts"]
        if step["id"] == "encrypt":
            result["managers"] = saved["managers"]
        if step["id"] == "send":
            result["up_bytes"] = saved["up_bytes"]
    for key in ("down_bytes", "pairs", "max_abs_error", "total_seconds"):
        result[key] = saved[key]
    result["state"] = "done"
    publish(result)
    return result
