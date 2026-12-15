#!/usr/bin/env python3
"""Run Umbra from the command line.

  run/run_all.sh              one run with the server step on the Fog (needs `fog login` once)
  run/run_all.sh --sim        server step on the local simulator, recorded the way the Fog run is
  run/run_all.sh --sim-full   local simulator with a real-math record
  run/run_all.sh --cpu        plain OpenFHE on this CPU, no trace
  run/run_all.sh --replay     play back the last good Fog run
  run/run_all.sh --runs 3     repeat and report the median wall time in out/timing.json
  run/run_all.sh --mult       Fog login check: the niobium-client multiply example must print 91
"""
import argparse
import json
import re
import shutil
import statistics
import subprocess
import sys

import pipeline


def mult_check(mode):
    """7 x 13 through the niobium-client example. Proves the Fog account works before our own job runs."""
    ex = pipeline.NB / "build" / "examples"
    if pipeline.busy():  # the check empties out/work, which would break the run that is using it
        sys.exit("Another run is using out/work. Wait for it to finish.")
    shutil.rmtree(pipeline.WORK, ignore_errors=True)
    pipeline.WORK.mkdir(parents=True)
    server = [str(ex / "mult_server"), "keys"] + pipeline.SERVER_FLAGS[mode]
    if mode == "fog":
        server = pipeline.fog_cmd() + ["submit"] + server
    text = ""
    for cmd in ([str(ex / "mult_client"), "keys", "7", "13"], server, [str(ex / "mult_decrypt"), "keys"]):
        print("\n==", " ".join(cmd), flush=True)
        done = subprocess.run(cmd, cwd=pipeline.WORK, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        print(done.stdout, end="")
        text += done.stdout
        if done.returncode != 0:
            sys.exit(f"failed with exit {done.returncode}")
    job = re.search(r"\[fog\] assigned (\S+) ->", text)
    print("\nFog job:", job.group(1) if job else "none (local run)")
    sys.exit(0 if "[PASS]" in text else "the multiply check did not pass")


def show(run):
    for s in run["steps"]:
        print(f"  {s['state']:8} {s['seconds'] if s['seconds'] is not None else '-':>8}  {s['label']}")
    if run["state"] == "failed":
        print("FAILED:", run["error"])
        return
    print(f"  job {run['job_id']}   up {run['up_bytes'] / 2**20:.1f} MiB   down {run['down_bytes'] / 2**20:.1f} MiB   total {run['total_seconds']} s")
    for p in run["pairs"]:
        print(f"  {p['a']:10} {p['b']:10} decrypted {p['decrypted']:.6f}   plaintext answer {p['twin']}   error {p['abs_error']:g}   "
              f"{'MATCH' if p['match'] else 'MISMATCH'}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    where = ap.add_mutually_exclusive_group()
    where.add_argument("--sim", dest="mode", action="store_const", const="sim")
    where.add_argument("--sim-full", "--local", dest="mode", action="store_const", const="sim-full")
    where.add_argument("--cpu", dest="mode", action="store_const", const="cpu")
    where.add_argument("--replay", dest="mode", action="store_const", const="replay")
    ap.add_argument("--mult", action="store_true")
    ap.add_argument("--runs", type=int, default=1)
    args = ap.parse_args()
    mode = args.mode or "fog"

    if args.mult:
        if mode in ("cpu", "replay"):
            sys.exit("the multiply check runs on the Fog, or locally with --sim or --sim-full")
        mult_check(mode)
    if mode == "replay":
        show(pipeline.replay())
        return

    runs = []
    for n in range(args.runs):
        print(f"\nrun {n + 1} of {args.runs} ({mode})", flush=True)
        runs.append(pipeline.run(mode))
        show(runs[-1])
    good = [r for r in runs if r["state"] == "done" and all(p["match"] for p in r["pairs"])]
    if args.runs > 1 and good:
        totals = [r["total_seconds"] for r in good]
        timing = {"mode": mode, "runs": len(good), "totals_s": totals, "median_s": statistics.median(totals),
                  "job_ids": [r["job_id"] for r in good]}
        (pipeline.OUT / "timing.json").write_text(json.dumps(timing, indent=2) + "\n")
        print("\n" + json.dumps(timing, indent=2))
    sys.exit(0 if len(good) == len(runs) else 1)


if __name__ == "__main__":
    main()
