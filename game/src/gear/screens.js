// The Gear screen (from the pause menu) and the altar's gear sheet (after resting at an altar).
// Phone first: one column, big targets, nothing added to the play screen. Every change shows its numbers before and
// after, in plain words, and only happens after a second tap.
//
//   const gear = createGear(R, () => RS, { onWear, onChange, pause, resume, toast });
//     adds a "Gear" button to the pause menu (#pause .prow) by itself; gear.open('io') opens it on a witch.
//     gear.atAltar({ id, kind, rested: true })  the altar sheet: lay a piece on the altar, or weave two into one.
//   host.onWear(who, slot, gearId, blade)  a piece went on or came off (blade: the blade model to show, or null)
//   host.onChange()                        anything changed (save the rules)
//   host.pause() / host.resume()           the altar sheet opens over play, so it pauses the game while it is up
import * as L from './logic.js';

const CSS = `
.gr-wrap{position:fixed;inset:0;z-index:18;display:flex;justify-content:center;align-items:center;background:rgba(8,4,14,.72);padding:max(10px,env(safe-area-inset-top)) 10px max(10px,env(safe-area-inset-bottom));
  font-family:var(--serif,'Cormorant Garamond',Georgia,serif);color:var(--ink,#efe6f7);-webkit-tap-highlight-color:transparent}
.gr-gone{display:none!important}
.gr-panel{position:relative;width:min(460px,100%);max-height:100%;display:flex;flex-direction:column;background:rgba(26,12,38,.97);border:1px solid rgba(240,201,122,.45);border-radius:18px;overflow:hidden;box-shadow:0 18px 60px rgba(0,0,0,.6)}
.gr-head{display:grid;grid-template-columns:52px 1fr 52px;align-items:center;padding:8px 6px 4px}
.gr-head h2{margin:0;text-align:center;font:700 25px var(--title,'Cinzel Decorative',Georgia,serif);color:var(--gold,#f0c97a);letter-spacing:.02em}
.gr-head button{width:48px;height:48px;border:0;background:none;color:var(--gold,#f0c97a);font-size:30px;line-height:1;border-radius:24px}
.gr-head button:disabled{visibility:hidden}
.gr-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:2px 14px 10px}
.gr-tabs button{min-height:48px;border-radius:24px;border:1px solid rgba(240,201,122,.35);background:rgba(42,18,54,.7);color:#d8c8e8;font:700 19px var(--serif,Georgia,serif)}
.gr-tabs button.on{background:rgba(240,201,122,.2);border-color:var(--gold,#f0c97a);color:#fff2d6}
.gr-tabs button[data-w=kore].on{background:rgba(190,110,255,.2);border-color:#d8a0ff;color:#f6e6ff}
.gr-body{overflow:auto;padding:0 14px 16px;overscroll-behavior:contain;font-size:16px}
.gr-sub{margin:2px 0 10px;color:#c9bad8;font-size:15px;text-align:center;line-height:1.3}
.gr-h{margin:16px 2px 6px;font:700 13px system-ui,sans-serif;letter-spacing:.09em;text-transform:uppercase;color:#bfa4d8}
.gr-row{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;margin:0 0 8px;padding:9px 14px;border-radius:14px;border:1px solid rgba(240,201,122,.28);background:rgba(42,18,54,.75);color:inherit;text-align:left;font:inherit}
.gr-row .t{flex:1;min-width:0}
.gr-row .k{display:block;font:600 11.5px system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#a993c2}
.gr-row .n{display:block;font-weight:700;font-size:19px;color:#f6e9d6;line-height:1.15}
.gr-row .g{display:block;font-size:14px;color:#cdbbe0;line-height:1.25;margin-top:1px}
.gr-row .go{color:var(--gold,#f0c97a);font-size:24px}
.gr-row.dim{opacity:.55}
.gr-row.empty .n{color:#8f7da6;font-weight:600}
.gr-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:4px 0 0}
.gr-stats div{border-radius:10px;background:rgba(240,201,122,.07);padding:6px 4px;text-align:center;line-height:1.1}
.gr-stats b{display:block;font-size:20px;color:#f6dfbc;font-variant-numeric:tabular-nums}
.gr-stats small{font:500 11px system-ui,sans-serif;color:#b9a6cf}
.gr-bar{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;margin:0 0 9px}
.gr-bar .n{font-weight:700;font-size:17px}.gr-bar .v{font:600 13px system-ui,sans-serif;color:#cdbbe0;font-variant-numeric:tabular-nums}
.gr-bar i{grid-column:1/-1;display:block;height:7px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden}
.gr-bar i b{display:block;height:100%;background:linear-gradient(90deg,#c08a3a,#f0c97a);border-radius:4px}
.gr-bar.done .v{color:#9fe0a8}.gr-bar.done i b{background:#7fc98a}
.gr-sw{display:flex;align-items:center;gap:12px;width:100%;min-height:58px;margin:0 0 8px;padding:8px 14px;border-radius:14px;border:1px solid rgba(240,201,122,.22);background:rgba(42,18,54,.6);color:inherit;text-align:left;font:inherit}
.gr-sw .t{flex:1}.gr-sw .n{display:block;font-weight:700;font-size:17px}.gr-sw .g{display:block;font-size:13.5px;color:#cdbbe0;line-height:1.25}
.gr-sw .c{font:700 13px system-ui,sans-serif;color:#f0c97a;white-space:nowrap}
.gr-sw .tog{width:46px;height:28px;border-radius:14px;background:rgba(255,255,255,.12);position:relative;flex:none;transition:background .15s}
.gr-sw .tog::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:11px;background:#cbb8dc;transition:left .15s}
.gr-sw.on .tog{background:rgba(240,201,122,.6)}.gr-sw.on .tog::after{left:21px;background:#fff4e0}
.gr-sw.no{opacity:.5}
.gr-cmp{width:100%;border-collapse:collapse;margin:6px 0 4px;font-variant-numeric:tabular-nums}
.gr-cmp td{padding:9px 4px;border-top:1px solid rgba(240,201,122,.14);font-size:16px}
.gr-cmp td:nth-child(2),.gr-cmp td:nth-child(3),.gr-cmp td:nth-child(4){text-align:right;white-space:nowrap;width:1%}
.gr-cmp .ar{color:#8f7da6;padding:0 6px}.gr-cmp .up{color:#ffe0a0;font-weight:700}.gr-cmp .dn{color:#ffaaa8;font-weight:700}
.gr-cmp tr.f td:first-child{color:#cdbbe0}
.gr-note{margin:10px 0;padding:10px 12px;border-radius:12px;background:rgba(240,201,122,.08);font-size:15px;line-height:1.35}
.gr-note.warn{background:rgba(255,120,120,.1);color:#ffd2cf}
.gr-note.good{background:rgba(127,201,138,.12);color:#d8f6dc}
.gr-note b{color:#fff0d6}
.gr-acts{display:flex;flex-direction:column;gap:8px;margin-top:14px}
.gr-btn{min-height:54px;border-radius:27px;border:1px solid var(--gold,#f0c97a);background:rgba(240,201,122,.22);color:#fff4e0;font:700 19px var(--serif,Georgia,serif)}
.gr-btn.soft{border-color:rgba(240,201,122,.3);background:none;color:#c9bad8;font-weight:600}
.gr-btn.kore{border-color:#d8a0ff;background:rgba(190,110,255,.2);color:#f6e6ff}
.gr-btn:disabled{opacity:.4}
.gr-pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.gr-pair .gr-btn{min-height:64px;line-height:1.1;font-size:18px}.gr-pair .gr-btn small{display:block;font:600 13px system-ui,sans-serif;opacity:.85;margin-top:3px}
.gr-ok{margin:0 0 10px;padding:9px 12px;border-radius:12px;background:rgba(127,201,138,.14);color:#d8f6dc;font-size:15px}
#pGear{min-height:44px;padding:0 18px;border-radius:22px;border:1px solid rgba(240,201,122,.45);background:rgba(42,18,54,.8);color:var(--ink,#efe6f7);font-weight:700}
@media (max-width:520px){.gr-wrap{padding:0}.gr-panel{width:100%;height:100%;max-height:none;border-radius:0;border:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}}
`;

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const slotName = (slot, who) => slot === 'hat' ? L.SLOT_HAT[who] : L.SLOT_NAME[slot];
const fmt = (v, u) => `${v}${u}`;
function cmpTable(rows) {
  if (!rows.length) return '';
  return `<table class="gr-cmp">${rows.map(r => `<tr class="${r.fight ? 'f' : ''}"><td>${esc(r.label)}</td><td>${fmt(r.before, r.unit)}</td><td class="ar">→</td><td class="${r.after > r.before ? 'up' : 'dn'}">${fmt(r.after, r.unit)}</td></tr>`).join('')}</table>`;
}

