// The ten tower braziers (the Heartisle: the Rite of Ten Roots). Each burns at the top of one of Hearthstone Keep's
// ten towers; its bronze mirror turns to throw the fire's light out as a beam. Lit and turned toward the star in the
// keep's middle, the ten beams meet on it.
//   const b = new Brazier();  scene.add(b.root);  b.light(true);  b.aim(angle) or b.aimAt(worldPoint);  b.update(dt)
//   new TenBraziers({ radius })  ten of them in a ring round their own middle, for the viewer and for trying the rite:
//   t.light(k, on); t.aimIn(k) (turn the mirror toward the middle); t.lit[k]; t.solved()
import * as THREE from 'three';
import DATA from './baked/brazier.baked.js';
import { PropRig, EASE, makeFlame } from './rig.js';
import { buildProp } from './baked.js';

const FIRE = [0, 1.06, 0], MIRROR_H = 1.18;
function beamMesh() {
  const g = new THREE.CylinderGeometry(0.06, 0.32, 1, 12, 1, true); g.translate(0, 0.5, 0); g.rotateZ(-Math.PI / 2); // along +x, from 0 to 1
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0 } },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform float uK; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ float e=pow(abs(dot(vN,vV)),1.5); float a=e*(1.-smoothstep(0.75,1.,vP.x))*smoothstep(0.,0.05,vP.x); gl_FragColor=vec4(vec3(1.,0.72,0.42)*a*uK*0.5,1.); }' }));
  m.frustumCulled = false; return m;
}
// one brazier
export class Brazier extends PropRig {
  constructor(o = {}) {
    super(DATA, o); this.lit = 0; this.flames = [];
    for (const [x, z, h] of [[0, 0, 0.42], [0.09, 0.05, 0.3], [-0.08, -0.06, 0.32], [0.04, -0.1, 0.26]]) { const f = makeFlame(h, { hot: '#fff0c0', cool: '#ff6a20', wide: 0.5 }); f.mesh.position.set(x, FIRE[1] - 0.06, z); this.root.add(f.mesh); this.flames.push(f); }
    this.beam = beamMesh(); this.beam.position.set(0, MIRROR_H, 0); this.groups.mirror.add(this.beam); this.beamLen = 6; this.set(false);
  }
  light(on, dur = 0.8) { return this.move(this, 'lit', on ? 1 : 0, dur); }
  set(on) { this.lit = on ? 1 : 0; }
  /** turn the mirror (radians about y; 0 throws the beam along +x of the brazier's own frame) */
  aim(a, dur = 0.8) { return this.move(this.groups.mirror.rotation, 'y', a, dur, EASE.inOut); }
  aimAt(p, dur = 0.8) { const q = this.root.worldToLocal(new THREE.Vector3(...p)); this.beamLen = Math.max(0.5, Math.hypot(q.x, q.z)); return this.aim(Math.atan2(-q.z, q.x), dur); }
  update(dt) {
    super.update(dt);
    const f = this.lit * (0.9 + 0.1 * Math.sin(this.time * 11 + this.root.position.x));
    for (const fl of this.flames) fl.lit = this.lit;
    this.P.setGlow('body', '#ff8a3a', 0.08 + 1.5 * f); this.P.setGlow('mirror', '#ffb070', 0.05 + 0.4 * f);
    this.P.setLamp(FIRE, '#ffa050', 2.2 * f, 2.6);
    this.beam.scale.set(this.beamLen, 1, 1); this.beam.material.uniforms.uK.value = this.lit; this.beam.visible = this.lit > 0.01;
  }
}
// ten in a ring, each beam turned to the middle when asked
export class TenBraziers {
  constructor(o = {}) {
    const R = o.radius ?? 5; this.root = new THREE.Group(); this.b = []; this.tris = 0; this.D = DATA;
    for (let k = 0; k < 10; k++) { const b = new Brazier(o), a = k / 10 * Math.PI * 2; b.root.position.set(Math.cos(a) * R, 0, -Math.sin(a) * R); b.root.rotation.y = a + Math.PI; this.root.add(b.root); this.b.push(b); this.tris += b.tris; }
    this.P = this.b[0].P; this.groups = this.b[0].groups; this.R = R;
  }
  get lit() { return this.b.map(b => b.lit > 0.5); }
  light(k, on = true) { return this.b[k].light(on); }
  aimIn(k, dur = 0.8) { this.b[k].beamLen = this.R - 0.4; return this.b[k].aim(0, dur); }
  aimOut(k, off = 0.9, dur = 0.8) { this.b[k].beamLen = 4; return this.b[k].aim(off, dur); }
  solved() { return this.b.every(b => b.lit > 0.5 && Math.abs(b.groups.mirror.rotation.y) < 0.05); }
  update(dt) { for (const b of this.b) b.update(dt); }
}
