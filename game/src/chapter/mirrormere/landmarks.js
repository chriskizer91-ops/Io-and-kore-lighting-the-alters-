// Mirrormere's places to find (docs/lore/3-places.md 2): the moon-watchers' lodge (a ruin, straylight in its round
// window), its long jetties, the drowned village under the east shore, the lookout cairns on the crater rim, the Pearl
// Spring, and the Heron Queen's nest. Built from simple shapes in the valley's kit style (they are a first pass: the
// lodge and the village are on the list for the model pass, docs/slips/chapter2.md). The jetties and the lodge's floor
// are solid, so the witches can walk out over the water.
import * as THREE from 'three';
import { fbm } from '../../noise.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const stoneM = new THREE.MeshStandardMaterial({ color: '#6c7c78', roughness: 0.95, flatShading: true });
const darkStoneM = new THREE.MeshStandardMaterial({ color: '#4a5654', roughness: 0.95, flatShading: true });
const woodM = new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.92, flatShading: true });
const greyWoodM = new THREE.MeshStandardMaterial({ color: '#6a625a', roughness: 0.95, flatShading: true });
const glowM = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

function box(grp, mat, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { const g = new THREE.BoxGeometry(w, h, d); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); grp.add(m); return m; }
// a ragged stone wall segment: a box whose top edge is broken
function wall(grp, mat, w, h, d, x, y, z, ry, seed) {
  const g = new THREE.BoxGeometry(w, h, d, Math.max(2, Math.round(w * 2)), 3, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i); if (py > h / 2 - 0.01) p.setY(i, py - Math.abs(fbm(px * 0.8 + seed, seed, 2)) * h * 0.9); p.setX(i, px + fbm(px + seed, py, 2) * 0.05); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.position.set(x, y + h / 2, z); m.rotation.y = ry; grp.add(m); return m;
}

// once a place is built (and its solids taken), its plain stone and wood pieces are merged into one mesh per material,
// so the jetties' hundreds of boards cost a handful of draws (the glowing panes and lamps stay as they are)
function mergeStatic(grp) {
  grp.updateMatrixWorld(true);
  const inv = grp.matrixWorld.clone().invert(), by = new Map(), drop = [];
  grp.traverse(m => {
    if (!m.isMesh || !m.material || !m.material.isMeshStandardMaterial) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(g); drop.push(m);
  });
  for (const m of drop) m.removeFromParent();
  for (const [mat, list] of by) { const g = mergeGeometries(list); if (g) grp.add(new THREE.Mesh(g, mat)); for (const x of list) x.dispose(); }
}

