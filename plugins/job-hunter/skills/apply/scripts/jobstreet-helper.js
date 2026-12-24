// job-hunter JobStreet helper (v0.2). Tested on my.jobstreet.com ("Quick apply" jobs), signed in.
// Other SEEK sites (sg/ph/id.jobstreet.com, hk/th.jobsdb.com) look the same but are untested: use JSH.dry first.
// Paste the WHOLE file into the browser's "run JavaScript" tool on any my.jobstreet.com page. It opens each
// application in an on-page frame, so one tab can work through a list in the background.
//
//   window.JS = {
//     cv: 'Name_CV_Malaysia',                 // part of the resume file name already on the JobStreet profile
//     rules: [['right to work', 'require sponsorship'], ...],   // same format as LinkedIn rules, see answers.md
//     letters: { sec: c => `Hi,\n\nI'd like to join ${c}...`, dev: c => `...` },   // short, true, natural
//     gap: [20, 40],                          // seconds between applications
//   };
//   await JSH.search(['/cyber-security-intern-jobs/in-Kuala-Lumpur', '/it-intern-jobs/in-Selangor'], 'intern|trainee')
//   await JSH.inspect(['96628262'])           -> duration, nationals-only, final-year, quick apply or external
//   JSH.dry = true;  JSH.run([['96628262', 'sec', 'FIRMUS']])   -> stops at the review page, nothing is sent
//   JSH.dry = false; JSH.run([[id, letterKey, companyName], ...])   -> background; poll JSH.status()
//   JSH.uploadCV(base64, 'Name_CV.pdf')       -> only while an application's first step is open in the frame
//
// Result lines: SUBMITTED <answers given> | DRY <answers> | NEED:<unanswered> | PROFILE:<what to complete> |
// SKIP:<why> | ERR:<details>. Read the answers on every SUBMITTED line: that is what the employer sees.
(() => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const C = () => window.JS || {};
  const clean = s => (s || '').replace(/[\u2060\u200b]/g, '').trim();
  const until = async (fn, ms = 20000) => {
    const t = Date.now();
    while (Date.now() - t < ms) { try { const v = fn(); if (v) return v; } catch (e) { /* frame still loading */ } await wait(400); }
    return null;
  };
  const S = window.JSH = {
    log: [], queue: [], running: false, stopFlag: false, dry: false,
    frame() {
      let f = document.getElementById('jsh-frame');
      if (!f) {
        f = document.createElement('iframe'); f.id = 'jsh-frame';
        f.style.cssText = 'position:fixed;top:0;left:0;width:1000px;height:760px;max-width:100%;z-index:99999;background:#fff';
        document.body.appendChild(f);
      }
      return f;
    },
    d() { return this.frame().contentDocument; },
    path() { return this.frame().contentWindow.location.pathname; },
    btn(re) { return [...this.d().querySelectorAll('button')].find(b => re.test(clean(b.innerText)) && !b.disabled); },
    lab(e) { return clean(e.labels && e.labels[0] ? e.labels[0].innerText : ''); },
    set(e, v) {
      const W = this.frame().contentWindow;
      const P = e.tagName === 'TEXTAREA' ? W.HTMLTextAreaElement : e.tagName === 'SELECT' ? W.HTMLSelectElement : W.HTMLInputElement;
      Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(e, v);
      ['input', 'change'].forEach(n => e.dispatchEvent(new W.Event(n, { bubbles: true })));
    },
    answer(q) { for (const [re, a] of (C().rules || [])) if (new RegExp(re, 'i').test(q)) return String(a); return null; },
    match(opt, alt) {
      const t = clean(opt).toLowerCase(), a = clean(alt).toLowerCase();
      if (!a) return false;
      const esc = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // whole words, so "Java" never ticks "JavaScript" and "C" never ticks "C++"
      return t === a || new RegExp((a.length > 3 ? '(?<![\\p{L}\\p{N}])' : '^') + esc + '(?![\\p{L}\\p{N}+#])', 'u').test(t);
    },
    // Answers the employer's questions. No rule -> reported, never guessed.
    questions() {
      const d = this.d(), need = [], done = [];
      const pick = (opts, a, text) => { for (const alt of String(a).split('|')) { const o = opts.find(x => this.match(text(x), alt)); if (o) return o; } return null; };
      for (const s of d.querySelectorAll('select')) {
        const q = this.lab(s);
        if (!q || s.value) continue;
        const opts = [...s.options].filter(o => o.value), a = this.answer(q);
        const o = a != null && pick(opts, a, x => x.text);
        if (o) { this.set(s, o.value); done.push(q + ' = ' + clean(o.text)); }
        else need.push('S:' + q + ' {' + opts.map(x => clean(x.text)).slice(0, 14).join('|') + '}');
      }
      const groups = new Map();
      for (const e of d.querySelectorAll('input[type=radio],input[type=checkbox]')) {
        const k = e.closest('fieldset,[role=radiogroup],[role=group]') || e;
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(e);
      }
      for (const [k, es] of groups) {
        if (es.some(e => e.checked)) continue;
        const lg = k.querySelector && k.querySelector('legend');
        const q = clean((lg && lg.innerText) || (k.getAttribute && k.getAttribute('aria-label')) || (k.parentElement || {}).innerText).split('\n')[0];
        const a = this.answer(q), radio = es[0].type === 'radio';
        const hits = a == null ? [] : radio ? [pick(es, a, x => this.lab(x))].filter(Boolean)
          : es.filter(e => a.split('|').some(alt => this.match(this.lab(e), alt)));
        if (hits.length) { hits.forEach(e => e.click()); done.push(q + ' = ' + hits.map(e => this.lab(e)).join(' + ')); }
        else need.push((radio ? 'R:' : 'C:') + q + ' {' + es.map(e => this.lab(e)).slice(0, 16).join('|') + '}');
      }
      for (const e of d.querySelectorAll('textarea,input[type=text],input[type=number]')) {
        const q = this.lab(e);
        if (!q || e.value) continue;
        const a = this.answer(q);
        if (a != null && !/^(yes|no)$/i.test(a)) { this.set(e, a.split('|')[0]); done.push(q + ' = ' + a.split('|')[0]); }
        else need.push('T:' + q);
      }
      return { need, done };
    },
    async uploadCV(b64, name) {
      const f = this.d().getElementById('resume-fileFile');
      if (!f) return 'no resume field: open an application first (JSH.open(id))';
      const W = this.frame().contentWindow, dt = new W.DataTransfer();
      dt.items.add(new W.File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], name, { type: 'application/pdf' }));
      f.files = dt.files; f.dispatchEvent(new W.Event('change', { bubbles: true }));
      return (await until(() => this.d().body.innerText.includes(name), 15000)) ? 'uploaded' : 'not confirmed - check a screenshot';
    },
    async open(id) {
      this.frame().src = '/job/' + id + '/apply';
      await wait(3500);
      return !!(await until(() => this.d().readyState === 'complete' && this.d().querySelector('input[value=change]')));
    },
    async applyOne(id, key, company) {
      if (!(await this.open(id))) {
        const t = clean(this.d().body.innerText).replace(/\s+/g, ' ');
        return /already applied|you applied/i.test(t) ? 'SKIP:already applied' : 'ERR:no application form (signed out, closed or external?): ' + t.slice(150, 330);
      }
      const d = this.d();
      if (d.getElementById('currentLocation2')) return 'PROFILE:fill home location and phone in the first step, press Save, then run again';
      const cv = [...d.querySelectorAll('input[type=radio]')].find(e => C().cv && this.lab(e).includes(C().cv));
      if (!cv) return 'PROFILE:no resume matching "' + (C().cv || '') + '" - upload it (JSH.uploadCV or by hand)';
      if (!cv.checked) cv.click();
      const letter = (C().letters || {})[key];
      if (letter) {
        d.querySelector('input[value=change]').click();
        const ta = await until(() => this.d().querySelector('textarea'));
        if (!ta) return 'ERR:no cover letter box';
        await wait(400); this.set(ta, typeof letter === 'function' ? letter(company) : letter);
      } else { const none = d.querySelector('input[value=none]'); if (none) none.click(); }
      await wait(700);
      this.btn(/^Continue/).click();
      const done = [];
      let stuck = 0;
      for (let k = 0; k < 10; k++) {
        await wait(3000);
        const p = this.path();
        if (/success/.test(p)) return 'SUBMITTED ' + done.join(' ; ');
        if (/role-requirements/.test(p)) {
          if (++stuck > 2) return 'ERR:stuck on the questions page - check a screenshot';
          await until(() => this.d().querySelector('select,input[type=radio],input[type=checkbox],textarea'));
          const r = this.questions(); done.push(...r.done);
          if (r.need.length) return 'NEED:' + r.need.join(' || ');
          await wait(700); this.btn(/^Continue/).click();
        } else if (/\/profile/.test(p)) {
          await until(() => this.btn(/^Continue/));
          if (this.d().getElementById('title')) return 'PROFILE:add career history (or tick "new to the workforce") and education once, then run again';
          this.btn(/^Continue/).click();
        } else if (/review/.test(p)) {
          const b = await until(() => this.btn(/Submit application/));
          if (this.dry) return 'DRY ' + done.join(' ; ');
          b.click();
          return ((await until(() => /success/.test(this.path()), 15000)) ? 'SUBMITTED ' : 'ERR:no confirmation - check the Applied page. ') + done.join(' ; ');
        }
      }
      return 'ERR:stuck at ' + this.path();
    },
    run(list) {
      this.queue.push(...list.filter(x => !this.queue.some(y => y[0] === x[0])));
      if (this.running) return 'already running - added to the queue';
      this.running = true; this.stopFlag = false;
      (async () => {
        while (this.queue.length && !this.stopFlag) {
          const [id, key, company] = this.queue.shift();
          let r;
          try { r = await this.applyOne(id, key, company); } catch (e) { r = 'ERR:' + e.message; }
          this.log.push(id + ' | ' + (company || '') + ' | ' + r);
          const [a, b] = C().gap || [20, 40];
          await wait((/^SUBMITTED/.test(r) ? a + Math.random() * (b - a) : 3) * 1000);
        }
        this.running = false;
      })();
      return 'started';
    },
    stop() { this.stopFlag = true; return 'stopping after current job'; },
    status(n = 0) { return { running: this.running, left: this.queue.length, log: this.log.slice(n) }; },

    // ---------- search + screening ----------
    async search(paths, titleRe = '.') {
      const out = new Map();
      for (const u of paths) {
        const doc = new DOMParser().parseFromString(await (await fetch(u)).text(), 'text/html');
        for (const a of doc.querySelectorAll('article[data-job-id]')) {
          const g = n => clean(a.querySelector('[data-automation=' + n + ']')?.textContent), id = a.getAttribute('data-job-id');
          if (!out.has(id) && new RegExp(titleRe, 'i').test(g('jobTitle'))) {
            out.set(id, { id, title: g('jobTitle'), company: g('jobCompany'), place: g('jobLocation') || g('jobCardLocation'), listed: g('jobListingDate') });
          }
        }
      }
      return [...out.values()];
    },
    async inspect(ids) {
      return Promise.all(ids.map(async id => {
        const doc = new DOMParser().parseFromString(await (await fetch('/job/' + id)).text(), 'text/html');
        const t = clean(doc.querySelector('[data-automation=jobAdDetails]')?.textContent).replace(/\s+/g, ' ');
        const grab = re => [...new Set(t.match(re) || [])].slice(0, 3);
        return {
          id, apply: clean(doc.querySelector('[data-automation=job-detail-apply]')?.textContent) || 'none', // "Quick apply" = this helper; "Apply" = external
          duration: grab(/.{0,20}(?:\d+|three|four|five|six)\s*(?:-|–|to)?\s*\d*\s*(?:months?|weeks)\b/gi),
          nationalsOnly: /malaysian (citizen|only|national)|malaysia nationality|only malaysian|malaysians? only|citizens? only|open to malaysian/i.test(t),
          finalYear: /final.year|last semester/i.test(t), chinese: /mandarin|chinese/i.test(t),
          email: (t.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [''])[0],
        };
      }));
    },
  };
  return 'JSH ready';
})();
