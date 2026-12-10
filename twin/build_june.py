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

FILINGS = {  # June 30, 2026 13F-HR, filed 2026-08-14 (EDGAR submissions index)
    "altimeter": ("0001541617-26-000008",
                  "https://www.sec.gov/Archives/edgar/data/1541617/000154161726000008/2026altimeterq2.xml"),
    "tiger": ("0000919574-26-005427",
              "https://www.sec.gov/Archives/edgar/data/1167483/000091957426005427/infotable.xml"),
    "coatue": ("0000919574-26-005478",
               "https://www.sec.gov/Archives/edgar/data/1135730/000091957426005478/infotable.xml"),
}
SUFFIXES = {"INC", "CORP", "CORPORATION", "CO", "LTD", "PLC", "NV", "SA", "HLDGS", "HOLDINGS",
            "GROUP", "CL", "A", "B", "C", "COM", "NEW", "DEL", "THE", "INTL", "CAP", "MFG"}


def label_for(cusip, issuer, known):
    if cusip in known:
        return known[cusip]
    words = [w for w in issuer.replace(".", "").replace(",", "").split() if w not in SUFFIXES]
    return " ".join(w.capitalize() for w in words) or issuer


def main():
    sept = json.load(open(os.path.join(ROOT, "data", "managers.json")))
    src = json.load(open(os.path.join(ROOT, "data", "source", "september-2026-fund-overlap.json")))
    enc = src["encoding"]
    slots = slot_index(fetch(enc["public_dictionary"]), enc["dictionary_sha256"])
    known = {p["cusip"]: p["label"] for m in sept["managers"] for p in m["top10"]}

    june = {k: v for k, v in sept.items() if k != "managers"}
    june.update(positions_as_of="2026-06-30", filings_published="2026-08-14",
                slots_from="Q3 2026 public list, so each stock keeps its September slot")
    june["managers"] = []
    for m in sept["managers"]:
        accession, url = FILINGS[m["id"]]
        rows = ranked(fetch(url))
        top = []
        for rank, (cusip, value, issuer) in enumerate(rows[:10], 1):
            if cusip not in slots:
                sys.exit(f"{m['id']}: {cusip} {issuer} is not in the public list")
            top.append({"rank": rank, "label": label_for(cusip, issuer, known), "security": issuer,
                        "cusip": cusip, "value_usd": value, "slot": slots[cusip]})
        june["managers"].append({**{k: m[k] for k in ("id", "name", "short", "role")},
                                 "accession": accession,
                                 "reported_longs_usd": sum(v for _, v, _ in rows), "top10": top})

    # Cross-check against the fixture's own June top tens.
    by_name = {m["name"]: m for m in june["managers"]}
    earlier = src["earlier_public_comparison"]
    for name, ref in earlier["managers"].items():
        m = by_name.get(name) or next(x for x in june["managers"] if x["short"] in name)
        got = [p["cusip"] for p in m["top10"]]
        if got != ref["top_ten_cusips_by_value"]:
            sys.exit(f"{m['id']}: June top ten differs from fixture\n  got  {got}\n  want {ref['top_ten_cusips_by_value']}")
        print(f"{m['short']:<14}June top ten matches the fixture")

    with open(os.path.join(ROOT, "data", "managers_june.json"), "w") as f:
        json.dump(june, f, indent=2)
        f.write("\n")
    print("wrote data/managers_june.json")
    for row, shared in twin(june):
        print(f"{row['a']:>10} x {row['b']:<8} {row['count']}  ({', '.join(shared)})")
    alt_tiger = next(r["count"] for r, _ in twin(june) if {r["a"], r["b"]} == {"altimeter", "tiger"})
    if alt_tiger != earlier["expected_plaintext_pair_count"]:
        sys.exit(f"altimeter x tiger = {alt_tiger}, fixture expects {earlier['expected_plaintext_pair_count']}")


if __name__ == "__main__":
    main()
