# job-hunter

<div dir="rtl">

## وش هذا؟

إضافة لـ Claude **تسوي سيرتك وتقدّم على الوظائف والتدريب بدالك**.

بدل ما تقعد ساعات تدوّر وتعبّي نفس البيانات في كل موقع، تعطيه معلوماتك مرة وحدة وهو يكمّل:

1. **يجهّز سيرتك:** صفحة وحدة مرتبة تقراها أنظمة التوظيف (ATS)، أو يستخدم سيرتك الجاهزة.
2. **يدوّر لك:** في لينكدإن وJobStreet وقنوات تيليجرام ومواقع الشركات.
3. **يقدّم عنك:** على اللي يناسبك بس، ويجاوب الأسئلة من معلوماتك الحقيقية.
4. **يعطيك تقرير:** وين قدّم، ووش يحتاج منك، ووش تخطّى وليش.

ينفع للي يدوّر تدريب تعاوني أو صيفي أو وظيفة.

</div>

<img src="../../docs/sample-cv.png" width="380" alt="Sample CV"> <img src="../../docs/sample-report.png" width="300" alt="Sample report">

## Commands

| Command | What it does |
|---|---|
| `/cv` | Asks for your details, then makes a clean 1-page ATS-friendly CV (PDF). Can make versions per job type or country. |
| `/apply` | Searches LinkedIn, JobStreet, Telegram channels, Google Forms, job boards and company sites — and applies. Ends with a simple report page: what was sent, what needs you, what was skipped. |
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

## Good to know

- ⚠️ It shows you your answers once, then applies **without asking each time**. Check what it sends.
- ⚠️ Automated applying can get your LinkedIn Easy Apply **limited or paused**. It goes slowly and stops at the daily limit, but the risk is yours.
- Emails are saved as **drafts** — you send them.
- You handle **accounts, passwords, verification codes, ID numbers and CAPTCHAs** — it tells you exactly when.
- It never makes up facts about you. Unknown questions are asked or added to a "Needs you" list.
- Telegram: it reads **public channels** only, not groups or private channels.
- Your data stays in a `job-hunter/` folder on your side.

MIT License
