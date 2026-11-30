// Rites: six of the altars each hold a small puzzle. Solving it kindles the altar and teaches a rite (a spell for
// getting about the valley). This file holds the puzzles, their panel, a little bell synth and the saved progress.
import { paintingsTexture, TILE } from './paintings.js';

export const SPELLS = {
  lantern: { name: 'Lantern Sight', short: 'Sight', text: 'A trail of light leads toward somewhere you have not yet been.' },
  windcall: { name: 'Windcall', short: 'Wind', text: 'A column of wind rises where you stand. Ride it up, then glide.' },
  moonstep: { name: 'Moonstep', short: 'Moonstep', text: 'For a while, water bears you like stone.' },
  threadbridge: { name: 'Threadbridge', short: 'Bridge', text: 'A silver bridge spins out ahead of you and holds for a little while.' },
  starfold: { name: 'Starfold', short: 'Fold', text: 'Fold a few steps of space and appear ahead. Twice in the air.' },
  vinecall: { name: 'Vinecall', short: 'Vine', text: 'A vine bursts up beneath you and throws you skyward. Once in the air.' },
  // the travelling rites: taught by a chapter's great altar rite, then cast in every place (fieldspells.js)
  reedbreath: { name: 'Reedbreath', short: 'Breath', text: 'For a while you breathe under water: sink to the bottom and walk the lake bed; jump to rise.' },
  featherfoot: { name: 'Featherfoot', short: 'Feather', text: 'For a while mud, mire, snow crust and soft sand bear you: you walk on them and never sink.' },
};
// Rites taught in the chapters that go with the witches everywhere once learned: Reedbreath (Mirrormere's standing
// stones), Featherfoot (Bogmire's rush-lights). A chapter keeps what it taught in its own save (`eleven-altars.chapters`,
// its `learned`); loadProgress() gathers them into the witches' learned rites on every page, so the home valley and
// every chapter can cast them.
export const TRAVELLING = ['reedbreath', 'featherfoot'];
export function travellingLearned() {
  let all = {}; try { all = JSON.parse(localStorage.getItem('eleven-altars.chapters')) || {}; } catch (_) { }
  const out = new Set(); for (const c of Object.values(all)) for (const sp of (c && c.learned) || []) if (TRAVELLING.includes(sp)) out.add(sp);
  return TRAVELLING.filter(sp => out.has(sp));
}
export const RITES = {
  votive: { spell: 'lantern', title: 'The Rite of Borrowed Flame', intro: 'Light the oath-lamps in the order the triptych shows.' },
  bell: { spell: 'windcall', title: 'The Rite of the Briar Bell', intro: 'Listen to the bells, then ring their song back.' },
  basin: { spell: 'moonstep', title: 'The Rite of Glasswater', intro: 'Pour exactly four measures into the basin. The ewer holds five, the cup holds three.' },
  loom: { spell: 'threadbridge', title: "The Weaver's Rite", intro: 'Untangle the silks into the order of the tapestry. Swap two neighbours at a time.' },
  orrery: { spell: 'starfold', title: 'The Rite of the Star Orrery', intro: 'Turn the rings until every planet points to the top. The rings are linked.' },
  graft: { spell: 'vinecall', title: 'The Alderroot Rite', intro: 'Turn the grafts until every root points up. Each graft turns its neighbours too.' },
};
const SAVE = 'eleven-altars.progress';
export function loadProgress() {
  let p = {}; try { p = JSON.parse(localStorage.getItem(SAVE)) || {}; } catch (_) { }
  const tr = travellingLearned(); if (tr.length) p.learned = [...new Set([...(p.learned || []), ...tr])];   // with the travelling rites
  return p;
}
export function saveProgress(p) { try { localStorage.setItem(SAVE, JSON.stringify(p)); } catch (_) { } }

// ---------------------------------------------------------------- sound: soft synthesised bells and chimes
let AC = null;
export function chime(freq, dur = 1.6, gain = 0.09, type = 'sine') {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const t = AC.currentTime, out = AC.createGain(); out.gain.value = gain; out.connect(AC.destination);
    for (const [m, g] of [[1, 1], [2.76, 0.35], [5.4, 0.12], [0.5, 0.2]]) { const o = AC.createOscillator(), v = AC.createGain(); o.type = type; o.frequency.value = freq * m;
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + dur / (m > 1 ? m * 0.6 : 1)); o.connect(v).connect(out); o.start(t); o.stop(t + dur + 0.1); }
  } catch (_) { /* no sound here */ }
}
const NOTE = { low: 196.0, mid: 293.66, high: 440.0 };

