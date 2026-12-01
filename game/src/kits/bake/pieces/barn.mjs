// The great barn (Harvest Downs' kit, region 6): the vale's biggest barn, two hundred and fifty years empty. 14 m by
// 8 m, flint walls 0.7 m thick with dressed chalk-stone quoins at the corners and round the two great cart doors, the
// west gable standing whole to 8.4 m with the hayloft door high in it (where the strange light burns now), the east
// end broken down to 2.6 to 4 m, the back wall broken at its east end. The roof's covering is long gone; its frame
// stands in part: the ridge beam, rafters on the west half (some snapped), a tie beam, and timbers fallen into the
// threshing floor with a heap of old hay and rubble. Moss on every top, lichen on the flints, ivy at the west corner.
// The plan is kits/farm/layout.mjs (the game reads it for the walls and the light). Ground y = 0; walls go 1 m below.
import { radialPart, noise3, fbm3, worley3, hashi, rng, clamp, sst, triplanar, mix3, hex, texAt } from '../../../edges/bake/lib.mjs';
import { coursed, blurTex, grainOf, grainAt, sectionPart } from '../../../edges/bake/lib_stone.mjs';
import { tubePart, alongPhoto, barkRelief } from '../../../edges/bake/lib_wood.mjs';
import { WALLS, T, EAVE, APEX } from '../../farm/layout.mjs';
const { sin, cos, PI, abs, max, min, pow, sqrt } = Math;

const C = coursed({ seed: 21, h0: 0.3, hv: 0.12, l0: 0.5, lv: 0.4, from: -2, to: 10, span: 9 });
const R = rng(4242), PARTS = [];
WALLS.forEach((W, wi) => W.sections.forEach(([x0, x1, yb, yt, breaks], si) => {
  const p = sectionPart({ name: `${W.id} ${si + 1}`, x0: x0 - 0.01, x1: x1 + 0.01, yb, yt, t: T, rt: 0.04, rb: 0.08, batter: 0.02, warp: 0.03, seed: wi * 10 + si + 1, at: W.at, yaw: W.yaw, tops: breaks });
  // the corners and the door jambs get dressed quoins: the section's ends that are a corner or an opening
  p.wall = { kind: 'section', wall: wi, x0, x1, quoin: [abs(x0) > 3.9 || si > 0, abs(x1) > 3.9 || si < W.sections.length - 1] }; PARTS.push(p);
}));
// the roof frame: ridge beam, rafters (front and back), one tie beam; timbers are squared (section: a rounded square)
const SQ = a => 1 / max(abs(cos(a)), abs(sin(a))) ** 0.85;
const beam = (name, pts, r, seed, far = true) => { const b = tubePart({ name, points: pts, radius: () => r, section: a => SQ(a), ends: [0.25, 0.25], seed, far }); b.wall = { kind: 'wood' }; return b; };
PARTS.push(beam('ridge beam', [[-6.4, APEX - 0.35, 0], [-1.5, APEX - 0.38, 0], [2.4, APEX - 0.55, 0.05]], 0.13, 501));
PARTS.push(beam('tie beam', [[-3.2, EAVE - 0.1, -3.5], [-3.2, EAVE - 0.05, 0], [-3.2, EAVE - 0.12, 3.5]], 0.14, 502));
let ri = 0;
for (let x = -6.0; x < 2.2; x += 1.15) for (const sz of [-1, 1]) {
  const snapped = hashi(ri, 3) < 0.25, gone = hashi(ri, 4) < 0.18 || (x > 0.5 && hashi(ri, 5) < 0.5); ri++;
  if (gone) continue;
  const t1 = snapped ? 0.45 + 0.3 * hashi(ri, 6) : 1;
  const a = [x, EAVE - 0.05, sz * 3.5], b = [x, APEX - 0.45, sz * 0.1], e = [a[0], a[1] + (b[1] - a[1]) * t1, a[2] + (b[2] - a[2]) * t1];
  PARTS.push(beam(`rafter ${ri}`, [a, [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2], e], 0.07, 600 + ri, !snapped));
}
// fallen timbers and the heap of hay and rubble on the threshing floor
PARTS.push(beam('fallen rafter 1', [[1.2, 0.12, -1.6], [2.6, 0.1, -0.4], [3.9, 0.15, 0.9]], 0.075, 701, false));
PARTS.push(beam('fallen rafter 2', [[3.0, 0.1, 2.2], [4.2, 0.35, 1.7], [5.2, 0.9, 1.4]], 0.07, 702, false));
PARTS.push(beam('fallen purlin', [[-0.5, 0.15, 1.9], [1.8, 0.12, 2.5], [4.0, 0.18, 2.9]], 0.1, 703));
const heap = radialPart({ name: 'hay and rubble', at: [4.3, 0, 0.3], height: 1.1, sink: 0.4, half: [2.0, 2.2], round: 2.0, taper: [0.35, 0.35], warp: 0.3, slant: 0.1, yaw: 0.5, seed: 41 });
heap.wall = { kind: 'heap' }; PARTS.push(heap);
const hay = radialPart({ name: 'old hay', at: [-4.9, 0, 1.8], height: 0.9, sink: 0.3, half: [1.3, 1.1], round: 2.2, taper: [0.3, 0.3], warp: 0.2, yaw: 1.1, seed: 42 });
hay.wall = { kind: 'hay' }; PARTS.push(hay);
PARTS.forEach((p, i) => { p.index = i; });

