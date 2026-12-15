# Applying outside LinkedIn

## Google Forms (scripts/gforms-helper.js)
1. Open the form. If it asks to sign in to Google for file upload, the browser profile must be signed in (ask the user once).
2. Paste the whole `gforms-helper.js` into the run-JavaScript tool, then `JHF.items()` to see every question.
3. Fill with `JHF.text(i, v)` and `await JHF.choose(i, v)` using `answers.md`. Dates: `YYYY-MM-DD`.
4. CV upload: read the PDF as base64 in the shell (`base64 -w0 file.pdf`), put it in the page's localStorage in chunks if it is long (`localStorage.__JH_CV = (localStorage.__JH_CV||'') + '<chunk>'`), then `await JHF.upload(i, null, 'First_Last_CV.pdf')`. Re-read `JHF.items()` afterwards (indexes shift). Remove `__JH_CV` when finished.
5. `JHF.next()` until Submit; check `JHF.missing()` for required-field errors; confirm `JHF.done()` (or a screenshot) before marking Submitted.

## Workable, Greenhouse, Lever, SmartRecruiters, Zoho, company sites
- Fill with the browser's form tools (read the page, type into fields, choose options, upload the CV file with the file-upload tool if the browser has one).
- **Accounts**: create one when the site requires it (use the user's email). Let the user type the password and any verification code; say exactly what to paste where, then continue.
- **CAPTCHA / "verify you are human"**: do not solve or bypass it. Fill everything else, then ask the user to tick it and press submit; mark "Needs You" if they're away.
- **Oracle Cloud candidate sites** (`…oraclecloud.com/hcmUI/CandidateExperience/…`): email → a PIN is emailed → ask the user for it. Often wants transcript + university letter; if the user doesn't have them yet, put it in "Needs You" with the deadline.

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
- If the ad needs a document the user doesn't have yet (university letter, transcript), still prepare the draft and note it in "Needs You".

## Telegram / WhatsApp / X ads
Read public Telegram channels through `https://t.me/s/<channel>` (WebFetch works). Each ad usually ends in a form link, an email, or a site — apply through whichever it gives. Phone/WhatsApp-only ads → "Needs You" (the user contacts them).
