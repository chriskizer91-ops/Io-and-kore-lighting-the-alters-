// Small changes Mirrormere's places make to the land under them, after the region is built (as island.js does for the
// drowned island): the lodge's terrace levelled into the bank, the spring's basin dug, a pad under the nest, and no
// long grass growing up through floors, basins and stones.
//   shapeGround(W, U, x, z, reach, fn)   fn(x, z, h) -> the new height (or h); the terrain pieces round it are rebuilt
//   keepGrassOff(W, U, x, z, reach, k)   k(x, z) -> 0..1, how much grass (and flowers) may stay there
import * as THREE from 'three';

function cells(W, x, z, reach, each) {
  const N = W.N, st = W.STEP, H0 = W.HALF;
  const i0 = Math.max(0, Math.floor((x - reach + H0) / st)), i1 = Math.min(N - 1, Math.ceil((x + reach + H0) / st));
  const j0 = Math.max(0, Math.floor((z - reach + H0) / st)), j1 = Math.min(N - 1, Math.ceil((z + reach + H0) / st));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) each(j * N + i, -H0 + i * st, -H0 + j * st);
}
export function shapeGround(W, U, x, z, reach, fn) {
  const HM = W.HM, hTex = U.uH.value, h16 = hTex && hTex.image.data instanceof Uint16Array ? hTex.image.data : null; let changed = 0;
  cells(W, x, z, reach, (ix, px, pz) => { const h = HM[ix], H = fn(px, pz, h); if (H !== h && Number.isFinite(H)) { HM[ix] = H; if (h16) h16[ix] = THREE.DataUtils.toHalfFloat(H); changed++; } });
  if (!changed) return 0;
  if (hTex) hTex.needsUpdate = true;
  const st = W.STEP, H0 = W.HALF, N = W.N;
  for (const c of W.chunks) {
    const cx0 = -H0 + c.i0 * st, cx1 = -H0 + c.i1 * st, cz0 = -H0 + c.j0 * st, cz1 = -H0 + c.j1 * st;
    if (cx1 < x - reach || cx0 > x + reach || cz1 < z - reach || cz0 > z + reach) continue;
    for (let l = 0; l < 4; l++) W.dropLod(c, l);
    let lo = 1e9, hi = -1e9; for (let j = c.j0; j <= c.j1; j += 2) for (let i = c.i0; i <= c.i1; i += 2) { const h = HM[j * N + i]; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    c.lo = lo - 3; c.hi = hi + 1; c.box.min.y = c.lo; c.box.max.y = c.hi;
    W.buildLod(c, 2); W.buildLod(c, 3);
  }
  return changed;
}
export function keepGrassOff(W, U, x, z, reach, k) {
  const BM = W.BM; if (!BM) return;
  cells(W, x, z, reach, (ix, px, pz) => { const f = Math.max(0, Math.min(1, k(px, pz))); if (f < 1) { BM[ix * 4] = Math.round(BM[ix * 4] * f); BM[ix * 4 + 2] = Math.round(BM[ix * 4 + 2] * f); } });
  if (U.uB && U.uB.value) U.uB.value.needsUpdate = true;
}
export const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
