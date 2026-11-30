// The three singing stones (Red Mesas: the Rite of Echoes). A stone sung to hums: it shivers, its turquoise rings
// light, and after the echo's delay the canyon answers (the rig plays the echo as a fainter shiver and glow).
//   const s = new SingingStones();  scene.add(s.root);  s.sing(i);  s.echo([0, 2, 1], delay);  s.update(dt)   (i = 0 low, 1 middle, 2 high)
//   s.onSing = i => { ... } (play the note: low, middle, high)
import DATA from './baked/singing_stones.baked.js';
import { PropRig } from './rig.js';

export class SingingStones extends PropRig {
  constructor(o = {}) { super(DATA, o); this.hum = [0, 0, 0]; this.k = [0, 0, 0]; this.onSing = null; for (let i = 0; i < 3; i++) this.P.setGlow('stone' + (i + 1), '#6ff0e0', 0.08); this.P.setGlow('body', '#6ff0e0', 0.12); }
  /** the stone hums for a moment: strength 1 for a sung note, about 0.45 for the echo */
  sing(i, k = 1) { this.hum[i] = 0; this.k[i] = k; if (this.onSing && k >= 1) this.onSing(i); }
  async echo(seq, delay = 1.2) { await new Promise(r => setTimeout(r, delay * 1000)); for (const i of seq) { this.sing(i, 0.45); await new Promise(r => setTimeout(r, 700)); } }
  update(dt) {
    super.update(dt);
    for (let i = 0; i < 3; i++) { this.hum[i] += dt; const e = this.k[i] * Math.exp(-this.hum[i] * 1.6), f = [38, 47, 59][i], g = this.groups['stone' + (i + 1)];
      g.rotation.z = e * 0.006 * Math.sin(this.hum[i] * f); g.rotation.x = e * 0.004 * Math.sin(this.hum[i] * f * 1.3 + 1);
      this.P.setGlow('stone' + (i + 1), null, 0.08 + 1.8 * e); }
    const any = Math.max(...this.k.map((k, i) => k * Math.exp(-this.hum[i] * 1.6))); this.P.setGlow('body', null, 0.12 + 1.2 * any);
  }
}
