// job-hunter careers reader. Reads the open jobs of many companies at once from their public job boards. Reading only: it applies to nothing.
// Paste this whole file into the browser's run-JavaScript tool, then:
//
//   On a t.me page (LinkedIn and some other sites block these requests):
//   await CAR.startups()                                       -> Saudi startups: internships, co-op, trainee and graduate roles
//   await CAR.startups({ match: 'data|بيانات' })                -> other words. match: '.' = every job
//   await CAR.startups({ where: 'riyadh|remote' })              -> other places. where: '.' = everywhere
//   await CAR.startups({ boards: { workable: ['foodics'], greenhouse: ['tamara'] }, where: '.' })  -> your own list, any country
//
//   On an Oracle careers page (…oraclecloud.com/hcmUI/CandidateExperience/…/sites/<site>/jobs):
//   await CAR.oracle('co-op')                                  -> newest jobs for this word. '' = all
//
// Each row: {company, title, place, date, type, link}. `empty` = the board works but has no open jobs now; `failed` = look at the careers page yourself.
(() => {
  const BOARDS = {   // the name in the careers link, e.g. apply.workable.com/<name>
    workable: ['foodics', 'gathern', 'salla', 'lucidya', 'cognna', 'syarah', 'mrsool-3', 'jahez', 'sary', 'hungerstation', 'stc-solutions', 'noon-academy', 'mozn', 'rasan', 'tamam', 'tahakom'],
    greenhouse: ['tamara'],
    ashby: ['LeanTech', 'sarjai'],
    smartrecruiters: ['Jisr'],
  };
  const EARLY = 'intern\\b|internship|co-?op\\b|trainee|graduate|entry.level|junior|fresh|تدريب|متدرب|تعاوني|خريج|تمهير';
  const KSA = 'saudi|riyadh|jeddah|khobar|dammam|dhahran|jubail|yanbu|makkah|mecca|madinah|medina|neom|tabuk|abha|السعودية|الرياض|جدة';
  const day = v => { const d = new Date(v || NaN); return isNaN(d) ? '' : d.toISOString().slice(0, 10); };
  const API = {
    workable: { url: n => `https://apply.workable.com/api/v1/widget/accounts/${n}`, list: (j, n) => (j.jobs || []).map(x => ({
      company: j.name || n, title: x.title, place: [x.city, x.country].filter(Boolean).join(', ') + (x.telecommuting ? ' (remote)' : ''), date: day(x.published_on), type: x.employment_type || '', link: x.url })) },
    greenhouse: { url: n => `https://boards-api.greenhouse.io/v1/boards/${n}/jobs`, list: (j, n) => (j.jobs || []).map(x => ({
      company: x.company_name || n, title: x.title, place: x.location?.name || '', date: day(x.first_published || x.updated_at), type: '', link: x.absolute_url })) },
    ashby: { url: n => `https://api.ashbyhq.com/posting-api/job-board/${n}`, list: (j, n) => (j.jobs || []).filter(x => x.isListed !== false).map(x => ({
      company: n, title: x.title, place: [x.location, x.address?.postalAddress?.addressCountry].filter(Boolean).join(', ') + (x.isRemote ? ' (remote)' : ''), date: day(x.publishedAt), type: x.employmentType || '', link: x.jobUrl })) },
    smartrecruiters: { url: n => `https://api.smartrecruiters.com/v1/companies/${n}/postings?limit=100`, list: (j, n) => (j.content || []).map(x => ({
      company: x.company?.name || n, title: x.name, place: [x.location?.city, x.location?.country === 'sa' ? 'Saudi Arabia' : x.location?.country].filter(Boolean).join(', '), date: day(x.releasedDate), type: x.typeOfEmployment?.label || '', link: `https://jobs.smartrecruiters.com/${n}/${x.id}` })) },
  };
  window.CAR = {
    async startups({ match = EARLY, where = KSA, boards = BOARDS } = {}) {
      const re = new RegExp(match, 'i'), at = new RegExp(where, 'i'), empty = [], failed = [], rows = [];
      let open = 0;
      await Promise.all(Object.entries(boards).flatMap(([kind, names]) => names.map(async n => {
        if (!API[kind]) return failed.push(`${n}: unknown board ${kind}`);
        const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000);
        try {
          const r = await fetch(API[kind].url(n), { signal: stop.signal });
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const all = API[kind].list(await r.json(), n);
          if (!all.length) empty.push(n);
          open += all.length;
          rows.push(...all.filter(x => at.test(x.place) && re.test(x.title + ' ' + x.type)));
        } catch (e) { failed.push(`${n}: ${e.message}`); } finally { clearTimeout(t); }
      })));
      const seen = new Set();
      const list = rows.filter(x => !seen.has(x.link) && seen.add(x.link)).sort((a, b) => b.date.localeCompare(a.date));
      return { found: list.length, open, empty, failed, rows: list };
    },
    async oracle(word = '', limit = 100) {
      const site = location.pathname.match(/\/sites\/([^/]+)/)?.[1];
      if (!site || !/oraclecloud\.com$/.test(location.hostname)) return 'Open the jobs page of an Oracle careers site first (…/sites/<site>/jobs).';
      const r = await fetch(`/hcmRestApi/resources/latest/recruitingCEJobRequisitions?onlyData=true&expand=requisitionList&finder=findReqs;siteNumber=${site},limit=${limit},sortBy=POSTING_DATES_DESC` + (word ? `,keyword=%22${encodeURIComponent(word)}%22` : ''));
      if (!r.ok) return 'HTTP ' + r.status + ' - read the page itself instead.';
      const i = (await r.json()).items?.[0] || {};
      return { found: i.TotalJobsCount || 0, rows: (i.requisitionList || []).map(x => ({ title: x.Title, place: x.PrimaryLocation || '', date: x.PostedDate || '', link: location.href.split('/sites/')[0] + `/sites/${site}/job/${x.Id}` })) };
    },
  };
  return 'CAR ready';
})();
