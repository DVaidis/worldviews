#!/usr/bin/env python3
"""Remove personal data from the Google Doc export before it is published.

- Replaces the "Task Forces Members" table by a short note (no names in the public repository).
- Writes anonymous counts (people per country and per task force) to content/stats.json.
- Removes the newsletters (body of the "INFORMATION LOG" section); the website links to the newsletter document instead.

- Removes the sections listed in site.config.json "hideSections" (e.g. Team Meeting).

Usage: python3 scripts/sanitize.py <raw.md> <out.md> <stats.json> [site.config.json]
© 2026 WorldViews Assessment Project. All rights reserved.
Website coding assisted with Claude (Anthropic).
"""
import json
import re
import sys
import unicodedata

ALIAS = {
    "usa": "United States", "us": "United States", "united states of america": "United States",
    "uk": "United Kingdom", "great britain": "United Kingdom", "england": "United Kingdom",
    "czech republic": "Czechia", "new zeland": "New Zealand", "russian federation": "Russia",
    "holland": "Netherlands",
}


def plain(s):
    s = re.sub(r"\\([!-/:-@\[-`{-~])", r"\1", s)
    s = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", s)
    return s.replace("**", "").replace("*", "").strip()


def countries(raw):
    out = []
    for p in re.split(r"\s*(?:/|,|;| and )\s*", plain(raw).lower()):
        if not p:
            continue
        if re.search(r"t[uü]rk", p):
            out.append("Türkiye")
        elif p in ALIAS:
            out.append(ALIAS[p])
        else:
            out.append(p.title())
    return out


def name_key(name):
    n = unicodedata.normalize("NFD", name.lower())
    n = "".join(c for c in n if unicodedata.category(c) != "Mn")
    return " ".join(sorted(re.findall(r"[a-z]+", n)))


def is_h1(line):
    return line.startswith("# ") and line[2:].strip().strip("*").strip() != ""


def cells(row):
    return [c.strip() for c in re.split(r"(?<!\\)\|", row.strip().strip("|"))]


def main(src, dst, stats_path, config_path=None):
    text = open(src, encoding="utf-8").read().replace("\r", "")
    lines = text.split("\n")
    # sections listed in site.config.json "hideSections" are removed before publication
    hidden = []
    if config_path:
        hidden = [h.lower() for h in json.load(open(config_path, encoding="utf-8")).get("hideSections", [])]
    if hidden:
        keep, skip = [], False
        for l in lines:
            if is_h1(l):
                skip = any(plain(re.sub(r"\{#[^}]*\}", "", l[2:])).rstrip(":").lower().startswith(h) for h in hidden)
            if not skip:
                keep.append(l)
        lines = keep
    # locate the members section (Heading 1 containing "members")
    start = next((i for i, l in enumerate(lines)
                  if l.startswith("# ") and "member" in l.lower() and "task" in l.lower()), None)
    stats = {"people": 0, "countries": {}, "taskforces": {}}
    if start is not None:
        end = next((i for i in range(start + 1, len(lines)) if is_h1(lines[i])), len(lines))
        tbl = [i for i in range(start, end) if lines[i].lstrip().startswith("|")]
        if tbl:
            rows = [cells(lines[i]) for i in tbl if not re.fullmatch(r"\s*\|[\s:|-]+\|\s*", lines[i])]
            head = [plain(h).lower() for h in rows[0]]
            col = lambda w: next((k for k, h in enumerate(head) if w in h), None)
            fi, gi, ci, ti = col("family"), col("first"), col("country"), col("task")
            people = {}
            for r in rows[1:]:
                get = lambda k: plain(r[k]) if k is not None and k < len(r) else ""
                name = " ".join(x for x in (get(fi), get(gi)) if x)
                if not name:
                    continue
                p = people.setdefault(name_key(name), {"countries": countries(get(ci)), "tfs": set()})
                if get(ti):
                    p["tfs"].add(get(ti))
            for p in people.values():
                for c in p["countries"]:
                    stats["countries"][c] = stats["countries"].get(c, 0) + 1
                for t in p["tfs"]:
                    stats["taskforces"][t] = stats["taskforces"].get(t, 0) + 1
            stats["people"] = len(people)
            lines = lines[:tbl[0]] + lines[tbl[-1] + 1:]
        lines[start] = "# **Task Forces Members**"  # drops the link to the internal spreadsheet
    # drop newsletter bodies, keep the heading (it closes the archive block on the website)
    log = next((i for i, l in enumerate(lines) if l.startswith("# ") and "information log" in l.lower()), None)
    if log is not None:
        end = next((i for i in range(log + 1, len(lines)) if is_h1(lines[i])), len(lines))
        lines = lines[:log + 1] + [""] + lines[end:]
    open(dst, "w", encoding="utf-8").write("\n".join(lines))
    json.dump(stats, open(stats_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
    print(f"{stats['people']} people, {len(stats['countries'])} countries")


if __name__ == "__main__":
    main(*sys.argv[1:5])
