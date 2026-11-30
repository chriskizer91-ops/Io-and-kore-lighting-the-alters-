// The brass scales (Harvest Downs: the Rite of the Last Sheaf). The sheaf lies in the left pan; weights of one, three
// and nine go in either pan. The beam tips toward the heavier side and settles; the pans hang level from its ends.
// Balanced when both sides weigh the same: the star at the beam's middle shines.
//   const s = new Scales({ harvest: 7 });  scene.add(s.root);  s.put('w3', 'L');  s.put('w9', 'R');  s.put('w1', 'home');  s.balanced();  s.update(dt)
//   s.where.w1 = 'home' | 'L' | 'R'. s.onBalanced = () => { ... }
import * as THREE from 'three';
import DATA from './baked/scales.baked.js';
import { PropRig } from './rig.js';

const G = DATA.groups, FUL = G.beam.pivot, HOOK_L = G.panL.pivot, ARM = FUL[0] - HOOK_L[0], HOOK_DY = HOOK_L[1] - FUL[1], DISH = -0.33;
const VALUE = { w1: 1, w3: 3, w9: 9 }, SLOTS = { w1: [0.085, 0, 0.08], w3: [-0.075, 0, 0.075], w9: [0.0, 0, -0.058] };
export class Scales extends PropRig {
  constructor(o = {}) {
    super(DATA, o); this.harvest = o.harvest ?? 7; this.where = { w1: 'home', w3: 'home', w9: 'home' }; this.onBalanced = null;
    this.tilt = 0; this.vel = 0; this.flights = {}; this.shine = 0; this.home = {}; for (const w of ['w1', 'w3', 'w9']) this.home[w] = this.groups[w].position.clone();
    this.step(0);
  }
  sides() { let L = this.harvest, R = 0; for (const [w, s] of Object.entries(this.where)) { if (s === 'L') L += VALUE[w]; if (s === 'R') R += VALUE[w]; } return [L, R]; }
  balanced() { const [L, R] = this.sides(); return L === R; }
  target() { const [L, R] = this.sides(); return Math.max(-0.3, Math.min(0.3, (L - R) * 0.05)); }
  /** where a weight sits now, for side 'L', 'R' or 'home' (prop frame) */
  seat(w, side) {
    if (side === 'home') return this.home[w].clone();
    const pan = this.groups[side === 'L' ? 'panL' : 'panR'].position, s = SLOTS[w];
    return new THREE.Vector3(pan.x + (side === 'L' ? -1 : 1) * s[0], pan.y + DISH + 0.006, pan.z + s[2]);
  }
  /** move a weight to a pan ('L' or 'R') or back to the drum ('home'), lifted in an arc */
  put(w, side, dur = 0.8) {
    const from = this.groups[w].position.clone(); this.where[w] = side;
    return new Promise(res => { this.flights[w] = { from, side, t: 0, dur, res }; if (dur <= 0) { this.flights[w].t = 1; } });
  }
  set(where) { for (const [w, s] of Object.entries(where)) { this.where[w] = s; delete this.flights[w]; } this.tilt = this.target(); this.vel = 0; this.step(0); }
  step(dt) {
    // the beam: a damped swing toward where the weights say it should rest
    const want = this.target(); this.vel += ((want - this.tilt) * 26 - this.vel * 4.2) * dt; this.tilt += this.vel * dt;
    if (dt === 0) this.tilt = want;
    this.groups.beam.rotation.z = this.tilt;
    const c = Math.cos(this.tilt), s = Math.sin(this.tilt);
    for (const [name, side] of [['panL', -1], ['panR', 1]]) { const x = side * ARM, y = HOOK_DY; this.groups[name].position.set(FUL[0] + x * c - y * s, FUL[1] + x * s + y * c, FUL[2]);
      this.groups[name].rotation.z = -this.vel * 0.04; }
    for (const w of ['w1', 'w3', 'w9']) {
      const f = this.flights[w], g = this.groups[w];
      if (f) { f.t = Math.min(1, f.t + (f.dur > 0 ? dt / f.dur : 1)); const to = this.seat(w, f.side), k = f.t * f.t * (3 - 2 * f.t);
        g.position.lerpVectors(f.from, to, k); g.position.y += Math.sin(f.t * Math.PI) * 0.18; if (f.t >= 1) { delete this.flights[w]; f.res(); } }
      else g.position.copy(this.seat(w, this.where[w]));
    }
    const bal = this.balanced() && !Object.keys(this.flights).length && Math.abs(this.vel) < 0.02;
    if (bal && this.shine < 0.01 && this.onBalanced) this.onBalanced();
    this.shine += ((bal ? 1 : 0) - this.shine) * Math.min(1, dt * 3);
    this.P.setGlow('beam', '#ffd890', 0.15 + 2.2 * this.shine);
  }
  update(dt) { super.update(dt); this.step(dt); }
}
