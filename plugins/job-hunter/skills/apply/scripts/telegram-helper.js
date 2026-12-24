// job-hunter Telegram reader. PUBLIC CHANNELS only: Telegram shows them as normal web pages at
// https://t.me/s/<channel>, no account and no joining needed. Groups, private channels and WhatsApp have no such page.
// Open https://t.me/s/<any public channel> in the browser, paste this whole file, then:
//
//   await TG.pull(['coopksa', 'ewdifh'])                               -> co-op / internship ads, newest first
//   await TG.pull(['ewdifh'], { want: 'job', field: 'محاسب|account' })  -> jobs in the user's field
//   await TG.pull(['ewdifh'], { want: 'coop,grad,job', city: 'جدة|jeddah' })
//   await TG.pull(['cd4cd'], { pages: 8, days: 14, match: 'مطور|developer' })   -> your own words only
//   await TG.exists(['name1', 'name2'])                                -> which new channel names have a readable web page
//
// want: coop (default), grad (Tamheer, graduate programs), job (everything else). Several: 'coop,job'
// Each row: {post, date, kind, saudiOnly, text, emails, links}. saudiOnly = the ad itself says Saudi nationals only;
// false only means the post does not say so: open the ad before applying. When the text is cut, open https://t.me/<post>.
(() => {
  const COOP = /تعاوني|متدرب|تدريب.{0,30}(طلاب|طالب|طلبة|الجامعيين|الجامعات)|co-?op\b|cooperative training|intern(ship)?s?\b|trainee|summer training|تدريب صيفي/i;
  const GRAD = /تمهير|tamheer|حديث.{0,6}تخرج|حديثات التخرج|تطوير.{0,4}الخريج|برنامج.{0,12}خريج|منتهي بالتوظيف|graduate (development )?program|fresh graduate|\bGDP\b/i;
  const SAUDI = /سعود[يى]\S{0,8}.{0,4}الجنسية|الجنسية.{0,14}سعود|للسعوديين|للسعوديات|سعوديين فقط|\bsaudis? (nationals?|citizens?|only)\b|saudi nationality|nationality\W{0,3}saudi/i;
  const JUNK = /pinned (a |«)|كود الخصم|رسوم الدورة/;
  const page = async (ch, before) => new DOMParser().parseFromString(
    await (await fetch('/s/' + ch + (before ? '?before=' + before : ''))).text(), 'text/html');
  const clean = el => { if (!el) return ''; el.querySelectorAll('br').forEach(b => b.replaceWith(' ')); return el.textContent.replace(/\s+/g, ' ').trim(); };
  window.TG = {
    async pull(channels, { pages = 6, days = 14, want = 'coop', field = '', city = '', match = '', chars = 500 } = {}) {
      const wants = String(want).split(/[,\s]+/).filter(Boolean), re = match && new RegExp(match, 'i');
      const inField = field && new RegExp(field, 'i'), inCity = city && new RegExp(city, 'i');
      const since = Date.now() - days * 864e5, rows = [], notes = [];
      for (const ch of channels) {
        let before = 0;
        for (let i = 0; i < pages; i++) {
          let doc;
          try { doc = await page(ch, before); } catch (e) { notes.push(ch + ': ' + e.message); break; }
          const ms = [...doc.querySelectorAll('.tgme_widget_message[data-post]')];
          if (!ms.length) { if (!i) notes.push(ch + ': no public web page'); break; }
          before = Math.min(...ms.map(m => +m.getAttribute('data-post').split('/')[1]));
          let newest = 0;
          for (const m of ms) {
            const when = Date.parse(m.querySelector('time[datetime]')?.getAttribute('datetime') || '') || Date.now();
            newest = Math.max(newest, when);
            if (when < since) continue;
            const box = m.querySelector('.tgme_widget_message_text'), prev = m.querySelector('a.tgme_widget_message_link_preview');
            // Many posts are only a link: the job itself is in the preview under it.
            const text = [clean(box), clean(prev?.querySelector('.link_preview_title')), clean(prev?.querySelector('.link_preview_description'))].filter(Boolean).join(' · ');
            if (!text || JUNK.test(text)) continue;
            const kind = /تعاوني|co-?op\b/i.test(text) ? 'coop' : GRAD.test(text) ? 'grad' : COOP.test(text) ? 'coop' : 'job';
            if (re ? !re.test(text) : !(wants.includes(kind) || (wants.includes('grad') && GRAD.test(text)))) continue;
            if ((inField && !inField.test(text)) || (inCity && !inCity.test(text))) continue;
            const hrefs = [...(box?.querySelectorAll('a[href]') || [])].map(a => a.href).concat(prev?.href || []);
            rows.push({
              post: m.getAttribute('data-post'), date: new Date(when).toISOString().slice(0, 10), kind, saudiOnly: SAUDI.test(text), text: text.slice(0, chars),
              emails: [...new Set(text.match(/[\w.+-]+@[\w-]+(?:\.[a-z]{2,})+/gi) || [])],
              links: [...new Set(hrefs.filter(h => /^(https?|mailto):/.test(h) && !/\/\/t\.me\/|whatsapp\.com\/send\?text=/.test(h)))].slice(0, 5),
            });
          }
          if (newest < since || before <= 1) break;
        }
      }
      rows.sort((a, b) => b.date.localeCompare(a.date));
      const seen = new Set(), list = rows.filter(r => { const k = r.text.slice(0, 150); return !seen.has(k) && seen.add(k); });
      return { found: list.length, notes, rows: list };
    },
    async exists(names) {
      const out = {};
      for (const n of names) { try { const d = await page(n); out[n] = d.querySelectorAll('.tgme_widget_message[data-post]').length > 0; } catch (e) { out[n] = false; } }
      return out;
    },
  };
  return 'TG ready';
})();
