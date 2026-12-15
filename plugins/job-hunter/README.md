# job-hunter

A Claude plugin that **writes your CV and applies to jobs for you**.

| Command | What it does |
|---|---|
| `/cv` | Asks for your details, then makes a clean 1-page ATS-friendly CV (PDF). Can make versions per job type or country. |
| `/apply` | Searches LinkedIn, Telegram channels, Google Forms, job boards and company sites — and applies. Ends with a simple report page: what was sent, what needs you, what was skipped. |
| `/followup` | Checks your email for replies, adds interviews to your calendar, drafts replies. Can run weekly. |

<img src="../../docs/sample-cv.png" width="380" alt="Sample CV"> <img src="../../docs/sample-report.png" width="300" alt="Sample report">

## Install

**Claude app (web / desktop):** Customize → Plugins → **Add marketplace** → `xlBABA/job-hunter` → install **job-hunter**.

**Claude Code:**
```
/plugin marketplace add xlBABA/job-hunter
/plugin install job-hunter@job-hunter
```

## Before you start
- Connect **Gmail or Outlook** and **Google Calendar** (for drafts, codes and interviews).
- Have a browser Claude can use, signed in to **LinkedIn** and **Google**.
- Then type `/cv` (or send your CV file), then `/apply`.

## Good to know
- ⚠️ It applies **without asking each time**. Check what it sends.
- ⚠️ Automated applying can get your LinkedIn Easy Apply **limited or paused**. It goes slowly and stops at the daily limit, but the risk is yours.
- Emails are saved as **drafts** — you send them.
- You handle **passwords, verification codes and CAPTCHAs** — it tells you exactly when.
- It never makes up facts about you. Unknown questions are asked or added to a "Needs you" list.
- Your data stays in a `job-hunter/` folder on your side.

MIT License
