// Rootway, taught by the Rite of the Rings: step into an old tree's roots and come up out of another linked tree, quick
// travel inside the Heartwood. The Rootway trees are found from the land (sites.js S.trees: by the landing's green
// lake, the oldest oak by the chapel, the town gate, inside the belfry's ring of trees, the hollow giant, the lakeside
// houses); their roots glow once Rootway is learned, and they show on the map. Cast at the foot of one (T, or the rite
// button with Rootway chosen) and pick where to come up.
// It lives in this chapter (the chapter's save, eleven-altars.chapters) like Mirrormere's Reedbreath; the report says how
// it joins the shared rites (rites.js, fieldspells.js) when chapter spells should travel.
import * as THREE from 'three';
import { COL } from '../../magic.js';
import { chime } from '../rite.js';

export const ROOTWAY = { name: 'Rootway', short: 'Roots', text: 'Step into an old tree\'s roots and come up out of another linked tree. The Rootway trees glow, and they are on your map.' };
const CSS = `
#chRoot{position:fixed;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(440px,94vw);z-index:14;background:rgba(14,26,18,.93);border:1px solid rgba(160,255,190,.45);border-radius:18px;padding:14px 16px 12px;text-align:center;color:#eaf6ee;box-shadow:0 12px 40px rgba(0,0,0,.5)}
#chRoot h2{margin:0 0 4px;font:700 22px var(--title, Georgia, serif);color:#bff5cf}
#chRoot p{margin:0 0 10px;font-size:14px;color:#bcd6c4}
#chRoot .row{display:flex;flex-direction:column;gap:7px}
#chRoot button{font:600 15px inherit;color:#eaf6ee;background:rgba(30,60,40,.9);border:1px solid rgba(160,255,190,.4);border-radius:12px;padding:10px 14px;cursor:pointer;min-height:46px}
#chRoot button.leave{background:none;border-color:rgba(160,255,190,.25);color:#bcd6c4;margin-top:4px}
#rootFade{position:fixed;inset:0;pointer-events:none;z-index:11;opacity:0;transition:opacity .55s;background:radial-gradient(90% 70% at 50% 55%,rgba(30,70,40,.8),rgba(4,12,6,.97))}
`;
export class Rootway {
  // o: { trees (S.trees), world, parts, witches(), player(), setCam(yaw), lines, onTravel(from, to) }
  constructor(o) { Object.assign(this, o); this.cd = 0; this.el = null; this.busy = false; }
  near(p, pad = 4) { let best = null, bd = 1e9; for (const t of this.trees) { const d = Math.hypot(p.x - t.x, p.z - t.z) - t.r; if (d < pad && d < bd) { bd = d; best = t; } } return best; }
  ready() { return this.cd <= 0 && !this.busy; }
  cast(w) {
    if (this.busy) return 'The roots are already carrying you.';
    if (this.cd > 0) return `The roots are still settling (${Math.ceil(this.cd)} s).`;
    const from = this.near(w.pos);
    if (!from) return 'Rootway needs an old tree\'s roots: stand at the foot of a Rootway tree. They glow, and they are on your map.';
    this.choose(from);
    return null;
  }
  choose(from) {
    if (!document.getElementById('chRootCss')) { const s = document.createElement('style'); s.id = 'chRootCss'; s.textContent = CSS; document.head.appendChild(s); }
    this.close(); const el = this.el = document.createElement('section'); el.id = 'chRoot';
    el.innerHTML = `<h2>Rootway</h2><p>The roots of ${from.name} reach under the forest to:</p><div class="row"></div>`;
    const row = el.querySelector('.row');
    for (const t of this.trees) { if (t === from) continue; const b = document.createElement('button'); b.textContent = t.name[0].toUpperCase() + t.name.slice(1); b.onclick = () => { this.close(); this.travel(from, t); }; row.appendChild(b); }
    const x = document.createElement('button'); x.className = 'leave'; x.textContent = 'Stay here'; x.onclick = () => this.close(); row.appendChild(x);
    document.body.appendChild(el); this.openAt = { x: from.x, z: from.z, r: from.r + 9 };
    chime(196, 1.4, 0.05); chime(294, 1.6, 0.04);
  }
  close() { if (this.el) { this.el.remove(); this.el = null; } this.openAt = null; }
  travel(from, to) {
    this.busy = true; let fade = document.getElementById('rootFade'); if (!fade) { fade = document.createElement('div'); fade.id = 'rootFade'; document.body.appendChild(fade); }
    const P = this.parts;
    for (const w of this.witches()) { P.burst(w.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), [0.55, 1.0, 0.65], 50, 4, 0.4, 0.9); w.sinkT = 0.7; }
    chime(131, 2.2, 0.07, 'triangle'); chime(196, 2.0, 0.05); fade.style.opacity = 1;
    setTimeout(() => {
      const W = this.world, out = Math.atan2(to.exit.x - to.x, to.exit.z - to.z);
      this.witches().forEach((w, k) => { const s = k ? 1.6 : 0, x = to.exit.x + Math.cos(out) * s, z = to.exit.z - Math.sin(out) * s;
        w.pos.set(x, W.h(x, z), z); w.vy = 0; w.ground = true; w.soar = false; w.flyV = null; w.knock = null; w.ringLast = null; w.yaw = out; });
      if (this.setCam) this.setCam(out);
      if (this.onTravel) this.onTravel(from, to);
      setTimeout(() => { fade.style.opacity = 0; for (const w of this.witches()) P.burst(w.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), [0.55, 1.0, 0.65], 60, 5, 0.45, 1.0); chime(262, 1.8, 0.06); chime(392, 2.0, 0.04);
        this.busy = false; this.cd = 6; this.lines.say(`Up out of the roots at ${to.name}.`, 2600); }, 650);
    }, 700);
  }
  update(dt, p) {
    this.cd = Math.max(0, this.cd - dt);
    if (this.openAt && Math.hypot(p.x - this.openAt.x, p.z - this.openAt.z) > this.openAt.r) this.close();
  }
}
