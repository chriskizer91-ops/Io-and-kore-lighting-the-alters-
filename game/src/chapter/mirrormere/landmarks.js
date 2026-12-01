// Mirrormere's places to find (docs/lore/3-places.md 2): the moon-watchers' lodge (a ruin, straylight in its round
// window), its long jetties, the drowned village under the east shore, the lookout cairns on the crater rim, the Pearl
// Spring, and the Heron Queen's nest. Each wears its proper model (slip mirrormere2, by CLAUDE.md's rules: a source
// model of millions of triangles baked onto a light game model, painted from Chris's photos: ./places/, viewer page
// ./places/viewer/places-viewer.html). Every place keeps the first pass's spot, size and use: the jetties' planks and the
// lodge's floor are solid, so the witches can walk out over the water; the marks (names, what is said) are the same.
// Near and far models swap with distance; the jetties' pieces are drawn as one instanced mesh per piece.
import * as THREE from 'three';
import LODGE from './places/baked/lodge.baked.js';
import JETTY from './places/baked/jetty.baked.js';
import VILLAGE from './places/baked/village.baked.js';
import CAIRN from './places/baked/cairn.baked.js';
import SPRING from './places/baked/spring.baked.js';
import NEST from './places/baked/nest.baked.js';
import { placeMesh, placeInstances, Lod } from './places/model.js';
import { propGeometry } from '../../props/baked.js';
import { jettyLayout } from './places/jetty.js';
import { shapeGround, keepGrassOff, smooth } from './places/ground.js';
import { pearlWater } from './places/water.js';

const WIN = { cx: 1.4, cy: 2.6, rin: 0.6, z: 3.3 };          // the round window in the lodge's frame (places/pieces/lodge.mjs WIN)
const TERRACE = { a: 5.4, b: 4.3, down: 2.6 };                // the lodge's terrace: half length, half width, how deep it goes
const glowM = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

