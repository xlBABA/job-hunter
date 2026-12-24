# Saudi Arabia: every source, for everyone

Use this file whenever the user is applying in Saudi Arabia. It works for Saudis and residents, students, graduates and experienced people, co-op and jobs. The full list is in `scripts/sources-sa.json` (last looked at 25 Dec 2026; links and conditions change, so the page itself always wins); `scripts/sources.py` gives the part that fits this user and remembers what was checked.

## 1. Nationality first
- Ask the user for their nationality before anything here. Never guess it from a name, dialect, city, phone number or university. Being born or raised in the Kingdom, or having an iqama, is not Saudi nationality.
- **Only after a clear "I'm Saudi"** open the Saudi-only platforms: Jadarat, HRDF (Hadaf) co-op, Tamheer, training that ends in a job, Interior Ministry recruitment. Pass `--saudi yes`.
- Anyone else: pass `--saudi no`. Don't open those platforms, don't suggest an account there, and skip every ad that says "سعودي الجنسية". There is still a lot left: startups, international companies, many private companies, Telegram ads without a nationality condition.
- Not answered yet: do the rest of the setup and wait. Don't open the Saudi-only platforms "just to look".
- Special cases (Saudi mother, GCC national, spouse of a Saudi): treat as `no` for those platforms unless the user says their own Nafath account is accepted there. For normal ads, apply when the ad accepts them.

## 2. Go through all of them
```
python3 scripts/sources.py left job-hunter/sources-log.json --saudi <yes|no> --want <coop,grad,job>
python3 scripts/sources.py done job-hunter/sources-log.json <id> "<what you found>" [--again YYYY-MM-DD]
```
- `--want` comes from the user's answer: co-op or internship = `coop`, Tamheer and graduate programs = `grad`, jobs = `job`, or several together.
- Take the list from top to bottom. For each source: open it, look for the user's field and cities, apply to what fits, then mark it `done`. No result is also a result: write "nothing for my field".
- `--again`: the page says when it opens, so come back then. Use it for closed programs instead of checking them every day.
- A field-only channel (medical, accounting…) that isn't the user's field: mark it done with "not my field" and an `--again` far ahead.
- A page that is down or blocked: mark it done with the reason and look for the same employer on LinkedIn. Some government sites (Jadarat, HRDF) only open from inside the Kingdom; tell a user who is abroad.
- Too many for one run? Do Saudi-only platforms (for Saudis), Telegram, news, LinkedIn and startups every run, and share the employers and ministries over the next runs with `--since`. Say in the report how many are left (`sources.py show`).
- A good source you found yourself: add it to `job-hunter/sources.md` and mark it `done` as `my-<name>`.

## 3. How to read each group
**Telegram** (fastest, usually with the deadline). Open `https://t.me/s/ewdifh`, paste `scripts/telegram-helper.js`, then:
- co-op: `await TG.pull(['cooptraning_inksa','nobthacv1','SALTRAI','coopksa','ksarejobs','it_jobs_coop','itawteen'], {days: 14})`
- jobs: `await TG.pull(['ewdifh','cd4cd','saudijobs24','itawteen','saudirecruiters'], {want: 'job', days: 7, field: '<field words, Arabic and English>', city: '<cities>'})`
- graduates: `want: 'grad'` with `tmhrjobs`, `itawteen`, `ewdifh`, `cd4cd`
- `field` and `city` drop posts that don't mention them, and many posts list all majors or no city. When there are few results, run it again without them.
- `saudiOnly: true` means the post says Saudis only: first priority for Saudis, skip for others. `false` means the post doesn't say; open the ad and read the conditions.
- 5–7 channels per call, so one call stays under 45 seconds.

**News sites** repost ads with the conditions (nationality, GPA, year, duration) and the official link. Apply on the official link, not through the news site. To list the ads on an open page:
`[...document.querySelectorAll('a[href]')].filter(a => /تعاوني|تمهير|متدرب|<field>/.test(a.textContent)).map(a => a.textContent.trim() + ' ' + a.href)`
The same ad is on most of these sites, so after two or three of them only look for what is new.

**Startups**: on the same t.me page paste `scripts/careers-helper.js`, then `await CAR.startups()` for internships and first jobs, or `await CAR.startups({match: '<field words>'})` for jobs. Most apply pages need no account. Usually open to all nationalities, still read the ad.

**Employers and government**: open the link, search "co-op", "تعاوني", "intern", "graduate" or the field. On Oracle sites use `await CAR.oracle('co-op')`. The words in `how` are conditions seen before; the page itself decides.

**Job boards**: LinkedIn first (`linkedin.md`), then Sabbar, Indeed, Bayt, Tanqeeb and the rest. Many "Easy apply" buttons there need an account the user creates.

**Saudi-only platforms**: the user signs in alone (Nafath / Absher), on the site. Never ask for the national ID, password or Nafath number in chat. When they are signed in: search with their field and cities, show them the matches the first time, and apply to the ones they want. HRDF co-op and Tamheer also need the profile there to be complete; list what is missing. Don't press a final "accept" on an offer or contract: that is the user's decision.

## 4. What to check in every ad
- Nationality · in-Kingdom university only · "last semester" or "graduation requirement" · GPA (out of 4 or 5) · duration (co-op is often 4–7 months) · training letter now or later · city and "on-site" · men or women only · Tamheer registration (graduates who were not employed).
- For jobs: years of experience, professional registration (engineers: SCE, accountants: SOCPA, health: SCFHS), driving licence, transferable iqama for residents. Answer from `answers.md`; ask when it isn't there.
- Ads that ask for money, a bank number or a Nafath code are scams. Skip and warn the user.

## 5. Season calendar
Co-op ads come in waves, 2–4 months before the start. Dates move every year, so check the page.

| Training starts | Look for ads | Seen this year |
|---|---|---|
| January–February | October to December | Elm 18 Oct – 4 Nov, National Center for Government Resource Systems 18–31 Oct, Aramco late Oct – early Nov, ROSHN and Tourism Ministry in December |
| June–July (summer) | March to May | |
| August–September | May to July | |

- Nothing open now for the user's dates? Say when the next wave starts and offer a reminder a week before it.
- Graduate programs open once a year each, many between spring and autumn. Jobs: any time, new ads daily.

## 6. Writing to companies directly
Companies with 50 or more employees have to train co-op students (Ministry of Human Resources decision 84806), so a short, polite email to HR is worth it when there is no ad. Prepare drafts for companies in the user's city and field, 5–10 at most per run, each one written for that company. The user sends them.
