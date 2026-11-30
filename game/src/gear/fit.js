// Fitting bangles and charms to the witches (chars.js models), like the blades (../blades/fit.js):
//   the bangle on her left forearm (the casting hand's wrist; her right hand holds the blade), its setting on the back
//   of the wrist; the charm hung from her belt on its red thread, swaying a little as she moves.
//   const t = new WitchTrinkets(m, 'io'); t.setBangle('emberBangle'); t.setCharm('moonLocket'); t.update(dt);
// Pass a gear id from the rules (gear.json) or a model name ('bangle:rime'); null takes it off.
import * as THREE from 'three';
import { makeTrinket } from './make.js';
import { trinketForGear } from './trinkets.js';

// Where each witch wears them. el: the forearm bone (y down the arm), torso: the torso frame (+z her front, -x her right).
// Io's beaded bracelets sit at the wrist (y -0.2 to -0.23), so her bangle sits just above them; Kore's sleeve ends at
// y -0.2, so hers sits just below it. Scales fit each forearm (Io's 31 mm across at that point, Kore's 28 mm).
// Charms hang at the front of the belt, beside the buckle (Io's pouch and book are on her right, her sheath on her left;
// Kore's pouch is on her right, her bell chains further left), a quarter larger than life so they read in play.
export const WEAR = {
  io: { bangle: { y: -0.172, s: 1.0, turn: Math.PI / 2 }, charm: { p: [-0.047, 0.14, 0.116], r: [-0.12, 0.05, 0], s: 1.25 } },
  kore: { bangle: { y: -0.216, s: 0.9, turn: Math.PI / 2 }, charm: { p: [0.036, 0.14, 0.128], r: [-0.42, -0.1, 0], s: 1.25 } },
};
export class WitchTrinkets {
  constructor(m, kind) {
    this.m = m; this.kind = kind; this.t = Math.random() * 10; this.swing = 0; this.vel = 0;
    const W = WEAR[kind] || WEAR.io;
    this.wrist = new THREE.Group(); this.wrist.name = 'bangle-wrist'; m.arms[1].el.add(this.wrist);
    this.wrist.position.y = W.bangle.y; this.wrist.rotation.y = W.bangle.turn; this.wrist.scale.setScalar(W.bangle.s);
    this.belt = new THREE.Group(); this.belt.name = 'charm-belt'; m.torso.add(this.belt);
    this.belt.position.set(...W.charm.p); this.belt.rotation.set(...W.charm.r); this.belt.scale.setScalar(W.charm.s || 1);
    this.hang = new THREE.Group(); this.belt.add(this.hang);
    this.bangle = null; this.charm = null; this.bangleId = null; this.charmId = null;
  }
  setBangle(id) { this.bangleId = id || null; if (this.bangle) this.wrist.remove(this.bangle.root); this.bangle = id ? makeTrinket(trinketForGear(id)) : null; if (this.bangle) this.wrist.add(this.bangle.root); return !!this.bangle || !id; }
  setCharm(id) { this.charmId = id || null; if (this.charm) this.hang.remove(this.charm.root); this.charm = id ? makeTrinket(trinketForGear(id)) : null; if (this.charm) this.hang.add(this.charm.root); return !!this.charm || !id; }
  // dt seconds; speed: how fast she moves (0 standing) makes the charm swing
  update(dt, speed = 0) {
    this.t += dt;
    const push = Math.min(1, speed / 6) * Math.sin(this.t * 7.5) * 0.5;
    this.vel += (-this.swing * 40 - this.vel * 3.5 + push * 30) * dt; this.swing += this.vel * dt;
    this.hang.rotation.z = this.swing * 0.6 + Math.sin(this.t * 1.3) * 0.02; this.hang.rotation.x = -Math.abs(this.swing) * 0.4;
  }
  get tris() { return (this.bangle ? this.bangle.tris : 0) + (this.charm ? this.charm.tris : 0); }
}
