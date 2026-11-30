// The three ice-sheathed orrery rings (Frostcrown: the Rite of the Frozen Rings). Each ring is locked in its ice until
// it is thawed (Ember-in-Hand's warmth, or the rite's own logic); a thawed ring turns. The rings nest: the outer one
// turns about the upright axis and carries the middle one, which tips about x and carries the inner one, which rolls
// about z and carries the moon.
//   const o = new OrreryRings();  scene.add(o.root);  o.thaw(i);  o.freeze(i);  o.turn(i, +1 or -1);  o.thawed[i];  o.steps[i];  o.update(dt)
//   (i = 0 outer, 1 middle, 2 inner; a turn is a tenth of a full turn)
import * as THREE from 'three';
import DATA from './baked/orrery_rings.baked.js';
import { PropRig, EASE } from './rig.js';

const STEP = Math.PI * 2 / 10, NAMES = ['outer', 'middle', 'inner'];
const qy = new THREE.Quaternion(), qx = new THREE.Quaternion(), qz = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
export class OrreryRings extends PropRig {
  constructor(o = {}) { super(DATA, o); this.a = [0, 0, 0]; this.steps = [0, 0, 0]; this.thawed = [false, false, false]; this.ice = [1, 1, 1]; this.onTurn = null; this.nest(); }
  /** melt ring i's ice away (about two seconds: the sheath fades, the frost glints) */
  thaw(i, dur = 2) { this.thawed[i] = true; return this.move(this.ice, String(i), 0, dur, EASE.inOut); }
  freeze(i, dur = 1) { this.thawed[i] = false; return this.move(this.ice, String(i), 1, dur, EASE.inOut); }
  /** turn ring i a tenth (only once its ice is gone; a frozen ring shudders and stays) */
  turn(i, dir = 1) {
    if (!this.thawed[i] || this.ice[i] > 0.05) { const a0 = this.a[i]; return this.move(this.a, String(i), a0 + 0.04 * dir, 0.08).then(() => this.move(this.a, String(i), a0, 0.25, EASE.back)); }
    this.steps[i] = (((this.steps[i] + dir) % 10) + 10) % 10; return this.move(this.a, String(i), this.a[i] + dir * STEP, 0.9, EASE.back).then(() => this.onTurn && this.onTurn(i, this.steps[i]));
  }
  set(steps, thawed) { steps.forEach((s, i) => { this.steps[i] = s; this.a[i] = s * STEP; }); if (thawed) thawed.forEach((t, i) => { this.thawed[i] = !!t; this.ice[i] = t ? 0 : 1; }); this.nest(); }
  nest() {
    const g = this.groups; qy.setFromAxisAngle(Y, this.a[0]); qx.setFromAxisAngle(X, this.a[1]); qz.setFromAxisAngle(Z, this.a[2]);
    g.outer.quaternion.copy(qy); g.ice1.quaternion.copy(qy);
    g.middle.quaternion.copy(qy).multiply(qx); g.ice2.quaternion.copy(g.middle.quaternion);
    g.inner.quaternion.copy(g.middle.quaternion).multiply(qz); g.ice3.quaternion.copy(g.inner.quaternion);
    for (let i = 0; i < 3; i++) { const m = this.P.meshes['ice' + (i + 1)]; m.material.uniforms.uAlpha.value = this.ice[i]; m.visible = this.ice[i] > 0.01; }
    // the frost on each ring glints as its ice goes
    for (let i = 0; i < 3; i++) this.P.setGlow(NAMES[i], '#bfe4ff', 0.1 + 0.9 * (1 - this.ice[i]) * (this.thawed[i] ? 1 : 0));
  }
  update(dt) { super.update(dt); this.nest(); }
}
