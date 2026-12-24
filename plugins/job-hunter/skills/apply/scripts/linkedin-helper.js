// job-hunter LinkedIn Easy Apply helper (v0.3).
// Paste the WHOLE file into the browser's "run JavaScript" tool on a linkedin.com/jobs page
// (LinkedIn blocks eval, so do not load it with eval/localStorage). Then set window.JH and call JHL.* methods.
//
//   window.JH = {
//     cc: 'sa',                 // phone country code value in LinkedIn's select (sa, my, ae, us, ...)
//     phone: '5XXXXXXXX',       // national number without leading 0
//     cv: 'Name_CV_Saudi',      // part of the uploaded resume's file name to select
//     rules: [                  // [regex string, answer]; first match wins; see references/answers.md
//       ['saudi national|citizen', 'No'],
//       ['how many years.*python', '1'],
//     ],
//     cover: 'short cover letter text',   // optional, used for "cover letter" textareas
//     work: [['Data Entry', '5/2026', '6/2026']],   // [part of job title, start m/yyyy, end m/yyyy or null = current]
//     avoid: ['acme|it intern'],                    // from: tracker.py seen  -> skips reposts of the same role
//     skip: [['saudi nationals? only', 'nationals only']],  // [regex on the title + description, reason]
//     gap: [25, 50],            // seconds to wait between applications (random in range)
//   };
//   await JHL.search('cyber security intern', '100459316', 'r604800') -> [{id,title,company,place,applied}]
//   await JHL.inspect(['4499838139'])  -> facts for screening: years, months, flags, external link (max ~5 per call)
//   JHL.run(['4499838139', ...])       -> runs in background; poll JHL.status()
//   JHL.first('4499838139')            -> while running: do this one next (urgent deadline, or a fixed NEED)
//
// Every result line is one of: SUBMITTED | SKIP:<why> | NEED:<questions it could not answer> |
// ERR:<details> | LIMIT (daily Easy Apply limit reached — stop for today) | PAUSED (LinkedIn paused Easy Apply)
(() => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const J = () => window.JH || {};
  // same normalisation as norm() in tracker.py
  const norm = s => String(s || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const L = window.JHL = {
    log: [], queue: [], running: false, stopFlag: false,

    // ---------- modal + fields ----------
    m() {
      const c = [...document.querySelectorAll('div')].filter(d => d.innerText && /^Apply to /.test(d.innerText) && d.querySelector('button'));
      return c[c.length - 1];
    },
    els() {
      const m = this.m();
      return m ? [...m.querySelectorAll('input,select,textarea')].filter(e => e.type !== 'hidden' && e.type !== 'file') : [];
    },
    q(e) { // question text for a field
      const m = this.m();
      const fs = e.closest('fieldset');
      if (fs) { const lg = fs.querySelector('legend'); if (lg && lg.innerText.trim()) return lg.innerText.trim(); }
      const option = e.type === 'radio' || e.type === 'checkbox';
      if (!option) { // a radio's own label is the option, not the question
        if (e.id) { const l = m.querySelector('label[for="' + CSS.escape(e.id) + '"]'); if (l && l.innerText.trim()) return l.innerText.trim(); }
        if (e.getAttribute('aria-label')) return e.getAttribute('aria-label');
      }
      let g = e.parentElement;
      for (let i = 0; i < 9 && g && g !== m; i++) {
        const lines = (g.innerText || '').split('\n').map(s => s.trim())
          .filter(s => s && !/^\d+\/\d+$|characters$|^(Yes|No|نعم|لا)$/i.test(s));
        if (lines.length && !(option && lines[0] === this.rlab(e))) return lines[0];
        g = g.parentElement;
      }
      return e.placeholder || '';
    },
    rlab(x) { // label of one radio/checkbox option
      if (x.id) { const l = this.m().querySelector('label[for="' + CSS.escape(x.id) + '"]'); if (l && l.innerText.trim()) return l.innerText.trim(); }
      let g = x.parentElement;
      for (let i = 0; i < 4 && g; i++) { const t = (g.innerText || '').trim(); if (t && t.length < 80) return t; g = g.parentElement; }
      return x.value || '';
    },
    setv(e, v) {
      const p = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : (e.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype);
      e.focus();
      Object.getOwnPropertyDescriptor(p, 'value').set.call(e, v);
      ['input', 'change', 'blur'].forEach(n => e.dispatchEvent(new Event(n, { bubbles: true })));
    },
    answer(question, open) { // open = free-text field
      const Q = question.toLowerCase();
      for (const [re, a] of (J().rules || [])) {
        if (!new RegExp(re, 'i').test(Q)) continue;
        // a Yes/No rule must not be typed into "When can you start?"
        if (open && /^(yes|no|نعم|لا)$/i.test(a) && /^(when|what|how|which|please (state|specify|list|mention)|where|describe|if |متى|ما |كم|أين)/i.test(Q)) continue;
        return a;
      }
      if (/cover letter/i.test(Q) && J().cover) return J().cover;
      return null;
    },
    match(optText, alt) { // one alternative against one option, whole words only
      const t = optText.trim().toLowerCase(), a = String(alt).trim().toLowerCase();
      if (!a) return false;
      const esc = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // whole words, so "Java" never ticks "JavaScript" and "C" never ticks "C++"
      return t === a || new RegExp((a.length > 3 ? '(?<![\\p{L}\\p{N}])' : '^') + esc + '(?![\\p{L}\\p{N}+#])', 'u').test(t);
    },
    pickAlt(options, ans, label) { // first alternative (in answer order) that matches an option
      for (const a of String(ans).split('|')) { const o = options.find(x => this.match(label(x), a)); if (o) return o; }
      return null;
    },
    cbGroup(e) { // question + boxes for a checkbox group
      let g = e.parentElement;
      for (let i = 0; i < 10 && g; i++) {
        const boxes = [...g.querySelectorAll('input[type=checkbox]')];
        if (boxes.length > 1) {
          const labels = boxes.map(b => this.rlab(b));
          for (let h = g, k = 0; k < 6 && h; k++, h = h.parentElement) {
            const first = h.innerText.split('\n').map(x => x.trim()).find(Boolean);
            if (first && !labels.includes(first)) return { q: first, boxes };
          }
          return { q: labels[0], boxes };
        }
        g = g.parentElement;
      }
      return { q: this.q(e), boxes: [e] };
    },
    async typeahead(e, v) { // location-style fields that need a suggestion picked
      v = String(v).split('|')[0];
      e.focus(); this.setv(e, ''); e.focus();
      document.execCommand('insertText', false, v);
      await wait(2200);
      const o = [...document.querySelectorAll('[role=option]')].find(x => x.innerText.trim().toLowerCase().startsWith(v.toLowerCase()));
      if (o) { o.click(); await wait(600); return true; }
      return false;
    },
    required(e) {
      return e.required || e.getAttribute('aria-required') === 'true' || /\*/.test(this.q(e));
    },

    // ---------- fill one page ----------
    fill() {
      const m = this.m(), need = [];
      const done = new Set();
      this.pendingTA = []; this.picked = this.picked || new WeakSet();
      // contact: phone country + number (LinkedIn may prefill the number of another country)
      const cs = [...m.querySelectorAll('select')].find(s => [...s.options].some(o => o.value === 'my' || o.value === 'sa' || o.value === 'us'));
      if (cs && J().cc && cs.value !== J().cc) this.setv(cs, J().cc);
      const tel = m.querySelector('input[type=tel]');
      if (tel && J().phone && tel.value.replace(/^0/, '') !== J().phone) this.setv(tel, J().phone);
      // resume choice
      if (J().cv) {
        const r = [...m.querySelectorAll('input[type=radio]')].find(x => { let g = x.parentElement; for (let i = 0; i < 4 && g; i++) { if ((g.innerText || '').includes(J().cv)) return true; g = g.parentElement; } return false; });
        if (r && !r.checked) r.click();
      }
      for (const e of this.els()) {
        if (e === cs || e === tel) continue;
        if (e.type === 'checkbox') {
          if (/follow/i.test(this.rlab(e))) continue;
          const { q: Q, boxes } = this.cbGroup(e);
          if (done.has(boxes[0])) continue; done.add(boxes[0]);
          if (boxes.some(x => x.checked)) continue;
          if (boxes.length < 2) { // single consent box: tick only if a rule says Yes
            const a = this.answer(Q + ' ' + this.rlab(e));
            if (a != null && /^(yes|نعم)/i.test(a)) e.click(); else if (this.required(e)) need.push('C:' + Q + ' {' + this.rlab(e) + '}');
            continue;
          }
          const a = this.answer(Q);
          const hits = a == null ? [] : boxes.filter(x => String(a).split('|').some(z => this.match(this.rlab(x), z)));
          if (hits.length) hits.forEach(x => x.click());
          else need.push('C:' + Q + ' {' + boxes.map(x => this.rlab(x)).slice(0, 10).join('|') + '}');
          continue;
        }
        if (e.type === 'radio') {
          if (done.has(e.name)) continue; done.add(e.name);
          const group = [...m.querySelectorAll('input[type=radio][name="' + CSS.escape(e.name) + '"]')];
          if (group.some(x => x.checked)) continue;
          const Q = this.q(e), a = this.answer(Q);
          const pick = a != null && this.pickAlt(group, a, x => this.rlab(x));
          if (pick) pick.click(); else need.push('R:' + Q + ' {' + group.map(x => this.rlab(x)).slice(0, 8).join('|') + '}');
          continue;
        }
        if (e.tagName === 'SELECT') {
          const empty = e.value === '' || /select an option/i.test(e.options[e.selectedIndex]?.text || '');
          if (!empty) continue;
          const Q = this.q(e), a = this.answer(Q);
          const o = a != null && this.pickAlt([...e.options].filter(x => x.value && !/select an option/i.test(x.text)), a, x => x.text);
          if (o) this.setv(e, o.value); else if (this.required(e)) need.push('S:' + Q + ' {' + [...e.options].map(o => o.text.trim()).slice(1, 10).join('|') + '}');
          continue;
        }
        const Q = this.q(e);
        const isTA = e.getAttribute('role') === 'combobox' || e.getAttribute('aria-autocomplete') || e.getAttribute('aria-haspopup') || /\b(location|city)\b/i.test(Q);
        if (e.value.trim()) { if (isTA && !this.picked.has(e)) { this.picked.add(e); this.pendingTA.push([e, e.value.trim()]); } continue; }
        const a = this.answer(Q, true);
        if (a == null) { if (this.required(e)) need.push('T:' + Q); continue; }
        if (isTA) { this.picked.add(e); this.pendingTA.push([e, String(a)]); }
        else this.setv(e, a === J().cover ? a : String(a).split('|')[0]);
      }
      return need;
    },
    // Some employers require exact dates on the "Work experience" page. Fills them from JH.work.
    async workDates() {
      const page = () => (this.m() || {}).innerText || '';
      if (!/Work experience/i.test(page()) || !/Dates of employment\s*\n+\s*N\/A/i.test(page())) return null;
      const n = [...this.m().querySelectorAll('button')].filter(b => /^Edit, Work/i.test(b.getAttribute('aria-label') || '')).length;
      for (let i = 0; i < n; i++) {
        const b = [...this.m().querySelectorAll('button')].filter(b => /^Edit, Work/i.test(b.getAttribute('aria-label') || ''))[i];
        if (!b) break;
        b.click(); await wait(2000);
        const fields = this.els(), title = (fields.find(e => /title/i.test(this.q(e))) || {}).value || '';
        const w = (J().work || []).find(([t]) => title.toLowerCase().includes(String(t).toLowerCase()));
        const selects = () => [...this.m().querySelectorAll('select')];
        if (!w || selects().length < 2) return 'T:exact start and end month/year for "' + title + '" (add it to JH.work)';
        const cur = fields.find(e => e.type === 'checkbox' && /currently/i.test(this.rlab(e)));
        if (cur && cur.checked !== !w[2]) { cur.click(); await wait(600); }
        const vals = [...w[1].split('/'), ...(w[2] ? w[2].split('/') : [])];
        for (let k = 0; k < vals.length; k++) { const s = selects()[k]; if (s) { this.setv(s, String(+vals[k])); await wait(300); } }
        const save = [...this.m().querySelectorAll('button')].find(b => b.innerText.trim() === 'Save');
        if (save) { save.click(); await wait(2000); }
      }
      return null;
    },
    btn(re) {
      const b = [...this.m().querySelectorAll('button')].find(x => re.test(x.innerText.trim()));
      if (b) b.click();
      return !!b;
    },
    errors() { // the error texts on the page, or null
      const x = ((this.m() || {}).innerText || '').match(/Invalid input[^\n]*|This field is required|Please enter[^\n]*|Enter a [^\n]*|Please make a selection/g);
      return x && [...new Set(x)].join(', ');
    },

    // ---------- walk the modal ----------
    async walk() {
      for (let k = 0; k < 12; k++) {
        const m = this.m();
        if (!m) return 'ERR:modal closed';
        if (/Submit application/.test(m.innerText)) return 'READY';
        const dates = await this.workDates();
        if (dates) return 'NEED:' + dates;
        const need = this.fill();
        for (const [e, v] of this.pendingTA) if (!(await this.typeahead(e, v))) this.setv(e, String(v).split('|')[0]);
        await wait(500);
        if (need.length) return 'NEED:' + need.join(' || ');
        if (!this.btn(/^(Next|Review|Continue)$/)) return 'ERR:no Next button: ' + m.innerText.replace(/\s+/g, ' ').slice(0, 200);
        await wait(1800);
        const err = this.errors();
        if (err) {
          return 'NEED:rejected (' + err + '): ' + this.els().filter(e => e.type !== 'radio' || e.checked)
            .map(e => this.q(e).replace(/\s+/g, ' ').slice(0, 160) + ' = ' + (e.type === 'radio' ? this.rlab(e) : String(e.value).slice(0, 30))).join(' ; ').slice(0, 1200);
        }
      }
      return 'ERR:too many pages';
    },
    async submit() {
      const m = this.m();
      const follow = [...m.querySelectorAll('input[type=checkbox]')].find(x => { let g = x.parentElement; for (let i = 0; i < 3 && g; i++) { if (/Follow/.test(g.innerText || '')) return true; g = g.parentElement; } return false; });
      if (follow && follow.checked) follow.click();
      this.btn(/^Submit application$/);
      await wait(3800);
      const body = document.body.innerText;
      const ok = /Application submitted|application was sent/i.test(body);
      const refused = /couldn.t submit your application/i.test(body);
      const d = ok && [...document.querySelectorAll('button')].find(b => /^(Done|Dismiss)$/.test((b.getAttribute('aria-label') || b.innerText).trim()));
      if (d) d.click();
      if (ok) return 'SUBMITTED';
      await this.close();
      return refused ? 'ERR:LinkedIn refused to submit (usually the daily limit) - queue it' : 'ERR:no confirmation';
    },
    async close() {
      const d = [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') || '') === 'Dismiss');
      if (d) { d.click(); await wait(1200); }
      const x = [...document.querySelectorAll('button')].find(b => /^Discard$/.test(b.innerText.trim()));
      if (x) { x.click(); await wait(800); }
    },

    // ---------- navigation ----------
    async nav(path) {
      history.pushState({}, '', path);
      dispatchEvent(new PopStateEvent('popstate'));
      await wait(5500);
    },
    about() { // the description only, so "similar jobs" titles below it are not read as requirements
      const t = (document.querySelector('main') || document.body).innerText;
      const i = t.search(/About the job/);
      return i < 0 ? '' : t.slice(i, i + 6000).split(/\nAbout the company|\nSet alert for similar/)[0];
    },
    heading() { return document.title.replace(/^\(\d+\)\s*/, '').replace(/ \| LinkedIn$/, ''); }, // "Role | Company"
    repost() { // names can contain " | " themselves, so compare the whole normalised heading
      const h = norm(this.heading());
      return (J().avoid || []).some(x => { const [c, r] = String(x).split('|'); return h === norm(r + ' ' + c); });
    },
    async applyId(id) {
      await this.nav('/jobs/view/' + id + '/');
      const page = document.body.innerText;
      if (/reached today.s Easy Apply limit/i.test(page)) return 'LIMIT';
      const main = (document.querySelector('main') || document.body).innerText;
      if (/Application submitted|Applied \d+ \w+ ago/.test(main)) return 'SKIP:already applied';
      if (/No longer accepting applications/.test(main)) return 'SKIP:closed';
      if (this.repost()) return 'SKIP:applied earlier (repost)';
      const ad = this.heading() + '\n' + this.about();
      for (const [re, why] of (J().skip || [])) if (new RegExp(re, 'i').test(ad)) return 'SKIP:' + why;
      const b = [...document.querySelectorAll('main button, main a')].find(x => /Easy Apply/.test(x.innerText) && x.offsetParent);
      if (!b) return 'SKIP:no Easy Apply (external site)';
      b.click(); await wait(3000);
      const ca = [...document.querySelectorAll('button')].find(x => x.innerText.trim() === 'Continue applying');
      if (ca) { ca.click(); await wait(2500); }
      if (/temporarily paused/i.test(document.body.innerText)) return 'PAUSED';
      if (/reached today.s Easy Apply limit/i.test(document.body.innerText)) return 'LIMIT';
      if (!this.m()) return 'SKIP:modal did not open';
      const r = await this.walk();
      if (r !== 'READY') { await this.close(); return r; }
      return await this.submit();
    },
    run(ids) {
      this.queue.push(...ids.map(String).filter((x, i, a) => a.indexOf(x) === i && !this.queue.includes(x)));
      if (this.running) return 'already running - added ' + ids.length + ' to the queue';
      this.running = true; this.stopFlag = false; this.done = 0;
      (async () => {
        while (this.queue.length && !this.stopFlag) {
          const id = this.queue.shift();
          let r;
          try { r = await this.applyId(id); } catch (e) { r = 'ERR:' + e.message; await this.close(); }
          const title = this.heading().slice(0, 90);
          this.log.push(id + ' | ' + title + ' | ' + r);
          this.done++;
          if (r === 'LIMIT' || r === 'PAUSED') { this.queue.unshift(id); break; }
          const [a, b] = J().gap || [25, 50];
          await wait((/^SKIP/.test(r) ? 5 : a + Math.random() * (b - a)) * 1000);
        }
        this.running = false;
      })();
      return 'started, ' + this.queue.length + ' more in the queue';
    },
    first(id) { this.queue = [String(id), ...this.queue.filter(x => x !== String(id))]; return this.running ? 'next up: ' + id : 'queued - call JHL.run([])'; },
    stop() { this.stopFlag = true; return 'stopping after current job'; },
    // status(n): only log lines from n on, to keep polling short
    status(n = 0) { return { running: this.running, done: this.done || 0, left: this.queue, log: this.log.slice(n) }; },

    // ---------- search + screening ----------
    // geo: LinkedIn geoId (Saudi Arabia 100459316, Malaysia 106808692, UAE 104305776, Qatar 104170880, Egypt 106155005)
    // time: r86400 (24h) | r604800 (week) | r2592000 (month)
    // Do not call search/inspect in the tab where run() is working - use a second LinkedIn tab.
    async search(keywords, geo, time, easyOnly = true) {
      await this.nav('/jobs/search-results/?keywords=' + encodeURIComponent(keywords) + '&geoId=' + geo +
        '&f_TPR=' + (time || 'r604800') + (easyOnly ? '&f_AL=true' : ''));
      const out = new Map();
      let last = 0, same = 0;
      for (let k = 0; k < 9; k++) {
        const cards = [...document.querySelectorAll('div[role=button][componentkey^="job-card-component-ref-"], li[data-occludable-job-id], div[data-job-id]')];
        for (const c of cards) {
          const id = (c.getAttribute('componentkey') || '').replace('job-card-component-ref-', '') || c.getAttribute('data-occludable-job-id') || c.getAttribute('data-job-id');
          if (!id) continue;
          const parts = c.innerText.split('\n').map(s => s.trim()).filter(Boolean).filter((s, i, a) => a.indexOf(s) === i);
          out.set(id, { id, title: parts[0], company: parts[1], place: parts[2], applied: /\bApplied\b/.test(c.innerText) });
        }
        if (cards.length) cards[cards.length - 1].scrollIntoView();
        await wait(900);
        if (out.size === last) { if (++same > 2) break; } else same = 0;
        last = out.size;
      }
      return [...out.values()];
    },
    async inspect(ids) {
      const out = [];
      for (const id of ids) {
        await this.nav('/jobs/view/' + id + '/');
        const m = document.querySelector('main') || document.body, t = this.about();
        const grab = re => [...new Set((t.match(re) || []).map(s => s.replace(/\s+/g, ' ').trim()))].slice(0, 4);
        const a = [...m.querySelectorAll('a')].find(x => /^Apply\b/.test(x.innerText.trim()));
        let external = '';
        if (a) { external = a.href; try { external = new URL(a.href).searchParams.get('url') || a.href; } catch (e) { /* keep href */ } }
        out.push({
          id, heading: this.heading(), repost: this.repost(), external,
          easy: [...m.querySelectorAll('button,a')].some(x => /^Easy Apply/.test(x.innerText.trim())),
          years: grab(/\d+\s*(?:\+|-|–|to)?\s*\d*\+?\s*(?:years?|yrs|سنوات|سنة|أعوام)/gi),
          months: grab(/\d+\s*(?:-|–|to)?\s*\d*\s*(?:months?|weeks?|أشهر|شهور|أسابيع)/gi),
          nationals: grab(/[^\n.]{0,30}(?:\bnationals?\b|citizens? only|سعودي الجنسية|للسعوديين)[^\n.]{0,20}/gi),
          finalYear: /final.year|last semester|السنة الأخيرة|الفصل الأخير/i.test(t),
          closed: /No longer accepting/.test(m.innerText),
          applied: /Application submitted|Applied \d+ \w+ ago/.test(m.innerText),
        });
      }
      return out;
    },
  };
  return 'JHL ready';
})();
