// The cut trunk with five turning rings (the Heartwood: the Rite of the Rings). Five rings round a fixed heart, each
// turning in tenths of a turn. Solved when every ring is back at 0: the crack runs straight from the heart to the
// bark, the saw marks run straight across, and the carved notches count one to five from the heart out.
//   const t = new TrunkRings();  scene.add(t.root);  t.scramble(seed);  t.turn(i, +1 or -1);  t.solved();  t.update(dt)
//   t.steps[i]: ring i's position in tenths (0 = right). t.onSolved = () => { ... }
import DATA from './baked/trunk_rings.baked.js';
import { PropRig, EASE } from './rig.js';

const STEP = Math.PI * 2 / 10;
export class TrunkRings extends PropRig {
  constructor(o = {}) { super(DATA, o); this.steps = [0, 0, 0, 0, 0]; this.onSolved = null; this.glow = 0.12; this.P.setGlow('*', '#ffc070', this.glow); }
  ring(i) { return this.groups['ring' + (i + 1)]; }
  /** turn ring i (0 = by the heart .. 4 = by the bark) one tenth either way */
  turn(i, dir = 1) {
    this.steps[i] = (((this.steps[i] + dir) % 10) + 10) % 10;
    const g = this.ring(i), to = g.rotation.y + dir * STEP;
    return this.move(g, 'rotation.y', to, 0.55, EASE.back).then(() => { this.light(); if (this.solved() && this.onSolved) this.onSolved(); });
  }
  /** the crack and the notches: a faint ember while the rite is open, the whole crack and the gilded star bright when solved */
  light(dur = 1.2) { const want = this.solved() ? 1 : 0.12; return this.move(this, 'glow', want, dur); }
  update(dt) { super.update(dt); this.P.setGlow('*', null, this.glow); }
  /** set every ring at once (tenths), with or without a move */
  set(steps, dur = 0) { steps.forEach((s, i) => { this.steps[i] = ((s % 10) + 10) % 10; this.move(this.ring(i), 'rotation.y', this.steps[i] * STEP, dur); }); this.light(dur > 0 ? dur : 0); }
  scramble(seed = 1) { let s = seed * 9301 + 49297; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; this.set(this.steps.map(() => 1 + Math.floor(r() * 9))); }
  solved() { return this.steps.every(s => s === 0); }
}
export const TRUNK_RINGS_DATA = DATA;
