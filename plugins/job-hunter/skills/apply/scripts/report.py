#!/usr/bin/env python3
"""Build the end-of-run report: one self-contained, mobile-friendly HTML page (cards + tabs + search).

    python3 report.py job-hunter/tracker.xlsx job-hunter/reports/report-2026-12-15.html \
        --since 2026-12-15 --lang ar --name "Sara" --title "Application report"

--since  only rows dated on/after this day (default: today). Use the run's start date.
--lang   ar (right-to-left Arabic UI) or en.
Reads the sheets written by tracker.py: Applied, Needs You (owner = you | next run), Skipped, Replies.
Needs: pip install openpyxl
"""
import argparse
import re
from datetime import date
from html import escape as e

from openpyxl import load_workbook

T = {
    "ar": dict(dir="rtl", title="تقرير التقديم", by="سوّاه لك Claude", applied="تم التقديم", you="يحتاجك",
               queued="بالانتظار", skipped="تخطيت", replies="ردود", open_job="افتح الإعلان", open_link="افتح الرابط",
               open_mail="افتح الإيميل", deadline="آخر موعد", via="عبر", why="السبب", search="ابحث باسم الشركة أو الوظيفة…",
               done_tag="تم ✓", empty="ما فيه شي هنا 👌", hello="هلا"),
    "en": dict(dir="ltr", title="Application report", by="made by Claude", applied="Applied", you="Needs you",
               queued="Queued", skipped="Skipped", replies="Replies", open_job="Open job", open_link="Open link",
               open_mail="Open email", deadline="Deadline", via="via", why="Why", search="Search company or role…",
               done_tag="Done ✓", empty="Nothing here 👌", hello="Hi"),
}


def rows(wb, sheet, since):
    if sheet not in wb.sheetnames:
        return []
    ws = wb[sheet]
    hdr = [c.value for c in ws[1]]
    out = []
    for r in ws.iter_rows(min_row=2):
        d = dict(zip(hdr, [c.value for c in r]))
        if since and str(d.get("date") or "") < since:
            continue
        link_cell = r[hdr.index("link")] if "link" in hdr else None
        d["link"] = d.get("link") or (link_cell.hyperlink.target if link_cell is not None and link_cell.hyperlink else "")
        out.append({k: ("" if v is None else str(v)) for k, v in d.items()})
    return out


def card(kind, tag, company, role, meta, todo="", url="", label=""):
    q = e(f"{company} {role}".lower())
    todo_html = f'<div class="todo" dir="auto">👉 {e(todo)}</div>' if todo else ""
    btn = f'<a class="btn" href="{e(url)}" target="_blank" rel="noopener">{e(label)}</a>' if url else ""
    return (f'<div class="card {kind}" data-q="{q}"><div class="top"><span class="co"><bdi>{e(company)}</bdi></span>'
            f'<span class="tag {kind}">{e(tag)}</span></div><div class="role" dir="auto">{e(role)}</div>{todo_html}'
            f'<div class="meta">{meta}</div>{btn}</div>')


def link_label(t, url):
    return t["open_mail"] if url.startswith("mailto:") else t["open_link"]


