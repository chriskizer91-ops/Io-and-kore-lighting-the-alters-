// The Heartwood's places (docs/lore/3-places.md 4): the oldest oak by the ruined chapel with its roots running through
// the great altar's dais, the fallen belfry's stump and its stones, the walled town's gate half swallowed by a trunk,
// the hollow giant (a tree you can climb inside: the wind goes up it like a chimney), the root bridge across a green
// lake, the Rootway trees (old trees whose roots are linked under the forest; they glow once Rootway is learned), and
// the chapel's straylight, which replays the great bell's casting as shadows on the walls.
// The ancient trunks are the region wall's own baked piece (a source model of three million triangles, painted from
// Chris's bark photo); the roots, the stump, the gate, the hollow giant and the bridge are made here from simple shapes
// painted with Chris's photos (mats.js), a first pass like Mirrormere's places, on the list for a model pass.
// The same calls as Mirrormere's Landmarks: marks, found, wells (updrafts), updraft(p), update(dt, cam), discover(p).
import * as THREE from 'three';
import TRUNK from '../../edges/bake/trunk.baked.js';
import { bakedGeometry, bakedMaterial } from '../../edges/bake/baked.js';
import { photoMaterial, tube, merge, triCount } from './mats.js';
import { rng, fbm } from '../../noise.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const glowM = (c, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

