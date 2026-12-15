---
name: cv
description: Builds a clean, one-page, ATS-friendly CV as a PDF, then offers tailored versions per job type or country. Use when the user types /cv, or asks to make, write, update, tailor or fix a CV or resume.
---

# /cv — ATS-friendly CV builder

Build a CV that passes Applicant Tracking Systems and still looks good to a human. Output is a PDF made by `scripts/build_cv.py` (one column, standard headings, real text, no tables, no images, no photo).

Talk to the user in their language. Write the CV in English unless they ask for another language.

## 1. Load what is already known

Before asking anything, collect what you already have:
- The user's message (they may paste details or a whole old CV after `/cv`).
- Attached files (old CV, transcript, LinkedIn PDF export) — read them.
- `job-hunter/profile.md` in the working folder, if it exists (shared with `/apply`).
- Memory or project knowledge, if the app has them.

Never start writing the CV right after the first message, even if it looks complete. Go to step 2.

## 2. Ask until the minimum is complete

Check the list below. Ask only for what is missing, grouped in one short message (use AskUserQuestion when available, plain text otherwise). Repeat until every required item is filled.

**Required (minimum CV):**
1. Full name
2. Email and phone number (with country code)
3. City and country they are based in (or will apply from)
4. Target: job type or field (e.g. "cybersecurity internship", "junior accountant") and target country or countries
5. Education: degree, institution, start/expected end, GPA if good (≥ 3.0/4 or equivalent)
6. Skills: technical and tools (at least 5)
7. At least one of: work experience, projects, volunteering, competitions — each with what they did and, if possible, a number (users, %, time saved, rank)
8. Availability (start date, and duration if it is an internship/co-op)

Push gently for concrete details: "what did you build / fix / improve, and how big was it?" Vague items make weak CVs.

## 3. Two optional questions

When the minimum is complete, ask exactly these two, and say clearly they are **optional** and the user can reply "skip" / "just make it":
1. "Do you have a specific job post (link or text) you want this CV aimed at? I'll match its keywords."
2. "Any links, certificates, awards or languages to add? (LinkedIn, GitHub, portfolio, courses, competitions)"

## 4. Build version 1

1. Write the content following `references/ats-rules.md` (strong verbs, numbers, keywords, one page).
2. Save it as JSON in the shape described in `references/cv-schema.md` → `job-hunter/cvs/<name>-<variant>.json`.
3. Render: `python3 scripts/build_cv.py job-hunter/cvs/<file>.json job-hunter/cvs/<First>_<Last>_CV.pdf` (install with `pip install reportlab` if missing; add `--break-system-packages` if pip refuses).
4. Look at the result (convert page 1 to PNG and view it, or open it). It must be **one page** for students/juniors. If it spills over, cut words (never shrink below `--size 8.6`).
5. Send the PDF to the user. Also save/refresh `job-hunter/profile.md` with the facts you used, so `/apply` can reuse them.

Never invent facts, numbers, titles, dates or skills. If something would help but is unknown, ask.

## 5. Offer more versions

After v1, suggest tailored versions — briefly, one line each, and let the user pick:
- **By job type** — e.g. "Cybersecurity" vs "Software / IT support": reorder sections, swap summary, lead with the matching projects and skills.
- **By country** — e.g. Saudi version (Saudi phone + city, availability for co-op) vs Malaysia version (local phone + city). Contact line and summary change; facts stay the same.
- **For one specific job** — keyword-matched to a pasted job post.

Name files clearly: `First_Last_CV_<Variant>.pdf`, and list them in `profile.md` under "CV files" so `/apply` picks the right one.

## Edits later

For "change X" requests: edit the JSON, re-render, re-check one page, send the new PDF. Keep earlier versions unless the user says to replace them.
