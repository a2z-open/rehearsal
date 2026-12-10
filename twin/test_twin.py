"""Smallest checks that fail if twin or verify logic breaks.  Run: python3 twin/test_twin.py"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from twin import twin, ROOT  # noqa: E402
from verify import verify  # noqa: E402

managers = json.load(open(os.path.join(ROOT, "data", "managers.json")))
counts = [row["count"] for row, _ in twin(managers)]
assert counts == [6, 4, 5], counts  # altimeter x tiger, altimeter x coatue, coatue x tiger

tw = {"pairs": [row for row, _ in twin(managers)]}
mock = json.load(open(os.path.join(ROOT, "data", "mock_run.json")))
assert verify(mock, tw)[1]                                    # mock run passes
assert not verify({"pairs": []}, tw)[1]                       # empty run fails
bad = json.loads(json.dumps(mock)); bad["pairs"][0]["decrypted"] = 6.02
assert not verify(bad, tw)[1]                                 # error over 0.01 fails
swapped = json.loads(json.dumps(mock))
for p in swapped["pairs"]: p["a"], p["b"] = p["b"], p["a"]
assert verify(swapped, tw)[1]                                 # pair order a/b doesn't matter
print("ok")
