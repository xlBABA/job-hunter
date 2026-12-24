#!/usr/bin/env python3
"""Build a one-column, ATS-friendly CV PDF from a JSON file.

Usage:
    python3 build_cv.py cv.json out.pdf [--font /path/Regular.ttf --font-bold /path/Bold.ttf]

Needs: pip install reportlab   (Arabic/RTL text also needs: pip install arabic-reshaper python-bidi
and a TTF font that has the script, passed with --font / --font-bold)

JSON shape (see ../references/cv-schema.md for the full description):
{
  "name": "Full Name",
  "contact": ["City, Country", "+1 555 0100", "me@example.com"],
  "links":   ["example.com", "github.com/me"],
  "sections": [
    {"title": "Summary",   "type": "text",    "text": "..."},
    {"title": "Education", "type": "entries", "items": [
        {"heading": "University — City, Country", "meta": "", "lines": ["Degree — Year 2 | GPA 3.5/4"], "bullets": []}]},
    {"title": "Achievements", "type": "bullets", "items": ["...", "..."]},
    {"title": "Skills",    "type": "keyvalue", "items": [["Backend", "Flask, SQL"], ["Tools", "Git"]]},
    {"title": "Languages", "type": "inline",   "items": ["Arabic (native)", "English (fluent)"]},
    {"title": "Training",  "type": "lines",    "items": ["**Course name** — what it covered"]}
  ]
}
Inline **bold** is supported in every text field.
"""
import argparse
import json
import re
import sys
from xml.sax.saxutils import escape

from reportlab.lib.colors import black
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4, LETTER
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.platypus import HRFlowable, KeepTogether, Paragraph, SimpleDocTemplate, Spacer, Table

FONT, BOLD = "Helvetica", "Helvetica-Bold"
RTL = False
WIDTH = 0


def md(text):
    """Escape XML, then turn **bold** into <b>bold</b>."""
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", escape(str(text)))


def visual(text):
    """One line of Arabic/Hebrew text: join the letters, then put it in display order."""
    import arabic_reshaper
    from bidi.algorithm import get_display
    return get_display(arabic_reshaper.reshape(text), base_dir="R")