// ------------------------------------------------------------------ which kind of surface a point is on
function where(p, n, part) {
  const K = part.wall.kind; if (K !== 'section') return K;
  if (n[1] > 0.6) return n[1] > 0.86 ? 'top' : 'broken';
  const L = part.local(p[0], p[1], p[2]), W = part.wall, near0 = L[0] - W.x0 < 0.45 && W.quoin[0], near1 = W.x1 - L[0] < 0.45 && W.quoin[1];
  return near0 || near1 ? 'quoin' : 'flint';
}
const W1 = {}, W2 = {}, W3 = {};
// the flints: nodules about 10 to 16 cm, packed in mortar (cellular noise flattened against the wall)
function flint(p, part, out) { const L = part.local(p[0], p[1], p[2]); return worley3(L[0] / 0.075, p[1] / 0.065, L[2] / 0.3 + part.index * 7, out, 301); }

// ------------------------------------------------------------------ the sculpting
function displace(p, n, level, part, u, v) {
  const cls = where(p, n, part);
  if (cls === 'wood') {
    const A = part.at(u, v); if (level === 'mid') return 0;
    return 0.012 * barkRelief(A.a * A.r * 2, A.s, 0.05, part.seed) * 0.6 - 0.008 * pow(1 - abs(noise3(A.a * 3, A.s * 1.5, part.seed) * 2), 12) + 0.002 * noise3(A.s * 30, A.a * 4, part.seed);
  }
  if (cls === 'heap' || cls === 'hay') {
    let d = 0.1 * fbm3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8, 3); if (level === 'mid') return d;
    if (cls === 'hay') { const r1 = 1 - abs(noise3(p[0] * 9 + p[2] * 3, p[1] * 4, p[2] * 9) * 2); return d + 0.02 * pow(r1, 6) + 0.006 * fbm3(p[0] * 25, p[1] * 25, p[2] * 25, 2); }
    worley3(p[0] / 0.13, p[1] / 0.12, p[2] / 0.13, W1, 55); return d + 0.04 * (0.55 - W1.f1) - 0.03 * (1 - sst(0, 0.08, W1.f2 - W1.f1));
  }
  let d = 0.02 * fbm3(p[0] * 0.35, p[1] * 0.3, p[2] * 0.35 + part.index, 2);
  if (level === 'mid') return d;
  if (cls === 'flint') {
    flint(p, part, W1); const gap = W1.f2 - W1.f1, nod = sst(0.0, 0.35, gap);
    d += 0.022 * nod * (0.6 + 0.4 * W1.id) - 0.018 * (1 - nod) - 0.012 * sst(0.3, 0.7, noise3(p[0] * 0.7, p[1] * 0.7, p[2] * 0.7));    // mortar washed out in places
    // knapped faces: small flat facets and the conchoidal ripples of struck flint
    d += 0.004 * nod * sin(12 * W1.f1 + W1.id * 20) + 0.002 * noise3(p[0] * 60, p[1] * 60, p[2] * 60);
    return d;
  }
  if (cls === 'quoin') {
    const L = part.local(p[0], p[1], p[2]), B = C.at(L[0] * 0.7 + L[2], p[1], part.index, W3), e = B.e;
    return d + 0.012 * (B.id - 0.5) - 0.022 * (1 - sst(0.01, 0.03, e)) - 0.01 * (1 - sst(0.03, 0.09, e)) + 0.003 * fbm3(p[0] * 12, p[1] * 12, p[2] * 12, 2);
  }
  // tops and breaks: loose flints and broken core
  worley3(p[0] / 0.1, p[1] / 0.09, p[2] / 0.1, W2, 61);
  return d + 0.035 * (W2.id - 0.5) + 0.025 * sst(0.02, 0.2, W2.f2 - W2.f1) - 0.03 * (1 - sst(0, 0.06, W2.f2 - W2.f1));
}

