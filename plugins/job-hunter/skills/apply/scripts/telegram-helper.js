// job-hunter Telegram reader. PUBLIC CHANNELS only: Telegram shows them as normal web pages at
// https://t.me/s/<channel>, no account and no joining needed. Groups, private channels and WhatsApp have no such page.
// Open https://t.me/s/<any public channel> in the browser, paste this whole file, then:
//
//   await TG.pull(['cd4cd', 'ewdifh'])                      -> co-op / internship ads, newest first
//   await TG.pull(['cd4cd'], { pages: 8, days: 14, match: 'مطور|developer' })
//   await TG.exists(['name1', 'name2'])                     -> which new channel names have a readable web page
//
// Each row: {post, date, text, emails, links}. Open the post itself (https://t.me/<post>) when the text is cut.
(() => {
  const DEFAULT = 'تعاوني|متدرب|تدريب.{0,30}(طلاب|طالب|جامع)|co-?op|intern(ship)?\\b|trainee';
  const page = async (ch, before) => new DOMParser().parseFromString(
    await (await fetch('/s/' + ch + (before ? '?before=' + before : ''))).text(), 'text/html');
  window.TG = {
    async pull(channels, { pages = 6, days = 14, match = DEFAULT, chars = 500 } = {}) {
      const re = new RegExp(match, 'i'), since = Date.now() - days * 864e5, rows = [], notes = [];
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
            const box = m.querySelector('.tgme_widget_message_text'), text = (box?.textContent || '').replace(/\s+/g, ' ').trim();
            if (when < since || !re.test(text)) continue;
            rows.push({
              post: m.getAttribute('data-post'), date: new Date(when).toISOString().slice(0, 10), text: text.slice(0, chars),
              emails: [...new Set(text.match(/[\w.+-]+@[\w-]+(?:\.[a-z]{2,})+/gi) || [])],
              links: [...new Set([...box.querySelectorAll('a[href]')].map(a => a.href).filter(h => /^(https?|mailto):/.test(h) && !/\/\/t\.me\/|whatsapp\.com\/send\?text=/.test(h)))].slice(0, 5),
            });
          }
          if (newest < since || before <= 1) break;
        }
      }
      rows.sort((a, b) => b.date.localeCompare(a.date));
      return { found: rows.length, notes, rows };
    },
    async exists(names) {
      const out = {};
      for (const n of names) { try { const d = await page(n); out[n] = d.querySelectorAll('.tgme_widget_message[data-post]').length > 0; } catch (e) { out[n] = false; } }
      return out;
    },
  };
  return 'TG ready';
})();
