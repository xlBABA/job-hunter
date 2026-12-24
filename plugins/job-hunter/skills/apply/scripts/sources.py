#!/usr/bin/env python3
"""Checklist of Saudi sources, so a run goes through all of them and the next run continues where it stopped.

    python3 sources.py list --saudi yes|no --want coop,grad,job                      # everything that fits this user, in order
    python3 sources.py left job-hunter/sources-log.json --saudi yes --want coop      # not checked yet today
    python3 sources.py done job-hunter/sources-log.json tg-ewdifh "12 ads, 3 applied"
    python3 sources.py done job-hunter/sources-log.json co-stc "closed until May" --again 2027-04-15
    python3 sources.py show job-hunter/sources-log.json --saudi yes --want coop      # done today / still left (for the report)

--saudi has no default: ask the user for their nationality first. Never guess it from a name, dialect, city or university.
--want: coop (co-op, internship), grad (Tamheer, graduate programs), job (full-time, part-time). Several are fine: coop,job
--group telegram,news,...: only these groups. Groups: telegram news student-platforms boards startups employers government saudi-only
--since YYYY-MM-DD: count a source as done if it was checked on or after this date (default: today). For a run over several days.
"""
import argparse
import json
import os
import signal
import sys
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
KINDS = ("coop", "grad", "job")


def fits(s, saudi, want, groups):
    """Reason a source is left out, or '' when the user can use it."""
    kinds = [k for k in want if k in s["for"]]
    if groups and s["group"] not in groups:
        return "group"
    if not kinds:
        return "other type"
    if not saudi and (s["who"] == "saudi" or all(k in s.get("saudi_only_for", []) for k in kinds)):
        return "Saudi nationals only"
    return ""


def line(s, saudi):
    out = f"{s['id']} | {s['name']} | {s['url'] or '-'} | account: {s['account']}"
    if s.get("how"):
        out += f" | {s['how']}"
    if not saudi and s.get("saudi_only_for"):
        out += f" | Saudi nationals only for: {', '.join(s['saudi_only_for'])}"
    return out


def main():
    if hasattr(signal, "SIGPIPE"):
        signal.signal(signal.SIGPIPE, signal.SIG_DFL)
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("cmd", choices=["list", "left", "done", "show"])
    p.add_argument("args", nargs="*")
    p.add_argument("--saudi", choices=["yes", "no"])
    p.add_argument("--want", default="")
    p.add_argument("--group", default="")
    p.add_argument("--since", default=date.today().isoformat())
    p.add_argument("--again", default="")
    a = p.parse_args()
    with open(os.path.join(HERE, "sources-sa.json"), encoding="utf-8") as f:
        sources = json.load(f)["sources"]

    if a.cmd != "list" and not a.args:
        sys.exit("give the log file, e.g. job-hunter/sources-log.json")
    log = {}
    if a.cmd != "list" and os.path.exists(a.args[0]):
        with open(a.args[0], encoding="utf-8") as f:
            log = json.load(f)

    if a.cmd == "done":
        if len(a.args) < 2:
            sys.exit("usage: sources.py done <log> <source id> [result] [--again YYYY-MM-DD]")
        path, sid = a.args[0], a.args[1]
        if sid not in {s["id"] for s in sources} and not sid.startswith("my-"):
            sys.exit(f"unknown source '{sid}'. Use an id from the list, or my-<name> for a source you found yourself")
        if a.again:
            date.fromisoformat(a.again)
        log[sid] = {"date": date.today().isoformat(), "result": " ".join(a.args[2:]), "again": a.again}
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(log, f, ensure_ascii=False, indent=1)
        print(f"{sid}: saved")
        return

    if not a.saudi:
        sys.exit("--saudi yes|no is missing. Ask the user for their nationality first; do not guess it.")
    want = [w for w in a.want.replace(" ", "").split(",") if w]
    if not want or any(w not in KINDS for w in want):
        sys.exit("--want is missing or wrong. Ask the user: co-op/internship (coop), graduate programs (grad), jobs (job), or several")
    saudi, groups = a.saudi == "yes", [g for g in a.group.split(",") if g]
    why = {s["id"]: fits(s, saudi, want, groups) for s in sources}
    ok = [s for s in sources if not why[s["id"]]]
    if saudi:                                   # platforms made for Saudis come first for them
        ok.sort(key=lambda s: s["group"] != "saudi-only")
    today = date.today().isoformat()

    def state(s):
        e = log.get(s["id"])
        if not e:
            return "left"
        if e["date"] >= a.since:
            return "done"
        return "later" if e.get("again", "") > today else "left"

    if a.cmd == "show":
        done = [s for s in ok if state(s) == "done"]
        later = [s for s in ok if state(s) == "later"]
        left = [s for s in ok if state(s) == "left"]
        print(f"checked {len(done)} of {len(ok)} sources · {len(later)} closed for now · {len(left)} left")
        for s in done:
            print(f"  done  {s['name']}: {log[s['id']]['result']}")
        for s in later:
            print(f"  later {s['name']}: {log[s['id']]['result']} (check again {log[s['id']]['again']})")
        for s in left:
            print(f"  left  {s['name']}")
        return

    shown = ok if a.cmd == "list" else [s for s in ok if state(s) == "left"]
    group = None
    for s in shown:
        if s["group"] != group:
            group = s["group"]
            print(f"\n[{group}]")
        print(line(s, saudi))
    hidden = sum(w == "Saudi nationals only" for w in why.values())
    print(f"\n{len(shown)} sources" + (f" · {hidden} left out (Saudi nationals only)" if hidden else ""))


if __name__ == "__main__":
    main()