// ---------------------------------------------------------------- the panel
const CSS = `
#rite{position:fixed;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(560px,94vw);z-index:14;background:rgba(22,10,34,.9);border:1px solid rgba(240,201,122,.45);border-radius:18px;padding:16px 18px 14px;text-align:center;color:#f4e6d6;box-shadow:0 12px 40px rgba(0,0,0,.5);backdrop-filter:blur(8px)}
#rite h2{margin:0 0 4px;font:700 24px var(--title, Georgia, serif);color:#f0c97a}
#rite .intro{margin:0 0 12px;font-size:14px;color:#c9bad8}
#rite .board{display:flex;justify-content:center;align-items:flex-end;gap:12px;flex-wrap:wrap;min-height:96px}
#rite .status{min-height:20px;margin:10px 0 6px;font-size:14px;color:#e8d6ff}
#rite .row{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}
#rite button{font:600 13px inherit;color:#f4e6d6;background:rgba(42,18,54,.85);border:1px solid rgba(240,201,122,.4);border-radius:12px;padding:9px 14px;cursor:pointer}
#rite button:active{transform:scale(.97)}
#rite button.on{background:rgba(240,201,122,.35);box-shadow:0 0 18px rgba(255,210,140,.6)}
#rite .leave{background:none;border-color:rgba(240,201,122,.25);color:#c9bad8}
#rite .emb{width:64px;height:64px;border-radius:50%;display:block}
#rite .lamp{display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 10px}
#rite .lamp i{width:14px;height:20px;border-radius:50% 50% 45% 45%;background:#3a2a40;display:block;transition:.25s}
#rite .lamp.on i{background:radial-gradient(circle at 50% 70%,#fff6d8,#ffb84a 60%,#ff7a2a);box-shadow:0 0 16px #ffb84a}
#rite .hintrow{display:flex;gap:10px;justify-content:center;align-items:center;margin-bottom:10px;font-size:12px;color:#a898b8}
#rite .hintrow img{width:34px;height:34px;border-radius:50%;opacity:.85}
#rite .gauge{width:58px;height:110px;border:1px solid rgba(240,201,122,.45);border-radius:8px 8px 14px 14px;position:relative;overflow:hidden;background:rgba(10,6,18,.6)}
#rite .gauge b{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#8ad8ff,#3a7aa8);transition:height .35s}
#rite .gauge s{position:absolute;left:0;width:10px;height:1px;background:rgba(255,255,255,.5)}
#rite .glabel{font-size:12px;color:#c9bad8;margin-top:4px}
#rite .silk{width:22px;height:96px;border-radius:11px;display:block}
#rite .swap{padding:6px 9px;font-size:14px}
#rite svg{display:block}
`;
let panel = null;
function ensurePanel() {
  if (panel) return panel;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('section'); el.id = 'rite'; el.className = 'gone';
  el.innerHTML = '<h2></h2><p class="intro"></p><div class="board"></div><p class="status"></p><div class="row act"></div><div class="row" style="margin-top:8px"><button class="leave">Leave the rite</button></div>';
  document.body.appendChild(el); panel = el; return el;
}
// a roundel from the painting atlas, as an image
const embCache = {};
function emblem(name) {
  if (embCache[name]) return embCache[name];
  const src = paintingsTexture().image, t = TILE[name], c = document.createElement('canvas'); c.width = c.height = 128;
  c.getContext('2d').drawImage(src, (t % 4) * 512, Math.floor(t / 4) * 512, 512, 512, 0, 0, 128, 128); return (embCache[name] = c.toDataURL());
}
const shuffle = (a, R = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------------------------------------------------------------- the puzzles. Each draws into the board and calls done() when solved.
const PUZZLES = {
  votive(P, done) { // light the lamps in the triptych's order
    const order = shuffle(['moth', 'flame', 'tree']), lampsAt = shuffle(['moth', 'flame', 'tree']); let step = 0;
    P.board.innerHTML = ''; const hint = document.createElement('div'); hint.className = 'hintrow'; hint.innerHTML = 'The triptych shows: ' + order.map(n => `<img src="${emblem(n)}" alt="${n}">`).join(' → ');
    P.board.before(hint); P.cleanup.push(() => hint.remove());
    const btns = lampsAt.map(n => { const b = document.createElement('button'); b.className = 'lamp'; b.innerHTML = `<i></i><img class="emb" src="${emblem(n)}" alt="${n}">`;
      b.onclick = () => { if (b.classList.contains('on')) return; if (n === order[step]) { b.classList.add('on'); chime(330 + step * 110, 1.2, 0.06); step++; if (step === 3) done(); else P.say(['One lamp burns.', 'Two lamps burn.'][step - 1]); }
        else { step = 0; btns.forEach(x => x.classList.remove('on')); chime(150, 0.6, 0.05, 'triangle'); P.say('The lamps gutter out. Begin again.'); } };
      P.board.appendChild(b); return b; });
  },
  bell(P, done) { // echo a song of three bells
    const names = ['low', 'mid', 'high'], songs = [Array.from({ length: 4 }, () => names[Math.floor(Math.random() * 3)]), Array.from({ length: 5 }, () => names[Math.floor(Math.random() * 3)])];
    let round = 0, i = 0, busy = false; P.board.innerHTML = '';
    const btn = {}; for (const n of names) { const b = document.createElement('button'); b.className = 'lamp'; b.innerHTML = `<svg width="54" height="58" viewBox="0 0 54 58"><path d="M14 44 C14 22 18 10 27 10 C36 10 40 22 40 44 L46 50 L8 50 Z" fill="#c8904a" stroke="#f0c97a"/><circle cx="27" cy="54" r="4" fill="#5a3418"/></svg><span>${n === 'mid' ? 'middle' : n}</span>`;
      b.onclick = () => { if (busy) return; ring(n); if (n === songs[round][i]) { i++; if (i === songs[round].length) { round++; i = 0; if (round === songs.length) return done(); P.say('Yes. Now a longer song.'); setTimeout(play, 900); } }
        else { i = 0; P.say('The bells fall silent. Listen again.'); setTimeout(play, 900); } };
      btn[n] = b; P.board.appendChild(b); }
    const ring = n => { chime(NOTE[n], 1.8, 0.1); btn[n].classList.add('on'); setTimeout(() => btn[n].classList.remove('on'), 380); P.onBell && P.onBell(n); };
    const play = () => { busy = true; P.say('Listen…'); songs[round].forEach((n, k) => setTimeout(() => { ring(n); if (k === songs[round].length - 1) setTimeout(() => { busy = false; P.say('Your turn.'); }, 600); }, 700 * k + 400)); };
    P.act('Listen again', () => { if (!busy) { i = 0; play(); } }); setTimeout(play, 500);
  },
  basin(P, done) { // measure four with a five-ewer and a three-cup
    const s = { ewer: 0, cup: 0 }, cap = { ewer: 5, cup: 3 }; P.board.innerHTML = '';
    const g = {}; for (const [k, label] of [['ewer', 'Ewer (5)'], ['cup', 'Cup (3)'], ['basin', 'Basin']]) { const w = document.createElement('div'); const max = k === 'basin' ? 5 : cap[k];
      w.innerHTML = `<div class="gauge">${Array.from({ length: max }, (_, j) => `<s style="bottom:${(j + 1) / max * 100}%"></s>`).join('')}${k === 'basin' ? '<s style="bottom:80%;width:100%;background:#f0c97a;opacity:.8"></s>' : ''}<b style="height:0"></b></div><div class="glabel">${label}</div>`; g[k] = w.querySelector('b'); P.board.appendChild(w); }
    const show = () => { g.ewer.style.height = s.ewer / 5 * 100 + '%'; g.cup.style.height = s.cup / 3 * 100 + '%'; };
    const pour = (a, b) => { const n = Math.min(s[a], cap[b] - s[b]); s[a] -= n; s[b] += n; };
    P.act('Fill the ewer', () => { s.ewer = 5; show(); chime(520, 0.5, 0.03); }); P.act('Fill the cup', () => { s.cup = 3; show(); chime(620, 0.5, 0.03); });
    P.act('Ewer → cup', () => { pour('ewer', 'cup'); show(); }); P.act('Cup → ewer', () => { pour('cup', 'ewer'); show(); });
    P.act('Empty the cup', () => { s.cup = 0; show(); }); P.act('Empty the ewer', () => { s.ewer = 0; show(); });
    P.act('Ewer → basin', () => { if (!s.ewer) return P.say('The ewer is empty.'); g.basin.style.height = s.ewer / 5 * 100 + '%'; if (s.ewer === 4) { s.ewer = 0; show(); done(); } else { P.say(`${s.ewer} measure${s.ewer > 1 ? 's' : ''}. The basin drinks it and waits.`); s.ewer = 0; show(); setTimeout(() => { g.basin.style.height = '0'; }, 900); } });
  },
  loom(P, done) { // sort four silks by swapping neighbours
    const want = ['#94b26e', '#ecc06a', '#6cb8c4', '#d48cc4']; let cur; do { cur = shuffle(want); } while (cur.every((c, k) => c === want[k]));
    const hint = document.createElement('div'); hint.className = 'hintrow'; hint.innerHTML = 'The tapestry: ' + want.map(c => `<i style="display:inline-block;width:26px;height:10px;border-radius:5px;background:${c}"></i>`).join(' ');
    P.board.before(hint); P.cleanup.push(() => hint.remove());
    const draw = () => { P.board.innerHTML = ''; cur.forEach((c, k) => { const s = document.createElement('i'); s.className = 'silk'; s.style.background = `linear-gradient(${c}, ${c}cc)`; P.board.appendChild(s);
      if (k < 3) { const b = document.createElement('button'); b.className = 'swap'; b.textContent = '⇄'; b.onclick = () => { [cur[k], cur[k + 1]] = [cur[k + 1], cur[k]]; chime(400 + k * 80, 0.5, 0.03); draw(); if (cur.every((c2, j) => c2 === want[j])) done(); }; P.board.appendChild(b); } }); };
    draw();
  },
  orrery(P, done) { // three linked rings: turning one also turns the next
    let st; do { st = [0, 1, 2].map(() => Math.floor(Math.random() * 8)); } while (st.every(v => v === 0));
    const draw = () => { P.board.innerHTML = ''; st.forEach((v, k) => { const w = document.createElement('div'), a = v / 8 * Math.PI * 2 - Math.PI / 2, x = 40 + Math.cos(a) * 28, y = 40 + Math.sin(a) * 28;
      w.innerHTML = `<svg width="80" height="80" viewBox="0 0 80 80"><circle cx="40" cy="40" r="28" fill="none" stroke="#f0c97a" stroke-width="2"/><line x1="40" y1="4" x2="40" y2="16" stroke="#e8e0ff" stroke-width="2"/><circle cx="40" cy="40" r="7" fill="#5a4aa8"/><circle cx="${x}" cy="${y}" r="7" fill="${['#7ac0c8', '#e8a0c0', '#f0c97a'][k]}"/></svg>`;
      const b = document.createElement('button'); b.textContent = 'Turn'; b.onclick = () => { st[k] = (st[k] + 1) % 8; if (k < 2) st[k + 1] = (st[k + 1] + 1) % 8; chime(480 + k * 60, 0.4, 0.03); draw(); if (st.every(v2 => v2 === 0)) done(); };
      w.appendChild(b); P.board.appendChild(w); }); };
    draw();
  },
  graft(P, done) { // three grafts: turning one turns its neighbours
    let st; do { st = [0, 1, 2].map(() => Math.floor(Math.random() * 4)); } while (st.every(v => v === 0));
    const draw = () => { P.board.innerHTML = ''; st.forEach((v, k) => { const w = document.createElement('div');
      w.innerHTML = `<svg width="80" height="80" viewBox="0 0 80 80"><circle cx="40" cy="40" r="30" fill="#6a4a2a" stroke="#b08a5a" stroke-width="3"/><g transform="rotate(${v * 90} 40 40)"><path d="M40 62 C30 50 50 36 40 18" stroke="#a8f070" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="40" cy="16" r="5" fill="#d8ffb0"/></g></svg>`;
      const b = document.createElement('button'); b.textContent = 'Turn'; b.onclick = () => { for (const j of [k - 1, k, k + 1]) if (j >= 0 && j < 3) st[j] = (st[j] + 1) % 4; chime(300 + k * 70, 0.5, 0.03); draw(); if (st.every(v2 => v2 === 0)) done(); };
      w.appendChild(b); P.board.appendChild(w); }); };
    draw();
  },
};

// open a rite's puzzle. onSolve() runs once when it is solved; onLeave() when the panel closes either way.
export function openRite(kind, { onSolve, onLeave, onBell }) {
  const el = ensurePanel(), def = RITES[kind]; el.classList.remove('gone');
  el.querySelector('h2').textContent = def.title; el.querySelector('.intro').textContent = def.intro;
  const P = { board: el.querySelector('.board'), cleanup: [], onBell, say: t => { el.querySelector('.status').textContent = t; },
    act: (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; el.querySelector('.act').appendChild(b); } };
  el.querySelector('.act').innerHTML = ''; P.say('');
  let finished = false;
  const close = () => { el.classList.add('gone'); for (const f of P.cleanup) f(); P.cleanup = []; el.querySelector('.act').innerHTML = ''; onLeave && onLeave(finished); };
  el.querySelector('.leave').onclick = close;
  PUZZLES[kind](P, () => { if (finished) return; finished = true; const sp = SPELLS[def.spell]; P.say(`The altar kindles. You have learned ${sp.name}.`); [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => setTimeout(() => chime(f, 2.2, 0.06), k * 140)); onSolve && onSolve(def.spell); setTimeout(close, 2200); });
  return close;
}
export function riteOpen() { return panel && !panel.classList.contains('gone'); }
