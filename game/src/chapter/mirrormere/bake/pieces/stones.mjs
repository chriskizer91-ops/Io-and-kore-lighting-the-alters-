// The three standing stones of the Still Mere (Mirrormere's rite prop, docs/lore/4-things-to-find.md: "three turning
// standing stones with carved signs"). Square-cut pillars of pale green-grey stone, weathered, each carved on its four
// sides with a sign and its reflection's twin (./../glyphs.js: the new moon and the old, the sun rising and setting, a
// star risen and fallen), the carvings inlaid with silver that glows when the rite is answered (the bake's "moss" plane
// carries the inlay, for the glow). Baked with the edges session's kit (copied here: ../bake.mjs, ../lib.mjs): a source
// model of a few million triangles, onto a light game model, painted from Chris's stone photos.
// Stone i stands at x = (i - 1) * 2.7 on its plinth (top at y = 0.32); face k of stone i looks along (sin k·90°, 0, cos k·90°).
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, hex } from '../lib.mjs';
import { SIGNS, STONES } from '../../glyphs.js';

const GAP = 2.7, BASE = 0.32, SIGN = { v0: 1.42, size: 0.6 };   // the sign: its middle's height on the stone, its size (m)
const STONE_SHAPES = [
  { height: 2.3, half: [0.4, 0.38], round: 5.0, taper: [0.14, 0.12], warp: 0.05, seed: 11 },
  { height: 2.62, half: [0.44, 0.41], round: 5.5, taper: [0.16, 0.14], warp: 0.05, seed: 12 },
  { height: 2.42, half: [0.41, 0.39], round: 5.0, taper: [0.15, 0.13], warp: 0.05, seed: 13 },
];
const parts = STONE_SHAPES.map((s, i) => {
  // a few flat cuts across the top: the stones' heads are broken and worn, not domed
  const H = s.height, cuts = [0, 1, 2].map(k => { const az = hashi(k, s.seed) * Math.PI * 2, el = 0.55 + 0.35 * hashi(k, s.seed, 2); return { N: [Math.cos(az) * Math.cos(el), Math.sin(el), -Math.sin(az) * Math.cos(el)], c: [0, H - 0.1 - 0.16 * hashi(k, s.seed, 3), 0] }; });
  const p = radialPart({ name: 'stone ' + (i + 1), at: [(i - 1) * GAP, BASE, 0], sink: 0.2, slant: 0, lean: [0, 0], yaw: 0, cuts, ...s });
  p.stone = i; return p;
});

