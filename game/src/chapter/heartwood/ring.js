// The ring of the oldest trees round the fallen belfry's clearing: ancient trunks shoulder to shoulder with briar
// between them (the region wall's own baked pieces: game/src/edges/bake/trunk.baked.js and thicket_briar.baked.js,
// each baked from a source model of three million triangles and painted from Chris's bark photos), their branches knit
// together overhead. One way through: the high root arch, where two great roots bow between two trunks over a tangle of
// lower roots. A curtain of living vine hangs in the arch until Vinecall is cast at its foot (the old oak's vines answer
// the vine that bursts up) and then it draws back; Vinecall's throw carries the witches up and through. Rootway, from
// the Rite of the Rings, also comes up inside.
//   ring.hold(w)       after a witch moves: she stays on her side of the ring unless she goes through the open arch
//   ring.fence(x0, z0, x1, z1)    true when a step would cross the ring (beasts and small Gnaw keep to their side)
//   ring.open(now)     the vines draw back (saved by the chapter)
import * as THREE from 'three';
import TRUNK from '../../edges/bake/trunk.baked.js';
import BRIAR from '../../edges/bake/thicket_briar.baked.js';
import { bakedGeometry, bakedMaterial } from '../../edges/bake/baked.js';
import { photoMaterial, tube, merge, triCount } from './mats.js';
import { rng } from '../../noise.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const ARCH = { half: 7.5, low: 6.2, high: 17.5 };      // the opening: half its width (m), its sill and its top over the ground

