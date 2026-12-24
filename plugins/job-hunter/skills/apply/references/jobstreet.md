# JobStreet with scripts/jobstreet-helper.js

Best source for internships in Malaysia: many "Quick apply" jobs, no CAPTCHA seen, and it does not share LinkedIn's daily limit. Tested on `my.jobstreet.com` only.

## Before the first run
- The user must be signed in to JobStreet in the browser. If not, ask them to sign in (or create the account) themselves.
- First application only: JobStreet asks for home location + phone, career history and education. Fill them once from `profile.md` and check the degree name — text read from a CV can be cut off. The helper returns `PROFILE:…` when something is missing.
- The CV must be on the profile once. Upload it with the browser's file tool, or `JSH.open('<id>')` then `await JSH.uploadCV(base64, 'Name_CV.pdf')`.

## Run
1. Open any `my.jobstreet.com` page and paste the **whole** `scripts/jobstreet-helper.js`. It works inside an on-page frame, so the page stays put while it goes through the list. A full reload removes it — paste again.
2. Set `window.JS = {cv, rules, letters, gap}`. `rules` use the same format and the same honesty rules as LinkedIn (`answers.md`).
3. **Search**: `await JSH.search(['/<keyword>-jobs/in-<City>', …], 'intern|trainee|<title words>')`. Use 8–12 keyword/city pages (`?page=2` works).
4. **Screen**: `await JSH.inspect(ids)`, about 15 ids per call. Drop nationals-only, wrong duration, final-year-only and languages the user doesn't speak. `apply: "Apply"` means an external site — handle it like any company site.
5. **Dry run first**: `JSH.dry = true`, run one job, read the answers in the log, then `JSH.dry = false`.
6. `JSH.run([[id, letterKey, companyName], …])`, poll `JSH.status(n)` every ~40 s. Background tabs are slowed down by the browser, so keep polling.
7. At the end open `/my-activity/applied-jobs` and compare its count with the log. Only what is listed there counts as Submitted.

## Typical questions
Right to work, expected monthly salary (use the range in the ad if the user has no figure), years of experience per skill, languages, notice period, own transport, willing to travel. Unknown ones come back as `NEED:`.
- Two or three short letters (e.g. `sec`, `dev`, `it`) are enough. Every sentence must be true for that user.
- Quality over volume: skip roles outside the user's field even when Quick apply makes them easy.
