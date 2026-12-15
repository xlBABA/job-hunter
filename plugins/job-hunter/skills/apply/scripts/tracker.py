#!/usr/bin/env python3
"""Application tracker (Excel) shared by /apply and /followup.

    python3 tracker.py init   job-hunter/tracker.xlsx
    python3 tracker.py add    job-hunter/tracker.xlsx Applied '{"company":"X","role":"Y","key":"li:4499838139",...}'
    python3 tracker.py has    job-hunter/tracker.xlsx li:4499838139        # prints yes/no (checks every sheet)
    python3 tracker.py keys   job-hunter/tracker.xlsx                      # all keys already seen, one per line
    python3 tracker.py status job-hunter/tracker.xlsx li:4499838139 "Interview" "Invited 15 Dec, 1 PM"
    python3 tracker.py summary job-hunter/tracker.xlsx

Needs You "owner": "you" (the user must act) or "next run" (queued, e.g. LinkedIn daily limit).
`key` identifies a posting so it is never applied to twice:
  li:<LinkedIn job id> | url:<apply url> | email:<address>|<role> | form:<form id>
Needs: pip install openpyxl
"""
import json
import sys
from datetime import date

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill

SHEETS = {
    "Applied":   ["date", "country", "company", "role", "location", "source", "via", "cv", "status", "link", "notes", "key"],
    "Needs You": ["date", "country", "company", "role", "deadline", "what is needed", "owner", "link", "notes", "key"],
    "Skipped":   ["date", "company", "role", "location", "why", "link", "key"],
    "Replies":   ["date", "company", "role", "type", "summary", "next step", "email link", "key"],
}
HEAD_FILL = PatternFill("solid", fgColor="1F2937")


def init(path):
    wb = Workbook()
    wb.remove(wb.active)
    for name, cols in SHEETS.items():
        ws = wb.create_sheet(name)
        ws.append(cols)
        for c in ws[1]:
            c.font = Font(bold=True, color="FFFFFF")
            c.fill = HEAD_FILL
            c.alignment = Alignment(vertical="center")
        ws.freeze_panes = "A2"
        for i, col in enumerate(cols, 1):
            ws.column_dimensions[ws.cell(1, i).column_letter].width = {"notes": 50, "what is needed": 45, "summary": 50,
                                                                         "link": 40, "role": 34, "company": 26}.get(col, 14)
    wb.save(path)


def load(path):
    try:
        return load_workbook(path)
    except FileNotFoundError:
        init(path)
        return load_workbook(path)


def add(path, sheet, row):
    wb = load(path)
    ws = wb[sheet]
    cols = SHEETS[sheet]
    row.setdefault("date", date.today().isoformat())
    ws.append([row.get(c, "") for c in cols])
    if row.get("link"):
        cell = ws.cell(ws.max_row, cols.index("link") + 1)
        cell.hyperlink = row["link"]
        cell.font = Font(color="0563C1", underline="single")
    wb.save(path)


def keys(path):
    wb = load(path)
    out = set()
    for ws in wb.worksheets:
        hdr = [c.value for c in ws[1]]
        if "key" not in hdr:
            continue
        k = hdr.index("key")
        for r in ws.iter_rows(min_row=2, values_only=True):
            if r[k]:
                out.add(str(r[k]))
    return out


def status(path, key, new_status, note):
    wb = load(path)
    ws = wb["Applied"]
    hdr = [c.value for c in ws[1]]
    for r in ws.iter_rows(min_row=2):
        if str(r[hdr.index("key")].value) == key:
            r[hdr.index("status")].value = new_status
            if note:
                old = r[hdr.index("notes")].value or ""
                r[hdr.index("notes")].value = (old + " | " if old else "") + note
            wb.save(path)
            return True
    return False


def summary(path):
    wb = load(path)
    lines = []
    for ws in wb.worksheets:
        lines.append(f"{ws.title}: {ws.max_row - 1}")
    a = wb["Applied"]
    hdr = [c.value for c in a[1]]
    by = {}
    for r in a.iter_rows(min_row=2, values_only=True):
        by[r[hdr.index("status")] or "Submitted"] = by.get(r[hdr.index("status")] or "Submitted", 0) + 1
    lines.append("Applied by status: " + ", ".join(f"{k} {v}" for k, v in sorted(by.items())))
    return "\n".join(lines)


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    cmd, path = sys.argv[1], sys.argv[2]
    if cmd == "init":
        init(path); print("ok")
    elif cmd == "add":
        add(path, sys.argv[3], json.loads(sys.argv[4])); print("ok")
    elif cmd == "has":
        print("yes" if sys.argv[3] in keys(path) else "no")
    elif cmd == "keys":
        print("\n".join(sorted(keys(path))))
    elif cmd == "status":
        print("ok" if status(path, sys.argv[3], sys.argv[4], sys.argv[5] if len(sys.argv) > 5 else "") else "not found")
    elif cmd == "summary":
        print(summary(path))
    else:
        sys.exit(__doc__)
