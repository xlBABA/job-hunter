# LinkedIn Easy Apply with scripts/linkedin-helper.js

## Before the first run
- The browser must be signed in to LinkedIn (built-in browser, Claude in Chrome, or the user's own browser via Playwright). If not, ask the user to sign in themselves.
- In LinkedIn's resume page (or during the first application) the user's PDF CVs must be uploaded once, with clear file names (e.g. `Name_CV_Saudi.pdf`, `Name_CV_Malaysia.pdf`). `JH.cv` picks one by part of its name.
- Contact info on the user's LinkedIn profile should be filled; the helper only fills phone country + number.

## Run
1. Open `https://www.linkedin.com/jobs/` in a tab.
2. Paste the **whole** content of `scripts/linkedin-helper.js` into the browser's run-JavaScript tool. (LinkedIn's CSP blocks `eval`, so do not store-and-eval it; pasting is fine. Navigation inside the helper uses `history.pushState`, so the helper stays alive across jobs. If the page fully reloads, paste it again.)
3. Set `window.JH = {cc, phone, cv, rules, cover, gap}` from `answers.md` (see `answers.md` reference).
4. Find jobs: `await JHL.search('<keywords>', '<geoId>', 'r604800')` → list of `{id,title,company,place,applied}`. Run several keyword searches. Drop `applied: true`, drop ids already in the tracker (`tracker.py keys`), drop roles that don't fit (senior, wrong field, nationals-only).
   geoIds: Saudi Arabia 100459316 · Malaysia 106808692 · UAE 104305776 · Qatar 104170880 · Egypt 106155005 · Jordan 103710677 · Kuwait 103239229 · Bahrain 100425729 · Oman 103619019 · UK 101165590 · US 103644278. For another country, search it on LinkedIn once and read `geoId` from the URL.
5. `JHL.run([ids])` — runs in the background (each script call times out around 45 s, so do not wait inside one call). Poll with `JHL.status()` every ~40 s.
6. For each log line:
   - `SUBMITTED` → add to tracker "Applied".
   - `NEED:R:/S:/T:<question>` → answer it (obvious → add a rule; unknown → ask the user), then re-run that id.
   - `SKIP:…` → add to "Skipped" (external site ones: open the company link and apply there if it is a form you can fill).
   - `ERR:…` → look at a screenshot, fix by hand once, otherwise "Needs You".
   - `LIMIT` → LinkedIn's daily Easy Apply cap is reached. Stop LinkedIn for today; queue the rest in "Needs You" with owner `next run` ("LinkedIn daily limit — continues next run") and switch to other sources.
   - `PAUSED` → LinkedIn paused Easy Apply for going too fast. Stop LinkedIn for this session and tell the user.

## Pace (protect the account)
- Keep `gap` at least `[25, 50]` seconds. Don't run two Easy Apply tabs at once.
- Roughly 30–50 applications per day is where LinkedIn's limit usually hits; it resets the next day.
- Uncheck "Follow company" is automatic.

## Handling odd forms
- Work-experience edit pages that ask for exact month/year: use dates from the profile; if unknown, ask the user.
- Multi-page Workable/third-party forms inside the modal: the helper still works page by page; university drop-downs without the user's university → skip (can't answer honestly).
- Text fields that reject a value ("Invalid input"): usually want a number only — try the numeric form (e.g. month "2" instead of "February").
