// The Rite of the Still Mere: three standing stones on the shore, each carved on its four sides, each turning on its
// worn plinth. Turn them until their reflections in the lake spell the star carved on the drowned dais: what you see
// in the water is flipped top to bottom. Solving it teaches Reedbreath.
// The stones are made by stonesModel() (the baked model when it is there: ./stones.baked.js, see ./bake/README.md).
import * as THREE from 'three';
import { SIGNS, STONES, DAIS, START, solvedBy, svg } from './glyphs.js';
import { stonesModel } from './stonesmodel.js';
import { chime } from '../rite.js';

export class StillMere {
  // o: { scene, solids, world, at: { x, z, yaw }, save (ChapterSave) }
  constructor(o) {
    Object.assign(this, o);
    const s = this.save.s; this.faces = (s.stones && s.stones.length === 3) ? s.stones.slice() : START.slice();
    this.solved = !!this.save.done('stillmere');
    if (this.solved) this.faces = STONES.map((f, i) => f.findIndex(k => SIGNS[k].flip === DAIS[i]));
    const gy = this.world.h(this.at.x, this.at.z);
    this.model = stonesModel({ glow: this.solved ? 1 : 0 });
    this.model.grp.position.set(this.at.x, gy, this.at.z); this.model.grp.rotation.y = this.at.yaw;
    this.scene.add(this.model.grp);
    this.model.stones.forEach((st, i) => { st.pivot.rotation.y = -this.faces[i] * Math.PI / 2; st.want = st.pivot.rotation.y; });
    // solid: each stone and its plinth (world space)
    this.model.grp.updateMatrixWorld(true);
    for (const st of this.model.stones) { const g = new THREE.CylinderGeometry(0.62, 0.7, 2.6, 8); g.translate(0, 1.3, 0); g.applyMatrix4(st.pivot.matrixWorld); this.solids.add(g); }
    this.tris = this.model.tris;
    // for Lantern Sight and the map: a rite place that is not yet answered
    this.site = { chapter: true, chapterRite: true, id: 'stillmere', name: 'standing stones of the Still Mere', x: this.at.x, z: this.at.z, kindled: this.solved, grp: this.model.grp, tris: this.tris };
  }
  turnTo(i, f) { this.faces[i] = f; const st = this.model.stones[i]; st.want -= Math.PI / 2; st.turnT = 0; this.save.s.stones = this.faces.slice(); this.save.save(); chime(330 + i * 70, 0.9, 0.05, 'triangle'); }
  update(dt, t) {
    for (const st of this.model.stones) { st.pivot.rotation.y += (st.want - st.pivot.rotation.y) * Math.min(1, dt * 3.2); }
    this.model.update(dt, t, this.solved ? 1 : 0);
  }
  // the panel's puzzle
  puzzle(P, done) {
    const hint = document.createElement('div'); hint.style.cssText = 'display:flex;gap:10px;justify-content:center;align-items:center;margin-bottom:10px;font-size:13px;color:#c9bad8;flex-wrap:wrap';
    hint.innerHTML = '<span>The star on the dais shows:</span>' + DAIS.map(k => svg(k, { size: 30, style: 'color:#f0c97a' })).join('');
    P.board.before(hint); P.cleanup.push(() => hint.remove());
    const draw = () => {
      P.board.innerHTML = '';
      this.faces.forEach((f, i) => {
        const key = STONES[i][f], refl = SIGNS[key].flip, col = document.createElement('div');
        col.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px;width:96px';
        col.innerHTML = `<div style="width:66px;height:84px;border-radius:30px 30px 8px 8px;background:linear-gradient(#7c968e,#4c6660);display:grid;place-items:center;color:#e8f4ff;box-shadow:inset 0 -6px 10px rgba(0,0,0,.35)">${svg(key, { size: 46 })}</div>`
          + `<div style="width:84px;height:2px;background:linear-gradient(90deg,transparent,#8ab8d8,transparent)"></div>`
          + `<div style="width:66px;height:62px;display:grid;place-items:center;color:#8ac8f0;opacity:.75;filter:blur(.4px);background:linear-gradient(rgba(60,100,140,.45),rgba(20,40,70,0));border-radius:6px">${svg(refl, { size: 40 })}</div>`;
        const b = document.createElement('button'); b.textContent = 'Turn'; b.style.marginTop = '4px';
        b.onclick = () => { if (this.solved) return; this.turnTo(i, (this.faces[i] + 1) % 4); draw(); if (solvedBy(this.faces)) { this.solved = true; this.save.done('stillmere', true); this.site.kindled = true; done(); } else P.say(said(this.faces)); };
        col.appendChild(b); P.board.appendChild(col);
      });
    };
    const said = F => { const n = F.filter((f, i) => SIGNS[STONES[i][f]].flip === DAIS[i]).length; const up = F.filter((f, i) => STONES[i][f] === DAIS[i]).length;
      return n === 0 && up === 3 ? 'The stones show the star. The water shows something else.' : n ? `${n} of the reflections answer the dais.` : 'The water shows no part of the star yet.'; };
    draw(); P.say(said(this.faces));
  }
}
