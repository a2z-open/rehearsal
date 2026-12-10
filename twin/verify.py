"""Check an encrypted run against the plaintext twin.

Prints one row per pair (decrypted value, twin, error) and exits 0 only if every
pair rounds to the twin and every error is under 0.01.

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
        err = abs(r["decrypted"] - want[key])
        passed = round(r["decrypted"]) == want[key] and err < TOL
        rows.append((p["a"], p["b"], r["decrypted"], want[key], err, passed))
        ok = ok and passed
    return rows, ok


def main():
    run_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "out", "run.json")
    twin_path = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "out", "twin.json")
    run, twin = json.load(open(run_path)), json.load(open(twin_path))
    rows, ok = verify(run, twin)
    print(f"mode: {run.get('mode')}   job: {run.get('job_id')}   state: {run.get('state')}")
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
