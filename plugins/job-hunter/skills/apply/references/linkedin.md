# LinkedIn Easy Apply with scripts/linkedin-helper.js

## Before the first run
- The browser must be signed in to LinkedIn (built-in browser, Claude in Chrome, or the user's own browser via Playwright). If not, ask the user to sign in themselves.
- In LinkedIn's resume page (or during the first application) the user's PDF CVs must be uploaded once, with clear file names (e.g. `Name_CV_Saudi.pdf`, `Name_CV_Malaysia.pdf`). `JH.cv` picks one by part of its name.
- Contact info on the user's LinkedIn profile should be filled; the helper only fills phone country + number.

## Run
1. Open `https://www.linkedin.com/jobs/` in a tab.
2. Paste the **whole** content of `scripts/linkedin-helper.js` into the browser's run-JavaScript tool. (LinkedIn's CSP blocks `eval`, so do not store-and-eval it; pasting is fine. Navigation inside the helper uses `history.pushState`, so the helper stays alive across jobs. If the page fully reloads, paste it again.)
3. Set `window.JH = {cc, phone, cv, rules, cover, work, avoid, skip, gap}` from `answers.md` (see `answers.md` reference).
   - `avoid`: output of `tracker.py seen`. Companies repost the same role under a new id; this stops a second application.
   - `skip`: `[regex, reason]` tested on the job title and description. Build it from the user's answers. In Saudi Arabia:
     - not Saudi: `['saudi (nationals?|citizens?) only|must be (a )?saudi|saudi nationality|سعودي الجنسية|للسعوديين فقط', 'Saudi nationals only']` (softer wording like "Saudi preferred" is not a no: read it in `inspect`), `['tamheer|تمهير', 'Tamheer is for Saudi graduates']`
     - Saudi student: `['tamheer|taqat|تمهير', 'Tamheer is for graduates']`. No nationality rule: ads for Saudis are the best match.
     - Saudi graduate: no Tamheer rule; skip `['students only|currently enrolled|تدريب تعاوني', 'students only']` if they don't want co-op.
   - `work`: exact month/year of each job, for employers that require dates.
4. Find jobs: `await JHL.search('<keywords>', '<geoId>', 'r604800')` → list of `{id,title,company,place,applied}`. Run several keyword searches in English and Arabic, for the type the user wants (co-op: "co-op", "coop", "تدريب تعاوني", "intern"; graduates: "Tamheer", "graduate program", "fresh graduate"; jobs: the job titles), and check each result's city. Drop `applied: true`, drop ids already in the tracker (`tracker.py keys`), drop roles that don't fit (senior, wrong field, nationals-only).
   geoIds: Saudi Arabia 100459316 · Malaysia 106808692 · UAE 104305776 · Qatar 104170880 · Egypt 106155005 · Jordan 103710677 · Kuwait 103239229 · Bahrain 100425729 · Oman 103619019 · UK 101165590 · US 103644278. For another country, search it on LinkedIn once and read `geoId` from the URL.
5. **Screen before applying**, in a *second* LinkedIn tab (paste the helper there too): `await JHL.inspect(ids)` (5 per call) returns years, duration, nationals-only, final-year and the external link. Drop what is plainly closed to the user.
6. `JHL.run([ids])` — runs in the background (each script call times out around 45 s, so do not wait inside one call). Poll with `JHL.status(n)` every ~40 s (n = log lines already read). `JHL.first(id)` puts an urgent or fixed job next in line.
7. For each log line:
   - `SUBMITTED` → add to tracker "Applied".
   - `NEED:R:/S:/T:/C:<question>` → answer it (obvious → add a rule; unknown → ask the user), then `JHL.first(id)`.
   - `NEED:rejected (<error>): <fields>` → the page refused a value; read the whole question for the format it wants (e.g. "0227", "1/2/3/4", a number only), add a narrower rule **above** the general one, retry once.
   - `SKIP:…` → add to "Skipped" (external site ones: open the company link and apply there if it is a form you can fill).
   - `ERR:…` → look at a screenshot, fix by hand once, otherwise "Needs You".
   - `LIMIT` → LinkedIn's daily Easy Apply cap is reached. Stop LinkedIn for today; queue the rest in "Needs You" with owner `next run` ("LinkedIn daily limit — continues next run") and switch to other sources.
   - `PAUSED` → LinkedIn paused Easy Apply for going too fast. Stop LinkedIn for this session and tell the user.

## Pace (protect the account)
- Keep `gap` at least `[25, 50]` seconds, even when the user is in a hurry. Don't run two Easy Apply tabs at once.
- Roughly 30–50 applications per day is where LinkedIn's limit usually hits; it resets the next day.
- Uncheck "Follow company" is automatic.

## Handling odd forms
- Exact work dates: filled from `JH.work`; if unknown, ask the user.
- Multi-page Workable/third-party forms inside the modal: the helper still works page by page; university drop-downs without the user's university → skip (can't answer honestly).
- Optional diversity questions (gender, ethnicity): choose "No / prefer not to say" unless the user said otherwise.
- LinkedIn *posts* search ("co-op", "تدريب تعاوني") mostly returns students looking for a place, not openings. Low priority.