export function createGear(R, getState, host = {}) {
  if (!document.getElementById('gear-css')) { const s = document.createElement('style'); s.id = 'gear-css'; s.textContent = CSS; document.head.appendChild(s); }
  const st = () => getState();
  const wrap = document.createElement('section'); wrap.id = 'gearView'; wrap.className = 'gr-wrap gr-gone';
  wrap.innerHTML = `<div class="gr-panel" role="dialog" aria-modal="true"><div class="gr-head"><button class="gr-back" aria-label="Back">‹</button><h2>Gear</h2><button class="gr-x" aria-label="Close">×</button></div>
    <div class="gr-tabs"><button data-w="io">Io</button><button data-w="kore">Kore</button></div><div class="gr-body"></div></div>`;
  document.body.appendChild(wrap);
  const $ = q => wrap.querySelector(q), body = $('.gr-body'), title = $('h2'), back = $('.gr-back'), tabs = $('.gr-tabs');
  // view: { mode: 'gear' | 'altar', page, who, ... }; stack: pages to go back to
  let V = null, stack = [], flash = '';
  const changed = () => { try { host.onChange && host.onChange(); } catch (_) { } };

  function go(page, extra = {}, push = true) { if (push && V) stack.push({ ...V }); V = { ...V, page, ...extra }; render(); body.scrollTop = 0; }
  function goBack() { if (stack.length) { V = stack.pop(); render(); } else close(); }
  function close() {
    wrap.classList.add('gr-gone'); const was = V; V = null; stack = []; flash = '';
    if (was && was.mode === 'altar') try { host.resume && host.resume(); } catch (_) { }
  }
  back.onclick = goBack; $('.gr-x').onclick = close;
  tabs.onclick = e => { const b = e.target.closest('button'); if (!b || !V) return; V.who = b.dataset.w; if (V.page === 'slot' || V.page === 'preview') { stack = []; V.page = 'home'; } render(); };
  addEventListener('keydown', e => { if (!V) return; if (e.code === 'Escape' || e.code === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); goBack(); } }, true);
  body.onclick = e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) act(b.dataset.act, b.dataset); };

  // ---- pages
  const P = {
    // the Gear screen's first page: what she wears, what she is learning, her passives, what is carried
    home() {
      const S = L.sheet(R, st(), V.who), w = V.who;
      let h = flash ? `<div class="gr-ok">${flash}</div>` : ''; flash = '';
      h += `<div class="gr-stats">${[['light', 'Light'], ['magic', 'Magic'], ['strength', 'Blade'], ['guard', 'Guard'], ['ward', 'Ward'], ['resolve', 'Resolve']].map(([k, n]) => `<div><b>${S.stats[k]}</b><small>${n}</small></div>`).join('')}</div>`;
      h += `<div class="gr-h">Worn</div>`;
      for (const slot of L.SLOTS) {
        const p = S.worn[slot];
        h += `<button class="gr-row${p ? '' : ' empty'}" data-act="slot" data-slot="${slot}"><span class="t"><span class="k">${slotName(slot, w)}</span><span class="n">${p ? esc(p.name) : 'Nothing'}</span>${p ? `<span class="g">${esc(p.gives || teachLine(p))}</span>` : ''}</span><span class="go">›</span></button>`;
      }
      if (S.elements.length) h += `<p class="gr-sub">${esc(S.name)} ${esc(S.elements.join(', '))}.</p>`;
      if (S.learning.length) {
        h += `<div class="gr-h">Learning from what she wears</div>`;
        for (const a of S.learning) h += `<div class="gr-bar${a.done ? ' done' : ''}"><span class="n">${esc(a.name)}</span><span class="v">${a.done ? 'learned' : `${a.have} of ${a.need} XP`}</span><i><b style="width:${a.need ? Math.round(100 * a.have / a.need) : 100}%"></b></i></div>`;
      }
      h += `<div class="gr-h">Passives · ${S.candles.used} of ${S.candles.have} flames lit</div>`;
      if (!S.passives.length) h += `<p class="gr-sub">No passives yet. Gear teaches them; light them here with the flames on your altars.</p>`;
      for (const p of S.passives) {
        const can = p.on || p.cost <= S.candles.free;
        h += `<button class="gr-sw${p.on ? ' on' : ''}${can ? '' : ' no'}" data-act="passive" data-id="${p.id}"><span class="t"><span class="n">${esc(p.name)}</span><span class="g">${esc(p.text)}${p.learned ? '' : ' (while worn)'}</span></span><span class="c">${p.cost} 🕯</span><span class="tog"></span></button>`;
      }
      const mine = S.carried.filter(c => c.forHer), other = S.carried.filter(c => !c.forHer);
      h += `<div class="gr-h">Carried (both witches share the bag)</div>`;
      if (!S.carried.length) h += `<p class="gr-sub">Nothing spare. Pieces you find, swap out or weave wait here.</p>`;
      for (const c of [...mine, ...other]) h += `<button class="gr-row${c.forHer ? '' : ' dim'}" data-act="${c.forHer ? 'pick' : 'none'}" data-id="${c.id}"><span class="t"><span class="k">${slotName(c.slot, w)}${c.n > 1 ? ` · ${c.n}` : ''}${c.forHer ? '' : ` · ${L.NAME[c.wearer]}'s`}</span><span class="n">${esc(c.name)}</span><span class="g">${esc(c.gives || teachLine(c))}</span></span>${c.forHer ? '<span class="go">›</span>' : ''}</button>`;
      return h;
    },
    // one slot: what can go there
    slot() {
      const S = L.sheet(R, st(), V.who), slot = V.slot, cur = S.worn[slot];
      let h = `<p class="gr-sub">${esc(S.name)}'s ${slotName(slot, V.who).toLowerCase()}: ${cur ? `<b>${esc(cur.name)}</b>` : 'nothing'}.</p>`;
      if (cur) h += pieceNote(cur);
      const opts = S.carried.filter(c => c.slot === slot && c.forHer);
      h += `<div class="gr-h">${opts.length ? 'Swap for' : 'Nothing to swap for'}</div>`;
      for (const c of opts) h += `<button class="gr-row" data-act="pick" data-id="${c.id}"><span class="t"><span class="n">${esc(c.name)}</span><span class="g">${esc(c.gives || teachLine(c))}</span></span><span class="go">›</span></button>`;
      if (!opts.length) h += `<p class="gr-sub">Nothing in the bag fits here${slot === 'blade' ? ` for ${S.name}` : ''} yet.</p>`;
      if (cur && slot !== 'blade') h += `<div class="gr-acts"><button class="gr-btn soft" data-act="previewOff" data-slot="${slot}">Take it off</button></div>`;
      return h;
    },
    // before and after: nothing changes until "Wear it"
    preview() {
      const pv = V.id ? L.previewWear(R, st(), V.who, V.id) : L.previewRemove(R, st(), V.who, V.slot);
      if (!pv.ok) return `<div class="gr-note warn">${esc(pv.problems.join(' '))}</div>`;
      const name = L.NAME[V.who], newName = pv.id ? R.D.gear[pv.id].name : null, oldName = pv.old ? R.D.gear[pv.old].name : null;
      let h = `<p class="gr-sub">${pv.id ? `<b>${esc(newName)}</b> for ${name}${oldName ? `, instead of the ${esc(oldName)}` : ''}` : `Take off the <b>${esc(oldName)}</b>`}</p>`;
      if (pv.id) h += pieceNote({ ...L.describe(R, pv.id, V.who) });
      h += pv.rows.length ? `<div class="gr-h">Her numbers</div>` + cmpTable(pv.rows) : `<p class="gr-sub">Her numbers stay the same.</p>`;
      if (pv.gained.length) h += `<div class="gr-note good">She can use at once: ${pv.gained.map(a => `<b>${esc(a.name)}</b>${a.need ? ` (hers for good after ${a.need} XP)` : ''}`).join(', ')}.</div>`;
      if (pv.lost.length) h += `<div class="gr-note warn">Not learned yet, so she loses: ${pv.lost.map(a => `<b>${esc(a.name)}</b>`).join(', ')}. Wear it again to keep learning.</div>`;
      if (pv.blade) h += `<p class="gr-sub">The new blade shows in her hand at once.</p>`;
      h += `<div class="gr-acts"><button class="gr-btn${V.who === 'kore' ? ' kore' : ''}" data-act="${pv.id ? 'wear' : 'off'}">${pv.id ? 'Wear it' : 'Take it off'}</button><button class="gr-btn soft" data-act="back">Back</button></div>`;
      return h;
    },
    // ---- at an altar
    altar() {
      const has = L.altarHasWork(R, st());
      let h = flash ? `<div class="gr-ok">${flash}</div>` : (V.rested ? `<div class="gr-ok">Rested. Your light is back and the game is saved.</div>` : ''); flash = '';
      h += `<p class="gr-sub">Gear you have fully learned can be laid on the altar for a small bonus that lasts, or two pieces woven into a new one.</p>`;
      h += `<div class="gr-acts"><button class="gr-btn" data-act="toOffer" ${has ? '' : 'disabled'}>Lay a piece on the altar</button><button class="gr-btn" data-act="toWeave">Weave two pieces into one</button><button class="gr-btn soft" data-act="close">Done</button></div>`;
      if (!has) h += `<p class="gr-sub">The bag is empty: swap pieces off on the Gear screen (pause menu) to lay them here.</p>`;
      return h;
    },
    offer() {
      const list = L.offerings(R, st());
      let h = `<p class="gr-sub">A piece laid here is used up, and gives one witch its bonus for good. Only pieces whose gifts both witches have learned can be laid down.</p>`;
      if (!list.length) h += `<p class="gr-sub">Nothing in the bag.</p>`;
      for (const o of list) h += `<button class="gr-row${o.ready ? '' : ' dim'}" data-act="${o.ready ? 'offerPick' : 'offerWhy'}" data-id="${o.id}"><span class="t"><span class="k">${L.SLOT_NAME[o.slot]}${o.n > 1 ? ` · ${o.n}` : ''}${o.ready ? ' · ready' : ''}</span><span class="n">${esc(o.name)}</span><span class="g">${o.ready ? `Gives ${esc(o.bonus)} for good` : `Still to learn: ${esc(o.still.join(', '))}`}</span></span>${o.ready ? '<span class="go">›</span>' : ''}</button>`;
      return h;
    },
    offerPick() {
      const g = R.D.gear[V.id], pv = { io: L.previewOffer(R, st(), 'io', V.id), kore: L.previewOffer(R, st(), 'kore', V.id) };
      let h = `<p class="gr-sub">Lay the <b>${esc(g.name)}</b> on the altar? It is used up, and its bonus stays for good. Who takes it?</p>`;
      for (const k of ['io', 'kore']) if (pv[k].ok) h += `<div class="gr-h">For ${L.NAME[k]}</div>` + (cmpTable(pv[k].rows) || `<p class="gr-sub">No change in numbers.</p>`);
      if (!pv.io.ok) return h + `<div class="gr-note warn">${esc(pv.io.problems.join(' '))}</div>`;
      h += `<div class="gr-acts gr-pair"><button class="gr-btn" data-act="offer" data-who="io">For Io</button><button class="gr-btn kore" data-act="offer" data-who="kore">For Kore</button></div><div class="gr-acts"><button class="gr-btn soft" data-act="back">Not now</button></div>`;
      return h;
    },
    weave() {
      const list = L.recipes(R, st());
      let h = `<p class="gr-sub">Two pieces laid together weave into a new one. Both must be in the bag (not worn).</p>`;
      for (const r of list) {
        const need = !r.haveA ? (r.wornA ? `${L.NAME[r.wornA]} is wearing the ${r.a}` : `find the ${r.a}`) : !r.haveB ? (r.wornB ? `${L.NAME[r.wornB]} is wearing the ${r.b}` : `find the ${r.b}`) : '';
        h += `<button class="gr-row${r.have ? '' : ' dim'}" data-act="weavePick" data-id="${r.id}"><span class="t"><span class="k">${esc(r.a)} + ${esc(r.b)}</span><span class="n">→ ${esc(r.makesName)}</span><span class="g">${r.have ? (r.still.length ? 'Ready, with gifts still unlearned' : 'Ready to weave') : esc(need.charAt(0).toUpperCase() + need.slice(1))}</span></span><span class="go">›</span></button>`;
      }
      return h;
    },
    weavePick() {
      const r = L.recipes(R, st()).find(x => x.id === V.id), m = L.describe(R, r.makes);
      let h = `<p class="gr-sub"><b>${esc(r.a)}</b> + <b>${esc(r.b)}</b></p><p class="gr-sub" style="font-size:22px;color:#f6dfbc;margin:0 0 6px">→ ${esc(r.makesName)}</p>`;
      h += pieceNote({ ...m, wearer: r.wearer });
      if (!r.have) {
        const who = !r.haveA ? r.wornA : r.wornB, piece = !r.haveA ? r.a : r.b;
        h += `<div class="gr-note warn">${who ? `${L.NAME[who]} is wearing the <b>${esc(piece)}</b>. Swap it off on the Gear screen first.` : `You don't have the <b>${esc(piece)}</b> yet.`}</div>`;
        return h + `<div class="gr-acts"><button class="gr-btn soft" data-act="back">Back</button></div>`;
      }
      if (r.still.length) h += `<div class="gr-note warn">Not learned yet: <b>${esc(r.still.join(', '))}</b>. Weave now and those are lost with the old pieces${m.teaches.length ? ` (unless ${esc(r.makesName)} teaches them too)` : ''}.</div>`;
      else h += `<div class="gr-note good">Both pieces are fully learned: nothing is lost.</div>`;
      h += `<div class="gr-acts"><button class="gr-btn" data-act="weave" data-confirm="${r.still.length ? 1 : 0}">${r.still.length ? 'Weave anyway' : 'Weave'}</button><button class="gr-btn soft" data-act="back">Not now</button></div>`;
      return h;
    },
  };
  const teachLine = p => p.teaches && p.teaches.length ? 'Teaches ' + p.teaches.map(t => t.name).join(', ') : '';
  function pieceNote(p) {
    const parts = [];
    if (p.gives) parts.push(esc(p.gives));
    if (p.teaches && p.teaches.length) parts.push('Teaches ' + p.teaches.map(t => `<b>${esc(t.name)}</b>${t.forHer === false ? ` (${esc(t.who.map(x => L.NAME[x]).join(' and '))} only)` : t.xp ? ` (${t.xp} XP)` : ''}`).join(', '));
    if (p.wearer) parts.push(`${L.NAME[p.wearer]} only`);
    if (p.offering) parts.push(`Laid on an altar: ${esc(p.offering)}`);
    return parts.length ? `<div class="gr-note">${parts.join('<br>')}</div>` : '';
  }
  const TITLES = { home: 'Gear', slot: 'Gear', preview: 'Gear', altar: 'At the altar', offer: 'Lay a piece down', offerPick: 'Lay a piece down', weave: 'Weave', weavePick: 'Weave' };
  function render() {
    if (!V) return;
    title.textContent = TITLES[V.page] || 'Gear';
    tabs.classList.toggle('gr-gone', V.mode !== 'gear');
    for (const b of tabs.children) b.classList.toggle('on', b.dataset.w === V.who);
    back.disabled = !stack.length;
    body.innerHTML = P[V.page]();
  }

  // ---- what each tap does
  function act(a, d) {
    const S = st();
    if (a === 'back') return goBack();
    if (a === 'close') return close();
    if (a === 'slot') return go('slot', { slot: d.slot });
    if (a === 'pick') return go('preview', { id: d.id, slot: R.D.gear[d.id].slot });
    if (a === 'previewOff') return go('preview', { id: null, slot: d.slot });
    if (a === 'wear' || a === 'off') {
      const r = a === 'wear' ? L.wear(R, S, V.who, V.id) : L.remove(R, S, V.who, V.slot);
      if (!r.ok) { flash = esc((r.problems || []).join(' ')); }
      else {
        try { host.onWear && host.onWear(V.who, r.slot, a === 'wear' ? V.id : null, r.blade || null); } catch (e) { console.warn(e); }
        flash = a === 'wear' ? `${L.NAME[V.who]} now wears the <b>${esc(R.D.gear[V.id].name)}</b>.` : `Taken off; it waits in the bag.`;
        changed();
      }
      stack = []; V.page = 'home'; render(); body.scrollTop = 0; return;
    }
    if (a === 'passive') {
      const p = R.D.abilities[d.id], on = S.witches[V.who].passives.includes(d.id), r = R.setPassive(S, V.who, d.id, !on);
      flash = r.ok ? `${esc(p.name)} ${on ? 'put out' : 'lit'}: ${r.candles.used} of ${r.candles.have} flames in use.` : esc(r.problems.join(' '));
      if (r.ok) changed(); const y = body.scrollTop; render(); body.scrollTop = y; return;
    }
    if (a === 'toOffer') return go('offer');
    if (a === 'toWeave') return go('weave');
    if (a === 'offerPick') return go('offerPick', { id: d.id });
    if (a === 'offerWhy') return;
    if (a === 'offer') {
      const id = V.id, r = L.offer(R, S, d.who, id);
      flash = r.ok ? `The <b>${esc(R.D.gear[id].name)}</b> rests on the altar. ${L.NAME[d.who]} keeps ${esc(L.describe(R, id).offering)} for good.` : esc((r.problems || []).join(' '));
      if (r.ok) changed(); stack = []; V.page = 'altar'; render(); return;
    }
    if (a === 'weavePick') return go('weavePick', { id: d.id });
    if (a === 'weave') {
      const r = L.weave(R, S, V.id, d.confirm === '1');
      if (r.ok) { flash = `Woven: the <b>${esc(r.madeName)}</b>. It waits in the bag; wear it from the Gear screen.`; changed(); stack = []; V.page = 'altar'; render(); }
      else { flash = ''; body.insertAdjacentHTML('afterbegin', `<div class="gr-note warn">${esc((r.problems || []).join(' '))}</div>`); }
      return;
    }
  }

  // the pause menu's Gear button (added once, beside Map, Grimoire and Build)
  function addPauseButton() {
    if (document.getElementById('pGear')) return;
    const row = document.querySelector('#pause .prow'); if (!row) return;
    const b = document.createElement('button'); b.id = 'pGear'; b.textContent = 'Gear'; row.appendChild(b);
    b.addEventListener('click', () => api.open(host.who ? host.who() : 'io'));
  }
  addPauseButton();

  const api = {
    get open_() { return !!V; },
    isOpen: () => !!V,
    // the Gear screen, on one witch (the game is already paused under the pause menu)
    open(who = 'io') { V = { mode: 'gear', page: 'home', who }; stack = []; flash = ''; wrap.classList.remove('gr-gone'); render(); },
    // the altar sheet. Opens over play and pauses it; does nothing (returns false) if the bag is empty and nothing to say
    atAltar(where = {}, o = {}) {
      if (!o.always && !L.altarHasWork(R, st())) return false;
      try { host.pause && host.pause(); } catch (_) { }
      V = { mode: 'altar', page: 'altar', who: 'io', where, rested: !!where.rested }; stack = []; flash = ''; wrap.classList.remove('gr-gone'); render(); return true;
    },
    close, render: () => render(), el: wrap,
    // for tests: tap a button by its action
    tap(act, data = {}) { body.querySelector(`[data-act="${act}"]${Object.entries(data).map(([k, v]) => `[data-${k}="${v}"]`).join('')}`)?.click(); },
  };
  return api;
}
