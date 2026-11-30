// The lighthouse lens with four prisms (the Stormwall: the Rite of the Lamp Room). The lamp burns inside the great
// lens; each of the four prisms round it turns in eighths of a turn on its brass mount. Where the beam goes (out to
// sea, or back to land) is the rite's own logic: the rig gives the prisms' turns, the lamp, and a beam to draw along
// any path (lens -> prism -> prism -> window).
//   const l = new LensPrisms();  scene.add(l.root);  l.turn(i, +1 or -1);  l.steps[i] (0..7);  l.lamp(on);  l.beam([[x, y, z], ...]);  l.update(dt)
import * as THREE from 'three';
import DATA from './baked/lens_prisms.baked.js';
import { PropRig, EASE } from './rig.js';

const STEP = Math.PI * 2 / 8;
export const LENS_LAMP = [0, 1.11, 0];
export class LensPrisms extends PropRig {
  constructor(o = {}) {
    super(DATA, o); this.steps = [0, 0, 0, 0]; this.lit = 1; this.onTurn = null;
    // the beam: a soft additive shaft along a path, drawn as thin quads facing the camera's way (a few metres long)
    this.beamMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uK: { value: 0 } }, vertexShader: 'attribute float s; varying float vS; varying vec2 vUv; void main(){ vS=s; vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float uK; varying float vS; varying vec2 vUv; void main(){ float a=pow(1.-abs(vUv.y*2.-1.),2.)*(0.55+0.45*exp(-vS*0.25)); gl_FragColor=vec4(vec3(1.,0.86,0.6)*a*uK,1.); }' }));
    this.beamMesh.frustumCulled = false; this.root.add(this.beamMesh);
    this.P.setGlow('*', '#ffd59a', 1);
  }
  turn(i, dir = 1) { this.steps[i] = (((this.steps[i] + dir) % 8) + 8) % 8; const to = this.groups['prism' + (i + 1)].rotation.y + dir * STEP;
    const a = this.move(this.groups['prism' + (i + 1)], 'rotation.y', to, 0.6, EASE.back); this.move(this.groups['glass' + (i + 1)], 'rotation.y', to, 0.6, EASE.back);
    return a.then(() => this.onTurn && this.onTurn(i, this.steps[i])); }
  set(steps) { steps.forEach((s, i) => { this.steps[i] = ((s % 8) + 8) % 8; this.groups['prism' + (i + 1)].rotation.y = this.groups['glass' + (i + 1)].rotation.y = this.steps[i] * STEP; }); }
  lamp(on, dur = 0.6) { return this.move(this, 'lit', on ? 1 : 0, dur); }
  /** draw the beam along a path of points (prop frame), width w; [] hides it */
  beam(path, w = 0.16) {
    const P = [], UV = [], S = [], I = []; let acc = 0;
    for (let i = 0; i + 1 < path.length; i++) { const a = new THREE.Vector3(...path[i]), b = new THREE.Vector3(...path[i + 1]), d = b.clone().sub(a), L = d.length(); d.normalize();
      for (const [n, k] of [[new THREE.Vector3(0, 1, 0), 0], [new THREE.Vector3(-d.z, 0, d.x).normalize(), 1]]) { const o = n.clone().multiplyScalar(w), base = P.length / 3;
        for (const [p, v] of [[a.clone().sub(o), 0], [a.clone().add(o), 1], [b.clone().add(o), 1], [b.clone().sub(o), 0]]) { P.push(p.x, p.y, p.z); UV.push(0, v); }
        S.push(acc, acc, acc + L, acc + L); I.push(base, base + 1, base + 2, base, base + 2, base + 3); }
      acc += L; }
    const g = this.beamMesh.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I);
  }
  update(dt) { super.update(dt); const f = this.lit * (0.92 + 0.08 * Math.sin(this.time * 9)); this.P.setGlow('*', null, 0.15 + 1.2 * f); this.P.setLamp(LENS_LAMP, '#ffd59a', 1.6 * f, 3.2); this.beamMesh.material.uniforms.uK.value = this.lit * 0.6; }
}
