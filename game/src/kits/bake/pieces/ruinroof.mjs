// The ruined house's roof (the Heartwood's kit, region 4): what is left of the roof over the gable end of the ruined
// house (kits/ruins/layout.mjs; it sits in the house's own frame, so it goes on with the same position and turn).
// The ridge beam still rests on the gable and runs out over the room, sagging, and snaps off in the air; five rafters
// stand on the front wall's plate, the last two broken short; on the back, where the wall fell, two rafters hang loose
// from the ridge and one lies across the rubble. A patch of slates clings to the front rafters, its lower edge ragged,
// slates slipped and missing (the battens show through), moss thick on it; a smaller patch sags on the back. Timbers
// grey and split with age.
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, hex, texAt, TAU } from '../../../edges/bake/lib.mjs';
import { tubePart, alongPhoto, barkRelief } from '../../../edges/bake/lib_wood.mjs';
import { ROOF, EAVE, APEX } from '../../ruins/layout.mjs';
const { sin, cos, PI, abs, max, min, pow, sqrt, atan2, floor } = Math;

const parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const square = (k = 1) => (a) => k / max(abs(cos(a)), abs(sin(a))) * 0.86;     // a squared-off section (sawn timber)
const RY = APEX - 0.25;                                                             // the ridge beam's middle

// the ridge beam: from inside the gable, sagging out over the room, snapped off
parts.push(role(tubePart({ name: 'ridge', points: [[-3.9, RY, 0], [-2.2, RY - 0.03, 0], [-0.4, RY - 0.18, 0.03], [0.9, RY - 0.55, 0.08]], radius: () => 0.11, section: square(), ends: [0.2, 0.25],
  split: a => 0.12 * max(0, noise3(cos(a) * 2, sin(a) * 2, 3)) + 0.06 * noise3(cos(a) * 6, sin(a) * 6, 1), seed: 1 }), 'timber', { minTris: { near: 60, far: 14 } }));
// the front wall's plate (on top of the front wall), and the rafters standing on it
parts.push(role(tubePart({ name: 'plate', points: [[-3.95, EAVE + 0.06, -2.7], [-1.0, EAVE + 0.04, -2.7], [0.4, EAVE - 0.05, -2.72]], radius: () => 0.085, section: square(), ends: [0.2, 0.3], seed: 2 }), 'timber', { minTris: { near: 30, far: 10 } }));
const rafter = (name, x, top, bot, snap, seed) => parts.push(role(tubePart({ name, points: [top, [x, (top[1] + bot[1]) / 2 + 0.02, (top[2] + bot[2]) / 2], bot], radius: () => 0.055, section: square(), ends: [0.3, snap ? 0.25 : 0.4],
  split: snap ? (a => 0.08 * max(0, noise3(cos(a) * 3, sin(a) * 3, seed))) : null, seed }), 'timber', { minTris: { near: 22, far: 6 } }));