def build(args):
    t = T[args.lang]
    wb = load_workbook(args.tracker)
    since = args.since or date.today().isoformat()
    applied = rows(wb, "Applied", since)
    needs = rows(wb, "Needs You", since)
    # nearest deadline first; entries without a date go last
    needs.sort(key=lambda n: n.get("deadline") if re.match(r"\d{4}-\d\d-\d\d", n.get("deadline") or "") else "9999")
    you = [n for n in needs if (n.get("owner") or "you").lower().startswith("you")]
    queued = [n for n in needs if n not in you]
    skipped = rows(wb, "Skipped", since)
    replies = rows(wb, "Replies", since)

    def dl(n):
        return f' <span class="dl">⏰ {t["deadline"]} <bdi dir="ltr">{e(n["deadline"])}</bdi></span>' if n.get("deadline") else ""

    sec = {
        "you": [card("you", t["you"], n["company"], n["role"], f'📍 {e(n.get("country", ""))}{dl(n)}',
                     n.get("what is needed", ""), n.get("link", ""), link_label(t, n.get("link", ""))) for n in you],
        "ok": [card("ok", t["done_tag"], a["company"], a["role"],
                    f'📍 {e(a.get("location", ""))} · {e(a.get("country", ""))} · {t["via"]} {e(a.get("via", ""))}',
                    "", a.get("link", ""), t["open_job"]) for a in applied],
        "q": [card("q", t["queued"], n["company"], n["role"], f'📍 {e(n.get("country", ""))}{dl(n)}',
                   n.get("what is needed", ""), n.get("link", ""), link_label(t, n.get("link", ""))) for n in queued],
        "sk": [card("skip", t["skipped"], s["company"], s["role"], f'{t["why"]}: {e(s.get("why", ""))}') for s in skipped],
        "re": [card("re", r.get("type", t["replies"]), r["company"], r["role"],
                    e(r.get("summary", "")), r.get("next step", ""), r.get("email link", ""), t["open_mail"]) for r in replies],
    }
    tabs = [("you", "⚠️ " + t["you"]), ("re", "📬 " + t["replies"]), ("ok", "✅ " + t["applied"]),
            ("q", "⏳ " + t["queued"]), ("sk", "⛔ " + t["skipped"])]
    tabs = [x for x in tabs if x[0] != "re" or sec["re"]]
    first = next((k for k, _ in tabs if sec[k]), "ok")
    nav = "".join(f'<button class="{"on" if k == first else ""}" data-t="{k}">{lbl} ({len(sec[k])})</button>' for k, lbl in tabs)
    body = "".join(f'<section id="{k}" class="{"on" if k == first else ""}">{"".join(sec[k]) or "<p class=empty>" + t["empty"] + "</p>"}</section>'
                   for k, _ in tabs)
    stats = "".join(f'<div class="st {c}"><b>{n}</b><span>{lbl}</span></div>' for c, n, lbl in
                    [("ok", len(applied), t["applied"]), ("you", len(you), t["you"]),
                     ("q", len(queued), t["queued"]), ("sk", len(skipped), t["skipped"])])
    title = args.title or t["title"]
    sub = f'{t["hello"]} {e(args.name)} · ' if args.name else ""
    today = date.today().isoformat()
    sub += (f'{since} → {today}' if since != today else today) + f' · {t["by"]}'
    html = f'''<!DOCTYPE html><html lang="{args.lang}" dir="{t['dir']}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(title)}</title><style>
:root{{--bg:#f5f6f8;--card:#fff;--ink:#14171c;--mut:#6b7280;--ok:#16a34a;--you:#ea580c;--q:#2563eb;--sk:#9ca3af;--re:#7c3aed}}
*{{box-sizing:border-box}}body{{margin:0;font-family:-apple-system,"Segoe UI",Tahoma,"Noto Sans Arabic",sans-serif;background:var(--bg);color:var(--ink)}}
header{{background:#111827;color:#fff;padding:22px 18px 18px}}h1{{margin:0;font-size:20px}}.sub{{opacity:.7;font-size:13px;margin-top:4px}}
.stats{{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:14px;max-width:760px;margin:auto}}
.st{{background:var(--card);border-radius:14px;padding:12px 6px;text-align:center;box-shadow:0 1px 2px #0001}}.st b{{display:block;font-size:26px}}.st span{{font-size:12px;color:var(--mut)}}
.st.ok b{{color:var(--ok)}}.st.you b{{color:var(--you)}}.st.q b{{color:var(--q)}}.st.sk b{{color:var(--sk)}}
nav{{position:sticky;top:0;background:var(--bg);display:flex;gap:6px;padding:8px 14px;max-width:760px;margin:auto;overflow-x:auto;z-index:2}}
nav button{{border:0;background:#e5e7eb;padding:9px 14px;border-radius:999px;font:inherit;font-size:14px;white-space:nowrap;cursor:pointer}}nav button.on{{background:#111827;color:#fff}}
.search{{max-width:760px;margin:4px auto;padding:0 14px}}.search input{{width:100%;padding:11px 14px;border-radius:12px;border:1px solid #d1d5db;font:inherit}}
main{{max-width:760px;margin:auto;padding:6px 14px 40px}}section{{display:none}}section.on{{display:block}}.empty{{color:var(--mut);text-align:center;padding:30px}}
.card{{background:var(--card);border-radius:14px;padding:14px;margin:10px 0;box-shadow:0 1px 2px #0001;border-inline-start:4px solid var(--ok)}}
.card.you{{border-color:var(--you)}}.card.q{{border-color:var(--q)}}.card.skip{{border-color:var(--sk);opacity:.85}}.card.re{{border-color:var(--re)}}
.top{{display:flex;justify-content:space-between;gap:8px;align-items:center}}.co{{font-weight:700}}
.tag{{font-size:12px;padding:3px 9px;border-radius:999px;white-space:nowrap}}.tag.ok{{background:#dcfce7;color:#166534}}.tag.you{{background:#ffedd5;color:#9a3412}}
.tag.q{{background:#dbeafe;color:#1e40af}}.tag.skip{{background:#f3f4f6;color:#4b5563}}.tag.re{{background:#ede9fe;color:#5b21b6}}
.role{{margin:6px 0 4px;font-size:15px}}.meta{{color:var(--mut);font-size:13px}}.dl{{color:#b91c1c;font-weight:600;margin-inline-start:6px}}
.todo{{background:#fff7ed;border-radius:10px;padding:9px 11px;margin:8px 0;font-size:14px}}
.btn{{display:inline-block;margin-top:10px;background:#111827;color:#fff;text-decoration:none;padding:8px 14px;border-radius:10px;font-size:14px}}
</style></head><body>
<header><h1>📋 {e(title)}</h1><div class="sub">{sub}</div></header>
<div class="stats">{stats}</div><nav>{nav}</nav>
<div class="search"><input placeholder="{t['search']}" oninput="f(this.value)"></div><main>{body}</main>
<script>
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{{document.querySelectorAll('nav button,section').forEach(x=>x.classList.remove('on'));b.classList.add('on');document.getElementById(b.dataset.t).classList.add('on')}});
function f(v){{v=v.toLowerCase();document.querySelectorAll('.card').forEach(c=>c.style.display=c.dataset.q.includes(v)?'':'none')}}
</script></body></html>'''
    with open(args.out, "w", encoding="utf-8") as fh:
        fh.write(html)
    print(f"Wrote {args.out}: applied {len(applied)}, needs you {len(you)}, queued {len(queued)}, skipped {len(skipped)}, replies {len(replies)}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("tracker")
    ap.add_argument("out")
    ap.add_argument("--since")
    ap.add_argument("--lang", default="ar", choices=["ar", "en"])
    ap.add_argument("--name", default="")
    ap.add_argument("--title", default="")
    build(ap.parse_args())
