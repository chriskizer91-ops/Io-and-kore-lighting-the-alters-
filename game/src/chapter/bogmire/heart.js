// The dark heart of Bogmire Fen (docs/lore/3-places.md 3): a low island of black peat with the great altar on it,
// behind drowned thickets. Round the island runs a moat of deep black water; in it stands a ring of drowned thickets
// (the edges' wall-kit thicket, drowned, the same piece as the fen's wall), so thick at the surface that nobody wades,
// swims or walks on water through them. Their tangles hang only a couple of metres down: under them the old trunks
// are rotten away, and with Reedbreath the witches sink to the bottom and walk in under them. Over the whole heart the
// Lantern Choir has strung its threads from thicket to thicket, a web that turns a witch back in the air; when the
// Choir is cut loose, the web falls.
//   carveMoat(W, U, S)        deepen the land round the island into the moat and give it water (call before solids)
//   new Heart({ ... })        the thickets, the web; heart.update(dt, t, witches) keeps the band and the web solid
import * as THREE from 'three';
import { fbm } from '../../noise.js';
import { bakedGeometry, bakedMaterial } from '../../edges/bake/baked.js';
import { HEART } from './sites.js';

const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const MOAT_DEPTH = 6.5;           // the moat's bottom below the water: deep enough to walk under the thickets
const UNDER = 2.8;                       // a witch whose feet are this far under the water passes beneath the tangles

export function carveMoat(W, U, S) {
  const C = S.heart, wl = C.wl, N = W.N, st = W.STEP, H0 = W.HALF, HM = W.HM, R = HEART.moatOut + 14;
  const hTex = U.uH.value, h16 = hTex && hTex.image.data instanceof Uint16Array ? hTex.image.data : null, BM = W.BM, B2 = W.BM2;
  const i0 = Math.max(0, Math.floor((C.x - R + H0) / st)), i1 = Math.min(N - 1, Math.ceil((C.x + R + H0) / st));
  const j0 = Math.max(0, Math.floor((C.z - R + H0) / st)), j1 = Math.min(N - 1, Math.ceil((C.z + R + H0) / st));
  let n = 0;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = -H0 + i * st, z = -H0 + j * st, d = Math.hypot(x - C.x, z - C.z); if (d > R) continue;
    const ix = j * N + i, o = ix * 4;
    if (d < C.r) { BM[o + 2] = Math.min(BM[o + 2], 60); continue; }           // the island: black peat, few flowers
    const k = Math.min(sm(C.r, HEART.moatIn + 4, d), 1 - sm(HEART.moatOut - 6, HEART.moatOut + 12, d));
    const bed = wl - MOAT_DEPTH + fbm(x * 0.08, z * 0.08, 2) * 0.6;
    const h = Math.min(HM[ix], HM[ix] * (1 - k) + bed * k);
    if (h !== HM[ix]) { HM[ix] = h; if (h16) h16[ix] = THREE.DataUtils.toHalfFloat(h); n++; }
    if (h < wl - 0.05) { B2[o + 2] = 255; B2[o] = 255; BM[o] = 0; BM[o + 2] = 0; }   // still water here now; no grass under it
  }
  if (hTex) hTex.needsUpdate = true;
  if (U.uB && U.uB.value) U.uB.value.needsUpdate = true; if (W.uB2 && W.uB2.value) W.uB2.value.needsUpdate = true;
  for (const c of W.chunks) {
    const cx0 = -H0 + c.i0 * st, cx1 = -H0 + c.i1 * st, cz0 = -H0 + c.j0 * st, cz1 = -H0 + c.j1 * st;
    if (cx1 < C.x - R || cx0 > C.x + R || cz1 < C.z - R || cz0 > C.z + R) continue;
    for (let l = 0; l < 4; l++) W.dropLod(c, l);
    let lo = 1e9, hi = -1e9; for (let j = c.j0; j <= c.j1; j += 2) for (let i = c.i0; i <= c.i1; i += 2) { const h = HM[j * N + i]; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    c.lo = lo - 3; c.hi = hi + 1; c.box.min.y = c.lo; c.box.max.y = c.hi;
    W.buildLod(c, 2); W.buildLod(c, 3);
  }
  bare(W, U, C.x, C.z, HEART.moatOut, HEART.moatIn + 2);
  // the water sheet, made again so it covers the moat
  if (W.water && W.cL) { const old = W.water; W.scene.remove(old); old.geometry.dispose(); W.water = W.levelWater(); }
  return n;
}
// no grass or flowers on (x, z) out to r (and in from r0): the moat's water, the mire's mud
export function bare(W, U, x, z, r, r0 = 0) {
  const N = W.N, st = W.STEP, H0 = W.HALF, BM = W.BM;
  for (let j = Math.max(0, Math.floor((z - r + H0) / st)); j <= Math.min(N - 1, Math.ceil((z + r + H0) / st)); j++) for (let i = Math.max(0, Math.floor((x - r + H0) / st)); i <= Math.min(N - 1, Math.ceil((x + r + H0) / st)); i++) {
    const d = Math.hypot(-H0 + i * st - x, -H0 + j * st - z); if (d > r || d < r0) continue; const o = (j * N + i) * 4; BM[o] = 0; BM[o + 2] = 0; }
  if (U.uB && U.uB.value) U.uB.value.needsUpdate = true;
  if (W.td) { const T = W.TILE, n = W.TN; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = Math.hypot(-H0 + (i + 0.5) * T - x, -H0 + (j + 0.5) * T - z); if (d < r - 2 && d > r0 + 2) { W.td[j * n + i] = 0; W.tf[j * n + i] = 0; } } }
}
// the trees, reeds and rocks that stood where the moat is now
export function moatSpots(S) {
  const out = [], C = S.heart;
  for (const r of [HEART.moatIn + 2, 52, 60, 68, HEART.moatOut]) { const n = Math.ceil(r * Math.PI * 2 / 9); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; out.push({ x: C.x + Math.cos(a) * r, z: C.z + Math.sin(a) * r, r: 6.5 }); } }
  return out;
}

