// The Blade control: the C key on a laptop, one Blade button on a phone (tap: quick strikes, hold: heavy swing).
// bindBladeInput({ press, release }) wires both; the phone button is added to the game's touch pad (.pad) if it
// isn't in the page already, with its own small style, placed to the left of the Spell button on the bottom row.
export const BLADE_CSS = `#bBlade{right:176px;bottom:0;width:68px;height:68px;font-size:13px;border-color:#d8dcf0;color:#eef0ff;
  background:radial-gradient(circle at 50% 38%,rgba(190,200,255,.18),rgba(30,10,44,.55) 62%)}
#bBlade::before{content:"";position:absolute;inset:9px 15px 22px 15px;border-radius:50%;box-shadow:inset -5px 3px 0 0 rgba(230,234,255,.85);transform:rotate(-28deg);pointer-events:none}
#bBlade span{position:absolute;bottom:9px;left:0;right:0;text-align:center;pointer-events:none}
#bBlade.press{background:rgba(220,226,255,.4)}
[data-who=kore] #bBlade,#touch[data-who=kore] #bBlade{border-color:#e0a8ff;color:#f6e6ff}`;
export function bindBladeInput({ press, release, key = 'KeyC', touch = true }) {
  addEventListener('keydown', e => { if (e.code === key && !e.repeat) press(); });
  addEventListener('keyup', e => { if (e.code === key) release(); });
  if (!touch) return null;
  if (!document.getElementById('blade-css')) { const st = document.createElement('style'); st.id = 'blade-css'; st.textContent = BLADE_CSS; document.head.appendChild(st); }
  let b = document.getElementById('bBlade');
  if (!b) { const pad = document.querySelector('#touch .pad'); if (!pad) return null; b = document.createElement('button'); b.id = 'bBlade'; b.setAttribute('aria-label', 'Blade: tap to strike, hold for a heavy swing'); pad.appendChild(b); }
  if (!b.querySelector('span')) { const s = document.createElement('span'); s.textContent = 'Blade'; b.appendChild(s); }
  b.addEventListener('touchstart', e => { e.preventDefault(); b.classList.add('press'); press(); }, { passive: false });
  const up = e => { e.preventDefault(); b.classList.remove('press'); release(); };
  b.addEventListener('touchend', up, { passive: false }); b.addEventListener('touchcancel', up, { passive: false });
  b.addEventListener('mousedown', e => { e.preventDefault(); press(); }); b.addEventListener('mouseup', () => release()); b.addEventListener('mouseleave', () => release());
  return b;
}
