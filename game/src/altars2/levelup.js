// Levelling up is building an altar (docs/decisions.md, Nov 27 and 28). When the rules say a level is ready:
//   1. a chime and one short line, "An altar wants to rise." (held back while a fight is on)
//   2. at the next lesser or great altar the Altar Workshop opens in its focused view: that altar to build on, only
//      the pieces this level allows, how many it holds and what they give, shown as you place them
//   3. "Raise the altar": the rules build it (one altar for both witches), the candles kindle, and a short card
//      shows what grew, in numbers. The pieces stay on that altar in the world.
// The rules are src/rules (the rules slip): R.nextLevel, R.checkAltar, R.buildAltar, R.stats.
import { KIND_PIECE, PIECE_KIND } from '../workshop/levelpieces.js';
import { lookFor } from '../props/altar-looks/looks.js';
import { lesserAltar, greatAltar, greatestAltar } from './models.js';

export const LINE = 'An altar wants to rise.';
const WORDS = { light: 'Light', flames: 'Flames for passives', strength: 'Blade strength', magic: 'Magic', resolve: 'Resolve', witching: 'Witching Hour, faster', healing: 'Heals, stronger', guard: 'Guard', ward: 'Ward' };
const PCT = new Set(['witching', 'healing']);
const fmtGive = (k, v) => (PCT.has(k) ? `+${v}% ${WORDS[k].split(',')[0].toLowerCase()}` : `+${v} ${(WORDS[k] || k).toLowerCase()}`);
export function givesText(g) { return Object.entries(g || {}).filter(([, v]) => v).map(([k, v]) => fmtGive(k, v)).join(' · '); }

// a small bell chime (three notes), with no sound files
let AC = null;
export function chime() {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t0 = AC.currentTime;
    [659.25, 987.77, 1318.5].forEach((f, i) => { for (const [mul, g] of [[1, 0.05], [2.76, 0.012], [5.4, 0.006]]) {
      const o = AC.createOscillator(), v = AC.createGain(); o.type = 'sine'; o.frequency.value = f * mul; v.gain.setValueAtTime(0, t0 + i * 0.16); v.gain.linearRampToValueAtTime(g, t0 + i * 0.16 + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.16 + 2.2);
      o.connect(v).connect(AC.destination); o.start(t0 + i * 0.16); o.stop(t0 + i * 0.16 + 2.3); } });
  } catch (_) { /* no sound here */ }
}

const PANEL_CSS = `
  #lvlp { position: fixed; left: 50%; transform: translateX(-50%); top: calc(max(12px, env(safe-area-inset-top)) + 78px); width: min(420px, calc(100% - 20px)); border-radius: 16px; padding: 10px 12px; z-index: 7; font-size: 13px; }
  #lvlp .r1 { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
  #lvlp .r1 b { font: 600 19px/1 var(--serif); color: #f6dfbc; margin-right: 2px; }
  #lvlp .cnt { color: var(--muted); font-size: 12px; } #lvlp .cnt.full { color: #f6dfbc; }
  #lvlp .gives { margin-top: 6px; color: #e8d2a8; min-height: 17px; }
  #lvlp .prob { margin-top: 4px; color: #ffb4b4; font-size: 12px; min-height: 0; }
  #lvlp .acts { display: flex; gap: 6px; margin-top: 8px; justify-content: flex-end; }
  #lvlp .acts .go { background: rgba(226, 184, 110, 0.32); color: #fff4e0; font-weight: 600; }
  #lvlp .acts .go:disabled { opacity: 0.4; }
  #root.ritual #lvlp, #root.ritual #tray, #root.ritual #sel, #root.ritual #carry, #root.ritual #top { display: none !important; }
  #grew { position: fixed; left: 50%; bottom: max(16px, env(safe-area-inset-bottom)); transform: translateX(-50%); width: min(440px, calc(100% - 20px)); border-radius: 18px; padding: 14px 16px 12px; z-index: 9; text-align: center; }
  #grew h2 { margin: 0; font: 600 28px/1.05 var(--serif); color: #f6dfbc; }
  #grew .sub { color: var(--muted); font-size: 12.5px; margin: 3px 0 10px; }
  #grew table { width: 100%; border-collapse: collapse; font-size: 13.5px; font-variant-numeric: tabular-nums; }
  #grew th { color: var(--muted); font-weight: 500; font-size: 11.5px; text-align: right; padding: 0 4px 3px; }
  #grew th:first-child, #grew td:first-child { text-align: left; }
  #grew td { padding: 4px 4px; border-top: 1px solid rgba(226, 184, 110, 0.14); text-align: right; }
  #grew td .up { color: #ffe0a0; font-weight: 600; }
  #grew .done { margin-top: 10px; padding: 8px 22px; border-radius: 99px; background: rgba(226, 184, 110, 0.3); color: #fff4e0; font-weight: 600; }
  .th span small { display: block; color: #e8d2a8; font-size: 10.5px; margin-top: 1px; }
`;

