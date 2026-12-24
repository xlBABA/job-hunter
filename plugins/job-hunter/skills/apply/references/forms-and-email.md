# Applying outside LinkedIn

## Google Forms (scripts/gforms-helper.js)
1. Open the form. If it asks to sign in to Google for file upload, the browser profile must be signed in (ask the user once).
2. Paste the whole `gforms-helper.js` into the run-JavaScript tool, then `JHF.items()` to see every question.
3. Fill with `JHF.text(i, v)` and `await JHF.choose(i, v)` using `answers.md`. Dates: `YYYY-MM-DD`.
4. CV upload: see "Moving the CV" below, then `await JHF.upload(i, null, 'First_Last_CV.pdf')`. Re-read `JHF.items()` afterwards (indexes shift).
5. `JHF.next()` until Submit; check `JHF.missing()` for required-field errors; confirm `JHF.done()` before marking Submitted. Some forms show their own thank-you text, and some *look* finished but still need a last Submit click: check `JHF.submitLeft()` and a screenshot.
6. "Other" boxes: click into them and type with the browser's real typing action; a value set by script is rejected.

## Moving the CV into the page
Use the browser's file-upload tool when it has one. Otherwise:
1. In the shell: `base64 -w0 file.pdf` and `sha256sum file.pdf`.
2. On a docs.google.com page: `localStorage.__JH_CV = (localStorage.__JH_CV||'') + '<chunk>'` until complete. Decode it in the page, compare the SHA-256; a wrong character means a broken CV.
3. To use it on another site in the **same tab**: `window.name = 'CV:' + localStorage.__JH_CV`, open the form, then build the File from `atob(window.name.slice(3))` and set it on the file input. Clear it right after the upload with `window.name = ''` so later sites can't read it.
4. At the end of the run: `localStorage.removeItem('__JH_CV')`.

## Workable, Greenhouse, Lever, SmartRecruiters, Zoho, Teamtailor, company sites
- Usually **no account**: Greenhouse, Lever, Workable, Teamtailor (`/jobs/<id>/applications/new`), Zoho Recruit ("I'm interested"). Usually **account**: Workday, SuccessFactors, Oracle, Darwinbox, Taleo → "Needs You".
- Fill with the browser's form tools (read the page, type into fields, choose options, upload the CV file with the file-upload tool if the browser has one).
- **Accounts**: the user creates accounts and signs in — never sign up in their name, and don't press "Sign in with Google/LinkedIn" for them. Give the link and what to do; once they are signed in, continue from there. Collect these so they can do several in one sitting.
- **ID / passport / iqama numbers, bank details, passwords, codes**: never type them, never ask for them in chat. Fill everything else, leave the tab open, and tell the user which box is left.
- **CAPTCHA / "verify you are human"**: do not solve or bypass it. Fill everything else, then ask the user to tick it and press submit; mark "Needs You" if they're away.
- **Oracle Cloud candidate sites** (`…oraclecloud.com/hcmUI/CandidateExperience/…`): email → a PIN is emailed → the user types it into the page. Often wants transcript + university letter; if the user doesn't have them yet, put it in "Needs You" with the deadline.

## Email applications
- Create a **draft** (Gmail or Outlook connector) with the right CV attached — never send it yourself. Tell the user which drafts to review and send.
- Subject: what the ad asked for, else `<Role> – <Full name>`.
- Body: short and natural, 4–6 lines, no stiff formal phrases. Language: same as the ad.

  Example (Arabic ad):
  ```
  السلام عليكم،
  أنا <الاسم>، طالب <التخصص> في <الجامعة> (السنة الثانية، معدل 3.5). حاب أقدّم على التدريب التعاوني في <المسار>.
  متاح من <تاريخ> لمدة <المدة>، وعندي خبرة في <أهم 2 مهارات/مشروع>.
  مرفق السيرة الذاتية، وأرسل خطاب الجامعة متى ما طلبتوه.
  شكرًا لكم،
  <الاسم> – <الجوال>
  ```
  Example (English ad):
  ```
  Hi <team/name>,
  I'm <Name>, a 2nd-year <major> student at <University> (GPA 3.5). I'd like to apply for the <role>.
  I'm available <dates> and have hands-on experience with <2 key skills/project>.
  My CV is attached. Happy to share anything else you need.
  Thanks,
  <Name> · <phone>
  ```
  For a job, change the second line to what matters there (graduate or experienced, not "student"):
  `أنا <الاسم>، خريج <التخصص> من <الجامعة>، وعندي <عدد> سنوات خبرة في <المجال>. حاب أقدّم على وظيفة <المسمى> في <المدينة>.`
  `I'm <Name>, a <job title> with <n> years in <field>. I'd like to apply for the <role> role in <city>.`
- If the ad needs a document the user doesn't have yet (university letter, transcript), still prepare the draft and note it in "Needs You".

## Telegram / WhatsApp / X ads
Read public Telegram **channels** in the browser at `https://t.me/s/<channel>` with `scripts/telegram-helper.js` (see `sources.md`). WebFetch often returns an old copy or nothing. Each ad usually ends in a form link, an email, or a site — apply through whichever it gives. Phone/WhatsApp-only ads → "Needs You" (the user contacts them).
