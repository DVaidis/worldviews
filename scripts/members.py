#!/usr/bin/env python3
"""Build content/members.json from the public members sheet (CSV export).

Only whitelisted columns are kept (name, ORCID, affiliation, country, task force, role).
Any other column (e-mail, comments...) is dropped. If the sheet has a consent column
("Public listing", "Consent", "Public"), only rows answered Yes / Oui / X / TRUE are kept.

Usage: python3 scripts/members.py <members.csv> <members.json>
© 2026 WorldViews Assessment Project. All rights reserved.
Website coding assisted with Claude (Anthropic).
"""
import csv
import json
import re
import sys

FIELDS = {
    "family": ("family", "last name", "surname", "nom"),
    "first": ("first", "given", "prénom", "prenom"),
    "orcid": ("orcid",),
    "affiliation": ("affiliation", "institution", "university"),
    "country": ("country", "pays"),
    "taskforce": ("task", "group", "groupe"),
    "role": ("role", "rôle"),
}
CONSENT = ("public", "consent", "listing", "accord")
YES = {"yes", "oui", "y", "x", "true", "1", "vrai"}
ORCID_RE = re.compile(r"(\d{4}-\d{4}-\d{4}-\d{3}[\dX])", re.I)


def main(src, dst):
    with open(src, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.reader(f))
    if not rows:
        json.dump([], open(dst, "w"))
        return
    head = [h.strip().lower() for h in rows[0]]
    col = {}
    for key, words in FIELDS.items():
        col[key] = next((i for i, h in enumerate(head) if any(w in h for w in words)
                         and not (key == "family" and any(w in h for w in FIELDS["first"]))), None)
    consent = next((i for i, h in enumerate(head) if any(w in h for w in CONSENT)), None)
    out = []
    for r in rows[1:]:
        get = lambda k: r[col[k]].strip() if col[k] is not None and col[k] < len(r) else ""
        if consent is not None and (r[consent].strip().lower() if consent < len(r) else "") not in YES:
            continue
        if not (get("family") or get("first")):
            continue
        m = ORCID_RE.search(get("orcid"))
        out.append({
            "family": get("family"), "first": get("first"),
            "orcid": m.group(1).upper() if m else "",
            "affiliation": get("affiliation"), "country": get("country"),
            "taskforce": get("taskforce"), "role": get("role"),
        })
    out.sort(key=lambda p: (p["family"].lower(), p["first"].lower()))
    json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(out)} members listed")


if __name__ == "__main__":
    main(*sys.argv[1:3])