export class Landmarks {
  // o: { scene, solids, world, S (the sites) }
  constructor(o) {
    Object.assign(this, o); this.marks = []; this.found = new Set(); this.wells = []; this.tris = 0; this.parts = []; this.glows = []; this.rootGlow = 0;
    const { S, world: W } = o; this.R = rng(44);
    this.trunkMat = bakedMaterial(TRUNK, {}); this.trunkGeo = bakedGeometry(TRUNK, 0); this.trunkFar = bakedGeometry(TRUNK, 1);
    this.bark = photoMaterial('bark', { tint: '#b4a294', tile: 2.4 }); this.barkGlow = photoMaterial('bark', { tint: '#a89688', tile: 2.0, glow: '#8affb0' }); this.barkGlow.uniforms.uGlowK.value = 0;
    this.stone = photoMaterial('stone', { tint: '#c8c0b8', tile: 2.6, gain: 3.4 }); this.mossy = photoMaterial('moss', { tint: '#9aa890', tile: 2.2 });
    this.oak(S); this.belfry(S); this.gate(S); this.hollow(S); if (S.bridge) this.bridge(S.bridge); this.rootTrees(S); this.chapelLight(S);
    const mk = (p, r, name, say, extra = {}) => this.marks.push({ x: p.x, z: p.z, r, name, say, ...extra });
    mk(S.belfry, 34, 'The fallen belfry', 'The fallen belfry. Its tower lies in pieces across the clearing; the bell hangs in what is left of its timbers.');
    mk(S.arch.foot, 16, 'The high root arch', 'The high root arch: two great roots bowed between the oldest trees, a curtain of living vine hung in it.');
    mk(S.town, 52, 'The walled town', 'The walled town. Light burns in every window, and nobody is home.');
    mk(S.gate, 12, 'The town gate', 'The town gate, half swallowed by a trunk that grew right through it.');
    mk(S.chapel, 26, 'The ruined chapel', 'The ruined chapel. Straylight in every window.');
    mk(S.oak, 20, 'The oldest oak', 'The oldest oak in the world. Its roots run under the great altar like the ribs of a boat.');
    mk(S.lakeside, 34, 'The lakeside houses', 'The lakeside houses, their doorways full of green light off the water.');
    mk(S.lake, 40, 'The green lakes', 'The green lakes: four of them, each at its own height, green as moss under the trees.');
    if (S.bridge) mk(S.bridge.mid, 14, 'The root bridge', 'The root bridge: roots grown bank to bank across the green water, smooth from a thousand feet.');
    mk(S.hollow, 14, 'The hollow giant', 'The hollow giant. Its heart rotted out long ago, and the wind goes up inside it like a chimney.');
    this.grp = new THREE.Group(); for (const p of this.parts) this.grp.add(p.grp); o.scene.add(this.grp);
  }
  add(x, z, r, grp) { this.parts.push({ grp, x, z, r }); grp.traverse(m => { if (m.isMesh && m.geometry) this.tris += triCount(m.geometry); }); return grp; }
  solid(geo) { this.solids.add(geo); }
  // an ancient trunk (the baked piece) at (x, z): near and far models switched by distance
  bigTrunk(grp, x, y, z, k, rot) {
    const L = new THREE.LOD(); const a = new THREE.Mesh(this.trunkGeo, this.trunkMat), b = new THREE.Mesh(this.trunkFar, this.trunkMat);
    L.addLevel(a, 0); L.addLevel(b, 140); L.position.set(x, y, z); L.scale.setScalar(k); L.rotation.y = rot; grp.add(L);
    const c = new THREE.CylinderGeometry(4.0 * k, 4.4 * k, 22 * k, 12); c.translate(x, y + 11 * k, z); this.solid(c);
    return L;
  }
  // ------------------------------------------------------------------ the oldest oak and its roots through the dais
  oak(S) {
    const W = this.world, O = S.oak, G = S.great, y = W.h(O.x, O.z), grp = new THREE.Group(), R = this.R;
    this.bigTrunk(grp, O.x, y - 1.2, O.z, 1.18, Math.atan2(G.x - O.x, G.z - O.z));
    const roots = [], toA = Math.atan2(G.z - O.z, G.x - O.x);
    for (let k = 0; k < 11; k++) {
      const through = k < 3, a = through ? toA + (k - 1) * 0.16 : toA + 0.6 + k * 0.52 + (R() - 0.5) * 0.2, L = through ? Math.hypot(G.x - O.x, G.z - O.z) + 12 : 12 + R() * 14;
      const pts = []; for (let i = 0; i <= 7; i++) { const t = i / 7, r = 3.5 + t * L, x = O.x + Math.cos(a + Math.sin(t * 3 + k) * 0.08) * r, z = O.z + Math.sin(a + Math.sin(t * 3 + k) * 0.08) * r;
        let up = 1.8 * (1 - t) + 0.25 + Math.max(0, Math.sin(t * 9 + k)) * 0.35;
        if (through) { const dd = Math.hypot(x - G.x, z - G.z); if (dd < 5.6) up = -0.15 + (dd / 5.6) * 0.4; }   // it runs under the dais, its back showing at the step
        pts.push(V3(x, W.h(x, z) + up, z)); }
      roots.push(tube(pts, through ? 1.0 : 0.85, 0.28, { seg: 30, radial: 9, flare: 0.5 })); }
    const g = merge(roots); grp.add(new THREE.Mesh(g, this.bark));
    // gold motes round the dais roots once the altar is lit (main.js lights it; the chapter sets this.oakLit)
    this.add(O.x, O.z, 60, grp);
  }
  // ------------------------------------------------------------------ the fallen belfry: its stump and its stones
  belfry(S) {
    const W = this.world, T = S.tower, y = W.h(T.x, T.z), grp = new THREE.Group(), R = this.R;
    const boxes = [], H = [7.5, 4.2, 6.1, 3.0];
    // four walls, 7 m square, broken off at different heights, a doorway in the side facing the clearing
    for (let s = 0; s < 4; s++) for (let i = 0; i < 6; i++) {
      if (s === 2 && (i === 2 || i === 3)) { boxes.push([s, i, 0, 0.6]); continue; }                // the doorway's sill
      const top = H[s] * (0.7 + 0.3 * Math.abs(Math.sin(i * 2.3 + s))) + (i % 2) * 0.5; for (let lv = 0; lv < top; lv += 1.0) boxes.push([s, i, lv, Math.min(1.0, top - lv)]); }
    const geos = [];
    for (const [s, i, lv, h] of boxes) { const g = new THREE.BoxGeometry(1.2, h * 0.98, 1.15); const u = -3.0 + i * 1.2 + 0.6, off = 3.5;
      const lx = [u, off, -u, -off][s], lz = [-off, u, off, -u][s]; g.rotateY((s % 2) * Math.PI / 2 + (R() - 0.5) * 0.06); g.translate(lx + (R() - 0.5) * 0.08, lv + h / 2, lz + (R() - 0.5) * 0.08); geos.push(g); }
    // the fallen top: drums of stone lying the way it fell, toward the bell
    for (let k = 0; k < 6; k++) { const d = 5.5 + k * 2.6, g = new THREE.BoxGeometry(2.4 - k * 0.12, 1.2, 2.2); g.rotateY(R() * 0.8); g.rotateZ((R() - 0.5) * 0.4); g.translate(-d * 0.98 + (R() - 0.5), 0.45, (R() - 0.5) * 1.6); geos.push(g); }
    const fx = S.knell.x - T.x, fz = S.knell.z - T.z, th = Math.atan2(fz / Math.hypot(fx, fz), -fx / Math.hypot(fx, fz));   // its local -x points at the bell
    const m = merge(geos.map(g => { g.rotateY(th); g.translate(T.x, y - 0.2, T.z); return g; }));
    grp.add(new THREE.Mesh(m, this.stone)); this.solid(m);
    this.add(T.x, T.z, 40, grp);
  }
  // ------------------------------------------------------------------ the town gate, half swallowed by a trunk
  gate(S) {
    const W = this.world, Gt = S.gate, y = W.h(Gt.x, Gt.z), grp = new THREE.Group(), geos = [];
    for (const s of [-1, 1]) { for (let lv = 0; lv < 5; lv++) { const g = new THREE.BoxGeometry(1.5 - lv * 0.03, 0.95, 1.5); g.rotateY(lv * 0.05); g.translate(s * 3.0, lv + 0.47, 0); geos.push(g); } }
    for (let k = 0; k <= 9; k++) { const a = Math.PI * k / 9, g = new THREE.BoxGeometry(1.05, 0.8, 1.4); g.rotateZ(a - Math.PI / 2); g.translate(Math.cos(a) * -3.0, 5.0 + Math.sin(a) * 2.6, 0); geos.push(g); }
    const m = merge(geos.map(g => { g.rotateY(Gt.yaw); g.translate(Gt.x, y - 0.1, Gt.z); return g; }));
    grp.add(new THREE.Mesh(m, this.stone)); this.solid(m);
    const tr = Gt.trunk; this.bigTrunk(grp, tr.x, W.h(tr.x, tr.z) - 1.0, tr.z, 0.72, Gt.yaw + 1.1);
    this.add(Gt.x, Gt.z, 50, grp);
  }
  // ------------------------------------------------------------------ the hollow giant: a shell of a tree, open at the foot
  hollow(S) {
    const W = this.world, Hg = S.hollow, y = W.h(Hg.x, Hg.z) - 0.8, grp = new THREE.Group(), R = this.R;
    const door = Math.atan2(-Hg.z, -Hg.x), HT = 32, ro = 6.6, ri = 5.3, n = 36, m = 22, pos = [], nrm = [], idx = [];
    const rad = (a, t, inner) => (inner ? ri : ro) * (1 + 0.12 * fbm(Math.cos(a) * 1.6 + 3, t * 3 + Math.sin(a) * 1.6, 2)) * (1 + 0.45 * Math.max(0, 0.25 - t) * 4) * (1 - 0.18 * t);
    const gapK = a => Math.abs(((a - door + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.42;
    for (const inner of [false, true]) {
      const base = pos.length / 3;
      for (let i = 0; i <= m; i++) { const t = i / m, h = t * HT; for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2, r = rad(a, t, inner);
        pos.push(Hg.x + Math.cos(a) * r, y + h, Hg.z + Math.sin(a) * r); nrm.push(Math.cos(a) * (inner ? -1 : 1), 0, Math.sin(a) * (inner ? -1 : 1)); } }
      for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = (j + 0.5) / n * Math.PI * 2; if (gapK(a) && i < m * 0.17) continue;          // the doorway at its foot
        const p = base + i * (n + 1) + j, q = p + n + 1; if (inner) idx.push(p, p + 1, q, q, p + 1, q + 1); else idx.push(p, q, p + 1, q, q + 1, p + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setIndex(idx); g.computeVertexNormals();
    grp.add(new THREE.Mesh(g, this.bark)); this.solid(g);
    // broken limbs at the top, and the old roots round the foot
    const limbs = []; for (let k = 0; k < 5; k++) { const a = k * 1.3 + 0.4, p0 = V3(Hg.x + Math.cos(a) * 5, y + HT - 3 - k, Hg.z + Math.sin(a) * 5);
      limbs.push(tube([p0, p0.clone().add(V3(Math.cos(a) * 4, 4 + k * 0.5, Math.sin(a) * 4)), p0.clone().add(V3(Math.cos(a) * 7, 6 + k * 0.4, Math.sin(a) * 7))], 1.2, 0.3, { seg: 12, radial: 7, flare: 0 })); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.2; if (gapK(a)) continue; const pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5, r = 6 + t * 7, x = Hg.x + Math.cos(a) * r, z = Hg.z + Math.sin(a) * r; pts.push(V3(x, W.h(x, z) + 1.4 * (1 - t) + 0.2, z)); }
      limbs.push(tube(pts, 1.0, 0.3, { seg: 16, radial: 7, flare: 0.3 })); }
    grp.add(new THREE.Mesh(merge(limbs), this.bark));
    // amber straylight high inside, and the wind that carries a witch up the chimney
    const lamp = new THREE.PointLight('#ffb060', 8, 26, 1.4); lamp.position.set(Hg.x, y + HT - 6, Hg.z); grp.add(lamp);
    this.wells.push({ x: Hg.x, z: Hg.z, y0: y, top: y + HT + 4, r: 3.8, hollow: true });
    this.hollowTop = y + HT - 5;
    this.add(Hg.x, Hg.z, 60, grp);
  }
  // ------------------------------------------------------------------ the root bridge
  bridge(B) {
    const W = this.world, A = B.a, C = B.b, grp = new THREE.Group(), L = Math.hypot(C.x - A.x, C.z - A.z), dx = (C.x - A.x) / L, dz = (C.z - A.z) / L, sx = -dz, sz = dx;
    // the deck leaves each bank level with it and bows up over the water (gentle at both ends, so a witch steps onto it)
    const hA = W.h(A.x, A.z), hC = W.h(C.x, C.z), deck = t => { const e = t * t * (3 - 2 * t), bow = Math.sin(Math.PI * t) ** 2; return Math.max(hA + (hC - hA) * e + 0.12 + bow * 2.4, B.wl + 1.2 + bow * 0.5); };
    const at = (t, s, up = 0) => V3(A.x + dx * L * t + sx * s, deck(t) + up, A.z + dz * L * t + sz * s);
    const roots = [];
    for (const [s, up, r] of [[-1.0, -0.6, 0.72], [0, -0.7, 0.8], [1.0, -0.6, 0.72], [-0.5, -0.32, 0.55], [0.5, -0.32, 0.55], [-1.6, 0.75, 0.36], [1.6, 0.75, 0.36]]) {
      const pts = []; for (let i = -1; i <= 9; i++) { const t = i / 8, tt = Math.max(-0.12, Math.min(1.12, t)); pts.push(at(tt, s + Math.sin(i * 1.3 + s * 3) * 0.12, up + (i < 0 || i > 8 ? -1.2 : 0))); }
      roots.push(tube(pts, r, r * 0.85, { seg: 36, radial: 8, flare: 0 })); }
    grp.add(new THREE.Mesh(merge(roots), this.bark));
    // the deck the witches walk on (a ribbon along the middle roots' backs)
    const pos = [], idx = [], N = 24; for (let i = 0; i <= N; i++) { const t = i / N; for (const s of [-1.2, 1.2]) { const p = at(t, s, 0.12); pos.push(p.x, p.y, p.z); } if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); dg.setIndex(idx); this.solid(dg);
    this.bridgeMid = at(0.5, 0, 0.6);
    this.add(B.mid.x, B.mid.z, 50, grp);
  }
  // ------------------------------------------------------------------ the Rootway trees: their linked roots glow
  rootTrees(S) {
    const W = this.world, R = this.R;
    for (const t of S.trees) {
      const grp = new THREE.Group(), y = W.h(t.x, t.z);
      if (!t.big) this.bigTrunk(grp, t.x, y - 0.8, t.z, 0.58, R() * 6.28);
      // knotted roots arching out of the ground round its foot, and the way in between two of them
      const knots = []; const rr = t.r + 1.2;
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + 0.3, b = a + 0.5, p0 = V3(t.x + Math.cos(a) * (rr - 1), 0, t.z + Math.sin(a) * (rr - 1)), p2 = V3(t.x + Math.cos(b) * (rr + 2.4), 0, t.z + Math.sin(b) * (rr + 2.4));
        p0.y = W.h(p0.x, p0.z) + 0.6; p2.y = W.h(p2.x, p2.z) - 0.4; const p1 = p0.clone().lerp(p2, 0.5); p1.y += 1.1; knots.push(tube([p0, p1, p2], 0.42, 0.18, { seg: 12, radial: 6, flare: 0 })); }
      grp.add(new THREE.Mesh(merge(knots), this.barkGlow));
      const disc = new THREE.Mesh(new THREE.RingGeometry(t.r + 0.6, t.r + 2.2, 40), glowM('#7affa8', 1.0)); disc.rotation.x = -Math.PI / 2; disc.position.set(t.x, y + 0.35, t.z); disc.material.opacity = 0; grp.add(disc); this.glows.push(disc);
      t.y = y; this.add(t.x, t.z, 70, grp);
    }
  }
  setRootGlow(k) { this.rootGlow = k; this.barkGlow.uniforms.uGlowK.value = k; }
  // ------------------------------------------------------------------ the chapel's straylight: the bell's casting, replayed
  chapelLight(S) {
    const h = S.chapelHouse; if (!h) return; const grp = new THREE.Group(), y = h.y + 0.12;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.8, 32), glowM('#ffc070', 1.2)); pool.rotation.x = -Math.PI / 2; pool.position.set(h.x, y, h.z); pool.userData.always = true; grp.add(pool); this.glows.push(pool);
    const lamp = new THREE.PointLight('#ffc070', 5, 16, 1.5); lamp.position.set(h.x, y + 2.2, h.z); grp.add(lamp); this.chapelLamp = lamp;
    // shadows on the walls: hooded figures pouring the bell, then hauling it up (drawn here; no faces, only hoods and hands)
    this.shadows = [0, 1, 2].map(k => { const c = document.createElement('canvas'); c.width = 256; c.height = 192; drawShadow(c.getContext('2d'), k);
      const t = new THREE.CanvasTexture(c), m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.15), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      const a = h.rot + Math.PI / 2 * (k - 1), d = 2.7 * h.s; m.position.set(h.x + Math.sin(a) * d, y + 1.9, h.z + Math.cos(a) * d); m.rotation.y = a + Math.PI; grp.add(m); return m; });
    this.chapelAt = { x: h.x, z: h.z, r: 4.2 * h.s }; this.replay = { t: -1, cool: 0 };
    this.add(h.x, h.z, 40, grp);
  }
  // ------------------------------------------------------------------ each frame
  updraft(p) { for (const w of this.wells) { const d = Math.hypot(p.x - w.x, p.z - w.z), r = w.r || 2.1; if (d < r && p.y < w.top && p.y > w.y0 - 1) return { k: 1 - Math.max(0, Math.min(1, (d - r * 0.55) / (r * 0.45))), top: w.top, x: w.x, z: w.z }; } return null; }
  update(dt, cam, pp) {
    for (const p of this.parts) p.grp.visible = Math.hypot(cam.x - p.x, cam.z - p.z) < p.r + 700;
    const t = performance.now() / 1000;
    for (const g of this.glows) if (g.material) g.material.opacity = (g.userData.always ? 0.5 : this.rootGlow * 0.2) * (0.7 + 0.3 * Math.sin(t * 1.4 + g.position.x));
    // the straylight's replay, when a witch stands in the chapel
    if (this.replay && pp) { const R = this.replay; R.cool -= dt;
      if (R.t < 0 && R.cool <= 0 && Math.hypot(pp.x - this.chapelAt.x, pp.z - this.chapelAt.z) < this.chapelAt.r) { R.t = 0; R.cool = 40; if (this.onReplay) this.onReplay(); }
      if (R.t >= 0) { R.t += dt; this.shadows.forEach((m, k) => { const a = Math.max(0, Math.min(1, (R.t - k * 3.2) / 0.8)) * Math.max(0, Math.min(1, (k * 3.2 + 4.2 - R.t) / 0.8)); m.material.opacity = a * 0.85; m.position.y += Math.sin(R.t * 2 + k) * 0.002; });
        this.chapelLamp.intensity = 5 + 6 * Math.max(0, Math.sin(R.t * 3)) * (R.t < 10 ? 1 : 0); if (R.t > 10.5) { R.t = -1; this.chapelLamp.intensity = 5; } } }
    return null;
  }
  discover(p) { for (const m of this.marks) if (!this.found.has(m.name) && Math.hypot(p.x - m.x, p.z - m.z) < m.r) { this.found.add(m.name); if (this.onFound) this.onFound(m); return m.say; } return null; }
}

