# Answer bank — how to answer application questions

Keep the user's answers in `job-hunter/answers.md` (template below). Build it from `profile.md` on the first run, then grow it every time the user answers something new. Never answer from imagination.

## Three kinds of questions
1. **Obvious** — the answer follows from the profile or the posting. Answer it.
   Examples: "Are you comfortable working on-site in Riyadh?" (if they apply to Riyadh jobs: Yes), "Do you agree to the privacy policy?" (Yes), "Can you commit to the full internship period?" (Yes if the posting's period fits their availability), "English proficiency" (from profile), "How did you hear about us?" (LinkedIn / the source).
2. **Known** — the answer is in `answers.md`. Use it.
3. **Unknown or personal** — salary expectation if not set, a specific certification, a yes/no that changes eligibility, an essay. **Stop and ask the user** in one short message, then save the answer to `answers.md` and continue. If the user is away, put the job in the tracker's "Needs You" sheet and move on.

Always truthful: never claim a nationality, degree, graduation, certification, or experience the user does not have — answer "No" honestly and let the employer decide. If a posting is plainly closed to the user (e.g. "nationals only"), skip it instead of applying.

## LinkedIn rules (JH.rules) built from answers.md
Order matters (first match wins). Example for a student; replace values from the user's answers:

```js
rules: [
  ['saudi national|are you a citizen|malaysian citizen|are you malaysian', 'No'],
  ['completed .*bachelor|bachelor.s degree completed|graduate\\?|20\\d\\d graduate|fresh graduate', 'No'],
  ['currently (enrolled|a student|pursuing)|university student|enrolled in|are you a student', 'Yes'],
  ['final year|last semester|last course|graduating', 'No'],          // depends on the user
  ['nationality', 'Jordanian'],
  ['require.*sponsorship|visa sponsorship', 'Yes'],          // depends on country & user
  ['authori[sz]ed to work|legally (allowed|authorized)', 'No'],  // depends on country & user
  ['commut|relocat|on.?site|willing to work|comfortable|full.?time during|able to attend', 'Yes'],
  ['co.?op letter|training letter|university letter', 'Yes'],
  ['tamheer|taqat|hadaf', 'No'],
  ['english', 'Professional|Fluent|Advanced'],   // '|' = alternatives, tried in order against the options
  ['arabic', 'Native'],
  ['years of experience|how many years|months of experience', '0'],
  ['how many .*projects', '3'],
  ['gpa.*(above|at least|more than)|minimum gpa', 'Yes'],
  ['gpa|cgpa|grade point', '3.5'],
  ['gpa scale|out of', '4'],
  ['university|institution|school name', 'Example University'],
  ['major|field of study|specialization', 'Computer Science - Year 2'],
  ['notice period|how soon|when can you start|start date|availability', 'February 2027'],
  ['duration|how many months', '4'],
  ['expected salary|salary expectation|desired salary', '3000'],   // only if the user gave one
  ['current salary|current ctc|current package|last drawn', '0'],
  ['city|where are you located|current location', 'Riyadh'],
  ['linkedin', 'https://linkedin.com/in/...'],
  ['portfolio|website|github', 'https://...'],
  ['headline', 'Computer Science student (Cybersecurity)'],
  ['rate .*(out of 10|1.?10)|scale of 1', '7'],
  ['previously (been )?employed|relatives|worked for us before', 'No'],
  ['driving licen[cs]e|own a car|have a car', 'No'],
  ['mandarin|chinese|malay language|bahasa', 'No'],
]
```
Use `a|b|c` to give alternatives for radio/select/checkbox options (first one that exists is picked; for checkbox groups every match is ticked, e.g. `['training areas|interested in', 'SOC|Threat Intelligence|Cyber']`).
Any field that no rule answers comes back as `NEED:` (`R:` radio, `S:` select, `T:` text, `C:` checkbox group) — ask the user, add a rule and an `answers.md` line, then re-run that job.

## answers.md template (create in the user's folder)
```markdown
# Application answers  (used by /apply; edit freely)
- Full name:
- Email:
- Phone (per country): SA +966 ..., MY +60 ...
- City (per country):
- Nationality:            # used only when a form requires it
- Work authorization / sponsorship (per country):
- Currently a student? / Degree / University / Year / Expected graduation:
- GPA and scale:
- Availability: start date, duration, full-time?
- Expected salary or stipend (per country, or "skip"):
- Languages + levels:
- Years of experience:
- Links: LinkedIn, GitHub, portfolio
- Short cover letter (3–4 lines):
- Other answers learned:
  - "<question>": <answer>
```