// ---- the signs as distance fields: tessellate each sign's path, then sample its distance on a fine grid once
const N = 220, LO = -10, HI = 110, CELL = (HI - LO) / N;
function tess(d) {
  const tok = d.match(/[MLQAZ]|-?\d*\.?\d+/g), subs = []; let cur = null, i = 0, x = 0, y = 0;
  const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    const c = tok[i++];
    if (c === 'M') { x = num(); y = num(); cur = { pts: [[x, y]], closed: false }; subs.push(cur); }
    else if (c === 'L') { x = num(); y = num(); cur.pts.push([x, y]); }
    else if (c === 'Q') { const cx = num(), cy = num(), ex = num(), ey = num(); for (let k = 1; k <= 18; k++) { const t = k / 18; cur.pts.push([(1 - t) * (1 - t) * x + 2 * (1 - t) * t * cx + t * t * ex, (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy + t * t * ey]); } x = ex; y = ey; }
    else if (c === 'A') { // endpoint arc (rx = ry, no rotation, as the signs use)
      const r = num(); num(); num(); const large = num(), sweep = num(), ex = num(), ey = num();
      const mx = (x + ex) / 2, my = (y + ey) / 2, dx = ex - x, dy = ey - y, L = Math.hypot(dx, dy), h = Math.sqrt(Math.max(0, r * r - L * L / 4)), s = (large === sweep ? -1 : 1);
      const cx = mx + s * h * -dy / L, cy = my + s * h * dx / L; let a0 = Math.atan2(y - cy, x - cx), a1 = Math.atan2(ey - cy, ex - cx);
      if (sweep && a1 < a0) a1 += Math.PI * 2; if (!sweep && a1 > a0) a1 -= Math.PI * 2;
      for (let k = 1; k <= 24; k++) { const a = a0 + (a1 - a0) * k / 24; cur.pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } x = ex; y = ey;
    } else if (c === 'Z') { cur.closed = true; }
  }
  return subs;
}
const segDist = (px, py, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = clamp(((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy || 1)); return Math.hypot(px - a[0] - vx * t, py - a[1] - vy * t); };
const FIELD = {};
for (const [k, S] of Object.entries(SIGNS)) {
  const subs = tess(S.d), F = new Float32Array(N * N), W = 3.4;   // stroke half-width in sign units (6.8 units: about 4 cm)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const px = LO + (i + 0.5) * CELL, py = LO + (j + 0.5) * CELL; let ds = 1e9, df = 1e9, inside = false;
    for (const s of subs) {
      const P = s.pts, n = P.length; let dmin = 1e9;
      for (let q = 0; q < n - 1; q++) dmin = Math.min(dmin, segDist(px, py, P[q], P[q + 1]));
      if (s.closed) { dmin = Math.min(dmin, segDist(px, py, P[n - 1], P[0])); df = Math.min(df, dmin);
        let c = false; for (let a = 0, b = n - 1; a < n; b = a++) { if ((P[a][1] > py) !== (P[b][1] > py) && px < (P[b][0] - P[a][0]) * (py - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) c = !c; } if (c) inside = !inside; }
      else ds = Math.min(ds, dmin);
    }
    F[j * N + i] = Math.min(ds - W, inside ? -df : df);
  }
  FIELD[k] = F;
}
const fieldAt = (k, gx, gy) => {
  const F = FIELD[k], u = (gx - LO) / CELL - 0.5, v = (gy - LO) / CELL - 0.5; if (u < 0 || v < 0 || u > N - 1.001 || v > N - 1.001) return 99;
  const i = u | 0, j = v | 0, fu = u - i, fv = v - j;
  return (F[j * N + i] * (1 - fu) + F[j * N + i + 1] * fu) * (1 - fv) + (F[(j + 1) * N + i] * (1 - fu) + F[(j + 1) * N + i + 1] * fu) * fv;
};
// which face of the stone a point is on, and where on that face (u to the right as you look at it, v up), and the sign
function onFace(p, n, part) {
  const L = part.local(p[0], p[1], p[2]), dn = part.localDir(n[0], n[1], n[2]);
  if (Math.abs(dn[1]) > 0.75) return null;                                   // the head and the foot carry no sign
  const k = Math.abs(dn[2]) >= Math.abs(dn[0]) ? (dn[2] > 0 ? 0 : 2) : (dn[0] > 0 ? 1 : 3);
  const u = [L[0], -L[2], -L[0], L[2]][k], v = L[1];
  return { k, u, v, key: STONES[part.stone][k], L };
}
// how much of a carving a point is in (0 outside, 1 at the bottom of a groove), and how far outside its edge
function carve(p, n, part) {
  const f = onFace(p, n, part); if (!f) return { c: 0, F: 99 };
  const gx = (f.u / SIGN.size + 0.5) * 100, gy = (1 - ((f.v - SIGN.v0) / SIGN.size + 0.5)) * 100;
  const F = fieldAt(f.key, gx, gy);                                          // sign units (1 unit = 6 mm)
  return { c: 1 - sst(-1.6, 1.0, F), F, f };
}

const C1 = {}, C2 = {};
function displace(p, n, level, part) {
  const L = part.local(p[0], p[1], p[2]), s = part.seed;
  // the large shape: the faces are not quite flat (a few gentle hollows and swells), the edges worn round
  let d = fbm3(L[0] * 1.3 + s, L[1] * 0.9, L[2] * 1.3, 3) * 0.022;
  if (level === 'mid') return d;
  // weathering: pitting and a fine grain, more on the windward (lake) side and the head
  d += fbm3(L[0] * 9 + s, L[1] * 9, L[2] * 9, 3) * 0.005;
  worley3(L[0] * 14 + s, L[1] * 14, L[2] * 14, C1, s * 7); d -= sst(0.18, 0.02, C1.f1) * 0.0035;     // pits
  worley3(L[0] * 3.2 + s * 3, L[1] * 2.4, L[2] * 3.2, C2, s * 3); d -= sst(0.04, 0.0, C2.f2 - C2.f1) * 0.006 * sst(0.2, 0.6, noise3(L[0] * 2, L[1] * 2 + s, L[2] * 2)); // hairline cracks
  // chipped edges: the corners lose small flakes
  const edge = sst(0.55, 0.95, Math.min(1, (Math.abs(L[0]) / part.o.half[0] + Math.abs(L[2]) / part.o.half[1]) * 0.62));
  d -= edge * Math.max(0, fbm3(L[0] * 6, L[1] * 5 + s, L[2] * 6, 2)) * 0.018;
  // the carved sign: a groove with a round bottom and a crisp lip
  const k = carve(p, n, part);
  if (k.c > 0) { const bottom = 1 - 0.35 * sst(-6, -1.6, k.F); d -= 0.014 * k.c * bottom; }
  return d;
}

const CELADON = hex('#a8c4b4'), SILVER = hex('#e8f0f4'), LICHEN = hex('#c8d4a0'), MOSS = hex('#4e6a3a');
function paint(s, T) {
  const p = s.p, n = s.n, part = s.part, L = part.local(p[0], p[1], p[2]);
  const a = triplanar(T.stone, p, n, 1.4), b = triplanar(T.ashlar, p, n, 2.2), c = triplanar(T.cliff, p, n, 3.0);
  let col = mix3(mix3(a, b, 0.35 + 0.3 * noise3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8)), c, 0.2);
  const lum = col[0] * 0.2126 + col[1] * 0.7152 + col[2] * 0.0722;
  col = mix3(col, [CELADON[0] * lum * 2.6, CELADON[1] * lum * 2.6, CELADON[2] * lum * 2.6], 0.72);   // the Mirror's pale green stone
  // lichen on the head and the lake side, moss at the foot and in the cracks
  const top = sst(0.4, 0.9, n[1]), low = sst(0.7, 0.2, L[1]);
  const li = sst(0.55, 0.75, noise3(p[0] * 4 + 3, p[1] * 4, p[2] * 4)) * (0.25 + 0.6 * top) * (1 - low);
  col = mix3(col, [LICHEN[0] * 0.5, LICHEN[1] * 0.5, LICHEN[2] * 0.5], li * 0.55);
  const mo = Math.min(1, low * sst(0.35, 0.6, noise3(p[0] * 3, p[1] * 5 + 9, p[2] * 3)) + s.crev * 0.6);
  col = mix3(col, [MOSS[0] * 0.35, MOSS[1] * 0.35, MOSS[2] * 0.35], mo * 0.8);
  col = mix3(col, [col[0] * 0.55, col[1] * 0.55, col[2] * 0.55], s.cav * 0.6);                      // dirt in the pits and cracks
  // the silver inlay in the carvings (laid over at its own brightness; it is also the glow's mask)
  const k = carve(p, n, part), inlay = sst(0.25, 0.85, k.c);
  return { col, moss: inlay, over: [SILVER[0] * 0.55, SILVER[1] * 0.6, SILVER[2] * 0.62] };
}

export default {
  title: 'The standing stones of the Still Mere',
  atlas: 2048, maps: { col: 2048, nx: 2048, ny: 2048, ao: 1024, moss: 1024 },
  budget: { near: 5400, far: 900 }, maxEdge: { near: 0.4, far: 1.2 }, uvTol: { near: 0.03, far: 0.12 },
  spacing: 0.0042, rockLuminance: 0.13, voxel: 0.04, aoReach: 1.6, aoRays: 40, ground: BASE - 0.02,
  detail: { photo: 'wilds_boulder_stone', tile: 0.9, size: 256 },
  photos: { stone: 'wilds_boulder_stone', ashlar: 'shared_stone_ashlar', cliff: 'shared_rock_cliff' },
  parts, displace, paint,
};
export { GAP, BASE };
