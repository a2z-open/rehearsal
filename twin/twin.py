"""Plaintext twin: the answer the encrypted run is checked against.

Counts shared top-ten slots per pair, in the order of data/managers.json "pairs",
and writes out/twin.json.  Shared stock names go to the terminal only, never to a file.

Usage: python3 twin/twin.py
"""
import json
import os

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
    managers = json.load(open(os.path.join(ROOT, "data", "managers.json")))
    for m in managers["managers"]:  # the encoding needs ten distinct slots per manager
        if len({p["slot"] for p in m["top10"]}) != 10:
            raise SystemExit(f"{m['id']}: top10 must hold ten distinct slots")
    rows = twin(managers)
    for row, shared in rows:
        print(f"{row['a']:>10} x {row['b']:<8} {row['count']}  ({', '.join(shared)})")
    os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
    with open(os.path.join(ROOT, "out", "twin.json"), "w") as f:
        json.dump({"pairs": [row for row, _ in rows]}, f, indent=2)
    print("wrote out/twin.json")


if __name__ == "__main__":
    main()
