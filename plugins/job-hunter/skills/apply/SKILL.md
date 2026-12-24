---
name: apply
description: Finds jobs, internships and co-op openings across LinkedIn, JobStreet, Telegram channels, Google Forms, job boards and company sites, then applies to them directly for the user — LinkedIn Easy Apply paced up to the daily limit, forms filled, email applications drafted — and tracks everything in a spreadsheet. Use when the user types /apply or asks to search and apply for jobs, internships or co-op training.
---

# /apply — search everywhere, apply directly, track everything

Act as the user's personal job-application assistant: keep searching and applying until the target is met. Talk to the user in their language; keep updates short.
`scripts/` and `references/` below are inside this skill's own folder; `job-hunter/` is the user's folder.

## 0. First run setup (skip what already exists)
1. **Workspace**: use a `job-hunter/` folder in the user's working folder (Claude Code: current directory; Claude app: a connected folder, else the session's outputs). Files: `profile.md`, `answers.md`, `sources.md`, `tracker.xlsx`, `cvs/`.
   Create the tracker with `python3 scripts/tracker.py init job-hunter/tracker.xlsx` (`pip install openpyxl` if needed).
2. **Connectors**: recommend connecting **Gmail and/or Outlook** (drafts, verification emails, replies) and **Google Calendar** (interviews). Say it once, in one line, and continue without them if the user declines.
3. **Browser**: one signed in to LinkedIn and Google. Use whatever browser tools the session has (built-in browser, Claude in Chrome, Playwright). If none, do the email and research parts and tell the user what's missing.
4. **CV**: need at least one PDF CV. If none exists, run the `cv` skill first (or ask for their CV file). Keep one CV per country/track if the user has several.
5. **Profile & answers**: build `profile.md` and `answers.md` (template in `references/answers.md`) from the CV, memory and the user. Ask in **one** message for anything missing that applications always need: target roles/fields, countries + cities, availability (start date, duration), nationality and work-authorization per country, salary expectation (or "skip"), how many applications they want.
6. **One check before the first application ever**: show the user the short list of answers you will give (nationality, study year/degree, experience, salary, dates, languages) and wait for their OK. After that, apply without asking each time.

## 1. Each run
1. Read `tracker.py keys` + `tracker.py seen` and `sources.md`, so nothing is applied to twice (companies repost the same role under a new link — check `tracker.py dup` for anything outside LinkedIn) and the search continues where it stopped. Start with anything queued for "next run".
2. **Deadlines first.** Do a quick sweep of Telegram channels and news sites, and handle whatever closes today or tomorrow before anything else. Compare in the *employer's* time zone. If only the user can finish it (ID number, account, letter), message them right away — not in the final report — with the hours left.
3. Priority after that: the user's first-choice country/city, then the rest.
4. Work in **short loops**: search → screen → apply → search again with new words/sources. Don't do one giant search first. Follow `references/sources.md` (seed sources + discovery loop). The point of this skill is to keep discovering new sources, not to rely on a few.
5. **Screen** every job before applying: nationality, study year, duration vs. the user's dates, years of experience, language. It saves the daily limit for jobs they can get.
6. **LinkedIn**: follow `references/linkedin.md` with `scripts/linkedin-helper.js`. Apply at a human pace until `LIMIT` appears, then stop LinkedIn for today and keep going elsewhere.
7. **JobStreet** (Malaysia): follow `references/jobstreet.md` with `scripts/jobstreet-helper.js`. It can run while LinkedIn is running, in another tab.
8. **Forms, sites, emails, Telegram ads**: follow `references/forms-and-email.md`.
9. After every application, add a tracker row right away (`tracker.py add`). Key: `li:<id>`, `js:<id>`, `url:<link>`, `form:<id>` or `email:<address>|<role>`. Only count what the site confirmed.
10. After each batch, read the answers that were sent. If one was wrong, fix the rule, and tell the user which application has the wrong answer.

## 2. Rules
- **Fit**: apply to everything that matches the user's fields and isn't plainly closed to them (nationals-only, graduates-only programs when they're a student, wrong university list, gender-restricted). Put those in "Skipped" with the reason.
- **Questions**: answer obvious ones yourself; known ones from `answers.md`; for unknown or personal ones, stop and ask the user, save the answer, continue. If the user is away, move the job to "Needs You". Never make up facts (degree, nationality, certificates, experience, numbers) — and never undersell: no blanket "No" on experience questions.
- **Emails**: drafts only, short and natural (examples in the reference). Tell the user which drafts to review and send.
- **Accounts, passwords, verification codes, CAPTCHAs, ID numbers**: the user handles these, on the site itself — never in chat. Fill everything else, then tell them exactly what's left ("tick the CAPTCHA and press Submit", "type the code from your email into the page that is open").
- **Payments**: never pay any fee to apply. Flag ads that ask for money as likely scams.
- **Interviews / replies found during the run**: add to the "Replies" sheet and, with a calendar connector, create an event with the meeting link and reminders (1 day, 1 hour, 15 min). Note the time zone you assumed.

## 3. Report (end of every run — always, even if the run was stopped early)
1. Build the report page (cards + tabs, works on phones):
   `python3 scripts/report.py job-hunter/tracker.xlsx job-hunter/reports/report-<YYYY-MM-DD>.html --since <run start date> --lang <ar|en> --name "<first name>"`
   Write every "what is needed" / "why" text in the user's language, short and concrete ("Draft is in Gmail — attach the letter and send").
   Write `deadline` as `YYYY-MM-DD`; the report puts the nearest first.
   In "Needs You", set `owner` to `you` (the user must act) or `next run` (you will finish it, e.g. LinkedIn limit).
2. Deliver it: publish it as a private page/artifact if the app supports that (easiest to open on a phone); otherwise send the HTML file. Do not send `tracker.xlsx` unless the user asks — it is the agent's working file.
3. Add a short chat message in the user's language:
   - ✅ applied this run (by country and source)
   - ⚠️ what the user must do, numbered, with deadlines
   - ⏳ queued for next run · ⛔ skipped count
Suggest `/followup` weekly to catch replies.
