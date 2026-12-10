"""Smallest checks that fail if twin or verify logic breaks.  Run: python3 twin/test_twin.py"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from twin import twin, ROOT  # noqa: E402
from verify import verify, run_problems  # noqa: E402
from check_source import top_ten, ETF_ISSUER  # noqa: E402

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

assert run_problems(mock)                                     # the mock run is never valid proof
real = dict(mock, mock=False, state="done", job_id="j1")
assert not run_problems(real)
assert run_problems(dict(real, state="failed"))               # unfinished runs are not proof
assert run_problems(dict(real, job_id=None))                  # fog run needs a job id
wrong_count = json.loads(json.dumps(mock)); wrong_count["pairs"][0]["count"] = 5
assert not verify(wrong_count, tw)[1]                         # UI count disagrees -> fail
no_match = json.loads(json.dumps(mock)); no_match["pairs"][0]["match"] = False
assert not verify(no_match, tw)[1]
null_dec = json.loads(json.dumps(mock)); null_dec["pairs"][0]["decrypted"] = None
assert not verify(null_dec, tw)[1]                            # null decrypted -> FAIL, no crash

# check_source: missing sshPrnamtType row is skipped, not a crash; ETFs by name are excluded
xml = b"""<informationTable xmlns="x"><infoTable><nameOfIssuer>NVIDIA CORPORATION</nameOfIssuer>
<titleOfClass>COM</titleOfClass><cusip>67066g104</cusip><value>5</value>
<shrsOrPrnAmt><sshPrnamtType>SH</sshPrnamtType></shrsOrPrnAmt></infoTable>
<infoTable><nameOfIssuer>INVESCO QQQ TR</nameOfIssuer><titleOfClass>UNIT SER 1</titleOfClass>
<cusip>46090E103</cusip><value>9</value><shrsOrPrnAmt><sshPrnamtType>SH</sshPrnamtType></shrsOrPrnAmt></infoTable>
<infoTable><nameOfIssuer>ISHARES TR</nameOfIssuer><titleOfClass>CORE S&amp;P 500</titleOfClass>
<cusip>464287200</cusip><value>9</value><shrsOrPrnAmt><sshPrnamtType>SH</sshPrnamtType></shrsOrPrnAmt></infoTable>
<infoTable><nameOfIssuer>ODD ROW INC</nameOfIssuer><titleOfClass>COM</titleOfClass>
<cusip>000000000</cusip><value>9</value></infoTable></informationTable>"""
assert top_ten(xml) == [("67066G104", 5, "NVIDIA CORPORATION")], top_ten(xml)
assert not ETF_ISSUER.search("NVIDIA CORPORATION") and not ETF_ISSUER.search("META PLATFORMS INC")
print("ok")
