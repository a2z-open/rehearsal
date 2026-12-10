"""Build data/managers_june.json: the same three managers' top ten on June 30, 2026.

Same shape as data/managers.json. Rebuilt from each manager's Q2 13F filing with the
ranking rule in check_source.py. Slots use the Q3 public list (the Q2 list exists only
as a PDF), so a stock has the same slot in both quarters. Cross-checks the top tens
against the fixture's earlier_public_comparison (Altimeter, Tiger; 5 shared).

Usage: python3 twin/build_june.py
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_source import ROOT, fetch, ranked, slot_index  # noqa: E402
from twin import twin  # noqa: E402

# The fixture lists the June filings for Altimeter and Tiger; Coatue's is not in it.
FIXTURE_IDS = {"Altimeter Capital Management": "altimeter", "Tiger Global Management": "tiger"}
COATUE_JUNE_XML = ("https://www.sec.gov/Archives/edgar/data/1135730/"
                   "000091957426005478/infotable.xml")  # 13F-HR 0000919574-26-005478, filed 2026-08-14
SUFFIXES = {"INC", "CORP", "CORPORATION", "CO", "LTD", "PLC", "NV", "SA", "HLDGS", "HOLDINGS",
            "GROUP", "CL", "A", "B", "C", "COM", "NEW", "DEL", "INTL", "CAP", "MFG"}


def label_for(cusip, issuer, known):
    if cusip in known:
        return known[cusip]
    words = issuer.replace(".", "").replace(",", "").split()
    while len(words) > 1 and words[-1] in SUFFIXES:  # trailing suffixes only, never inner words
        words.pop()
    return " ".join(w.capitalize() for w in words) or issuer


def main():
    sept = json.load(open(os.path.join(ROOT, "data", "managers.json")))
    src = json.load(open(os.path.join(ROOT, "data", "source", "september-2026-fund-overlap.json")))
    enc = src["encoding"]
    slots = slot_index(fetch(enc["public_dictionary"]), enc["dictionary_sha256"])
    known = {p["cusip"]: p["label"] for m in sept["managers"] for p in m["top10"]}

    earlier = src["earlier_public_comparison"]
    urls, expected = {"coatue": COATUE_JUNE_XML}, {}
    for name, ref in earlier["managers"].items():
        if name not in FIXTURE_IDS:
            sys.exit(f"fixture manager {name!r} is not in FIXTURE_IDS; add its manager id")
        urls[FIXTURE_IDS[name]] = ref["sec_holdings_xml"]
        expected[FIXTURE_IDS[name]] = ref["top_ten_cusips_by_value"]

    # Same keys as data/managers.json, nothing extra, so the UI types fit both quarters.
    june = {k: v for k, v in sept.items() if k != "managers"}
    june.update(positions_as_of="2026-06-30", filings_published="2026-08-14")
    june["managers"] = []
    for m in sept["managers"]:
        rows = ranked(fetch(urls[m["id"]]))
        top = []
        for rank, (cusip, value, issuer) in enumerate(rows[:10], 1):
            if cusip not in slots:
                sys.exit(f"{m['id']}: {cusip} {issuer} is not in the public list")
            top.append({"rank": rank, "label": label_for(cusip, issuer, known), "security": issuer,
                        "cusip": cusip, "value_usd": value, "slot": slots[cusip]})
        june["managers"].append({**{k: m[k] for k in ("id", "name", "short", "role")},
                                 "reported_longs_usd": sum(v for _, v, _ in rows), "top10": top})

    # Every check runs on the in-memory data; the file is written only if all pass.
    for m in june["managers"]:
        if m["id"] in expected:
            got = [p["cusip"] for p in m["top10"]]
            if got != expected[m["id"]]:
                sys.exit(f"{m['id']}: June top ten differs from fixture\n  got  {got}\n  want {expected[m['id']]}")
            print(f"{m['short']:<14}June top ten matches the fixture")
    rows = twin(june)
    for row, shared in rows:
        print(f"{row['a']:>10} x {row['b']:<8} {row['count']}  ({', '.join(shared)})")
    alt_tiger = next(r["count"] for r, _ in rows if {r["a"], r["b"]} == {"altimeter", "tiger"})
    if alt_tiger != earlier["expected_plaintext_pair_count"]:
        sys.exit(f"altimeter x tiger = {alt_tiger}, fixture expects {earlier['expected_plaintext_pair_count']}")

    with open(os.path.join(ROOT, "data", "managers_june.json"), "w") as f:
        json.dump(june, f, indent=2)
        f.write("\n")
    print("wrote data/managers_june.json")

if __name__ == "__main__":
    main()
