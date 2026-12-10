"""Rebuild each manager's top ten from its SEC 13F filing and diff against data/managers.json.

Follows the ranking and index rules in data/source/september-2026-fund-overlap.json:
sum value by upper-case CUSIP over equities and depositary shares (no options, warrants,
units, ETFs or principal-amount rows), rank by value desc then CUSIP asc; slot = index of
the CUSIP in the sorted, de-duplicated first-9-chars of the SEC 13F list.

The SEC asks automated clients to identify themselves. Set SEC_USER_AGENT to
"Your Name your@email" to use your own; the default is a generic project label.

Usage: python3 twin/check_source.py      (exit 0 if every manager matches)
"""
import hashlib
import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = os.environ.get("SEC_USER_AGENT", "OverlapCheck hackathon-demo research@example.org")
EXCLUDE_CLASS = re.compile(r"\b(WT|WTS|WARRANTS?|UNITS?|ETF)\b")  # the fixture's list, no more
# 13F rows carry no ETF flag, so match the big ETF families by issuer name.
# ponytail: name list, not a full ETF registry; extend it if a new filing ranks an ETF.
ETF_ISSUER = re.compile(r"\bETF\b|ISHARES|SPDR|VANGUARD .*(INDEX|ETF|FD)|INVESCO QQQ|SELECT SECTOR"
                        r"|PROSHARES|DIREXION|WISDOMTREE|GLOBAL X|VANECK|SCHWAB STRATEGIC")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def slot_index(raw, want_sha):
    got = hashlib.sha256(raw).hexdigest()
    if got != want_sha:  # slot numbers depend on this exact file
        sys.exit(f"FAIL: dictionary sha256 {got} != fixture {want_sha}")
    ids = sorted({line[:9] for line in raw.decode("latin-1").splitlines() if len(line) >= 9})
    return {c: i for i, c in enumerate(ids)}


def top_ten(xml_bytes):
    """Returns [(cusip, value, issuer)] ranked per the fixture's rule."""
    return ranked(xml_bytes)[:10]


def ranked(xml_bytes):
    """Every eligible holding as [(cusip, value, issuer)], ranked per the fixture's rule."""
    root = ET.fromstring(xml_bytes)
    ns = {"n": root.tag.split("}")[0].strip("{")} if root.tag.startswith("{") else {"n": ""}
    q = (lambda t: f"n:{t}") if ns["n"] else (lambda t: t)
    value, issuer = defaultdict(int), {}
    for row in root.iter(f"{{{ns['n']}}}infoTable" if ns["n"] else "infoTable"):
        get = lambda t: (row.findtext(q(t), namespaces=ns) or "").strip()
        if get("putCall"):                                       # options
            continue
        if get(f"shrsOrPrnAmt/{q('sshPrnamtType')}") != "SH":
            continue                                             # bonds / principal amounts
        if EXCLUDE_CLASS.search(get("titleOfClass").upper()) or ETF_ISSUER.search(get("nameOfIssuer").upper()):
            continue
        cusip = get("cusip").upper()
        value[cusip] += int(float(get("value")))
        issuer.setdefault(cusip, get("nameOfIssuer"))
    order = sorted(value.items(), key=lambda kv: (-kv[1], kv[0]))
    return [(c, v, issuer[c]) for c, v in order]


def main():
    src = json.load(open(os.path.join(ROOT, "data", "source", "september-2026-fund-overlap.json")))
    managers = json.load(open(os.path.join(ROOT, "data", "managers.json")))
    enc = src["encoding"]
    slots = slot_index(fetch(enc["public_dictionary"]), enc["dictionary_sha256"])
    print(f"dictionary: {len(slots)} unique ids (fixture says {enc['unique_security_ids']})")

    all_ok = len(slots) == enc["unique_security_ids"]
    for m in managers["managers"]:
        filing = src["managers"][m["name"]]
        rebuilt = top_ten(fetch(filing["sec_holdings_xml"]))
        have = [(p["cusip"], p["value_usd"], p["slot"]) for p in m["top10"]]
        diffs = []
        for rank, ((c, v, name), (hc, hv, hs)) in enumerate(zip(rebuilt, have), 1):
            s = slots.get(c)
            if (c, v, s) != (hc, hv, hs):
                diffs.append(f"  rank {rank}: SEC {c} {name} ${v:,} slot {s}  vs  file {hc} ${hv:,} slot {hs}")
        ok = not diffs and len(rebuilt) == 10
        all_ok &= ok
        print(f"{m['short']:<14}{'MATCH' if ok else 'DIFFERENT'}")
        print("\n".join(diffs)) if diffs else None
    sys.exit(0 if all_ok else 1)


if __name__ == "__main__":
    main()