const pitchY = z => RY - 0.08 - (RY - 0.08 - (EAVE + 0.1)) * abs(z) / 2.75;        // the front roof's underside line
[-3.4, -2.65, -1.9].forEach((x, i) => rafter(`rafter ${i + 1}`, x, [x, RY - 0.05, -0.05], [x, EAVE - 0.08, -3.2], false, 10 + i));
rafter('rafter 4', -1.15, [-1.15, RY - 0.12, -0.05], [-1.15, pitchY(-1.9), -1.9], true, 14);   // broken short
rafter('rafter 5', -0.4, [-0.4, RY - 0.2, -0.05], [-0.4, pitchY(-1.1) - 0.05, -1.1], true, 15);
// the back: rafters hanging loose from the ridge (the back wall that held them has fallen), one down on the rubble
parts.push(role(tubePart({ name: 'hanging rafter 1', points: [[-3.0, RY - 0.06, 0.05], [-3.05, RY - 1.2, 0.95], [-3.1, RY - 2.9, 1.25]], radius: () => 0.055, section: square(), ends: [0.3, 0.25], split: a => 0.1 * max(0, noise3(cos(a) * 3, sin(a) * 3, 21)), seed: 21 }), 'timber', { minTris: { near: 22, far: 6 } }));
parts.push(role(tubePart({ name: 'hanging rafter 2', points: [[-2.2, RY - 0.08, 0.05], [-2.15, RY - 1.0, 1.1], [-2.0, RY - 2.0, 1.7]], radius: () => 0.055, section: square(), ends: [0.3, 0.25], split: a => 0.1 * max(0, noise3(cos(a) * 3, sin(a) * 3, 22)), seed: 22 }), 'timber', { minTris: { near: 22, far: 6 } }));
parts.push(role(tubePart({ name: 'fallen rafter', points: [[0.2, 0.9, 0.6], [1.3, 0.75, 1.6], [2.6, 0.35, 2.4]], radius: () => 0.055, section: square(), ends: [0.25, 0.3], seed: 23 }), 'timber', { minTris: { near: 20, far: 6 } }));
// the slates: a thin slab laid on the front rafters at the roof's pitch, its lower right corner broken away; a small
// sagging patch on the back
const pitch = atan2(RY - EAVE, 2.75);
const slab = (name, at, h, half, lean, cuts, seed) => role(radialPart({ name, at, height: h, sink: 0.02, half, round: 8, taper: [0, 0], warp: 0.04, lean, yaw: 0, seed, cuts }), 'slates', { minTris: { near: 120, far: 30 } });
parts.push(slab('slates front', [-2.55, EAVE - 0.16, -3.05], 3.75, [1.32, 0.03], [PI / 2 - pitch, 0],
  [{ N: [0.8, -0.6, 0], c: [0.35, 1.2, 0] }, { N: [0.55, -0.83, 0], c: [0.9, 2.3, 0] }, { N: [-0.25, -0.97, 0], c: [0, 0.25, 0] }], 31));
parts.push(slab('slates back', [-2.75, RY - 1.75, 1.75], 1.5, [0.75, 0.03], [-(PI / 2 - pitch) - 0.18, 0.08], [{ N: [0.7, -0.7, 0], c: [0.3, 0.5, 0] }], 32));
const isFront = part => part.name === 'slates front';

// ------------------------------------------------------------------ shape
const W1 = {};
// slates in the slab's own frame: courses up the slope (each lapping over the one below), slates 26 cm wide, staggered
function slateAt(part, p) {
  const L = part.local(p[0], p[1], p[2]), up = L[1], x = L[0];
  const k = floor(up / 0.2), f = up / 0.2 - k, sx = (x + (k % 2) * 0.13) / 0.26, i = floor(sx), fx = sx - i;
  const missing = hashi(i, k, part.seed) < (isFront(part) ? 0.09 + 0.25 * sst(1.2, 0.2, up) : 0.3);
  return { k, i, f, fx, missing, up, x, z: L[2] };
}
function displace(p, n, level, part, u, v) {
  if (part.role === 'slates') {
    if (level === 'mid') return 0.03 * fbm3(p[0] * 0.6, p[1] * 0.6, p[2] * 0.6, 2);
    const S = slateAt(part, p), top = n[1] > 0.15;                                          // the outer face (facing up) carries the slates
    if (!top) return 0.004 * fbm3(p[0] * 20, p[1] * 20, p[2] * 20, 2);                     // the underside: battens' marks only
    let d = 0.012 * S.f - 0.004;                                                            // each slate's tail lies on the next
    d -= 0.004 * pow(1 - abs(S.fx - 0.5) * 2, 0) * (S.fx < 0.03 || S.fx > 0.97 ? 1 : 0);   // the joints between slates
    if (S.missing) d -= 0.028;                                                              // a slate gone: the batten below
    d += 0.0025 * fbm3(p[0] * 25, p[1] * 25, p[2] * 25, 3) + 0.004 * (hashi(S.i, S.k, 9) - 0.5);
    return d;
  }
  const A = part.at(u, v);
  if (level === 'mid') return 0.08 * A.r * noise3(A.s * 1.2, part.seed, 0.5);
  // old sawn timber: split along the grain, checks, rot at the snapped ends
  const x = A.a * A.r;
  return 0.006 * barkRelief(x * 0.6, A.s, 0.02, part.seed) - 0.01 * pow(1 - abs(noise3(x * 30, A.s * 2, part.seed) * 2), 12) - 0.02 * (A.end === 1 ? A.cap : 0) * sst(0.3, 0.7, noise3(x * 20, A.s * 20, 3));
}

