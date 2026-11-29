// Snapping threads: what a blade hit looks like on the Gnaw. A Gnaw is a knot of glowing violet and magenta threads
// (docs/lore/1-spine.md), so each cut flashes a few taut threads across the blow, then they part at the cut and
// whip back toward the body, fading. On a beast the blade only catches the snarl inside: one thin, paler thread.
import * as THREE from 'three';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SEG = 9;        // points per thread half
const MAXT = 64;      // halves alive at once
const COLS = { gnaw: [[0.62, 0.2, 1.0], [1.0, 0.28, 0.85]], snarl: [[0.9, 0.55, 1.0], [1.0, 0.75, 0.95]] };

export class Threads {
  constructor(scene, parts) {
    this.parts = parts; this.list = [];
    const nV = MAXT * SEG * 2;
    this.pos = new Float32Array(nV * 3); this.col = new Float32Array(nV * 4);
    const idx = []; for (let t = 0; t < MAXT; t++) for (let i = 0; i < SEG - 1; i++) { const a = (t * SEG + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    this.pa = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage); this.ca = new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pa); g.setAttribute('color', this.ca); g.setIndex(idx); this.g = g;
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 color; varying vec4 vC; void main(){ vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec4 vC; void main(){ gl_FragColor = vec4(vC.rgb * vC.a * 2.4, 1.0); }`,
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh);
    this._a = V3(); this._b = V3(); this._s = V3(); this._c = V3();
  }
  // at: hit point; cut: the blade's sweep direction (world); kind 'gnaw' | 'snarl'; n threads; big: size (entities ~1)
  snap(at, cut, kind = 'gnaw', n = 3, big = 1) {
    const C = COLS[kind] || COLS.gnaw, up = V3(0, 1, 0), c = cut.clone().normalize();
    for (let k = 0; k < n; k++) {
      // a thread runs across the cut: roughly perpendicular to the sweep, at a random roll around it
      const side = V3().crossVectors(c, up).normalize(), roll = (Math.random() - 0.5) * 2.6;
      const dir = side.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll)).addScaledVector(c, (Math.random() - 0.5) * 0.5).normalize();
      const L = (kind === 'snarl' ? 0.4 + Math.random() * 0.3 : 1.1 + Math.random() * 1.3) * big, mid = at.clone().addScaledVector(dir, (Math.random() - 0.5) * 0.25 * big);
      const col = C[k % 2], w = (kind === 'snarl' ? 0.014 : 0.04) * Math.sqrt(big);
      for (const s of [-1, 1]) {
        if (this.list.length >= MAXT) this.list.shift();
        const root = mid.clone().addScaledVector(dir, s * L * 0.5), p = [], v = [];
        for (let i = 0; i < SEG; i++) { const f = i / (SEG - 1); p.push(root.clone().lerp(mid, f).addScaledVector(c, Math.sin(f * Math.PI) * 0.04 * big)); v.push(V3()); }
        // the cut end whips back toward the root and away from the blade
        const kick = dir.clone().multiplyScalar(-s * (3 + Math.random() * 3) * big).addScaledVector(c, (1.5 + Math.random() * 2) * big).add(V3((Math.random() - 0.5), Math.random() * 1.5, (Math.random() - 0.5)).multiplyScalar(big));
        for (let i = 1; i < SEG; i++) v[i].copy(kick).multiplyScalar(Math.pow(i / (SEG - 1), 1.6));
        this.list.push({ p, v, t: 0, life: 0.65 + Math.random() * 0.25, col, w, rest: L * 0.5 / (SEG - 1), taut: 0.06 });
      }
      // sparks at the cut
      for (let j = 0; j < 8; j++) this.parts.emit(mid.x, mid.y, mid.z, (Math.random() - 0.5) * 5 + c.x * 3, Math.random() * 3, (Math.random() - 0.5) * 5 + c.z * 3, Math.random() < 0.5 ? col : [1, 0.9, 1], 0.22 * Math.sqrt(big), 0.35, 3);
    }
  }
  update(dt, camera) {
    const cam = camera.position, A = this._a, B = this._b, S = this._s, Cc = this._c;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const T = this.list[i]; T.t += dt; if (T.t > T.life) { this.list.splice(i, 1); continue; }
      if (T.t < T.taut) continue; // held taut for a blink, then it parts
      const p = T.p, v = T.v, d = Math.exp(-dt * 3.2);
      for (let k = 1; k < SEG; k++) { v[k].multiplyScalar(d); v[k].y -= 2.5 * dt; p[k].addScaledVector(v[k], dt); }
      for (let it = 0; it < 3; it++) for (let k = 1; k < SEG; k++) { // keep the segment lengths (a loose verlet rope)
        A.subVectors(p[k], p[k - 1]); const l = A.length() || 1e-6, e = (l - T.rest) / l; if (Math.abs(e) < 1e-4) continue;
        p[k].addScaledVector(A, -e * (k === 1 ? 1 : 0.5)); if (k > 1) p[k - 1].addScaledVector(A, e * 0.5);
      }
    }
    const P = this.pos, Cl = this.col; let o = 0;
    for (let t = 0; t < MAXT; t++) {
      const T = this.list[t];
      for (let k = 0; k < SEG; k++) {
        const q = (t * SEG + k) * 2;
        if (!T) { for (const j of [q, q + 1]) { P[j * 3] = P[j * 3 + 1] = P[j * 3 + 2] = 0; Cl[j * 4 + 3] = 0; } continue; }
        const p = T.p[k], n = T.p[Math.min(SEG - 1, k + 1)], pr = T.p[Math.max(0, k - 1)];
        A.subVectors(n, pr); Cc.subVectors(cam, p); S.crossVectors(A, Cc).normalize();
        const f = k / (SEG - 1), age = T.t / T.life, flash = T.t < T.taut ? 1 : Math.max(0, 1 - (T.t - T.taut) * 6);
        const w = T.w * (1 + flash * 0.8) * (1 - 0.4 * age), a = (1 - age) * (1 - age) * (0.45 + 0.55 * f) + flash * 0.5;
        const hot = Math.min(1, flash + f * 0.35);
        for (const [j, sg] of [[q, 1], [q + 1, -1]]) {
          P[j * 3] = p.x + S.x * w * sg; P[j * 3 + 1] = p.y + S.y * w * sg; P[j * 3 + 2] = p.z + S.z * w * sg;
          Cl[j * 4] = T.col[0] + (1 - T.col[0]) * hot * 0.6; Cl[j * 4 + 1] = T.col[1] + (1 - T.col[1]) * hot * 0.6; Cl[j * 4 + 2] = T.col[2] + (1 - T.col[2]) * hot * 0.6; Cl[j * 4 + 3] = a;
        }
      }
    }
    this.pa.needsUpdate = this.ca.needsUpdate = true;
    this.mesh.visible = this.list.length > 0;
  }
}
