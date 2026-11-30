// The drowned island in the middle of the Mirror: once the island the great altar stood on, now a hand's depth under
// the lake. The lake bed is raised here (a rocky shelf a witch can wade on, knee-deep), the great altar's dais sits on it
// with its star floor just under the water and its arch standing out of the lake, and broken pillars of the old
// island's ring show above the surface. The dais and the pillars are solid (the witches can step up onto the dais).
import * as THREE from 'three';
import { fbm, noise } from '../../noise.js';

const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// the great altar's measured steps (altars2/baked/great.js META): radius and height of each step above its base
const STEPS = [{ R: 4.7, y: 0.24 }, { R: 4.25, y: 0.48 }, { R: 3.8, y: 0.72 }], TOP = { R: 0.79, y: 1.66 };

export function raiseIsland(W, U, I, WL) {
  const base = I.base = WL - 0.85;                     // knee-deep: wading, not swimming (main.js swims below WL - 0.9)
  const N = W.N, st = W.STEP, H0 = W.HALF, HM = W.HM, R = I.r, reach = R + 30;
  const hTex = U.uH.value, h16 = hTex && hTex.image.data instanceof Uint16Array ? hTex.image.data : null;
  const i0 = Math.max(0, Math.floor((I.x - reach + H0) / st)), i1 = Math.min(N - 1, Math.ceil((I.x + reach + H0) / st));
  const j0 = Math.max(0, Math.floor((I.z - reach + H0) / st)), j1 = Math.min(N - 1, Math.ceil((I.z + reach + H0) / st));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = -H0 + i * st, z = -H0 + j * st, dx = x - I.x, dz = z - I.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
    const edge = R * (1 + 0.22 * (noise(Math.cos(a) * 2 + 7, Math.sin(a) * 2) - 0.5) * 2);
    let h = base + fbm(x * 0.2, z * 0.2, 2) * 0.12 + Math.max(0, fbm(x * 0.06 + 9, z * 0.06, 2)) * 0.5 * sm(R * 0.4, R, d);  // rocky, a few rocks nearly out
    // under the dais: just below each step's top, so the land never pokes through the stone
    if (d < STEPS[0].R + 0.2) { const s = d < STEPS[2].R ? STEPS[2] : d < STEPS[1].R ? STEPS[1] : STEPS[0]; h = base + s.y - 0.06; }
    const k = sm(edge, edge + 26, d), ix = j * N + i;
    const H = d < STEPS[0].R + 0.2 ? h : Math.max(HM[ix], h * (1 - k) + HM[ix] * k);   // the shelf falls away into the lake's bowl
    if (H !== HM[ix]) { HM[ix] = H; if (h16) h16[ix] = THREE.DataUtils.toHalfFloat(H); }
  }
  if (hTex) hTex.needsUpdate = true;
  for (const c of W.chunks) {
    const cx0 = -H0 + c.i0 * st, cx1 = -H0 + c.i1 * st, cz0 = -H0 + c.j0 * st, cz1 = -H0 + c.j1 * st;
    if (cx1 < I.x - reach || cx0 > I.x + reach || cz1 < I.z - reach || cz0 > I.z + reach) continue;
    for (let l = 0; l < 4; l++) W.dropLod(c, l);
    let lo = 1e9, hi = -1e9; for (let j = c.j0; j <= c.j1; j += 2) for (let i = c.i0; i <= c.i1; i += 2) { const h = HM[j * N + i]; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    c.lo = lo - 3; c.hi = hi + 1; c.box.min.y = c.lo; c.box.max.y = c.hi;
    W.buildLod(c, 2); W.buildLod(c, 3);
  }
  return base;
}

// the dais and the centre stone as solid shapes (ten-sided prisms), for the witches to stand on and bump into
export function daisSolids(solids, I, rot = 0) {
  const prism = (r, y0, y1) => { const g = new THREE.CylinderGeometry(r, r, y1 - y0, 10, 1, false); g.rotateY(rot + Math.PI / 10); g.translate(I.x, I.base + (y0 + y1) / 2, I.z); return g; };
  for (const s of STEPS) solids.add(prism(s.R * 0.97, -0.6, s.y));
  solids.add(prism(TOP.R, STEPS[2].y, TOP.y));
}

// broken pillars of the old island's ring, standing out of the water (celadon stone, as the great altar's)
export function pillars(scene, solids, I, WL) {
  const mat = new THREE.MeshStandardMaterial({ color: '#6f948a', roughness: 0.92, metalness: 0.02, flatShading: true });
  const grp = new THREE.Group(); let tris = 0;
  for (let k = 0; k < 9; k++) {
    if (k === 4) continue;                                                 // the gap: the way in, facing the stones
    const a = I.face + Math.PI + (k - 4) * 0.62, r = I.r + 1.5 + (k % 2) * 1.2, x = I.x + Math.sin(a) * r, z = I.z + Math.cos(a) * r;
    const ht = 1.6 + ((k * 37) % 11) / 11 * 2.6, g = new THREE.CylinderGeometry(0.42, 0.5, ht, 10, 4);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), top = y > ht / 2 - 0.01; p.setX(i, p.getX(i) * (1 + 0.05 * Math.sin(i * 3.1))); p.setZ(i, p.getZ(i) * (1 + 0.05 * Math.cos(i * 2.3))); if (top) p.setY(i, y - Math.abs(Math.sin(i * 7.3 + k)) * 0.5); }
    g.computeVertexNormals(); g.translate(x, I.base - 0.2 + ht / 2, z);
    const m = new THREE.Mesh(g, mat); grp.add(m); solids.add(g); tris += g.index.count / 3;
    if (k % 3 === 0) { const cap = new THREE.BoxGeometry(1.3, 0.35, 0.6); cap.rotateY(a + 0.4); cap.rotateZ(0.5); cap.translate(x + 0.6, I.base + 0.1, z + 0.4); grp.add(new THREE.Mesh(cap, mat)); tris += 12; }
  }
  scene.add(grp); return { grp, tris };
}
export { STEPS };