export class RootRing {
  // o: { scene, world, at: { x, z, r }, arch: { a, x, z }, quality }
  constructor(o) {
    Object.assign(this, o); this.open_ = 0; this.opening = 0; this.tris = 0; this.drawn = 0;
    const { world: W, at: C, arch: A } = o, R = C.r, rand = rng(404), q = o.quality || 'laptop';
    this.grp = new THREE.Group(); o.scene.add(this.grp);
    // the trunks and the briar, laid round the ring (none in the arch's gap but the two that hold it)
    const trunks = [], briar = [], gapA = (ARCH.half + 2.5) / R, dA = da => Math.abs(((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    for (let a = A.a + gapA + 0.1; a < A.a + Math.PI * 2 - gapA - 0.05; a += 9.6 / R) { const r = R + (rand() - 0.5) * 2.4, x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r; trunks.push([x, W.h(x, z) - 0.6, z, rand() * 6.28, 0.82 + rand() * 0.25]); }
    for (const s of [-1, 1]) { const a = A.a + s * (ARCH.half + 3.2) / R, x = C.x + Math.cos(a) * R, z = C.z + Math.sin(a) * R; trunks.push([x, W.h(x, z) - 0.6, z, a * 3, 1.08]); }  // the arch's two
    for (let a = A.a + gapA; a < A.a + Math.PI * 2 - gapA; a += 4.8 / R) { if (dA(a - A.a) < gapA) continue; for (const dr of [-3.2, 3.6]) { const r = R + dr + (rand() - 0.5) * 2, x = C.x + Math.cos(a + rand() * 0.04) * r, z = C.z + Math.sin(a) * r; briar.push([x, W.h(x, z) - 0.3, z, rand() * 6.28, 1.1 + rand() * 0.35]); } }
    const NEAR = { phone: 70, laptop: 120, ultra: 180 }[q] || 120, FAR = { phone: 420, laptop: 700, ultra: 950 }[q] || 700;
    const ph = q === 'phone';            // on a phone the ring's pieces go to their far models sooner (it is all close round you in the clearing)
    this.kinds = [this.kind(TRUNK, '', trunks, 18, ph ? 50 : NEAR, FAR), this.kind(BRIAR, 'briar', briar, 8 * 1.3, ph ? 25 : NEAR, ph ? 260 : FAR)];
    // the arch: two great roots bowed between the two trunks, and a tangle of lower roots filling the gap under the sill
    const ax = Math.cos(A.a), az = Math.sin(A.a), tx = -az, tz = ax, gy = W.h(A.x, A.z);
    this.archBase = gy; const P = (s, up, out = 0) => V3(A.x + tx * s + ax * out, gy + up, A.z + tz * s + az * out);
    const roots = [];
    for (const [k, out, r0] of [[0, -0.6, 1.5], [1, 0.8, 1.2], [2, 0.0, 0.9]]) { const w = ARCH.half + 2.6 - k * 0.6, top = ARCH.high + 1.6 - k * 0.4;
      roots.push(tube([P(-w - 1.5, -1, out), P(-w, 4, out), P(-w * 0.7, top - 2.2, out * 0.5), P(0, top, out * 0.3), P(w * 0.7, top - 2.4, out * 0.5), P(w, 3.5, out), P(w + 1.4, -1, out)], r0, r0 * 0.8, { seg: 40, radial: 10, flare: 0.3 })); }
    for (let k = 0; k < 9; k++) { const y = 0.6 + k * 0.68, w = ARCH.half + 2.2, j = (k % 2 ? 1 : -1);
      roots.push(tube([P(-w, y - 0.4, j * 0.8), P(-w * 0.3, y + 0.5, -j * 0.6), P(w * 0.35, y + 0.1, j * 0.7), P(w, y + 0.6, -j * 0.5)], 0.75 - k * 0.03, 0.55, { seg: 20, radial: 8, flare: 0 })); }
    const rootG = merge(roots); this.grp.add(new THREE.Mesh(rootG, photoMaterial('bark', { tint: '#c4b2a2', tile: 2.2, glow: '#ff70f0', gain: 3.4 }))); this.tris += triCount(rootG);
    // the vines: a curtain hanging in the arch from the great root down to the sill
    const vines = []; this.vineGrp = new THREE.Group(); this.vineGrp.position.set(A.x, gy + ARCH.high, A.z); this.grp.add(this.vineGrp);
    for (let k = 0; k < 30; k++) { const s = (k / 29 - 0.5) * 2 * (ARCH.half - 0.3), L = ARCH.high - ARCH.low + 0.4 - Math.abs(s) * 0.25 + rand() * 0.6, w = (rand() - 0.5) * 0.5;
      vines.push(tube([V3(tx * s, 0, tz * s), V3(tx * (s + w), -L * 0.35, tz * (s + w)).addScaledVector(V3(ax, 0, az), rand() * 0.4), V3(tx * (s - w), -L * 0.7, tz * (s - w)), V3(tx * s, -L, tz * s)], 0.12, 0.06, { seg: 14, radial: 5, flare: 0 })); }
    const vineG = merge(vines); this.vineMat = photoMaterial('moss', { tint: '#7a9a68', tile: 1.2, glow: '#ff60e8', gain: 3.6, glowK: 2.2 });
    this.vineGrp.add(new THREE.Mesh(vineG, this.vineMat)); this.tris += triCount(vineG);
    // a little light in the arch: the curse's violet in the vines while they hang there, warm once they draw back
    this.archLight = new THREE.PointLight('#c060ff', 26, 34, 1.4); this.archLight.position.set(A.x - ax * 3, gy + (ARCH.low + ARCH.high) / 2, A.z - az * 3); this.grp.add(this.archLight);
    // overhead: the oldest trees' branches knit together over the clearing
    const br = []; const top = W.h(C.x, C.z);
    for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2 + rand() * 0.1, b = a + Math.PI * (0.55 + rand() * 0.5), y0 = top + 34 + rand() * 8;
      const p0 = V3(C.x + Math.cos(a) * (R - 1), y0, C.z + Math.sin(a) * (R - 1)), p2 = V3(C.x + Math.cos(b) * R * 0.25, top + 46 + rand() * 4, C.z + Math.sin(b) * R * 0.25), p1 = p0.clone().lerp(p2, 0.5).add(V3(0, 4, 0));
      br.push(tube([p0, p1, p2], 0.9, 0.3, { seg: 16, radial: 6, flare: 0 })); }
    const brG = merge(br); this.grp.add(new THREE.Mesh(brG, photoMaterial('bark', { tint: '#8a7a70', tile: 3 }))); this.tris += triCount(brG);
    this.grp.traverse(m => { if (m.isMesh && !m.isInstancedMesh) m.frustumCulled = true; });
    this.tris += this.kinds.reduce((s, K) => s + K.list.length * K.tris[0], 0);
  }
  // baked pieces in one instanced mesh per detail, switched near and far by distance like the region wall's
  kind(D, kind, list, r, NEAR, FAR) {
    const mat = bakedMaterial(D, { kind }), geos = [bakedGeometry(D, 0), bakedGeometry(D, 1)];
    const meshes = geos.map(g => { const m = new THREE.InstancedMesh(g, mat, Math.max(1, list.length)); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.grp.add(m); return m; });
    const mats = new Float32Array(list.length * 16), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V3(), up = V3(0, 1, 0), p = V3();
    list.forEach(([x, y, z, rot, k], i) => { q.setFromAxisAngle(up, rot); s.setScalar(k); m4.compose(p.set(x, y, z), q, s); m4.toArray(mats, i * 16); });
    return { list, mats, meshes, tris: geos.map(g => g.userData.tris), r, near: Math.min(NEAR, r * 12), far: Math.min(FAR, r * 45) };
  }
  updateView(cam, frustum) {
    const sph = this._s || (this._s = new THREE.Sphere()); let drawn = 0;
    for (const K of this.kinds) {
      const a0 = K.meshes[0].instanceMatrix.array, a1 = K.meshes[1].instanceMatrix.array; let n0 = 0, n1 = 0; const N2 = K.near * K.near, F2 = K.far * K.far;
      for (let i = 0; i < K.list.length; i++) { const it = K.list[i], dx = it[0] - cam.x, dz = it[2] - cam.z, d2 = dx * dx + dz * dz; if (d2 > F2) continue;
        sph.center.set(it[0], it[1] + K.r * 0.6, it[2]); sph.radius = K.r * 1.6 * it[4]; if (!frustum.intersectsSphere(sph)) continue;
        if (d2 < N2) { a0.set(K.mats.subarray(i * 16, i * 16 + 16), n0 * 16); n0++; } else { a1.set(K.mats.subarray(i * 16, i * 16 + 16), n1 * 16); n1++; } }
      K.meshes[0].count = n0; K.meshes[1].count = n1; K.meshes[0].instanceMatrix.needsUpdate = K.meshes[1].instanceMatrix.needsUpdate = true; drawn += n0 * K.tris[0] + n1 * K.tris[1];
    }
    this.grp.visible = Math.hypot(cam.x - this.at.x, cam.z - this.at.z) < 1200; this.drawn = drawn;
  }
  get isOpen() { return this.open_ >= 1; }
  open(now) { if (now) { this.open_ = 1; this.opening = 1; this.showVines(1); } else if (this.open_ < 1) this.open_ = 1; }
  showVines(k) { this.vineGrp.scale.set(1, Math.max(0.06, 1 - k * 0.94), 1); this.vineMat.uniforms.uGlowK.value = 1 - k; this.vineGrp.visible = k < 0.999;
    if (this.archLight) { this.archLight.color.set(k > 0.5 ? '#ffc890' : '#c060ff'); this.archLight.intensity = 26 - k * 12; } }
  update(dt) { if (this.opening < this.open_) { this.opening = Math.min(1, this.opening + dt / 2.6); this.showVines(sm(0, 1, this.opening)); } }
  // which side of the ring a point is on, and whether it is in the open arch's window
  dist(x, z) { return Math.hypot(x - this.at.x, z - this.at.z); }
  inArch(p) {
    if (!this.isOpen) return false;
    const A = this.arch, tx = -Math.sin(A.a), tz = Math.cos(A.a), s = (p.x - A.x) * tx + (p.z - A.z) * tz, up = p.y - this.archBase;
    return Math.abs(s) < ARCH.half - 0.6 && up > ARCH.low - 0.4 && up < ARCH.high - 1.2;
  }
  hold(w) {
    const p = w.pos, d = this.dist(p.x, p.z), R = this.at.r, B = 2.4;
    // a witch who jumps a long way (the ally catching up, Rootway, the airship) is on whichever side she lands
    if (w.ringSide === undefined || !w.ringLast || Math.hypot(p.x - w.ringLast.x, p.z - w.ringLast.z) > 8) w.ringSide = d < R ? 'in' : 'out';
    if (w.ringSide === 'out' && d < R + B) {
      if (this.inArch(p)) { if (d < R - B) w.ringSide = 'in'; }
      else { const k = (R + B) / Math.max(0.01, d); p.x = this.at.x + (p.x - this.at.x) * k; p.z = this.at.z + (p.z - this.at.z) * k; if (w.flyV) { const nx = (p.x - this.at.x) / (R + B), nz = (p.z - this.at.z) / (R + B), v = w.flyV.x * nx + w.flyV.z * nz; if (v < 0) { w.flyV.x -= nx * v; w.flyV.z -= nz * v; } } this.bumped = (this.bumped || 0) + 1; }
    } else if (w.ringSide === 'in' && d > R - B) {
      if (this.inArch(p)) { if (d > R + B) w.ringSide = 'out'; }
      else { const k = (R - B) / Math.max(0.01, d); p.x = this.at.x + (p.x - this.at.x) * k; p.z = this.at.z + (p.z - this.at.z) * k; }
    }
    // inside, the branches overhead are the ceiling
    if (w.ringSide === 'in') { const ceil = this.world.h(this.at.x, this.at.z) + 42; if (p.y > ceil) { p.y = ceil; w.vy = Math.min(w.vy || 0, 0); } }
    w.ringLast = { x: p.x, z: p.z };
  }
  // for the region wall's culling (edge.js): is the camera inside the ring, under its branches; and does the ring hide
  // a point (x, y, z) at distance d from a camera outside it (the sight line meets the ring below its crowns first)
  inside(cam) { return this.dist(cam.x, cam.z) < this.at.r + 2 && cam.y < this.world.h(this.at.x, this.at.z) + 42; }   // in the clearing, or in the trunks themselves
  hides(cam, x, y, z, d) {
    const C = this.at, R = C.r - 6, dx = (x - cam.x) / d, dz = (z - cam.z) / d, fx = cam.x - C.x, fz = cam.z - C.z;
    if (fx * fx + fz * fz < (C.r + 4) ** 2) return false;                                          // the camera is in the ring, or in its trunks
    const b = fx * dx + fz * dz, c = fx * fx + fz * fz - R * R;
    const disc = b * b - c; if (disc <= 0) return false; const t1 = -b - Math.sqrt(disc); if (t1 <= 0 || t1 > d) return false;
    const top = this.world.h(C.x, C.z) + 46;                                                     // the crowns and the knit branches
    return (y - cam.y) / d < (top - cam.y) / t1;
  }
  fence(x0, z0, x1, z1) { const R = this.at.r, a = this.dist(x0, z0), b = this.dist(x1, z1); return (a < R) !== (b < R) || (Math.abs(b - R) < 3.5 && Math.abs(b - R) < Math.abs(a - R)); }
}