export class Landmarks {
  // o: { scene, solids, world, WL, S (the sites) }
  constructor(o) {
    Object.assign(this, o); this.marks = []; this.found = new Set(); this.wells = []; this.parts = []; this.tris = 0; this.lights = [];
    const { S, world: W } = o;
    this.lodge(S.lodge); for (const j of S.jetties) this.jetty(j);
    this.village(S.village); this.spring(S.spring); this.nest(S.nest);
    S.cairns.forEach((c, i) => this.cairn(c, i));
    this.grp = new THREE.Group(); for (const p of this.parts) this.grp.add(p.grp); o.scene.add(this.grp);
    this.grp.traverse(m => { if (m.isMesh && m.geometry.index) this.tris += m.geometry.index.count / 3; else if (m.isMesh) this.tris += m.geometry.attributes.position.count / 3; });
  }
  add(x, z, r, build, mark) { const grp = new THREE.Group(); grp.position.set(x, 0, z); build(grp); mergeStatic(grp); grp.updateMatrixWorld(true); this.parts.push({ grp, x, z, r }); if (mark) this.marks.push({ x, z, r: mark.r || 16, name: mark.name, say: mark.say, high: mark.high, under: mark.under }); return grp; }
  solid(grp) { grp.updateMatrixWorld(true); grp.traverse(m => { if (m.isMesh && !m.userData.noSolid) { const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); this.solids.add(g); } }); }
  // the moon-watchers' lodge: a round-ended stone hall, roofless, one round window in its lake wall where straylight pools
  lodge(L) {
    const W = this.world, y = W.h(L.x, L.z);
    this.add(L.x, L.z, 30, grp => {
      grp.position.y = y; grp.rotation.y = L.yaw;
      box(grp, darkStoneM, 9.6, 0.4, 7.2, 0, 0.1, 0);                                  // the floor
      wall(grp, stoneM, 9.6, 4.2, 0.6, 0, 0, -3.6, 0, 1); wall(grp, stoneM, 9.6, 3.2, 0.6, 0, 0, 3.6, 0, 2);
      wall(grp, stoneM, 0.6, 3.6, 7.2, -4.8, 0, 0, 0, 3); wall(grp, stoneM, 0.6, 2.4, 3.0, 4.8, 0, -2.1, 0, 4);  // the lake end is half fallen
      for (const s of [-1, 1]) box(grp, greyWoodM, 0.25, 0.25, 7.6, s * 2.4, 3.9, 0, 0, 0.1 * s, 0.05);           // two roof beams left
      // the round window in the lake wall, and its straylight
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.16, 8, 24), stoneM); ring.position.set(0, 2.6, 3.62); grp.add(ring);
      const pane = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), glowM('#bfe0ff')); pane.position.set(0, 2.6, 3.6); pane.userData.noSolid = true; grp.add(pane); this.lights.push(pane);
      const pl = new THREE.PointLight('#bfe0ff', 6, 14, 1.6); pl.position.set(0, 2.6, 2.6); grp.add(pl);
      // the watchers' bench and a fallen telescope stand
      box(grp, greyWoodM, 3, 0.15, 0.6, 0, 0.75, 2.4); box(grp, woodM, 0.12, 1.6, 0.12, 2.6, 0.9, 1.6, 0, 0.5, 0.3);
      this.solid(grp);
    }, { name: "The moon-watchers' lodge", r: 14, say: "The moon-watchers' lodge. Its round window still holds a little light." });
  }
  // a long jetty out over the water on posts; its boards are solid
  jetty(J) {
    const W = this.world, WL = this.WL;
    this.add(J.x, J.z, J.len + 10, grp => {
      grp.position.y = WL + 0.55; grp.rotation.y = J.yaw;
      const n = Math.round(J.len / 0.55);
      for (let i = 0; i < n; i++) { if (i > n * 0.55 && (i * 7) % 11 === 0) continue; const b = box(grp, i % 5 ? greyWoodM : woodM, 2.2, 0.09, 0.48, ((i * 13) % 5 - 2) * 0.01, 0, i * 0.55); b.rotation.y = ((i * 31) % 7 - 3) * 0.004; }
      for (let i = 0; i < n * 0.55 / 2.6; i++) for (const s of [-1.05, 1.05]) { const p = box(grp, woodM, 0.16, 3.4, 0.16, s, -1.4, i * 2.6); p.userData.noSolid = true; }
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), glowM('#ffd890')); lamp.position.set(1.0, 1.4, n * 0.55 - 1); lamp.userData.noSolid = true; grp.add(lamp);
      box(grp, woodM, 0.12, 1.4, 0.12, 1.0, 0.7, n * 0.55 - 1).userData.noSolid = true;
      this.solid(grp);
    }, this.marks.some(m => m.name === 'The long jetties') ? null : { name: 'The long jetties', r: 10, say: 'The lodge jetties, reaching out over the Mirror. Fishers stood here once.' });
  }
  // the drowned village: a few low houses under the water off the east shore (Reedbreath)
  village(V) {
    const W = this.world;
    this.add(V.x, V.z, 40, grp => {
      for (let k = 0; k < 6; k++) {
        const a = k * 1.1, r = 6 + (k % 3) * 7, x = Math.cos(a) * r, z = Math.sin(a) * r, y = W.h(V.x + x, V.z + z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = a * 1.7; grp.add(g);
        wall(g, darkStoneM, 5, 2.2, 0.4, 0, 0, -2, 0, k); wall(g, darkStoneM, 5, 1.6, 0.4, 0, 0, 2, 0, k + 5); wall(g, darkStoneM, 0.4, 2, 4, -2.5, 0, 0, 0, k + 9);
        box(g, greyWoodM, 0.2, 0.2, 5, 0.5, 2.1, 0, 0, 0.3, 0.6);
      }
    }, { name: 'The drowned village', r: 22, under: true, say: 'The drowned village. Doorways under the water, and fish where the hearths were.' });
  }
  // the Pearl Spring: a ring of pale stones round a pool that shines like the inside of a shell
  spring(P) {
    const W = this.world, y = W.h(P.x, P.z);
    this.add(P.x, P.z, 20, grp => {
      grp.position.y = y;
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, s = 0.5 + ((k * 7) % 5) * 0.12; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), stoneM); m.position.set(Math.cos(a) * 2.6, s * 0.3, Math.sin(a) * 2.6); m.rotation.set(k, k * 2, 0); grp.add(m); }
      const pool = new THREE.Mesh(new THREE.CircleGeometry(2.3, 32), new THREE.MeshStandardMaterial({ color: '#cfe0ea', roughness: 0.08, metalness: 0.6, emissive: new THREE.Color('#9fc8e0'), emissiveIntensity: 0.6 }));
      pool.rotation.x = -Math.PI / 2; pool.position.y = 0.12; pool.userData.noSolid = true; grp.add(pool); this.lights.push(pool);
      const pl = new THREE.PointLight('#e0f0ff', 5, 12, 1.6); pl.position.y = 1.2; grp.add(pl);
    }, { name: 'The Pearl Spring', r: 10, say: 'The Pearl Spring. The water shines like the inside of a shell.' });
  }
  // the Heron Queen's nest: a great ring of sticks and reeds on the bank above her bay
  nest(N) {
    const W = this.world, y = W.h(N.x, N.z);
    this.add(N.x, N.z, 16, grp => {
      grp.position.y = y;
      for (let k = 0; k < 70; k++) { const a = k * 2.4, r = 2.2 + (k % 5) * 0.35, len = 2 + (k % 4) * 0.6; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, len, 4), k % 3 ? greyWoodM : woodM); m.position.set(Math.cos(a) * r, 0.3 + (k % 6) * 0.12, Math.sin(a) * r); m.rotation.set(Math.PI / 2 + Math.sin(k) * 0.4, a + Math.PI / 2 + Math.cos(k * 3) * 0.6, 0); grp.add(m); }
    }, { name: "The Heron Queen's nest", r: 9, say: "The Heron Queen's nest: sticks and reeds as big as a cart, with feathers like grey cloaks." });
  }
  // a lookout cairn on the crater rim: stacked stones with a cap stone, a long view of the Mirror
  cairn(C, i) {
    const W = this.world, y = W.h(C.x, C.z);
    this.add(C.x, C.z, 12, grp => {
      grp.position.y = y;
      let h = 0; for (let k = 0; k < 7; k++) { const s = 0.9 - k * 0.1, m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), k % 2 ? stoneM : darkStoneM); m.scale.y = 0.55; m.position.set(Math.sin(k * 2) * 0.1, h + s * 0.4, Math.cos(k * 3) * 0.1); m.rotation.y = k; grp.add(m); h += s * 0.6; }
    }, { name: ['The east lookout', 'The south lookout', 'The west lookout'][i] || 'A lookout cairn', r: 10, high: true, say: 'A lookout cairn on the crater rim. The whole Mirror lies below.' });
  }
  updraft(p) { for (const w of this.wells) { const d = Math.hypot(p.x - w.x, p.z - w.z); if (d < 2.1 && p.y < w.top && p.y > w.y0 - 1) return { k: 1 - Math.max(0, Math.min(1, (d - 1.2) / 0.9)), top: w.top, x: w.x, z: w.z }; } return null; }
  update(dt, cam) { for (const p of this.parts) p.grp.visible = Math.hypot(cam.x - p.x, cam.z - p.z) < p.r + 420; for (const l of this.lights) if (l.material) l.material.opacity = 0.7 + 0.2 * Math.sin(performance.now() / 700); return null; }
  discover(p) { for (const m of this.marks) if (!this.found.has(m.name) && Math.hypot(p.x - m.x, p.z - m.z) < m.r && (!m.under || p.y < this.WL - 1.4)) { this.found.add(m.name); if (this.onFound) this.onFound(m); return m.say; } return null; }
}
