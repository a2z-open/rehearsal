"""Plaintext twin: the answer the encrypted run is checked against.

Counts shared top-ten slots per pair, in the order of the managers file's "pairs",
and writes the counts.  Shared stock names go to the terminal only, never to a file.

Usage: python3 twin/twin.py [managers_file [output_file]]
  python3 twin/twin.py                              data/managers.json -> out/twin.json
  python3 twin/twin.py data/managers_june.json      -> out/twin_june.json
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def twin(managers):
    by_id = {m["id"]: m for m in managers["managers"]}
    out = []
    for a, b in managers["pairs"]:
        sa = {p["slot"]: p["label"] for p in by_id[a]["top10"]}
        sb = {p["slot"] for p in by_id[b]["top10"]}
        shared = sorted(sa[s] for s in sa.keys() & sb)
        out.append(({"a": a, "b": b, "count": len(shared)}, shared))
    return out


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "data", "managers.json")
    # Output name follows the input (managers_june.json -> out/twin_june.json), so a June
    # run never overwrites the September answer key in out/twin.json.
    default_dst = os.path.join(ROOT, "out", os.path.basename(src).replace("managers", "twin", 1))
    dst = sys.argv[2] if len(sys.argv) > 2 else default_dst
    managers = json.load(open(src))
    for m in managers["managers"]:  # the encoding needs ten distinct slots per manager
        if len({p["slot"] for p in m["top10"]}) != 10:
            raise SystemExit(f"{m['id']}: top10 must hold ten distinct slots")
    rows = twin(managers)
    for row, shared in rows:
        print(f"{row['a']:>10} x {row['b']:<8} {row['count']}  ({', '.join(shared)})")
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    with open(dst, "w") as f:
        json.dump({"pairs": [row for row, _ in rows]}, f, indent=2)
    print(f"wrote {os.path.relpath(dst, ROOT)}")


if __name__ == "__main__":
    main()