// R: the rules module; getState(): the rules state; workshop: the Altar Workshop (createWorkshop()).
// host: { inFight(), say(text), onLine(), onBuilt({ where, items, level, gives, before, after }), onCancel() }
export function createLevelUp(R, getState, workshop, host = {}) {
  let lineFor = 0, held = false, busy = false;
  const st = () => getState();
  const api = {
    get busy() { return busy; },
    ready: () => R.levelReady(st()),
    next: () => R.nextLevel(st()),
    // call often (every frame is fine): rings the chime and says the line once per level, never mid-fight
    tick() {
      const s = st(); if (!R.levelReady(s)) { held = false; return; }
      const L = s.level + 1; if (lineFor >= L) return;
      if (host.inFight && host.inFight()) { held = true; return; }
      lineFor = L; held = false; chime(); if (host.say) host.say(LINE); if (host.onLine) host.onLine(L);
    },
    get held() { return held; }, get lineFor() { return lineFor; }, set lineFor(v) { lineFor = v; },
    // which pieces this level's altar may hold (rules kinds -> the workshop pieces that show them)
    allowed(region) {
      const n = R.nextLevel(st()), kinds = Object.keys(R.D.pieces).filter(k => !R.D.pieces[k].fine || n.altar.fine);
      return { level: n.level, altar: n.altar, kinds, pieces: kinds.map(k => lookFor(k, region) || (KIND_PIECE[k] && KIND_PIECE[k].id)).filter(Boolean) };
    },
    // open the workshop's focused view at an altar. where: { id, kind: 'lesser' | 'great' | 'greatest', region }
    open(where) {
      if (busy || !R.levelReady(st())) return false;
      busy = true;
      const A = this.allowed(where.region), lit = { value: 0.5 };
      const model = where.kind === 'lesser' ? lesserAltar({ region: where.region, lit, raised: 1 }) : where.kind === 'greatest' ? greatestAltar({ lit }) : greatAltar({ region: where.region, lit });
      const lesser = where.kind === 'lesser', top = model.top;
      // set on the altar only: its top (and, at a great altar, the star floor), or on pieces already there
      const allow = hit => hit.uid != null || (hit.base && (lesser ? hit.point.y > top.y - 0.05 : (hit.point.y > model.floor.y - 0.05 && Math.hypot(hit.point.x, hit.point.z) < model.floor.r)));
      let panel = null, items = [];
      const update = list => {
        items = list || items; if (!panel) return;
        const pieces = items.map(it => ({ kind: PIECE_KIND[it.id] })).filter(p => p.kind), c = R.checkAltar(st(), pieces);
        const nC = pieces.filter(p => R.D.pieces[p.kind] && R.D.pieces[p.kind].group === 'candles').length;
        panel.querySelector('.np').textContent = `${pieces.length} of ${A.altar.pieces} pieces`; panel.querySelector('.np').classList.toggle('full', pieces.length >= A.altar.pieces);
        panel.querySelector('.nc').textContent = `${nC} of ${A.altar.candles} candle${A.altar.candles > 1 ? 's' : ''}`;
        panel.querySelector('.gives').textContent = pieces.length ? givesText(c.gives) : 'Set pieces on the altar. What they are decides what grows.';
        panel.querySelector('.prob').textContent = c.ok ? '' : c.problems.filter(p => !/XP/.test(p)).join(' ');
        panel.querySelector('.go').disabled = !c.ok || !pieces.length;
      };
      const mode = {
        title: 'Raise an altar', base: { grp: model.grp, surfaces: model.surfaces }, reach: lesser ? 0.95 : model.floor.r, allow,
        pieces: A.pieces, opts: id => { const kp = KIND_PIECE[PIECE_KIND[id]]; return kp && kp.id === id ? kp.opts : undefined; }, items: [],
        label: def => { const k = PIECE_KIND[def.id], g = k && R.D.pieces[k]; return `${g ? g.name : def.name}<small>${g ? givesText(g.gives) : ''}</small>`; },
        hint: `Tap a piece, then tap the altar to set it there. This altar holds ${A.altar.pieces}.`,
        // a tall phone screen sees less from side to side, so it stands further back
        camera: (() => { const k = innerWidth < innerHeight ? 1.6 : 1; return lesser ? { pos: [0.9 * k, 0.72 + 0.83 * k, 1.75 * k], target: [0, top.y - 0.02 * k, -0.05] } : { pos: [1.25 * k, top.y + 1.25 * k, 2.7 * k], target: [0, top.y - 0.1, 0] }; })(),
        onChange: update,
        tick: (dt, t) => { lit.value += (litTo - lit.value) * Math.min(1, dt * 2.5); model.update(dt, t); },
        onOpen: ws => {
          const sh = ws.shadow;
          if (!sh.querySelector('#lvlcss')) { const s = document.createElement('style'); s.id = 'lvlcss'; s.textContent = PANEL_CSS; sh.appendChild(s); }
          panel = document.createElement('div'); panel.id = 'lvlp'; panel.className = 'glass';
          panel.innerHTML = `<div class="r1"><b>Level ${A.level}</b><span class="cnt np"></span><span class="cnt nc"></span></div><div class="gives"></div><div class="prob"></div>
            <div class="acts"><button class="pill no">Not now</button><button class="pill go">Raise the altar</button></div>`;
          sh.querySelector('#root').appendChild(panel);
          panel.querySelector('.no').onclick = () => { cancelled = true; ws.close(); };
          panel.querySelector('.go').onclick = () => raise(ws);
          update([]);
          ws.setLit(false);
        },
        onClose: () => { if (panel) panel.remove(); const g = workshop.shadow.querySelector('#grew'); if (g) g.remove(); workshop.ui.classList.remove('ritual'); busy = false; if (cancelled && host.onCancel) host.onCancel(); },
      };
      let cancelled = false, litTo = 0.5;
      const raise = async ws => {
        const s = st(), placed = items.map(it => ({ kind: PIECE_KIND[it.id], id: it.id, opts: it.opts, seed: it.seed, p: it.p, n: it.n, turn: it.turn, lean: it.lean || 0, lift: it.lift || 0, size: it.size })).filter(p => p.kind);
        const before = { io: R.stats(s, 'io'), kore: R.stats(s, 'kore') };
        const res = R.buildAltar(s, placed, { at: where.id, kind: where.kind, region: where.region });
        if (!res.ok) { panel.querySelector('.prob').textContent = res.problems.join(' '); return; }
        // the ritual: the tray goes, the candles kindle, the view turns slowly round the new altar
        ws.ui.classList.add('ritual'); ws.setLit(true); litTo = 0.85; ws.controls.autoRotate = true; ws.controls.autoRotateSpeed = 0.9; chime();
        await new Promise(r => setTimeout(r, 1700));
        const after = res.stats, keys = Object.keys(res.gives || {}).filter(k => res.gives[k]);
        const row = k => `<tr><td>${WORDS[k] || k}</td>${['io', 'kore'].map(w => `<td>${before[w][k]}${PCT.has(k) ? '%' : ''} → <span class="up">${after[w][k]}${PCT.has(k) ? '%' : ''}</span></td>`).join('')}</tr>`;
        const card = document.createElement('div'); card.id = 'grew'; card.className = 'glass';
        card.innerHTML = `<h2>Level ${res.level}</h2><div class="sub">The altar is raised. Both witches grow.</div>
          <table><tr><th></th><th>Io</th><th>Kore</th></tr>${keys.map(row).join('')}</table><button class="done">Done</button>`;
        ws.shadow.querySelector('#root').appendChild(card);
        const done = () => { ws.controls.autoRotate = false; cancelled = false; ws.close(); if (host.onBuilt) host.onBuilt({ where, items: placed, level: res.level, gives: res.gives, before, after }); };
        card.querySelector('.done').onclick = done;
        api.lastCard = card;
      };
      workshop.open(null, { key: 'lvl:' + where.kind + ':' + (where.region || ''), groundAt: () => 0 }, mode);
      return true;
    },
  };
  return api;
}
