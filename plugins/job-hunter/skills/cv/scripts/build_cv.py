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
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4, LETTER
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import HRFlowable, KeepTogether, Paragraph, SimpleDocTemplate, Spacer

FONT, BOLD = "Helvetica", "Helvetica-Bold"
RTL = False


def shape(text):
    """Reshape Arabic/RTL text when the optional libraries are present."""
    if not RTL:
        return text
    try:
        import arabic_reshaper
        from bidi.algorithm import get_display
        return get_display(arabic_reshaper.reshape(text))
    except ImportError:
        return text


def md(text):
    """Escape XML, then turn **bold** into <b>bold</b>."""
    text = escape(shape(str(text)))
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)


def styles(size):
    base = dict(fontName=FONT, fontSize=size, leading=size * 1.32, textColor=black)
    return {
        "name": ParagraphStyle("name", fontName=BOLD, fontSize=size + 11, leading=size + 15, alignment=TA_CENTER),
        "contact": ParagraphStyle("contact", **{**base, "alignment": TA_CENTER, "fontSize": size - 0.3}),
        "h": ParagraphStyle("h", fontName=BOLD, fontSize=size + 1.5, leading=size + 3, spaceBefore=7, spaceAfter=1),
        "body": ParagraphStyle("body", **base),
        "entry": ParagraphStyle("entry", **{**base, "fontName": BOLD, "spaceBefore": 2.5}),
        "bullet": ParagraphStyle("bullet", **{**base, "leftIndent": 9, "bulletIndent": 1}),
    }


def section(sec, st):
    out = [Paragraph(md(sec["title"].upper()), st["h"]),
           HRFlowable(width="100%", thickness=0.6, color=black, spaceBefore=0, spaceAfter=3)]
    kind = sec.get("type", "text")
    if kind == "text":
        out.append(Paragraph(md(sec["text"]), st["body"]))
    elif kind == "lines":
        out += [Paragraph(md(x), st["body"]) for x in sec["items"]]
    elif kind == "bullets":
        out += [Paragraph(md(x), st["bullet"], bulletText="•") for x in sec["items"]]
    elif kind == "keyvalue":
        out += [Paragraph(f"<b>{md(k)}:</b> {md(v)}", st["body"]) for k, v in sec["items"]]
    elif kind == "inline":
        out.append(Paragraph("&nbsp;&nbsp;|&nbsp;&nbsp;".join(md(x) for x in sec["items"]), st["body"]))
    elif kind == "entries":
        for it in sec["items"]:
            head = md(it["heading"])
            if it.get("meta"):
                head += "&nbsp;&nbsp;|&nbsp;&nbsp;" + md(it["meta"])
            block = [Paragraph(head, st["entry"])]
            block += [Paragraph(md(x), st["body"]) for x in it.get("lines", [])]
            block += [Paragraph(md(x), st["bullet"], bulletText="•") for x in it.get("bullets", [])]
            out.append(KeepTogether(block))
    else:
        sys.exit(f"Unknown section type: {kind}")
    return out


def build(data, path, size, pagesize):
    st = styles(size)
    story = [Paragraph(md(data["name"]), st["name"]), Spacer(1, 2)]
    if data.get("contact"):
        story.append(Paragraph("&nbsp;&nbsp;|&nbsp;&nbsp;".join(md(x) for x in data["contact"]), st["contact"]))
    if data.get("links"):
        story.append(Paragraph("&nbsp;&nbsp;|&nbsp;&nbsp;".join(md(x) for x in data["links"]), st["contact"]))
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
    with open(a.json, encoding="utf-8") as f:
        data = json.load(f)
    pages = build(data, a.pdf, a.size, LETTER if a.letter else A4)
    print(f"Wrote {a.pdf} ({pages} page{'s' if pages != 1 else ''})")


if __name__ == "__main__":
    main()
