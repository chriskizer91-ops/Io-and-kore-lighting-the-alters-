// The carved owl perch (Northwood: the Owl's Rite). The owl calls long and short; the witches answer each call by
// sounding the long or the short antler tine. The owl's head turns, its resin eyes brighten when it calls, and a
// sounded tine swings on its cord and settles.
//   const o = new OwlPerch();  scene.add(o.root);  o.call('long' | 'short');  o.sound('long' | 'short');  o.look(angle);  o.update(dt)
//   o.play(['long', 'short', 'short']) plays the owl's call (resolves when done); o.onSound = kind => { ... } (the witches' answer)
import DATA from './baked/owl_perch.baked.js';
import { PropRig, EASE } from './rig.js';

export class OwlPerch extends PropRig {
  constructor(o = {}) {
    super(DATA, o); this.eyes = 0.35; this.swing = { long: { a: 0, t: 99, amp: 0 }, short: { a: 0, t: 99, amp: 0 } }; this.onSound = null;
    this.P.setGlow('head', '#ffa23a', this.eyes); this.P.setGlow('body', '#ffa23a', 0.55);
  }
  /** turn the owl's head to an angle (radians, 0 = straight out along +x; up to about +-2.4, as an owl can) */
  look(a, dur = 0.5) { return this.move(this.groups.head.rotation, 'y', Math.max(-2.4, Math.min(2.4, a)), dur, EASE.inOut); }
  /** the owl calls: its eyes flare and its head dips toward the tine; long calls last longer */
  async call(kind = 'long') {
    const long = kind === 'long', dur = long ? 0.9 : 0.35;
    await this.look(long ? -0.5 : 0.5, 0.25); this.move(this, 'eyes', 1.6, 0.12); this.move(this.groups.head.rotation, 'z', -0.12, 0.15);
    await new Promise(r => setTimeout(r, dur * 1000)); this.move(this, 'eyes', 0.35, 0.3); await this.move(this.groups.head.rotation, 'z', 0, 0.2);
  }
  async play(seq) { for (const k of seq) { await this.call(k); await new Promise(r => setTimeout(r, 300)); } await this.look(0, 0.4); }
  /** sound a tine (the witches' answer): it swings on its cord and settles */
  sound(kind = 'long') { const s = this.swing[kind]; s.t = 0; s.amp = kind === 'long' ? 0.5 : 0.65; if (this.onSound) this.onSound(kind); }
  update(dt) {
    super.update(dt);
    for (const [k, s] of Object.entries(this.swing)) { s.t += dt; const w = k === 'long' ? 4.6 : 6.4, a = s.amp * Math.exp(-s.t * 1.1) * Math.sin(s.t * w);
      const g = this.groups[k]; g.rotation.z = a; g.rotation.x = a * 0.35 * Math.sin(s.t * w * 0.5); }
    this.P.setGlow('head', null, this.eyes);
  }
}
