#!/usr/bin/env python3
"""One REHEARSAL round trip: client, server, decrypt. Times each step, writes out/timing.json.

  run/run_all.sh              REHEARSAL binaries from fhe/build, server on the Fog
  run/run_all.sh --local      server on the local simulator instead (no Fog login needed)
  run/run_all.sh --mult       the niobium-client mult example instead (pipeline check)
  run/run_all.sh --runs 3     repeat, timing.json holds the median run

CLI contract for fhe/build binaries (all run with cwd = out/work):
  client  keys <X.txt>    writes keys/{cc,pk,sk,ct_x}.bin
  server  keys <M.txt>    reads keys/ct_x.bin, writes keys/ct_result.bin
  decrypt keys <R.txt>    writes R.txt, one value per line
A client that prints "keygen_s=<sec>" and "encrypt_s=<sec>" gets them split out in timing.json.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NB = Path(os.environ.get("NIOBIUM_CLIENT_DIR", ROOT.parent / "niobium-client"))
OUT = ROOT / "out"
WORK = OUT / "work"


def preset(mult):
    if mult:
        ex = NB / "build" / "examples"
        return {
            "client": [ex / "mult_client", "keys", "7", "13"],
            "server": [ex / "mult_server", "keys"],
            "decrypt": [ex / "mult_decrypt", "keys"],
            "up": ["keys/ct_a.bin", "keys/ct_b.bin", "keys/mk.bin"],
            "down": ["keys/ct_result.bin"],
        }
    b = ROOT / "fhe" / "build"
    return {
        "client": [b / "client", "keys", ROOT / "data" / "X.txt"],
        "server": [b / "server", "keys", ROOT / "data" / "M.txt"],
        "decrypt": [b / "decrypt", "keys", OUT / "R.txt"],
        "up": ["keys/ct_x.bin"],
        "down": ["keys/ct_result.bin"],
    }


def fog_cmd():
    found = shutil.which("fog")
    return [found] if found else [sys.executable, str(NB / "scripts" / "fog")]


def step(name, cmd):
    cmd = [str(c) for c in cmd]
    print(f"\n== {name}: {' '.join(cmd)}", flush=True)
    start = time.perf_counter()
    proc = subprocess.Popen(cmd, cwd=WORK, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    text = ""
    for line in proc.stdout:
        sys.stdout.write(line)
        text += line
    code = proc.wait()
    seconds = time.perf_counter() - start
    (OUT / f"{name}.log").write_text(text)
    if code != 0:
        sys.exit(f"{name} failed with exit {code}. Log: {OUT / (name + '.log')}")
    return seconds, text


def mib(files):
    return round(sum((WORK / f).stat().st_size for f in files if (WORK / f).exists()) / 2**20, 2)


def printed_seconds(text, key):
    m = re.search(rf"{key}=([0-9.]+)", text)
    return float(m.group(1)) if m else None


def one_run(p, local):
    shutil.rmtree(WORK, ignore_errors=True)
    WORK.mkdir(parents=True)

    client_s, client_out = step("client", p["client"])
    server = p["server"] if local else fog_cmd() + ["submit", *p["server"], "--hollow", "--target=FOG"]
    server_s, server_out = step("server", server)
    decrypt_s, _ = step("decrypt", p["decrypt"])

    job = re.search(r"\[fog\] assigned (\S+) ->", server_out)
    job_id = job.group(1) if job else None
    if job_id:
        got = subprocess.run(fog_cmd() + ["get", job_id], capture_output=True, text=True)
        (OUT / "job.json").write_text(got.stdout)

    return {
        "mode": "local" if local else "fog",
        "job_id": job_id,
        "client_s": round(client_s, 3),
        "keygen_s": printed_seconds(client_out, "keygen_s"),
        "encrypt_s": printed_seconds(client_out, "encrypt_s"),
        "up_MiB": mib(p["up"]),
        "server_s": round(server_s, 3),
        "down_MiB": mib(p["down"]),
        "decrypt_s": round(decrypt_s, 3),
        "total_s": round(client_s + server_s + decrypt_s, 3),
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--mult", action="store_true")
    ap.add_argument("--local", action="store_true")
    ap.add_argument("--runs", type=int, default=1)
    args = ap.parse_args()

    p = preset(args.mult)
    for name in ("client", "server", "decrypt"):
        if not Path(p[name][0]).exists():
            sys.exit(f"missing binary: {p[name][0]}")

    OUT.mkdir(exist_ok=True)
    runs = [one_run(p, args.local) for _ in range(args.runs)]
    runs.sort(key=lambda r: r["total_s"])
    result = dict(runs[(len(runs) - 1) // 2], app="mult" if args.mult else "rehearsal",
                  totals_s=[r["total_s"] for r in runs])
    (OUT / "timing.json").write_text(json.dumps(result, indent=2) + "\n")
    print("\n" + json.dumps(result, indent=2))
    print(f"\nwrote {OUT / 'timing.json'}")


if __name__ == "__main__":
    main()