// ------------------------------------------------------------------ colour (set outright, linear)
const TIMBER = [0.085, 0.078, 0.068], TIMBER_D = [0.035, 0.03, 0.028], SLATE = [0.05, 0.055, 0.07], BATTEN = [0.03, 0.025, 0.02], MOSS = hex('#3d5f3a');
const _c = [0, 0, 0], _m = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'slates') {
    const S = slateAt(part, p);
    if (n[1] <= 0.15) return { col: BATTEN.map(x => x * (0.8 + 0.4 * noise3(p[0] * 4, p[1] * 4, p[2] * 4))), moss: 0 };
    if (S.missing) return { col: BATTEN, moss: 0.2 * sst(0.4, 0.8, noise3(p[0] * 3, p[1] * 3, p[2] * 3)), over: MOSS.map(x => x * 0.6) };
    texAt(T.slate, hashi(S.i, S.k, 1) + S.fx * 0.15, hashi(S.i, S.k, 2) + S.f * 0.1, _c);
    const l = clamp(lum(_c) / lum(T.slate.mean), 0.5, 1.6), tone = 0.8 + 0.4 * hashi(S.i, S.k, 3);
    let c = SLATE.map(x => x * l * tone);
    c = c.map(x => x * (1 - 0.5 * s.cav) * (1 - 0.35 * (S.f < 0.12 ? 1 : 0)));             // the shadow under each slate's tail
    // moss: thick in the laps and over the lower slopes, lichen spots
    const mn = 0.5 + 0.5 * fbm3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8, 3);
    const m = clamp(sst(0.35, 0.65, mn) * 0.9 + (S.f < 0.18 ? 0.35 : 0) * sst(0.3, 0.5, mn));
    triplanar(T.moss, p, [0, 1, 0], 1.8, 4, _m); const ml = lum(_m) / (lum(T.moss.mean) || 1);
    return { col: c, moss: m, over: MOSS.map(x => x * ml) };
  }
  const A = part.at(s.u, s.v);
  alongPhoto(T.wood, s.u, A.s, part.uLen, 0.35, _c);
  const l = clamp(lum(_c) / lum(T.wood.mean), 0.4, 1.8);
  let c = mix3(TIMBER_D, TIMBER, 0.35 + 0.5 * l * sst(-0.2, 0.6, n[1] + 0.3));
  c = c.map(x => x * (1 - 0.55 * s.cav));
  const mn = sst(0.5, 0.8, n[1]) * sst(0.3, 0.6, 0.5 + 0.5 * fbm3(p[0], p[1], p[2], 2));
  return { col: c, moss: mn * 0.7, over: MOSS };
}

export default {
  title: 'Ruined roof',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 512 },
  budget: { near: 1500, far: 260 },
  minTris: { near: 20, far: 6 },
  maxEdge: { near: 1.6, far: 5 },
  uvTol: { near: 0.06, far: 0.25 },
  spacing: 0.0075,
  voxel: 0.05, aoReach: 2.2, aoRays: 36, ground: -10,
  gain: 1,
  photos: { wood: 'eldergrove_dead_bark', slate: 'shared_stone_ashlar', moss: 'thorn_moss_ground' },
  weight: p => p.role === 'slates' ? 1.3 : 1,
  parts, displace, paint,
};