// the window's straylight: brightest at the rim of the opening, thin in the middle (so the lake shows through it)
let STRAY = null;
function straylight() {
  if (!STRAY) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 8, 64, 64, 64);
    gr.addColorStop(0, 'rgba(191,224,255,0.10)'); gr.addColorStop(0.7, 'rgba(191,224,255,0.28)'); gr.addColorStop(0.95, 'rgba(220,240,255,0.75)'); gr.addColorStop(1, 'rgba(220,240,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); STRAY = new THREE.CanvasTexture(c); }
  return new THREE.MeshBasicMaterial({ map: STRAY, color: new THREE.Color('#bfe0ff').multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
}

export class Landmarks {
  // o: { scene, solids, world, WL, S (the sites), U (shared uniforms), preset }
  constructor(o) {
    Object.assign(this, o); this.marks = []; this.found = new Set(); this.wells = []; this.parts = []; this.tris = 0; this.lights = []; this.lods = [];
    const { S } = o;
    this.phone = o.preset === 'phone';
    this.lodge(S.lodge); S.jetties.forEach((j, i) => this.jetty(j, i));
    this.village(S.village); this.spring(S.spring); this.nest(S.nest);
    S.cairns.forEach((c, i) => this.cairn(c, i));
    this.grp = new THREE.Group(); for (const p of this.parts) this.grp.add(p.grp); o.scene.add(this.grp);
  }
  add(x, z, r, build, mark) { const grp = new THREE.Group(); grp.position.set(x, 0, z); build(grp); grp.updateMatrixWorld(true); this.parts.push({ grp, x, z, r }); if (mark) this.marks.push({ x, z, r: mark.r || 16, name: mark.name, say: mark.say, high: mark.high, under: mark.under }); return grp; }
  // a baked place's near and far models at one spot (swapped at `swap` metres; the phone swaps sooner)
  lod(grp, D, group, at, swap, mat = {}) {
    const near = placeMesh(D, group, 0, mat), far = placeMesh(D, group, 1, mat), L = new Lod(near, far, at, swap * (this.phone ? 0.7 : 1));
    grp.add(L.grp); this.lods.push(L); this.tris += near ? near.userData.tris : 0; return L;
  }
  // solid: the far model, where it stands (to stand on and bump into)
  solidOf(D, group, M) { const g = propGeometry(D, group, 1); if (!g) return; const c = g.clone(); c.applyMatrix4(M); this.solids.add(c); }

  // ---------------------------------------------------------------- the moon-watchers' lodge, on its terrace
  lodge(L) {
    const W = this.world, y = W.h(L.x, L.z), cy = Math.cos(L.yaw), sy = Math.sin(L.yaw);
    const local = (x, z) => { const dx = x - L.x, dz = z - L.z; return [dx * cy - dz * sy, dx * sy + dz * cy]; };   // world -> the lodge's frame
    // the ground: level under the terrace; round it never above the flags close by (rising 1:1 further out, the bank cut
    // back behind the lodge) and, right at the terrace's sides, not below its foot (so it does not stand on air)
    shapeGround(W, this.U, L.x, L.z, 16, (x, z, h) => {
      const [a, b] = local(x, z), d = Math.max(Math.abs(a) - TERRACE.a, Math.abs(b) - TERRACE.b);
      if (d <= 0.15) return y - 0.12;
      const lo = y - TERRACE.down + 0.3 - 40 * smooth(0.4, 2.2, d), hi = y + 0.3 + 1.1 * d;
      return Math.min(Math.max(h, lo), hi);
    });
    keepGrassOff(W, this.U, L.x, L.z, 12, (x, z) => { const [a, b] = local(x, z); return smooth(0.0, 1.2, Math.max(Math.abs(a) - TERRACE.a, Math.abs(b) - TERRACE.b)); });
    this.add(L.x, L.z, 30, grp => {
      grp.position.y = y; grp.rotation.y = L.yaw; grp.updateMatrixWorld(true);
      this.lod(grp, LODGE, 'body', { x: L.x, z: L.z }, 90, { glow: 0.55 });
      this.solidOf(LODGE, 'body', grp.matrixWorld);
      // the round window's straylight: a pale pane in the opening, and its light on the flags
      const pane = new THREE.Mesh(new THREE.CircleGeometry(WIN.rin - 0.02, 32), straylight()); pane.position.set(WIN.cx, WIN.cy, WIN.z); grp.add(pane); this.lights.push(pane);
      const pl = new THREE.PointLight('#bfe0ff', 6, 14, 1.6); pl.position.set(WIN.cx, WIN.cy, WIN.z - 1.0); grp.add(pl);
    }, { name: "The moon-watchers' lodge", r: 14, say: "The moon-watchers' lodge. Its round window still holds a little light." });
  }
  // ---------------------------------------------------------------- a long jetty out over the water on posts; its planks are solid
  jetty(J, k) {
    const WL = this.WL, Lay = jettyLayout(J.len, 7 + k * 13);
    this.add(J.x, J.z, J.len + 10, grp => {
      grp.position.y = WL + 0.55; grp.rotation.y = J.yaw; grp.updateMatrixWorld(true);
      const mid = { x: J.x + Math.sin(J.yaw) * J.len / 2, z: J.z + Math.cos(J.yaw) * J.len / 2 };
      for (const [g, list] of Object.entries(Lay.groups)) {
        const near = placeInstances(JETTY, g, 0, list), far = placeInstances(JETTY, g, 1, list);
        const L = new Lod(near, far, mid, (J.len / 2 + 45) * (this.phone ? 0.75 : 1)); grp.add(L.grp); this.lods.push(L); this.tris += near ? near.userData.tris : 0;
      }
      // the planks to walk on: the first pass's boards, as solid boxes (not drawn)
      for (const b of Lay.solids) { const g = new THREE.BoxGeometry(b.w, b.h, b.d); g.rotateY(b.ry); g.translate(b.x, b.y, b.z); g.applyMatrix4(grp.matrixWorld); this.solids.add(g); }
      // the lantern on the last post, still lit
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glowM('#ffd890')); lamp.position.fromArray(Lay.lamp); grp.add(lamp);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), glowM('#ffc870')); halo.material.opacity = 0.22; halo.position.fromArray(Lay.lamp); grp.add(halo);
    }, this.marks.some(m => m.name === 'The long jetties') ? null : { name: 'The long jetties', r: 10, say: 'The lodge jetties, reaching out over the Mirror. Fishers stood here once.' });
  }
  // ---------------------------------------------------------------- the drowned village: houses under the water off the east shore (Reedbreath)
  village(V) {
    const W = this.world;
    this.add(V.x, V.z, 40, grp => {
      for (let k = 0; k < 6; k++) {
        const a = k * 1.1, r = 6 + (k % 3) * 7, x = Math.cos(a) * r, z = Math.sin(a) * r, y = W.h(V.x + x, V.z + z), g = new THREE.Group();
        g.position.set(x, y, z); g.rotation.y = a * 1.7; grp.add(g); g.updateMatrixWorld(true);
        this.lod(g, VILLAGE, k % 2 ? 'houseB' : 'houseA', { x: V.x + x, z: V.z + z }, 55);
      }
      // the chest at the village's middle (the Mist-Silk Robe is folded in it)
      const c = new THREE.Group(); c.position.set(0, W.h(V.x, V.z), 0); c.rotation.y = 0.6; grp.add(c); this.lod(c, VILLAGE, 'chest', { x: V.x, z: V.z }, 40);
    }, { name: 'The drowned village', r: 22, under: true, say: 'The drowned village. Doorways under the water, and fish where the hearths were.' });
  }
  // ---------------------------------------------------------------- the Pearl Spring: pale stones round a pool that shines like the inside of a shell
  spring(P) {
    const W = this.world, y = W.h(P.x, P.z);
    shapeGround(W, this.U, P.x, P.z, 4.5, (x, z, h) => { const d = Math.hypot(x - P.x, z - P.z); return d < 2.5 ? Math.min(h, y - 0.62) : d < 3.3 ? Math.min(h, y - 0.62 + 0.62 * smooth(2.5, 3.3, d)) : h; });
    keepGrassOff(W, this.U, P.x, P.z, 5, (x, z) => smooth(3.0, 3.8, Math.hypot(x - P.x, z - P.z)));
    this.add(P.x, P.z, 20, grp => {
      grp.position.y = y; grp.updateMatrixWorld(true);
      this.lod(grp, SPRING, 'body', { x: P.x, z: P.z }, 45, { glow: 0.5, glowCol: '#d8ecff' });
      const pool = new THREE.Mesh(new THREE.CircleGeometry(2.3, 48).rotateX(-Math.PI / 2), pearlWater(2.3, P)); pool.position.y = 0.02; pool.renderOrder = 1; grp.add(pool);
      const pl = new THREE.PointLight('#e0f0ff', 5, 12, 1.6); pl.position.y = 1.2; grp.add(pl);
    }, { name: 'The Pearl Spring', r: 10, say: 'The Pearl Spring. The water shines like the inside of a shell.' });
  }
  // ---------------------------------------------------------------- the Heron Queen's nest: a great mound of sticks and reeds on the bank above her bay
  nest(N) {
    const W = this.world, y = W.h(N.x, N.z);
    shapeGround(W, this.U, N.x, N.z, 9, (x, z, h) => { const d = Math.hypot(x - N.x, z - N.z), k = smooth(3.2, 8, d); return h * k + (y - 0.08) * (1 - k); });   // a pad under it, eased into the bank
    keepGrassOff(W, this.U, N.x, N.z, 5, (x, z) => smooth(3.0, 4.0, Math.hypot(x - N.x, z - N.z)));
    this.add(N.x, N.z, 16, grp => {
      grp.position.y = y; grp.rotation.y = 0.7; grp.updateMatrixWorld(true);
      this.lod(grp, NEST, 'body', { x: N.x, z: N.z }, 50);
    }, { name: "The Heron Queen's nest", r: 9, say: "The Heron Queen's nest: sticks and reeds as big as a cart, with feathers like grey cloaks." });
  }
  // ---------------------------------------------------------------- a lookout cairn on the crater rim: stacked stones with a cap stone, a long view of the Mirror
  cairn(C, i) {
    const W = this.world, y = W.h(C.x, C.z);
    keepGrassOff(W, this.U, C.x, C.z, 2.5, (x, z) => smooth(1.0, 1.9, Math.hypot(x - C.x, z - C.z)));
    this.add(C.x, C.z, 12, grp => {
      grp.position.y = y; grp.rotation.y = i * 2.1 + 0.4; grp.updateMatrixWorld(true);
      this.lod(grp, CAIRN, 'body', { x: C.x, z: C.z }, 40);
    }, { name: ['The east lookout', 'The south lookout', 'The west lookout'][i] || 'A lookout cairn', r: 10, high: true, say: 'A lookout cairn on the crater rim. The whole Mirror lies below.' });
  }
  updraft(p) { for (const w of this.wells) { const d = Math.hypot(p.x - w.x, p.z - w.z); if (d < 2.1 && p.y < w.top && p.y > w.y0 - 1) return { k: 1 - Math.max(0, Math.min(1, (d - 1.2) / 0.9)), top: w.top, x: w.x, z: w.z }; } return null; }
  update(dt, cam) {
    for (const p of this.parts) p.grp.visible = Math.hypot(cam.x - p.x, cam.z - p.z) < p.r + 420;
    for (const L of this.lods) L.update(cam);
    for (const l of this.lights) if (l.material) l.material.opacity = 0.42 + 0.14 * Math.sin(performance.now() / 700);
    return null;
  }
  discover(p) { for (const m of this.marks) if (!this.found.has(m.name) && Math.hypot(p.x - m.x, p.z - m.z) < m.r && (!m.under || p.y < this.WL - 1.4)) { this.found.add(m.name); if (this.onFound) this.onFound(m); return m.say; } return null; }
}
