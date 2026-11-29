// Curtain Call: Kore's Sealed Fate while the Witching Hour runs. Sealed Fate itself (ults.js) is not changed:
// Curtain Call casts it exactly as it is and dresses it for the stage.
//   the seal:  a spotlight falls on Kore from above, her ritual circle turns deep violet and gold,
//              purple mist and pixel motes pour off it
//   the throw: the black hole opens half again as large; two great curtains of violet light and pixel dust
//              sweep in from both sides and close over the foe like a stage curtain, under a gold arch
//   the bow:   when the hole has drunk its fill the curtains swing open again in a burst of gold and violet
// Use: const cc = new CurtainCall(scene, parts, great); instead of great.ritual(w, 'kore', tgt) call
// cc.cast(w, tgt) while her trance runs; cc.update(dt, camera) every frame after great.update.
import * as THREE from 'three';
import { U } from '../world.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const add = THREE.AdditiveBlending;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const CURTAIN = { holeScale: 1.55, width: 5.4, height: 9.5 };

function curtainMat(side) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: add, side: THREE.DoubleSide,
    uniforms: { uTime: U.uTime, uA: { value: 0 }, uClose: { value: 0 }, uSide: { value: side }, uW: { value: CURTAIN.width } },
    vertexShader: `uniform float uTime, uClose, uSide, uW; varying vec2 vU;
      void main(){ vU = uv; vec3 p = position;
        // gathered at the outer edge when open, spread when closed; the hem sways
        float gather = mix(0.18, 1.0, uClose), outer = uSide * uW; p.x = outer + (p.x - outer) * gather;
        p.z += sin(uv.x * 34.0 + uTime * 1.6) * 0.07 * (1.0 - uv.y * 0.6) + sin(uv.y * 5.0 + uTime) * 0.05;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uTime, uA, uSide; varying vec2 vU;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        // deep velvet folds: bright crests, dark valleys
        float ph = vU.x * 19.0 + sin(vU.y * 2.6 + uTime * 0.5) * 0.7;
        float crest = pow(0.5 + 0.5 * cos(ph), 1.4), valley = smoothstep(0.25, 0.0, 0.5 + 0.5 * cos(ph));
        // a scalloped valance along the top, a soft fade at the outer edge
        float sc = 0.835 + 0.045 * abs(sin(vU.x * 3.1416 * 6.0));
        float val = step(sc, vU.y), outer = uSide > 0.0 ? vU.x : 1.0 - vU.x;
        float side = smoothstep(1.0, 0.86, outer);
        vec2 px = floor(vU * vec2(80.0, 130.0)); float dissolve = h(px + floor(uTime * 6.0));
        vec3 velvet = mix(vec3(0.16, 0.02, 0.3), vec3(0.85, 0.32, 1.0), crest) * (1.0 - valley * 0.85);
        vec3 c = velvet * 0.62 * smoothstep(0.0, 0.05, vU.y);
        c = mix(c, vec3(0.55, 0.12, 0.85) * (0.7 + 0.3 * crest), val * 0.85);
        c += vec3(1.0, 0.78, 0.42) * smoothstep(0.012, 0.0, abs(vU.y - sc)) * 1.3;            // gold edge of the valance
        c += vec3(1.0, 0.7, 1.0) * step(0.96, dissolve) * (0.5 + 0.5 * sin(uTime * 9.0 + dissolve * 40.0)) * 0.8; // pixel motes in the cloth
        float fringe = smoothstep(0.06, 0.02, vU.y) * (0.6 + 0.4 * step(0.5, fract(vU.x * 70.0)));
        c += vec3(1.0, 0.78, 0.4) * fringe * 1.4;
        c *= side;
        gl_FragColor = vec4(c * uA, 1.0); }`,
  });
}
function archMesh() {
  const g = new THREE.RingGeometry(0.96, 1.0, 96, 1, 0, Math.PI);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uTime: U.uTime },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uA, uTime; varying vec2 vP; void main(){ float a = atan(vP.y, vP.x); float beads = 0.6 + 0.4 * step(0.5, fract(a * 20.0 / 3.1416 - uTime * 0.5));
      gl_FragColor = vec4(vec3(1.0, 0.8, 0.45) * beads * uA * 1.8, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
function spotlight() {
  const g = new THREE.CylinderGeometry(0.35, 2.6, 1, 40, 1, true); g.translate(0, 0.5, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uTime: U.uTime },
    vertexShader: `varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ vU = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uA, uTime; varying vec2 vU; varying vec3 vN; varying vec3 vV;
      void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float dust = 0.75 + 0.25 * sin(vU.x * 60.0 + vU.y * 9.0 - uTime * 2.0);
        gl_FragColor = vec4(vec3(0.85, 0.72, 1.0) * pow(f, 1.6) * (1.0 - vU.y) * dust * uA * 0.55, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.rotation.x = Math.PI; return o; // narrow end up
}

export class CurtainCall {
  constructor(scene, parts, great) { this.scene = scene; this.parts = parts; this.great = great; this.acts = []; this.count = 0; }
  // cast Curtain Call: Sealed Fate, dressed
  cast(w, tgt) {
    const n = this.great.rituals.length; this.great.ritual(w, 'kore', tgt);
    const R = this.great.rituals[n]; if (!R) return null;
    R.curtain = true;
    // deeper violet and gold on her circle and light column
    const cu = R.circle.material.uniforms; cu.uC1.value.set('#b040ff'); cu.uC2.value.set('#ffd070');
    R.col.material.uniforms.uC.value.set('#c070ff');
    const spot = spotlight(); this.scene.add(spot);
    const A = { w, R, hole: null, spot, t: 0, stage: 'seal', curtains: null, arch: null, bow: false };
    this.acts.push(A); this.count++; return A;
  }
  update(dt, camera) {
    const P = this.parts;
    for (let i = this.acts.length - 1; i >= 0; i--) {
      const A = this.acts[i], w = A.w; A.t += dt;
      // ---- the seal: spotlight on Kore, mist and motes pouring off the circle
      const sealA = A.stage === 'seal' ? ease(A.t / 0.5) : Math.max(0, 1 - (A.t - A.relT) / 1.2);
      A.spot.position.set(w.pos.x, w.pos.y + 9, w.pos.z); A.spot.scale.set(1, 9.2, 1); A.spot.material.uniforms.uA.value = sealA;
      if (A.stage === 'seal' && Math.random() < dt * 70) { const a = Math.random() * 6.28, r = 1.5 + Math.random() * 1.8; P.emit(w.pos.x + Math.cos(a) * r, w.pos.y + 0.1, w.pos.z + Math.sin(a) * r, -Math.sin(a) * 1.2, 0.6 + Math.random() * 1.6, Math.cos(a) * 1.2, Math.random() < 0.7 ? [0.7, 0.22, 1] : [1, 0.78, 0.4], 0.4, 1.3, 0.8); }
      if (A.stage === 'seal' && A.R.released) {
        // find the hole Sealed Fate just threw
        const h = this.great.holes.slice().reverse().find(x => x.caster === w && !x.curtain);
        if (h) { h.curtain = A; A.hole = h; A.stage = 'stage'; A.relT = A.t; A.ht = 0; this.raiseStage(A); }
        else if (A.t > 4) { this.finish(A, i); continue; }
      }
      if (A.hole) this.stage(A, dt, camera);
      if (A.stage === 'done' && A.t - A.doneT > 1.4) { this.finish(A, i); continue; }
    }
  }
  raiseStage(A) {
    const C = CURTAIN, mk = side => { const g = new THREE.PlaneGeometry(C.width, C.height, 48, 24); g.translate(side * C.width * 0.5, C.height * 0.5, 0); const m = new THREE.Mesh(g, curtainMat(side)); m.frustumCulled = false; m.renderOrder = 5; return m; };
    A.group = new THREE.Group(); this.scene.add(A.group);
    A.curtains = [mk(-1), mk(1)]; for (const c of A.curtains) A.group.add(c);
    A.arch = archMesh(); A.arch.scale.setScalar(C.width * 1.05); A.arch.position.y = C.height * 0.62; A.group.add(A.arch);
    A.hole.g.scale.setScalar(C.holeScale);
  }
  stage(A, dt, camera) {
    const h = A.hole, P = this.parts, C = CURTAIN; A.ht = h.t - 0.8; // seconds since the hole landed (Sealed Fate's own clock)
    const alive = this.great.holes.includes(h);
    const at = h.pos, gy = this.great.world ? this.great.world.h(at.x, at.z) : at.y - 4;
    A.group.position.set(at.x, gy, at.z);
    // the stage always faces the camera, like a theatre seen from the seats
    A.group.rotation.y = Math.atan2(camera.position.x - at.x, camera.position.z - at.z);
    const close = ease((A.ht - 0.2) / 1.3) * (1 - ease((A.ht - 5.5) / 0.7)), open = 1 - close;
    A.curtains.forEach((c, k) => { const s = k ? 1 : -1; c.position.x = s * (C.width * 0.5 + 0.4) * open * 1.4; c.material.uniforms.uClose.value = close; c.material.uniforms.uA.value = clamp((A.ht + 0.3) / 0.6) * (A.stage === 'done' ? Math.max(0, 1 - (A.t - A.doneT) / 1.2) : 1) * (0.55 + 0.45 * close); });
    A.arch.material.uniforms.uA.value = clamp((A.ht + 0.2) / 0.8) * (A.stage === 'done' ? Math.max(0, 1 - (A.t - A.doneT) / 1.0) : 1);
    if (A.ht > 0 && A.stage === 'stage' && Math.random() < dt * 60) { const a = Math.random() * 6.28, r = 2 + Math.random() * 3; P.emit(at.x + Math.cos(a) * r, gy + Math.random() * C.height, at.z + Math.sin(a) * r, -Math.cos(a) * 0.6, 0.4, -Math.sin(a) * 0.6, Math.random() < 0.6 ? [0.8, 0.3, 1] : [1, 0.8, 0.45], 0.3, 1.2, 0.5); }
    if (!A.bow && A.ht >= 5.9) { // the bow
      A.bow = true; const p = at.clone();
      P.burst(p, [1, 0.82, 0.45], 140, 10, 0.4, 1.4, 2); P.burst(p, [0.75, 0.25, 1], 160, 12, 0.45, 1.3, 1); P.ring(V3(at.x, gy + 0.3, at.z), [1, 0.78, 0.4], 90, 1, 13, 0.5, 0.9);
      for (let k = 0; k < 120; k++) { const a = Math.random() * 6.28; P.emit(at.x, gy + 4 + Math.random() * 3, at.z, Math.cos(a) * (2 + Math.random() * 5), 2 + Math.random() * 4, Math.sin(a) * (2 + Math.random() * 5), Math.random() < 0.5 ? [1, 0.85, 0.5] : [0.9, 0.5, 1], 0.3, 2.2, 0.6, 3); }
    }
    if ((!alive || A.ht > 6.4) && A.stage !== 'done') { A.stage = 'done'; A.doneT = A.t; }
  }
  finish(A, i) {
    this.scene.remove(A.spot); A.spot.geometry.dispose(); A.spot.material.dispose();
    if (A.group) { this.scene.remove(A.group); A.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
    this.acts.splice(i, 1);
  }
}
