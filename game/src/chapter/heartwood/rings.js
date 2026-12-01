// The Rite of the Rings (docs/lore/3-places.md 4): a great oak cut flat in the chapel yard, its end grain carved into a
// heart with a gilded star and five rings round it, each turning in tenths (the props session's baked model,
// game/src/props/trunk_rings.js). "The years have slid out of order": turn them back so they run from the heart out.
// Turning a ring drags the ring outside it along the same way, so they are set from the heart outward. Answered, the
// long drying crack runs straight from the heart to the bark and lights up gold. It teaches Rootway.
import * as THREE from 'three';
import { TrunkRings } from '../../props/trunk_rings.js';
import { addPropToSolids } from '../../props/baked.js';
import { chime } from '../rite.js';

export class RiteOfRings {
  // o: { scene, solids, world, at: { x, z, yaw }, save (ChapterSave) }
  constructor(o) {
    Object.assign(this, o);
    this.solved = !!this.save.done('rings');
    this.rig = new TrunkRings();
    const y = this.world.h(this.at.x, this.at.z) - 0.05;
    this.rig.root.position.set(this.at.x, y, this.at.z); this.rig.root.rotation.y = this.at.yaw; this.scene.add(this.rig.root);
    const s = this.save.s.rings;
    if (this.solved) this.rig.set([0, 0, 0, 0, 0]);
    else if (s && s.length === 5 && s.some(v => v)) this.rig.set(s);
    else { this.rig.scramble(4); if (this.rig.solved()) this.rig.set([3, 7, 2, 8, 5]); }
    addPropToSolids(this.rig.P, this.solids);
    this.tris = this.rig.tris || 0;
    this.site = { chapter: true, chapterRite: true, id: 'rings', name: 'cut trunk of the Rite of the Rings', x: this.at.x, z: this.at.z, kindled: this.solved, grp: this.rig.root, tris: this.tris };
  }
  update(dt) { this.rig.update(dt); }
  // turn ring i (0 by the heart .. 4 by the bark) one tenth; the ring outside it is dragged along
  turn(i, dir) {
    this.rig.turn(i, dir); if (i < 4) this.rig.turn(i + 1, dir);
    this.save.s.rings = this.rig.steps.slice(); this.save.save(); chime(294 + i * 60, 0.8, 0.05, 'triangle');
  }
  runTrue() { return this.rig.steps.filter(s => s === 0).length; }
  // the panel's puzzle: the end grain drawn from above, and two buttons for each ring
  puzzle(P, done) {
    const hint = document.createElement('div'); hint.style.cssText = 'font-size:13px;color:#c9bad8;margin:-4px 0 8px';
    hint.textContent = 'Turning a ring drags the ring outside it along. Set the years from the heart out.';
    P.board.before(hint); P.cleanup.push(() => hint.remove());
    const draw = () => {
      P.board.innerHTML = '';
      const S = this.rig.steps, R0 = 14, dr = 13, size = 168, c = size / 2;
      let svg = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="flex:none"><circle cx="${c}" cy="${c}" r="${R0 + dr * 5 + 3}" fill="#5a3a2a" stroke="#2a1810" stroke-width="3"/>`;
      for (let i = 4; i >= 0; i--) { const r = R0 + dr * (i + 1); svg += `<circle cx="${c}" cy="${c}" r="${r}" fill="${i % 2 ? '#d9b48a' : '#c99c72'}" stroke="#7a5236" stroke-width="1.4"/>`; }
      svg += `<circle cx="${c}" cy="${c}" r="${R0}" fill="#b8865c" stroke="#7a5236"/><text x="${c}" y="${c + 5}" text-anchor="middle" font-size="15" fill="#f0c97a">✶</text>`;
      // each ring's piece of the crack and its notch number, at the ring's turn (straight up when it runs true)
      for (let i = 0; i < 5; i++) { const a = S[i] / 10 * Math.PI * 2 - Math.PI / 2, r0 = R0 + dr * i + 1, r1 = R0 + dr * (i + 1) - 1, ok = S[i] === 0, col = ok ? '#ffd27a' : '#3a2214';
        svg += `<line x1="${c + Math.cos(a) * r0}" y1="${c + Math.sin(a) * r0}" x2="${c + Math.cos(a) * r1}" y2="${c + Math.sin(a) * r1}" stroke="${col}" stroke-width="${ok ? 3.4 : 2.6}" stroke-linecap="round"/>`;
        const b = a + 0.32, rm = (r0 + r1) / 2; svg += `<text x="${c + Math.cos(b) * rm}" y="${c + Math.sin(b) * rm + 3.5}" text-anchor="middle" font-size="10" fill="#4a2a18">${i + 1}</text>`; }
      svg += '</svg>';
      const wrap = document.createElement('div'); wrap.style.cssText = 'display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap';
      wrap.innerHTML = svg;
      const rows = document.createElement('div'); rows.style.cssText = 'display:grid;grid-template-columns:auto 52px 52px;gap:4px 6px;align-items:center;font-size:13px;color:#e8d6ff';
      ['Ring 1, by the heart', 'Ring 2', 'Ring 3', 'Ring 4', 'Ring 5, by the bark'].forEach((name, i) => {
        const l = document.createElement('span'); l.textContent = name; l.style.textAlign = 'left'; l.style.color = S[i] === 0 ? '#ffd27a' : '#e8d6ff'; rows.appendChild(l);
        for (const dir of [-1, 1]) { const b = document.createElement('button'); b.textContent = dir < 0 ? '◀' : '▶'; b.setAttribute('aria-label', (dir < 0 ? 'Turn back ' : 'Turn on ') + name); b.style.cssText = 'min-height:40px;padding:4px 0';
          b.onclick = () => { if (this.solved) return; this.turn(i, dir); draw(); if (this.rig.solved()) { this.solved = true; this.save.done('rings', true); this.site.kindled = true; done(); } else P.say(said()); };
          rows.appendChild(b); }
      });
      wrap.appendChild(rows); P.board.appendChild(wrap);
    };
    const said = () => { const n = this.runTrue(); return n === 0 ? 'No ring runs true yet. Start at the heart.' : n === 5 ? 'The years run from the heart out.' : `${n} of the five rings run true.`; };
    draw(); P.say(said());
  }
}
