"""Check an encrypted run against the plaintext twin.

Prints one row per pair (decrypted value, twin, error) and exits 0 only if the run
is a finished real run (not the mock), every pair rounds to the twin with error
under 0.01, and the run's own count and match fields agree.

Usage: python3 twin/verify.py [out/run.json [out/twin.json]]
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOL = 0.01


def verify(run, twin):
    """Returns (rows, ok). Each row: (a, b, decrypted, twin, error, passed)."""
    want = {frozenset((p["a"], p["b"])): p["count"] for p in twin["pairs"]}
    got = {frozenset((p["a"], p["b"])): p for p in run.get("pairs", [])}
    rows, ok = [], bool(want)
    for p in twin["pairs"]:
        key = frozenset((p["a"], p["b"]))
        r = got.get(key)
        if r is None:
            rows.append((p["a"], p["b"], None, want[key], None, False))
            ok = False
            continue
        dec = r.get("decrypted")
        err = None if dec is None else abs(dec - want[key])
        # The UI shows count and match, so they must agree with the twin too.
        passed = (err is not None and err < TOL and round(dec) == want[key]
                  and r.get("count") == want[key] and r.get("match") is True)
        rows.append((p["a"], p["b"], dec, want[key], err, passed))
        ok = ok and passed
    return rows, ok


def run_problems(run):
    """Reasons this run can't count as proof, whatever its pairs say."""
    problems = []
    if run.get("mock"):
        problems.append("this is the mock run, not a real encrypted run")
    if run.get("state") != "done":
        problems.append(f"run state is {run.get('state')!r}, not 'done'")
    if run.get("mode") == "fog" and not run.get("job_id"):
        problems.append("fog run has no job_id")
    return problems


def main():
    run_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "out", "run.json")
    twin_path = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "out", "twin.json")
    # Neither file is in the repo, so a fresh checkout gets told what to run, not a traceback.
    for path, how in ((run_path, "start a run first: ./run/run_all.sh (add --replay to play the saved Fog run)"),
                      (twin_path, "make the plaintext answer first: python3 twin/twin.py")):
        if not os.path.exists(path):
            sys.exit(f"no file at {path}; {how}")
    run, twin = json.load(open(run_path)), json.load(open(twin_path))
    rows, ok = verify(run, twin)
    problems = run_problems(run)
    ok = ok and not problems
    print(f"mode: {run.get('mode')}   job: {run.get('job_id')}   state: {run.get('state')}")
    for p in problems:
        print(f"NOT VALID: {p}")
    print(f"{'pair':<22}{'decrypted':>12}{'twin':>6}{'error':>10}  result")
    for a, b, dec, tw, err, passed in rows:
        d = "missing" if dec is None else f"{dec:.5f}"
        e = "" if err is None else f"{err:.5f}"
        print(f"{a + ' x ' + b:<22}{d:>12}{tw:>6}{e:>10}  {'PASS' if passed else 'FAIL'}")
    print(f"{sum(r[5] for r in rows)}/{len(rows)} pairs match, max error "
          f"{max((r[4] for r in rows if r[4] is not None), default=float('nan')):.5f}")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
