// The Rite of the Rush-Lights (docs/lore/3-places.md 3): a ring of seven rush-lights on poles of black bog oak on the
// peat island of the dark heart, the props session's model (game/src/props/rush_ring.js, baked by CLAUDE.md's rules:
// 1.59 million triangles a pole, baked onto 2,392). Lighting one pole also flips its two neighbours (a lit one goes
// dark, a dark one is lit); make every flame stand. Solving it teaches Featherfoot.
// The ring stays as it was left (the chapter's save keeps which flames stand); it starts scrambled the same way always.
import * as THREE from 'three';
import { RushRing, RUSH_RADIUS } from '../../props/rush_ring.js';
import { chime } from '../rite.js';

const SEED = 3;
export class RushLights {
  // o: { scene, solids, world, at: { x, z }, face (the ring turned so pole 0 faces the great altar), save (ChapterSave) }
  constructor(o) {
    Object.assign(this, o);
    this.ring = new RushRing();
    const gy = this.world.h(this.at.x, this.at.z) - 0.05;
    this.ring.root.position.set(this.at.x, gy, this.at.z); this.ring.root.rotation.y = this.face || 0;
    this.scene.add(this.ring.root);
    this.solved = !!this.save.done('rushlights');
    const s = this.save.s.rush;
    if (this.solved) this.ring.set(Array(7).fill(true));
    else if (s && s.length === 7) this.ring.set(s);
    else { this.ring.scramble(SEED); this.save.s.rush = this.ring.lit.slice(); this.save.save(); }
    // the poles are solid (a witch walks round them, not through)
    this.ring.root.updateMatrixWorld(true);
    for (let k = 0; k < 7; k++) { const p = this.ring.poles[k].P.root, w = new THREE.Vector3(); p.getWorldPosition(w); const g = new THREE.CylinderGeometry(0.16, 0.2, 2.3, 6); g.translate(w.x, gy + 1.15, w.z); this.solids.add(g); }
    this.tris = this.ring.tris;
    this.site = { chapter: true, chapterRite: true, id: 'rushlights', name: 'ring of rush-lights in the dark heart', x: this.at.x, z: this.at.z, kindled: this.solved, grp: this.ring.root, tris: this.tris };
  }
  press(k) { if (this.solved) return; this.ring.press(k); this.save.s.rush = this.ring.lit.slice(); this.save.save(); chime(262 + k * 44, 0.9, 0.05, 'triangle'); }
  update(dt) { this.ring.update(dt); }
  // the panel's puzzle: seven flames in a ring, as the poles stand round the ring seen from above
  puzzle(P, done) {
    const draw = () => {
      P.board.innerHTML = '';
      const box = document.createElement('div'); box.style.cssText = 'position:relative;width:260px;height:236px;margin:0 auto';
      const lit = this.ring.lit;
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * Math.PI * 2 - Math.PI / 2, x = 130 + Math.cos(a) * 92 - 30, y = 112 + Math.sin(a) * 88 - 30;
        const b = document.createElement('button'); b.setAttribute('aria-label', 'Light pole ' + (k + 1));
        b.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:60px;height:60px;padding:0;border-radius:30px;display:grid;place-items:center;${lit[k] ? 'box-shadow:0 0 18px rgba(255,190,110,.55);' : ''}`;
        b.innerHTML = lit[k]
          ? '<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 3 C24 13 27 19 27 26 C27 33 22 38 17 38 C12 38 7 33 7 26 C7 19 10 13 17 3 Z" fill="#ffb35a"/><path d="M17 15 C21 21 22 24 22 28 C22 32 20 34 17 34 C14 34 12 32 12 28 C12 24 13 21 17 15 Z" fill="#fff1c8"/><rect x="15.5" y="38" width="3" height="6" fill="#4a3220"/></svg>'
          : '<svg width="34" height="44" viewBox="0 0 34 44"><path d="M10 30 Q17 22 24 30" stroke="#6a5040" stroke-width="3" fill="none"/><circle cx="24" cy="31" r="2.6" fill="#a04a20"/><rect x="15.5" y="32" width="3" height="12" fill="#4a3220"/></svg>';
        b.onclick = () => { if (this.solved) return; this.press(k); draw(); if (this.ring.solved()) { this.solved = true; this.save.done('rushlights', true); this.site.kindled = true; done(); } else P.say(said()); };
        box.appendChild(b);
      }
      const c = document.createElement('div'); c.style.cssText = 'position:absolute;left:100px;top:84px;width:60px;height:56px;display:grid;place-items:center;color:#c9a35a;font-size:12px;opacity:.85';
      c.innerHTML = '<svg width="40" height="40" viewBox="0 0 100 100"><path d="M50 6 L61 38 L95 38 L67 58 L78 92 L50 72 L22 92 L33 58 L5 38 L39 38 Z" fill="none" stroke="#b88a4a" stroke-width="5"/></svg>';
      box.appendChild(c); P.board.appendChild(box);
    };
    const said = () => { const n = this.ring.lit.filter(Boolean).length; return n === 7 ? 'Every flame stands.' : n === 0 ? 'Every flame has fallen. Light one: it and its neighbours change.' : `${n} of the seven flames stand.`; };
    draw(); P.say(said());
  }
}
export { RUSH_RADIUS };