// a shadow play on the chapel wall: k 0, the bell poured into its mould; 1, the bell hauled up on ropes; 2, it rings
function drawShadow(g, k) {
  g.clearRect(0, 0, 256, 192); const grd = g.createRadialGradient(128, 110, 10, 128, 110, 140); grd.addColorStop(0, 'rgba(255,190,110,0.30)'); grd.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = grd; g.fillRect(0, 0, 256, 192);
  g.fillStyle = 'rgba(10,4,2,0.92)';
  const hooded = (x, y, s, lean = 0) => { g.save(); g.translate(x, y); g.rotate(lean); g.beginPath();
    g.moveTo(0, -46 * s); g.bezierCurveTo(14 * s, -44 * s, 18 * s, -26 * s, 16 * s, -14 * s); g.bezierCurveTo(28 * s, 4 * s, 30 * s, 40 * s, 34 * s, 60 * s);
    g.lineTo(-34 * s, 60 * s); g.bezierCurveTo(-30 * s, 40 * s, -28 * s, 4 * s, -16 * s, -14 * s); g.bezierCurveTo(-18 * s, -26 * s, -14 * s, -44 * s, 0, -46 * s); g.fill(); g.restore(); };
  if (k === 0) { hooded(70, 120, 1, 0.12); hooded(186, 122, 0.95, -0.15); g.beginPath(); g.moveTo(96, 92); g.quadraticCurveTo(118, 80, 128, 112); g.lineTo(124, 116); g.quadraticCurveTo(114, 92, 96, 98); g.fill();
    g.beginPath(); g.ellipse(128, 168, 40, 14, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,150,60,0.6)'; g.beginPath(); g.ellipse(128, 164, 26, 6, 0, 0, Math.PI * 2); g.fill(); }
  if (k === 1) { g.fillRect(124, 0, 3, 72); g.beginPath(); g.moveTo(104, 70); g.quadraticCurveTo(126, 62, 148, 70); g.lineTo(156, 118); g.lineTo(96, 118); g.closePath(); g.fill();
    hooded(44, 128, 0.9, -0.3); hooded(212, 128, 0.9, 0.3); g.lineWidth = 3; g.strokeStyle = 'rgba(10,4,2,0.9)'; g.beginPath(); g.moveTo(60, 92); g.lineTo(126, 20); g.lineTo(196, 92); g.stroke(); }
  if (k === 2) { g.beginPath(); g.moveTo(98, 40); g.quadraticCurveTo(128, 26, 158, 40); g.lineTo(170, 104); g.lineTo(86, 104); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,190,110,0.55)'; g.lineWidth = 2; for (let r = 60; r < 130; r += 18) { g.beginPath(); g.arc(128, 74, r, -0.6, 0.6); g.stroke(); g.beginPath(); g.arc(128, 74, r, Math.PI - 0.6, Math.PI + 0.6); g.stroke(); }
    g.fillStyle = 'rgba(10,4,2,0.9)'; hooded(128, 160, 0.7, 0); }
}
