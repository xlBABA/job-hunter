# job-hunter

## What is this?

A Claude plugin that **makes your CV and applies to jobs for you**.

Instead of spending hours searching and typing the same details into every site, you give it your info once and it does the rest:

1. **Makes your CV:** one clean page that hiring systems (ATS) can read, or it uses the CV you already have.
2. **Finds jobs:** on LinkedIn, Telegram channels, job sites and company pages. Saudi Arabia is covered best, with 100+ sources.
3. **Applies for you:** only to jobs that fit you, answering questions with your real info.
4. **Gives you a report:** where it applied, what it needs from you, and what it skipped and why.

For anyone: students, graduates and experienced people, any field. Co-op training, internships, Tamheer and jobs.

<img src="../../docs/sample-cv.png" width="380" alt="Sample CV"> <img src="../../docs/sample-report.png" width="300" alt="Sample report">

## Commands

| Command | What it does |
|---|---|
| `/cv` | Asks for your details, then makes a clean 1-page ATS-friendly CV (PDF). Can make versions per job type or country. |
| `/apply` | Asks what you want (co-op or job, nationality, cities), then searches everywhere and applies. Ends with a simple report page: what was sent, what needs you, what was skipped. |
| `/followup` | Checks your email for replies, adds interviews to your calendar, drafts replies. Can run weekly. |

## Install

**Claude app (web / desktop):** Plugins → Add → **Add marketplace** → `xlBABA/job-hunter` → install **job-hunter**.

**Claude Code:**
```
/plugin marketplace add xlBABA/job-hunter
/plugin install job-hunter@job-hunter
```

**Already installed?** In the Claude app, press **Check for updates** on the marketplace. In Claude Code, run `/plugin marketplace update job-hunter`. See [what's new](../../CHANGELOG.md).

## Before you start

1. Connect **Gmail or Outlook** and **Google Calendar** (for drafts, replies and interviews).
2. Have a browser Claude can use (the desktop app's built-in browser, or Claude in Chrome), signed in to **LinkedIn** and **Google**. For Malaysia, **JobStreet** too.
3. Type `/cv` (or send your CV file), then `/apply`.

## Where it looks

**Saudi Arabia (main focus)**

| Source | Examples |
|---|---|
| Telegram channels | 21 public channels: co-op, Tamheer, tech, engineering, accounting, HR, medical… |
| Job news sites | وظائف توطين, ساحة الوظائف, بوابة الوظائف, وظيفتك علينا… |
| Job boards | LinkedIn, Sabbar, Indeed, Bayt, Tanqeeb, Mihnati, GulfTalent… |
| Startups | Foodics, Salla, Tamara, Lucidya, Unifonic, and 160+ more through BuildSaudi |
| Big employers | Aramco, SABIC, stc, Elm, Ma'aden, ROSHN, NEOM, banks, airlines… |
| Ministries | Industry, Environment, SDAIA, Makkah Municipality… |
| Saudi nationals only | Jadarat, HRDF (Hadaf) co-op, Tamheer |

It asks for your nationality first. Jadarat, HRDF and Tamheer are opened **only if you say you are Saudi**. If you are not, it skips them and every "Saudis only" ad.

**Malaysia:** JobStreet, LinkedIn and more. **Other countries:** LinkedIn, Google search, job boards and company sites.

## Good to know

- ⚠️ It shows you your answers once, then applies **without asking each time**. Check what it sends.
- ⚠️ Automated applying can get your LinkedIn Easy Apply **limited or paused**. It goes slowly and stops at the daily limit, but the risk is yours.
- Emails are saved as **drafts** — you send them.
- You handle **accounts, passwords, verification codes, Nafath, ID numbers and CAPTCHAs** — it tells you exactly when.
- It never makes up facts about you. Unknown questions are asked or added to a "Needs you" list.
- Telegram: it reads **public channels** only, not groups or private channels.
- Your data stays in a `job-hunter/` folder on your side.

MIT License
