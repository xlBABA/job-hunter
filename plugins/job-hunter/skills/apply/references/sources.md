# Where to look — and how to keep finding more

The seed lists below are only a starting point. The real job is the **discovery loop** at the bottom: every round, find sources that are not on these lists.

## Seed sources — every country
- **LinkedIn Jobs** (Easy Apply first, then "Apply on company site" links). See `linkedin.md`.
- **Google search operators** (run several per round, change words each time):
  - `site:forms.gle OR site:docs.google.com/forms "<field>" "<internship|co-op|تدريب تعاوني>" 2027`
  - `site:apply.workable.com "<field>" "<country>" intern`
  - `site:boards.greenhouse.io OR site:jobs.lever.co "<field>" intern "<country>"`
  - `site:oraclecloud.com "CandidateExperience" "<country or company>" coop OR intern`
  - `site:jobs.smartrecruiters.com OR site:zohorecruit.com "<field>" intern "<country>"`
  - `"<company name>" careers internship <year>` for big local companies (telcos, banks, government, big tech)
- **Company career pages** of large employers in the target city (search "top tech companies in <city>").
- **University career portals / bulletins** of the user's university and big local universities — they post partner openings.
- **Many startups at once**: `CAR.startups({boards: {workable: ['name'], greenhouse: ['name'], ashby: ['name']}, where: '<country>|<city>'})` from `scripts/careers-helper.js`. The names are in the companies' careers links.
- **Job boards**: Indeed (country site), Glassdoor, Bayt (Gulf), GulfTalent, Naukrigulf, Wuzzuf (Egypt), Prosple.

## Saudi Arabia
Read `saudi-arabia.md`: more than 100 sources (Telegram, news sites, job boards, startups, big employers, ministries, and the platforms for Saudi nationals), which ones fit this user, and how to go through all of them with `scripts/sources.py`.

## Malaysia
- **JobStreet** (my.jobstreet.com) — start here, see `jobstreet.md`.
- LinkedIn (geoId 106808692), Hiredly, Indeed Malaysia (malaysia.indeed.com), Maukerja, Glints, Prosple Malaysia.
- MyNext by TalentCorp (government internship platform).
- University career centres' internship bulletins (search `"internship bulletin" site:edu.my`).
- **Watch for**: "Malaysian only", "must speak Mandarin", "6-month internship" when the user has less.

## Discovery loop (run every round, short cycles)
1. Search 3–5 new query variations (synonyms: intern, internship, trainee, co-op, cooperative training, graduate program, industrial training, تدريب تعاوني, متدرب; plus the field's tool names, e.g. "SOC", "React", "Power BI").
2. Open the best 2–3 results. For each page that lists many jobs, note it as a **new source** and harvest it.
3. On every job ad, look for links out (company career page, a Telegram/WhatsApp channel, a forms link) — follow them; they often lead to more openings.
4. Add every new source to `job-hunter/sources.md` (one line: name, URL, what it has, date checked) so the next run starts from there.
5. If a page shows a "verify you are human" check, leave it and look for the same job on the employer's own site.
6. Stop a source when two passes in a row give nothing new. Move to the next query.
7. Keep going until the user's target count is reached, the user stops you, or ~3 rounds find nothing new — then report.
