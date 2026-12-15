// job-hunter LinkedIn Easy Apply helper.
// Paste the WHOLE file into the browser's "run JavaScript" tool on a linkedin.com/jobs page
// (LinkedIn blocks eval, so do not load it with eval/localStorage). Then set window.JH and call JHL.* methods.
//
//   window.JH = {
//     cc: 'sa',                 // phone country code value in LinkedIn's select (sa, my, ae, us, ...)
//     phone: '555417463',       // national number without leading 0
//     cv: 'Name_CV_Saudi',      // part of the uploaded resume's file name to select
//     rules: [                  // [regex string, answer]; first match wins; see references/answers.md
//       ['saudi national|citizen', 'No'],
//       ['years of experience|how many years', '0'],
//     ],
//     cover: 'short cover letter text',   // optional, used for "cover letter" textareas
//     gap: [25, 50],            // seconds to wait between applications (random in range)
//   };
//   JHL.run(['4499838139', '4497939445'])   -> runs in background; poll JHL.status()
//   JHL.status()                            -> {running, done, log}
//   JHL.search('cyber security intern', '100459316', 'r604800') -> [{id,title,company,place,applied}]
//
// Every result line is one of: SUBMITTED | SKIP:<why> | NEED:<questions it could not answer> |
// ERR:<details> | LIMIT (daily Easy Apply limit reached — stop for today) | PAUSED (LinkedIn paused Easy Apply)
(() => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const J = () => window.JH || {};
  const L = window.JHL = {
    log: [], running: false, stopFlag: false,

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
      if (e.id) { const l = m.querySelector('label[for="' + CSS.escape(e.id) + '"]'); if (l && l.innerText.trim()) return l.innerText.trim(); }
      if (e.getAttribute('aria-label')) return e.getAttribute('aria-label');
      let g = e.parentElement;
      for (let i = 0; i < 7 && g; i++) {
        const lines = (g.innerText || '').split('\n').map(s => s.trim())
          .filter(s => s && !/^\d+\/\d+$|characters$|^(Yes|No)$/i.test(s));
        if (lines.length) return lines[0];
        g = g.parentElement;
      }
      return e.placeholder || '';
    },
    rlab(x) { // label of one radio option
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
    answer(question) {
      const Q = question.toLowerCase();
      for (const [re, a] of (J().rules || [])) if (new RegExp(re, 'i').test(Q)) return a;
      if (/cover letter/i.test(Q) && J().cover) return J().cover;
      return null;
    },
    match(optText, ans) { // ans may hold alternatives: 'Professional|Fluent'
      const t = optText.trim().toLowerCase();
      return String(ans).split('|').map(x => x.trim().toLowerCase()).filter(Boolean)
        .some(a => t === a || t.startsWith(a) || (a.length > 3 && t.includes(a)));
    },
    pickAlt(options, ans, label) { // first alternative (in answer order) that matches an option
      for (const a of String(ans).split('|')) { const o = options.find(x => this.match(label(x), a)); if (o) return o; }
      return null;
    },
    cbGroup(e) { // question + boxes for a checkbox group
      let g = e.parentElement;
      for (let i = 0; i < 8 && g; i++) {
        const boxes = [...g.querySelectorAll('input[type=checkbox]')];
        if (boxes.length > 1) { const fs = g.closest('fieldset'); const lg = fs && fs.querySelector('legend');
          return { q: (lg && lg.innerText.trim()) || g.innerText.split('\n').map(x => x.trim()).find(Boolean) || '', boxes }; }
        g = g.parentElement;
      }
      return { q: this.q(e), boxes: [e] };
    },
    async typeahead(e, v) { // location-style fields that need a suggestion picked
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
      // contact: phone country + number
      const cs = [...m.querySelectorAll('select')].find(s => [...s.options].some(o => o.value === 'my' || o.value === 'sa' || o.value === 'us'));
      if (cs && J().cc && cs.value !== J().cc) this.setv(cs, J().cc);
      const tel = m.querySelector('input[type=tel]');
      if (tel && J().phone && !tel.value) this.setv(tel, J().phone);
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
          if (boxes.length < 2 || boxes.some(x => x.checked)) continue;
          const a = this.answer(Q);
          const hits = a == null ? [] : boxes.filter(x => this.match(this.rlab(x), a));
          if (hits.length) hits.forEach(x => x.click());
          else if (/\*/.test(Q)) need.push('C:' + Q + ' {' + boxes.map(x => this.rlab(x)).slice(0, 10).join('|') + '}');
          continue;
        }
        if (e.type === 'radio') {
          if (done.has(e.name)) continue; done.add(e.name);
          const group = [...m.querySelectorAll('input[type=radio][name="' + CSS.escape(e.name) + '"]')];
          if (group.some(x => x.checked)) continue;
          const Q = this.q(e), a = this.answer(Q);
          const pick = a != null && this.pickAlt(group, a, x => this.rlab(x));
          if (pick) pick.click(); else need.push('R:' + Q);
          continue;
        }
        if (e.tagName === 'SELECT') {
          const empty = e.value === '' || /select an option/i.test(e.options[e.selectedIndex]?.text || '');
          if (!empty) continue;
          const Q = this.q(e), a = this.answer(Q);
          const o = a != null && this.pickAlt([...e.options], a, x => x.text);
          if (o) this.setv(e, o.value); else if (this.required(e)) need.push('S:' + Q + ' {' + [...e.options].map(o => o.text.trim()).slice(1, 8).join('|') + '}');
          continue;
        }
        const Q = this.q(e);
        const isTA = e.getAttribute('role') === 'combobox' || e.getAttribute('aria-autocomplete') || e.getAttribute('aria-haspopup') || /location|city/i.test(Q);
        if (e.value.trim()) { if (isTA && !this.picked.has(e)) { this.picked.add(e); this.pendingTA.push([e, e.value.trim()]); } continue; }
        const a = this.answer(Q);
        if (a == null) { if (this.required(e)) need.push('T:' + Q); continue; }
        if (isTA) { this.picked.add(e); this.pendingTA.push([e, String(a)]); }
        else this.setv(e, String(a));
      }
      return need;
    },
    btn(re) {
      const b = [...this.m().querySelectorAll('button')].find(x => re.test(x.innerText.trim()));
      if (b) b.click();
      return !!b;
    },
    errors() {
      const m = this.m();
      return m && /Invalid input|This field is required|Please enter|Enter a |Please make a selection/.test(m.innerText);
    },

    // ---------- walk the modal ----------
    async walk() {
      for (let k = 0; k < 10; k++) {
        const m = this.m();
        if (!m) return 'ERR:modal closed';
        if (/Submit application/.test(m.innerText)) return 'READY';
        const need = this.fill();
        for (const [e, v] of this.pendingTA) if (!(await this.typeahead(e, v))) this.setv(e, v);
        await wait(500);
        if (need.length) return 'NEED:' + need.join(' || ');
        if (!this.btn(/^(Next|Review|Continue)$/)) return 'ERR:no Next button';
        await wait(1800);
        if (this.errors()) {
          const again = this.fill();
          return 'NEED:' + (again.length ? again.join(' || ') : 'invalid answer on page: ' + this.m().innerText.replace(/\s+/g, ' ').slice(0, 300));
        }
      }
      return 'ERR:too many pages';
    },
    async submit() {
      const m = this.m();
      const follow = [...m.querySelectorAll('input[type=checkbox]')].find(x => { let g = x.parentElement; for (let i = 0; i < 3 && g; i++) { if (/Follow/.test(g.innerText || '')) return true; g = g.parentElement; } return false; });
      if (follow && follow.checked) follow.click();
      this.btn(/^Submit application$/);
      await wait(3500);
      const ok = /Application submitted|application was sent/i.test(document.body.innerText);
      const d = [...document.querySelectorAll('button')].find(b => /^(Done|Dismiss)$/.test((b.getAttribute('aria-label') || b.innerText).trim()));
      if (d) d.click();
      return ok ? 'SUBMITTED' : 'ERR:no confirmation';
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
      await wait(6000);
    },
    async applyId(id) {
      await this.nav('/jobs/view/' + id + '/');
      const page = document.body.innerText;
      if (/reached today.s Easy Apply limit/i.test(page)) return 'LIMIT';
      const main = (document.querySelector('main') || document.body).innerText;
      if (/Application submitted|Applied \d+ \w+ ago/.test(main)) return 'SKIP:already applied';
      if (/No longer accepting applications/.test(main)) return 'SKIP:closed';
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
      if (this.running) return 'already running';
      this.running = true; this.stopFlag = false; this.done = 0;
      (async () => {
        for (const id of ids) {
          if (this.stopFlag) break;
          let r;
          try { r = await this.applyId(id); } catch (e) { r = 'ERR:' + e.message; await this.close(); }
          const title = document.title.replace(/ \| LinkedIn$/, '').slice(0, 90);
          this.log.push(id + ' | ' + title + ' | ' + r);
          this.done++;
          if (r === 'LIMIT' || r === 'PAUSED') break;
          const [a, b] = J().gap || [25, 50];
          await wait((a + Math.random() * (b - a)) * 1000);
        }
        this.running = false;
      })();
      return 'started ' + ids.length;
    },
    stop() { this.stopFlag = true; return 'stopping after current job'; },
    status() { return { running: this.running, done: this.done || 0, log: this.log }; },

    // ---------- search ----------
    // geo: LinkedIn geoId (Saudi Arabia 100459316, Malaysia 106808692, UAE 104305776, Qatar 104170880, Egypt 106155005)
    // time: r86400 (24h) | r604800 (week) | r2592000 (month)
    async search(keywords, geo, time, easyOnly = true) {
      await this.nav('/jobs/search-results/?keywords=' + encodeURIComponent(keywords) + '&geoId=' + geo +
        '&f_TPR=' + (time || 'r604800') + (easyOnly ? '&f_AL=true' : ''));
      const out = new Map();
      for (let k = 0; k < 8; k++) {
        const cards = [...document.querySelectorAll('div[role=button][componentkey^="job-card-component-ref-"], li[data-occludable-job-id], div[data-job-id]')];
        for (const c of cards) {
          const id = (c.getAttribute('componentkey') || '').replace('job-card-component-ref-', '') || c.getAttribute('data-occludable-job-id') || c.getAttribute('data-job-id');
          if (!id) continue;
          const parts = c.innerText.split('\n').map(s => s.trim()).filter(Boolean).filter((s, i, a) => a.indexOf(s) === i);
          out.set(id, { id, title: parts[0], company: parts[1], place: parts[2], applied: /\bApplied\b/.test(c.innerText) });
        }
        if (cards.length) cards[cards.length - 1].scrollIntoView();
        await wait(1000);
      }
      return [...out.values()];
    },
  };
  return 'JHL ready';
})();