def para(text, style, bullet=False):
    """A paragraph. Right-to-left text is wrapped here first: reversing it before wrapping would put the last line on top."""
    if not RTL:
        return Paragraph(md(text), style, bulletText="•" if bullet else None)
    import arabic_reshaper
    text = str(text).replace("**", "")
    width = WIDTH - (9 if bullet else 0)
    lines, cur = [], ""
    for word in text.split():
        trial = (cur + " " + word).strip()
        if cur and stringWidth(arabic_reshaper.reshape(trial), style.fontName, style.fontSize) > width:
            lines.append(cur)
            cur = word
        else:
            cur = trial
    lines.append(cur)
    body = "<br/>".join(escape(visual(x)) for x in lines)
    if not bullet:
        return Paragraph(body, style)
    # bullet on the right, next to the first line
    t = Table([[Paragraph(body, style), Paragraph("•", style)]], colWidths=[WIDTH - 9, 9])
    t.setStyle([("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 0), ("VALIGN", (0, 0), (-1, -1), "TOP")])
    return t


def styles(size):
    base = dict(fontName=FONT, fontSize=size, leading=size * 1.32, textColor=black, alignment=TA_RIGHT if RTL else TA_LEFT)
    return {
        "name": ParagraphStyle("name", fontName=BOLD, fontSize=size + 11, leading=size + 15, alignment=TA_CENTER),
        "contact": ParagraphStyle("contact", **{**base, "alignment": TA_CENTER, "fontSize": size - 0.3}),
        "h": ParagraphStyle("h", alignment=TA_RIGHT if RTL else TA_LEFT, fontName=BOLD, fontSize=size + 1.5, leading=size + 3, spaceBefore=7, spaceAfter=1),
        "body": ParagraphStyle("body", **base),
        "entry": ParagraphStyle("entry", **{**base, "fontName": BOLD, "spaceBefore": 2.5}),
        "bullet": ParagraphStyle("bullet", **(base if RTL else {**base, "leftIndent": 9, "bulletIndent": 1})),
    }


SEP = "\u00a0\u00a0|\u00a0\u00a0"


def row(items, style):
    """Short items on one line. In RTL each item is ordered on its own, so phone numbers keep their digits in order."""
    if not RTL:
        return para(SEP.join(str(x) for x in items), style)
    arabic = re.compile(r"[\u0590-\u08ff]")
    parts = [visual(str(x)) if arabic.search(str(x)) else str(x) for x in items]
    return Paragraph(escape(SEP.join(reversed(parts))), style)


def section(sec, st):
    out = [para(sec["title"].upper(), st["h"]),
           HRFlowable(width="100%", thickness=0.6, color=black, spaceBefore=0, spaceAfter=3)]
    kind = sec.get("type", "text")
    if kind == "text":
        out.append(para(sec["text"], st["body"]))
    elif kind == "lines":
        out += [para(x, st["body"]) for x in sec["items"]]
    elif kind == "bullets":
        out += [para(x, st["bullet"], bullet=True) for x in sec["items"]]
    elif kind == "keyvalue":
        out += [para(f"**{k}:** {v}", st["body"]) for k, v in sec["items"]]
    elif kind == "inline":
        out.append(row(sec["items"], st["body"]))
    elif kind == "entries":
        for it in sec["items"]:
            block = [para(it["heading"] + (SEP + it["meta"] if it.get("meta") else ""), st["entry"])]
            block += [para(x, st["body"]) for x in it.get("lines", [])]
            block += [para(x, st["bullet"], bullet=True) for x in it.get("bullets", [])]
            out.append(KeepTogether(block))
    else:
        sys.exit(f"Unknown section type: {kind}")
    return out


def build(data, path, size, pagesize):
    global WIDTH
    WIDTH = pagesize[0] - 30 * mm - 12  # page minus margins and the frame's own padding
    st = styles(size)
    story = [para(data["name"], st["name"]), Spacer(1, 2)]
    if data.get("contact"):
        story.append(row(data["contact"], st["contact"]))
    if data.get("links"):
        story.append(row(data["links"], st["contact"]))
    for sec in data["sections"]:
        story += section(sec, st)
    doc = SimpleDocTemplate(path, pagesize=pagesize, leftMargin=15 * mm, rightMargin=15 * mm,
                            topMargin=12 * mm, bottomMargin=12 * mm,
                            title=f"{data['name']} - CV", author=data["name"])
    doc.build(story)
    return doc.page


def main():
    global FONT, BOLD, RTL
    ap = argparse.ArgumentParser()
    ap.add_argument("json")
    ap.add_argument("pdf")
    ap.add_argument("--font", help="Regular TTF (needed for Arabic or other non-Latin scripts)")
    ap.add_argument("--font-bold", help="Bold TTF")
    ap.add_argument("--rtl", action="store_true", help="Shape right-to-left text (Arabic)")
    ap.add_argument("--size", type=float, default=9.2, help="Body font size (default 9.2)")
    ap.add_argument("--letter", action="store_true", help="US Letter instead of A4")
    a = ap.parse_args()
    if a.font:
        from reportlab.pdfbase import pdfmetrics
        from reportlab.pdfbase.ttfonts import TTFont
        pdfmetrics.registerFont(TTFont("CVRegular", a.font))
        pdfmetrics.registerFont(TTFont("CVBold", a.font_bold or a.font))
        FONT, BOLD = "CVRegular", "CVBold"
    RTL = a.rtl
    if RTL:
        if not a.font:
            sys.exit("--rtl needs an Arabic font: --font Regular.ttf --font-bold Bold.ttf")
        try:
            import arabic_reshaper  # noqa: F401
            import bidi.algorithm  # noqa: F401
        except ImportError:
            sys.exit("--rtl needs: pip install arabic-reshaper python-bidi")
    with open(a.json, encoding="utf-8") as f:
        data = json.load(f)
    pages = build(data, a.pdf, a.size, LETTER if a.letter else A4)
    print(f"Wrote {a.pdf} ({pages} page{'s' if pages != 1 else ''})")


if __name__ == "__main__":
    main()
