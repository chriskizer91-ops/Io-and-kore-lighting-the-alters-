// The ring of seven rush-light poles (Bogmire Fen: the Rite of the Rush-Lights). Lighting one pole flips it and its
// two neighbours (a lit one goes dark, a dark one is lit); the rite is done when every flame stands.
// Each pole's rushlight nip turns on its hinge: lit it stands up and the flame stands; dark it tips over and hangs.
//   const r = new RushRing();  scene.add(r.root);  r.scramble(seed);  r.press(k);  r.solved();  r.update(dt)
//   r.lit[k]: pole k's flame (k = 0..6, round the ring). r.onSolved = () => { ... }
// The ring is 4.6 m across; its middle is the root's origin (the great altar's place); each pole's bracket faces out.
import * as THREE from 'three';
import DATA from './baked/rush_pole.baked.js';
import { PropRig, EASE, makeFlame } from './rig.js';
import { buildProp } from './baked.js';

export const RUSH_RADIUS = 2.3;
const HINGE = DATA.groups.head.pivot, TIP = [0.209, 2.162, 0.004], DOWN = -1.9;
export class RushRing extends PropRig {
  constructor(o = {}) {
    super(null, o); this.root = new THREE.Group(); this.root.name = 'rush-ring'; this.poles = []; this.lit = []; this.tris = 0; this.onSolved = null; this.D = DATA;
    for (let k = 0; k < 7; k++) {
      const P = buildProp(DATA, o), a = k / 7 * Math.PI * 2 + 0.2, lean = (Math.sin(k * 2.7) * 0.03);
      P.root.position.set(Math.cos(a) * RUSH_RADIUS, 0, -Math.sin(a) * RUSH_RADIUS); P.root.rotation.set(lean, a + Math.sin(k * 1.3) * 0.15, Math.cos(k * 3.1) * 0.025);
      const f = makeFlame(0.12, { hot: '#fff0c8', cool: '#ff8a3a' }); f.mesh.position.set(TIP[0] - HINGE[0], TIP[1] - HINGE[1] + 0.004, TIP[2] - HINGE[2]); P.groups.head.add(f.mesh);
      this.root.add(P.root); this.poles.push({ P, flame: f, k: 1 }); this.lit.push(true); this.tris += P.tris;
    }
    this.P = this.poles[0].P; this.P.ready = this.poles[0].P.ready;
    this.groups = this.poles[0].P.groups;
    for (let k = 0; k < 7; k++) this.show(k, true, 0);
  }
  /** pole k to lit (true) or dark, with a move (seconds) or at once */
  show(k, on, dur = 0.7) {
    const p = this.poles[k]; this.lit[k] = on;
    if (dur <= 0) { this.anims = this.anims.filter(a => a.tgt !== p && a.tgt !== p.P.groups.head.rotation); p.P.groups.head.rotation.z = on ? 0 : DOWN; p.k = on ? 1 : 0; return; }
    if (on) { this.move(p.P.groups.head.rotation, 'z', 0, dur, EASE.back).then(() => this.move(p, 'k', 1, dur * 0.4)); }
    else { this.move(p, 'k', 0, dur * 0.25).then(() => this.move(p.P.groups.head.rotation, 'z', DOWN, dur, EASE.out)); }
  }
  /** light pole k: it and its two neighbours flip */
  press(k) { for (const j of [k - 1, k, k + 1]) { const i = (j + 7) % 7; this.show(i, !this.lit[i]); } setTimeout(() => { if (this.solved() && this.onSolved) this.onSolved(); }, 900); }
  set(lit, dur = 0) { lit.forEach((on, k) => this.show(k, !!on, dur)); }
  scramble(seed = 1) { let s = seed * 7919 + 13; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; const L = Array(7).fill(true);
    for (let n = 0; n < 4 || L.every(x => x); n++) { const k = Math.floor(r() * 7); for (const j of [k - 1, k, k + 1]) L[(j + 7) % 7] = !L[(j + 7) % 7]; } this.set(L); }
  solved() { return this.lit.every(x => x); }
  update(dt) {
    super.update(dt);
    for (const p of this.poles) { const fl = Math.max(0, p.k) * (0.92 + 0.08 * Math.sin(this.time * 17 + p.P.root.position.x * 5)); p.flame.lit = p.k;
      p.P.setGlow('head', '#ffa050', 0.1 + 1.6 * fl); p.P.setLamp(TIP, '#ffb070', 1.6 * fl, 2.4); }
  }
}

// one pole on its own (the viewer's overview)
export class RushPole extends PropRig {
  constructor(o = {}) { super(DATA, o); const f = makeFlame(0.12, { hot: '#fff0c8', cool: '#ff8a3a' }); f.mesh.position.set(TIP[0] - HINGE[0], TIP[1] - HINGE[1] + 0.004, TIP[2] - HINGE[2]); this.groups.head.add(f.mesh); this.flame = f; }
  update(dt) { super.update(dt); this.P.setGlow('head', '#ffa050', 1.6); this.P.setLamp(TIP, '#ffb070', 1.6, 2.4); }
}
