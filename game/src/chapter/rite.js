// A chapter's rite: a puzzle in the same small panel as the valley's six (game/src/rites.js), solved at the place's own
// rite prop. The place hands in its puzzle; this is the panel, the chimes and the ending.
//   openPanel({ title, intro, spellName }, puzzle(P, done), { onSolve, onLeave }) -> close()
// P: { board, say(text), act(label, fn), cleanup: [] }
import { chime } from '../rites.js';

const CSS = `
#chRite{position:fixed;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(560px,94vw);z-index:14;background:rgba(22,10,34,.92);border:1px solid rgba(240,201,122,.45);border-radius:18px;padding:16px 18px 14px;text-align:center;color:#f4e6d6;box-shadow:0 12px 40px rgba(0,0,0,.5)}
#chRite h2{margin:0 0 4px;font:700 24px var(--title, Georgia, serif);color:#f0c97a}
#chRite .intro{margin:0 0 12px;font-size:14px;color:#c9bad8}
#chRite .board{display:flex;justify-content:center;align-items:flex-end;gap:12px;flex-wrap:wrap;min-height:96px}
#chRite .status{min-height:20px;margin:10px 0 6px;font-size:14px;color:#e8d6ff}
#chRite .row{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}
#chRite button{font:600 14px inherit;color:#f4e6d6;background:rgba(42,18,54,.85);border:1px solid rgba(240,201,122,.4);border-radius:12px;padding:9px 14px;cursor:pointer;min-height:44px}
#chRite button:active{transform:scale(.97)}
#chRite .leave{background:none;border-color:rgba(240,201,122,.25);color:#c9bad8}
#chRite svg{display:block}
`;
let panel = null;
function ensure() {
  if (panel) return panel;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('section'); el.id = 'chRite'; el.className = 'gone';
  el.innerHTML = '<h2></h2><p class="intro"></p><div class="board"></div><p class="status"></p><div class="row act"></div><div class="row" style="margin-top:8px"><button class="leave">Leave the rite</button></div>';
  document.body.appendChild(el); panel = el; return el;
}
export function riteIsOpen() { return panel && !panel.classList.contains('gone'); }
export function openPanel(def, puzzle, { onSolve, onLeave }) {
  const el = ensure(); el.classList.remove('gone');
  el.querySelector('h2').textContent = def.title; el.querySelector('.intro').textContent = def.intro;
  const P = { board: el.querySelector('.board'), cleanup: [], say: t => { el.querySelector('.status').textContent = t; },
    act: (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; el.querySelector('.act').appendChild(b); return b; } };
  el.querySelector('.act').innerHTML = ''; P.board.innerHTML = ''; P.say('');
  let finished = false;
  const close = () => { if (el.classList.contains('gone')) return; el.classList.add('gone'); for (const f of P.cleanup) f(); P.cleanup = []; el.querySelector('.act').innerHTML = ''; onLeave && onLeave(finished); };
  el.querySelector('.leave').onclick = close;
  puzzle(P, () => {
    if (finished) return; finished = true; P.say(`The rite is answered. You have learned ${def.spellName}.`);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => setTimeout(() => chime(f, 2.2, 0.06), k * 140));
    onSolve && onSolve(); setTimeout(close, 2600);
  });
  return close;
}
export { chime };
