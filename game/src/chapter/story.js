// A chapter's words and memory: the title card ("Chapter II / Moonlight in the Mere"), the story's short lines (one
// after another, never over each other), and what the chapter remembers (its own save, `eleven-altars.chapters`, which
// travels by airship with the rest because its name starts with `eleven-altars.`).
const KEY = 'eleven-altars.chapters';
const CSS = `
#chTitle{position:fixed;inset:0;z-index:12;display:grid;place-items:center;pointer-events:none;opacity:0;transition:opacity 1.6s}
#chTitle.on{opacity:1}
#chTitle div{text-align:center;padding:24px 34px;background:radial-gradient(closest-side,rgba(10,5,18,.55),rgba(10,5,18,0));}
#chTitle small{display:block;font:italic 600 clamp(18px,3.4vw,26px) var(--serif);color:#d9cce6;letter-spacing:.08em}
#chTitle b{display:block;font:700 clamp(30px,6.4vw,54px)/1.1 var(--title);color:var(--gold);text-shadow:0 0 30px rgba(240,201,122,.35);margin-top:6px}
body.air-scene #chTitle{display:none}
`;
export function titleCard(numeral, title, o = {}) {
  if (!document.getElementById('chTitleCss')) { const s = document.createElement('style'); s.id = 'chTitleCss'; s.textContent = CSS; document.head.appendChild(s); }
  let el = document.getElementById('chTitle');
  if (!el) { el = document.createElement('section'); el.id = 'chTitle'; el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
  el.innerHTML = `<div><small>Chapter ${numeral}</small><b>${title}</b></div>`;
  setTimeout(() => el.classList.add('on'), o.delay ?? 400);
  setTimeout(() => el.classList.remove('on'), (o.delay ?? 400) + (o.hold ?? 4200));
}

export class Lines {
  // toast(text, ms): the game's own line at the bottom of the screen
  constructor(toast) { this.toast = toast; this.q = []; this.busy = 0; }
  say(text, ms = 3600) { this.q.push({ text, ms }); }
  now(text, ms = 3600) { this.q = []; this.busy = 0; this.say(text, ms); }
  update(dt) { this.busy -= dt; if (this.busy <= 0 && this.q.length) { const l = this.q.shift(); this.toast(l.text, l.ms); this.busy = l.ms / 1000 + 0.35; } }
}

export class ChapterSave {
  constructor(id) { this.id = id; this.s = Object.assign({ learned: [], done: {}, found: [], said: {}, gear: [] }, this.all()[id] || {}); }
  all() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } }
  save() { const a = this.all(); a[this.id] = this.s; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (_) { } }
  done(k, v) { if (v === undefined) return !!this.s.done[k]; this.s.done[k] = v; this.save(); return v; }
  found(k) { return this.s.found.includes(k); }
  find(k) { if (!this.found(k)) { this.s.found.push(k); this.save(); return true; } return false; }
  once(k) { if (this.s.said[k]) return false; this.s.said[k] = 1; this.save(); return true; }
}
