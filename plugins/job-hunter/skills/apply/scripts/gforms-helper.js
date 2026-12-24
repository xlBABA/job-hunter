// job-hunter Google Forms helper. Paste the whole file into the browser's "run JavaScript" tool
// on a docs.google.com/forms/... page.
//
//   JHF.items()              -> [{i, title, kind, options}]   read the form first
//   JHF.text(i, 'value')     -> fill short/long answer or date (date as YYYY-MM-DD)
//   JHF.choose(i, 'Yes')     -> radio / checkbox / dropdown option (exact or starts-with)
//   await JHF.upload(i, b64, 'Name_CV.pdf')   -> upload a PDF via the Drive picker (base64 string)
//   JHF.next()               -> clicks Next or Submit; check the page text afterwards
//   JHF.done()               -> true when "Your response has been recorded" is shown
//
// Upload tip: base64 strings are big. Store once with
//   localStorage.__JH_CV = '<base64>'   (split across several calls if needed, then join)
// and call await JHF.upload(i) without b64. Remove it at the end: localStorage.removeItem('__JH_CV').
// The base64 can also travel to other sites in the same tab - see "Moving the CV" in references/forms-and-email.md.
// "Other" free-text boxes: type them with the browser's real typing action; values set by script are rejected.
// Item indexes shift after an upload adds a file chip — call JHF.items() again before using indexes.
(() => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  window.JHF = {
    list() { return [...document.querySelectorAll('[role=listitem]')]; },
    items() {
      return this.list().map((it, i) => {
        const title = (it.querySelector('[role=heading]') || it).innerText.split('\n')[0].trim();
        const opts = [...it.querySelectorAll('[role=radio],[role=checkbox],[role=option]')].map(o => (o.getAttribute('data-value') || o.getAttribute('aria-label') || o.innerText).trim()).filter(Boolean);
        const kind = it.querySelector('input[type=date]') ? 'date' : it.querySelector('textarea') ? 'long' :
          it.querySelector('input[type=text],input[type=email],input[type=tel],input[type=number],input[type=url]') ? 'short' :
          it.querySelector('[role=radio]') ? 'radio' : it.querySelector('[role=checkbox]') ? 'checkbox' :
          it.querySelector('[role=listbox]') ? 'dropdown' : /Add File/i.test(it.innerText) ? 'file' : 'other';
        return { i, title, kind, required: /\*/.test(it.innerText.split('\n').slice(0, 3).join(' ')), options: opts.slice(0, 15) };
      });
    },
    text(i, v) {
      const it = this.list()[i];
      const e = it.querySelector('input[type=text],input[type=email],input[type=tel],input[type=number],input[type=url],input[type=date],textarea');
      if (!e) return 'no text input at ' + i;
      const p = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      e.focus();
      Object.getOwnPropertyDescriptor(p, 'value').set.call(e, v);
      e.dispatchEvent(new Event('input', { bubbles: true }));
      e.dispatchEvent(new Event('change', { bubbles: true }));
      e.blur();
      return 'ok';
    },
    async choose(i, val) {
      const it = this.list()[i];
      const norm = s => (s || '').trim().toLowerCase();
      const lb = it.querySelector('[role=listbox]');
      if (lb) {
        lb.click(); await wait(600);
        const o = [...document.querySelectorAll('[role=option]')].find(o => norm(o.getAttribute('data-value') || o.innerText) === norm(val) || norm(o.innerText).startsWith(norm(val)));
        if (!o) return 'no option ' + val;
        o.click(); await wait(400); return 'ok';
      }
      const opts = [...it.querySelectorAll('[role=radio],[role=checkbox]')];
      const o = opts.find(x => norm(x.getAttribute('data-value') || x.getAttribute('aria-label')) === norm(val)) ||
        opts.find(x => norm(x.getAttribute('data-value') || x.getAttribute('aria-label')).startsWith(norm(val)));
      if (!o) return 'no option ' + val + ' in ' + opts.map(x => x.getAttribute('data-value')).join('|');
      if (o.getAttribute('aria-checked') !== 'true') o.click();
      return 'ok';
    },
    async upload(i, b64, name) {
      const it = this.list()[i];
      const add = [...it.querySelectorAll('[role=button]')].find(x => /Add File/i.test(x.innerText));
      if (!add) return 'no Add File button at ' + i;
      add.click(); await wait(6000);
      const f = [...document.querySelectorAll('iframe')].find(f => /picker/.test(f.src));
      if (!f) return 'picker did not open (user may need to sign in to Google)';
      const inp = f.contentDocument && f.contentDocument.querySelector('input[type=file]');
      if (!inp) return 'no file input in picker';
      const s = atob(b64 || localStorage.__JH_CV);
      const a = new Uint8Array(s.length);
      for (let k = 0; k < s.length; k++) a[k] = s.charCodeAt(k);
      const dt = new DataTransfer();
      const fname = name || 'CV.pdf';
      dt.items.add(new File([a], fname, { type: 'application/pdf' }));
      inp.files = dt.files;
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(9000);
      return this.list().some(x => x.innerText.includes(fname)) ? 'uploaded' : 'upload not confirmed - check screenshot';
    },
    next() {
      const b = [...document.querySelectorAll('[role=button]')].find(x => /^(Next|Submit|التالي|إرسال)$/.test(x.innerText.trim()));
      if (!b) return 'no Next/Submit';
      b.click(); return b.innerText.trim();
    },
    missing() { return [...document.querySelectorAll('[role=alert]')].map(a => a.innerText.trim()).filter(Boolean); },
    // Some forms use their own thank-you text, so also check that no Submit button is left and look at a screenshot.
    submitLeft() { return [...document.querySelectorAll('[role=button]')].some(x => /^(Submit|إرسال)$/.test(x.innerText.trim())); },
    done() { return /Your response has been recorded|تم تسجيل ردك|تم تسجيل ردّك/.test(document.body.innerText); },
  };
  return 'JHF ready';
})();