export class Heart {
  // o: { scene, world, S, place (Bogmire's place file: its baked drowned thicket), quality, lines, camera }
  constructor(o) {
    Object.assign(this, o); const { scene, S } = o, C = S.heart;
    this.web = true; this.webK = 1; this.tris = 0; this.saidWeb = -99; this.saidBand = -99;
    // the ring of drowned thickets: two staggered rows round the moat, each piece standing on the water (its tangle
    // hangs down a little), turned at random, a little bigger than at the wall
    const P = o.place.pieces.thicket, D = P.bakes.drowned, mat = bakedMaterial(D, { kind: 'drowned' });
    const geos = [bakedGeometry(D, 0), bakedGeometry(D, 1)], list = [];
    let s = 9; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (const [r, every] of [[HEART.band[0] + 3, 6.2], [HEART.band[1] - 3.5, 6.6], [(HEART.band[0] + HEART.band[1]) / 2, 9]]) {
      const n = Math.round(r * Math.PI * 2 / every);
      for (let k = 0; k < n; k++) { const a = (k + R() * 0.6) / n * Math.PI * 2, rr = r + (R() - 0.5) * 3, x = C.x + Math.cos(a) * rr, z = C.z + Math.sin(a) * rr; list.push([x, C.wl - 0.75, z, R() * 6.28, 1.25 + R() * 0.35]); }
    }
    const meshes = geos.map(g => { const m = new THREE.InstancedMesh(g, mat, list.length); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; });
    const mats = new Float32Array(list.length * 16), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3();
    list.forEach(([x, y, z, r, k], i) => { q.setFromAxisAngle(up, r); sc.set(k, k * 1.15, k); m4.compose(p.set(x, y, z), q, sc); m4.toArray(mats, i * 16); });
    this.thick = { list, mats, meshes, tris: geos.map(g => g.userData.tris), near: { phone: 40, laptop: 70, ultra: 110 }[o.quality] || 70, far: { phone: 320, laptop: 520, ultra: 800 }[o.quality] || 520 };
    this.frustum = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sph = new THREE.Sphere(new THREE.Vector3(), 6);
    this.tris += list.length * this.thick.tris[0];
    // the web: threads strung from the thicket tops to a knot high over the island (lines: no triangles)
    const pts = [], webH = r => this.webH(r);
    for (let k = 0; k < 44; k++) { const a = k / 44 * Math.PI * 2 + Math.sin(k * 7.1) * 0.04; let px = null;
      for (let i = 0; i <= 14; i++) { const r = HEART.web * (1 - i / 14) * (1 - 0.02 * Math.sin(k * 3 + i)), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r, y = webH(r) + Math.sin(i * 1.7 + k) * 0.5; const q2 = [x, y, z]; if (px) pts.push(...px, ...q2); px = q2; } }
    for (const f of [0.92, 0.74, 0.55, 0.36, 0.18]) { const r = HEART.web * f, n = 72; for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, sag = 0.7; pts.push(C.x + Math.cos(a0) * r, webH(r) - sag * Math.sin(k * 2.2) - 0.3, C.z + Math.sin(a0) * r, C.x + Math.cos(a1) * r, webH(r) - sag * Math.sin((k + 1) * 2.2) - 0.3, C.z + Math.sin(a1) * r); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.webMat = new THREE.LineBasicMaterial({ color: new THREE.Color('#d050ff').multiplyScalar(1.4), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    this.webLines = new THREE.LineSegments(g, this.webMat); this.webLines.frustumCulled = false; scene.add(this.webLines);
    this.frame = 0;
  }
  webH(r) { return this.S.heart.wl + 6 + 18 * Math.max(0, 1 - (r / HEART.web) ** 2); }
  // the web falls when the Choir is cut loose (it fades and sags into the water over a few seconds)
  dropWeb(now) { this.web = false; if (now) { this.webK = 0; this.webLines.visible = false; } }
  // the thickets' near and far models by distance from the camera, those out of view or far off left out (every few
  // frames). From far across the fen the ring is a dark line in the haze: past FAR only every third piece is drawn.
  updateLod(cam) {
    if (this.frame++ % 6) return;
    const T = this.thick, a0 = T.meshes[0].instanceMatrix.array, a1 = T.meshes[1].instanceMatrix.array, N2 = T.near * T.near, F2 = T.far * T.far; let n0 = 0, n1 = 0;
    const C = this.camera; if (C) { C.updateMatrixWorld(); this.pm.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.pm); }
    for (let i = 0; i < T.list.length; i++) { const it = T.list[i], dx = it[0] - cam.x, dz = it[2] - cam.z, d2 = dx * dx + dz * dz; if (d2 > 1400 * 1400 || (d2 > F2 && i % 3)) continue;
      if (C) { this.sph.center.set(it[0], it[1] + 1.5, it[2]); if (!this.frustum.intersectsSphere(this.sph)) continue; }
      if (d2 < N2) { a0.set(T.mats.subarray(i * 16, i * 16 + 16), n0 * 16); n0++; } else { a1.set(T.mats.subarray(i * 16, i * 16 + 16), n1 * 16); n1++; } }
    T.meshes[0].count = n0; T.meshes[1].count = n1; T.meshes[0].instanceMatrix.needsUpdate = true; T.meshes[1].instanceMatrix.needsUpdate = true;
    this.drawn = n0 * T.tris[0] + n1 * T.tris[1];
  }
  // where a beast or a small Gnaw may not go: the moat's band of thickets (the dark heart keeps its own)
  blocks(x, z) { const C = this.S.heart, d = Math.hypot(x - C.x, z - C.z); return d > HEART.band[0] - 4 && d < HEART.band[1] + 4; }
  inside(x, z) { const C = this.S.heart; return Math.hypot(x - C.x, z - C.z) < HEART.band[0]; }
  // keep the band solid at the surface and the web solid in the air; under the tangles a diving witch walks free
  update(dt, t, witches, cam) {
    this.updateLod(cam);
    if (!this.web && this.webK > 0) { this.webK = Math.max(0, this.webK - dt / 3.5); this.webMat.opacity = 0.55 * this.webK; this.webLines.position.y = -(1 - this.webK) * 8; if (this.webK <= 0) this.webLines.visible = false; }
    else if (this.web) this.webMat.opacity = 0.45 + 0.12 * Math.sin(t * 1.3);
    const C = this.S.heart, wl = C.wl; let blocked = null;
    for (const w of witches) {
      if (!w || w.faint > 0) continue;
      const dx = w.pos.x - C.x, dz = w.pos.z - C.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
      // the band: at the surface (or above it, low enough to touch the tangles) nobody passes
      const under = w.pos.y < wl - UNDER;
      if (!under && d > HEART.band[0] && d < HEART.band[1] && w.pos.y < wl + 4.5) {
        const r = d - HEART.band[0] < HEART.band[1] - d ? HEART.band[0] - 0.05 : HEART.band[1] + 0.05;
        w.pos.x = C.x + ux * r; w.pos.z = C.z + uz * r; blocked = blocked || 'band';
      }
      // the web: from outside it turns her back; from inside it is a ceiling and a wall over the thickets
      const was = w._heartD ?? d;
      if (this.web && !w.ground && w.pos.y > wl + 4.5 && d < HEART.web + 1) {
        if (was < HEART.band[0]) {                                           // she came up from the island
          if (d > HEART.band[0] - 0.5) { const r = HEART.band[0] - 0.6; w.pos.x = C.x + ux * r; w.pos.z = C.z + uz * r; if (w.flyV) { const rv = w.flyV.x * ux + w.flyV.z * uz; if (rv > 0) { w.flyV.x -= ux * rv * 1.6; w.flyV.z -= uz * rv * 1.6; } } blocked = blocked || 'web'; }
          const top = this.webH(Math.min(d, HEART.band[0]));
          if (w.pos.y > top - 1.2) { w.pos.y = top - 1.2; w.vy = Math.min(w.vy, -1); blocked = blocked || 'web'; }
        } else {                                                             // she came from outside
          w.pos.x = C.x + ux * (HEART.web + 1.2); w.pos.z = C.z + uz * (HEART.web + 1.2);
          if (w.flyV) { const rv = w.flyV.x * ux + w.flyV.z * uz; if (rv < 0) { w.flyV.x -= ux * rv * 1.6; w.flyV.z -= uz * rv * 1.6; } }
          w.vy = Math.min(w.vy, 0); blocked = blocked || 'web';
        }
      }
      w._heartD = Math.hypot(w.pos.x - C.x, w.pos.z - C.z);
    }
    return blocked;
  }
}