// ------------------------------------------------------------------ the painting
const FLINT = [0.03, 0.032, 0.04], FLINT_B = [0.07, 0.07, 0.085], CORTEX = [0.3, 0.29, 0.26], MORTAR = [0.34, 0.33, 0.29], CHALK = [0.36, 0.35, 0.31];
const WOOD = [0.07, 0.06, 0.05], WOOD_G = [0.12, 0.115, 0.105], HAY = [0.13, 0.1, 0.05], MOSS = hex('#3d5f3a'), LICHEN = [0.25, 0.25, 0.2], SOOT = [0.03, 0.03, 0.035];
let GR = null;
const _c = [0, 0, 0], _m = [0, 0, 0];
const lumOf = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  if (!GR) GR = grainOf(T.cliff, 10);
  const { p, n, part } = s, cls = where(p, n, part), g = 0.6 + 0.4 * min(1.8, grainAt(GR, p, n, 1.4));
  let c, mossM = 0;
  if (cls === 'wood') {
    const A = part.at(s.u, s.v); alongPhoto(T.wood, s.u, A.s, part.uLen, 0.4, _c); const l = clamp(lumOf(_c) / lumOf(T.wood.mean), 0.4, 1.8);
    c = mix3(WOOD, WOOD_G, 0.5 * sst(0.3, 0.9, n[1]) + 0.3 * noise3(A.s * 0.5, part.seed, 1)).map(x => x * (0.7 + 0.35 * l) * (1 - 0.5 * s.cav));
    mossM = sst(0.5, 0.9, n[1]) * sst(0.2, 0.6, fbm3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8, 2) + 0.1) * 0.7;
  } else if (cls === 'hay') {
    triplanar(T.straw, p, n, 0.5, 3, _c); const l = clamp(lumOf(_c) / lumOf(T.straw.mean), 0.4, 1.8); c = HAY.map(x => x * l * (1 - 0.5 * s.cav));
  } else if (cls === 'heap') {
    worley3(p[0] / 0.13, p[1] / 0.12, p[2] / 0.13, W1, 55); c = (W1.id < 0.6 ? FLINT_B : CHALK).map(x => x * g * (1 - 0.6 * s.cav)); c = mix3(c, HAY, 0.3 * sst(0.3, 0.7, noise3(p[0] * 2, p[1] * 2, p[2] * 2)));
  } else if (cls === 'flint') {
    flint(p, part, W1); const gap = W1.f2 - W1.f1, nod = sst(0.0, 0.25, gap), rim = sst(0.08, 0.0, gap) * nod;
    const tone = 0.7 + 0.6 * hashi(W1.id * 1e6, 3), blue = hashi(W1.id * 1e6, 4);
    let fl = mix3(FLINT, FLINT_B, blue * 0.8).map(x => x * tone * g); fl = mix3(fl, CORTEX, 0.25 + 0.5 * rim + (hashi(W1.id * 1e6, 5) > 0.82 ? 0.55 : 0));   // some show their white rind
    const lost = sst(0.3, 0.7, noise3(p[0] * 0.7, p[1] * 0.7, p[2] * 0.7));
    c = mix3(MORTAR.map(x => x * g * (1 - 0.5 * lost)), fl, nod);
  } else if (cls === 'quoin') {
    const L = part.local(p[0], p[1], p[2]), B = C.at(L[0] * 0.7 + L[2], p[1], part.index, W3), tone = 0.82 + 0.3 * hashi(B.i, B.k, 9);
    triplanar(T.ashlar, p, n, 1.2, 4, _c); const l = clamp(lumOf(_c) / lumOf(T.ashlar.mean), 0.5, 1.6);
    c = mix3(CHALK.map(x => x * tone * l * g), MORTAR.map(x => x * 0.7), 1 - sst(0.008, 0.02, B.e));
  } else { worley3(p[0] / 0.1, p[1] / 0.09, p[2] / 0.1, W2, 61); c = (W2.id < 0.65 ? FLINT_B : MORTAR).map(x => x * g); }
  const dk = (1 - 0.55 * s.cav) * (1 - 0.4 * s.crev) * (1 + 0.35 * s.conv); c = c.map(x => x * dk);
  if (cls !== 'wood' && cls !== 'hay') {
    const side = 1 - sst(0.5, 0.85, abs(n[1]));
    const streak = side * sst(0.0, 0.45, noise3(p[0] * 2.2 + p[2] * 0.5, p[1] * 0.08, p[2] * 2.2)) * (0.3 + 0.7 * sst(1.5, 5, p[1]));
    c = mix3(c, c.map(x => x * 0.55), streak * 0.6);
    const lich = sst(0.45, 0.62, noise3(p[0] * 2.6 + 40, p[1] * 2.6, p[2] * 2.6)) * (1 - s.cav); c = mix3(c, LICHEN, 0.35 * lich);
    c = mix3(c, SOOT, 0.5 * (1 - sst(-0.1, 1.0, p[1])) * sst(-1.0, -0.4, p[1]));
    const mn = 0.5 + 0.5 * fbm3(p[0] * 0.6, p[1] * 0.6, p[2] * 0.6, 3);
    if (cls === 'top') mossM = sst(0.25, 0.5, mn) * 0.95;
    if (cls === 'broken' || cls === 'heap') mossM = sst(0.35, 0.6, mn) * 0.8 * sst(0.3, 0.7, s.ao);
    mossM = max(mossM, (1 - sst(0.0, 0.9, p[1])) * sst(-1.0, -0.4, p[1]) * sst(0.3, 0.6, mn) * 0.85);
    // ivy at the west corner
    if (p[0] < -4.5 && side > 0.5) mossM = max(mossM, sst(0.35, 0.6, noise3(p[0] * 0.5, p[1] * 0.25, p[2] * 0.5)) * sst(5.5, 3.5, p[1] + fbm3(p[0], p[1], p[2], 2)));
  }
  triplanar(T.moss, p, [0, 1, 0], 2.2, 4, _m); const ml = lumOf(_m) / (lumOf(T.moss.mean) || 1);
  return { col: c, moss: clamp(mossM), over: [MOSS[0] * ml, MOSS[1] * ml, MOSS[2] * ml] };
}

export default {
  title: 'Great barn',
  atlas: 2048,
  maps: { col: 2048, nx: 2048, ny: 2048, ao: 1024, moss: 1024 },
  budget: { near: 4600, far: 800 },
  minTris: { near: 30, far: 12 },
  maxEdge: { near: 2.0, far: 8 },
  uvTol: { near: 0.08, far: 0.3 },
  spacing: 0.028,
  rockLuminance: 0.1,
  aoReach: 3,
  detail: { photo: 'wilds_boulder_stone', tile: 1.0, size: 256 },
  photos: { cliff: 'shared_rock_cliff', ashlar: 'shared_stone_ashlar', wood: 'eldergrove_dead_bark', straw: 'bogmire_bank_grass', moss: 'thorn_moss_ground' },
  weight: p => p.wall.kind === 'heap' || p.wall.kind === 'hay' ? 0.4 : 1,
  parts: PARTS,
  displace, paint,
};
