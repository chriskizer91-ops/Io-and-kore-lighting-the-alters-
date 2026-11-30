// The cut trunk with five turning rings (the Heartwood, chapter IV: the Rite of the Rings, docs/lore/3-places.md).
// The stump of a great oak cut flat at waist height, 1.9 m across, its bark rim standing a little proud. Inside the rim
// its end grain is cut into a fixed heart (a gilded ten-pointed star at its middle) and five rings round it, each one
// free to turn. A ring carries its own piece of the long drying crack, its own saw marks, and its count of carved
// years (one to five notches beside the crack). Turned right, the crack runs in one straight line from the heart to
// the bark, the saw marks run straight across, and the notches read one, two, three, four, five from the heart out.
// The bake's rest pose is the solved one (every ring at angle 0); the game turns them out of order.
// Ground at y = 0; the trunk's middle at x = z = 0; the crack runs toward +x.
import { lathePart, loopPart, profile, tube, columnPart, alongPhoto, barkRelief, triplanar, noise3, fbm3, worley3, hashi, clamp, sst, lerp, mix3, lin, lum, TAU } from '../bake/lib_props.mjs';
const { sin, cos, PI, abs, max, min, pow, hypot, atan2, floor, round } = Math;

const TOPY = 0.95, RIM_OUT = 0.95, RIM_IN = 0.81, HEART = 0.135, GAP = 0.006, RINGS = 5;
const RW = (RIM_IN - GAP - HEART) / RINGS; // each ring's width, about 13 cm
export const RING_R = Array.from({ length: RINGS }, (_, i) => [HEART + GAP + i * RW, HEART + (i + 1) * RW]); // inner, outer
const parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const angd = (a, b) => { let d = ((a - b) % TAU + TAU) % TAU; return d > PI ? d - TAU : d; };

// ---------------------------------------------------------------- the stump: bark, flared into root buttresses, its top a recess
const BUTT = Array.from({ length: 6 }, (_, k) => ({ a: k / 6 * TAU + 0.5 + 0.5 * hashi(k, 3), h: 0.3 + 0.25 * hashi(k, 4) }));
const stumpR = (a, y) => {
  let r = RIM_OUT * (1 + 0.035 * cos(a * 7 + 0.4) + 0.03 * noise3(cos(a) * 2.3, sin(a) * 2.3, y * 0.9));
  for (const b of BUTT) r += pow(max(0, cos(angd(a, b.a))), 8) * b.h * pow(1 - sst(-0.4, 0.75, y), 1.7);
  return r + 0.16 * pow(1 - sst(-0.5, 0.5, y), 2);
};
const RIM_TOP = a => TOPY + 0.04 + 0.012 * noise3(cos(a) * 3, sin(a) * 3, 2.2);
const DEEP = 0.82; // the recess floor (hidden under the rings)
const qStep = a => 1 - RIM_IN / stumpR(a, TOPY);
const STUMP = columnPart({
  name: 'stump', radius: stumpR, top: RIM_TOP, bottom: 0.6, seed: 5, topShare: 0.18,
  topIn: (a, q) => { // a narrow bark rim, then straight down to the recess floor
    const h = RIM_TOP(a), qs = qStep(a), want = q < qs ? h - 0.012 * sst(0, qs, q) : lerp(h - 0.012, DEEP, sst(qs, qs + 0.03, q));
    const k = sst(0, 1, q * 1.6); return k < 1e-4 ? h : h + (want - h) / k;
  },
  weight: p => (p[1] < -0.05 ? 0.3 : 1), texScale: 0.55,
});
parts.push(role(STUMP, 'stump', { minTris: { near: 900, far: 160 } }));

// roots running out from the buttresses into the ground
BUTT.forEach((b, k) => {
  const d = [cos(b.a), 0, -sin(b.a)], side = [-d[2], 0, d[0]], w = (hashi(k, 9) - 0.5) * 0.5;
  const P = (dist, y, s = 0) => [d[0] * dist + side[0] * s, y, d[2] * dist + side[2] * s];
  parts.push(role(tube({ name: `root ${k + 1}`, points: [P(0.85, 0.22), P(1.25, 0.06, w * 0.3), P(1.65, -0.04, w * 0.7), P(1.95, -0.2, w)], radius: t => 0.13 * (1 - 0.6 * t) + 0.03, section: (a) => 1 / pow(pow(abs(cos(a)) * 1.25, 2.5) + pow(abs(sin(a)), 2.5), 1 / 2.5), seed: 30 + k, texScale: 0.5 }), 'root', { minTris: { near: 70, far: 0 }, far: false }));
});

// ---------------------------------------------------------------- the heart (fixed) and the five rings (each turns)
const ringH = 0.06; // half height of a ring
parts.push(role(lathePart({ name: 'heart', profile: profile([[0, TOPY - 2 * ringH], [HEART, TOPY - 2 * ringH], [HEART, TOPY - 0.002], [0.05, TOPY + 0.004], [0, TOPY + 0.005]], 2), seed: 7, texScale: 2.2 }), 'heart', { minTris: { near: 180, far: 40 } }));
RING_R.forEach(([ri, ro], i) => {
  parts.push(role(loopPart({ name: `ring ${i + 1}`, R: (ri + ro) / 2, w: (ro - ri) / 2, h: ringH, round: 9, at: [0, TOPY - ringH, 0], seed: 11 + i, texScale: 1.9 }), 'ring', { group: `ring${i + 1}`, ring: i, ri, ro, minTris: { near: 260, far: 50 } }));
});

// ---------------------------------------------------------------- carving (in each ring's own frame: the rest pose is solved)
const CRACK = 0; // the long crack's direction
const sawMarks = (x, z, seed) => { const t = (x * 0.966 + z * 0.259) / 0.011; return (abs(sin(t * PI)) - 0.6) * 0.0006 + 0.0004 * noise3(x * 30, z * 30, seed); }; // a cross-cut saw's track, straight across the whole cut
const growth = (r, a, seed) => { const t = r / 0.0062 + 1.8 * noise3(cos(a) * 1.6, sin(a) * 1.6, r * 4 + seed) + 0.5 * noise3(cos(a) * 7, sin(a) * 7, seed); const f = t - floor(t); return pow(sst(0.75, 0.95, f) * (1 - sst(0.95, 1, f)), 1); };
function crackDepth(r, a, ring) { // the long crack, and two or three short checks of the ring's own
  const w = 0.004 + 0.0035 * sst(HEART, RIM_IN, r); let d = max(0, 1 - abs(angd(a, CRACK)) * r / w) * (0.016 + 0.01 * sst(0.2, 0.8, r));
  if (ring >= 0) for (let k = 0; k < 3; k++) { const ca = (hashi(ring, k, 5) * 0.8 + 0.25 + k * 1.9) % TAU, rr = RING_R[ring], len = sst(rr[0], rr[1], r) * (1 - sst(rr[0] + (rr[1] - rr[0]) * (0.5 + 0.4 * hashi(ring, k)), rr[1], r));
    d = max(d, max(0, 1 - abs(angd(a, ca)) * r / 0.0025) * 0.008 * len * (hashi(ring, k, 2) > 0.3 ? 1 : 0)); }
  return d;
}
function notches(r, a, ring) { // ring i: i + 1 round notches beside the crack, on its middle line
  if (ring < 0) return 0; const [ri, ro] = RING_R[ring], rm = (ri + ro) / 2; let d = 0;
  for (let k = 0; k <= ring; k++) { const ak = (0.035 + k * 0.032) / rm, dx = (r * cos(a - ak) - rm), dy = r * sin(a - ak); const q = hypot(dx, dy) / 0.0095; if (q < 1) d = max(d, 0.006 * (1 - q * q)); }
  return d;
}
const STAR = (x, z) => { // the ten-pointed star at the heart (0 outside, 1 inside)
  const r = hypot(x, z), a = atan2(-z, x), k = (a / TAU * 10 + 100) % 1, tip = abs(k - 0.5) * 2; // 1 at a point, 0 between
  const R = 0.075 * lerp(0.42, 1, pow(tip, 1.2)); return sst(R + 0.0015, R - 0.0015, r);
};
function displace(p, n, level, part, u, v) {
  if (level === 'mid') return 0;
  const r = hypot(p[0], p[2]), a = atan2(-p[2], p[0]);
  if (part.role === 'stump' || part.role === 'root') {
    if (part.role === 'stump') { const A = part.at(u, v); if (A.bottom) return 0;
      if (!A.side) return r > RIM_IN + 0.012 ? 0.004 * barkRelief(a * 0.9, p[1], 0.02, 3) : 0; // the rim's broken bark
      return 0.022 * barkRelief(A.a * stumpR(A.a, A.y), A.y, 0.035, 1) + 0.006 * fbm3(p[0] * 8, p[1] * 8, p[2] * 8, 3); }
    const A = part.at(u, v); if (A.cap > 0.5) return 0; return 0.014 * barkRelief(A.a * A.r, A.s, 0.03, part.seed);
  }
  // end grain: only the top faces carry the cut
  if (n[1] < 0.55) return 0.0008 * noise3(p[0] * 90, p[1] * 90, p[2] * 90);
  const ring = part.role === 'ring' ? part.ring : -1;
  let d = sawMarks(p[0], p[2], ring + 2) - 0.0012 * growth(r, a, 3) - 0.0006 * sst(0.4, 0.9, noise3(a * 40, r * 30, 1)); // growth lines a hair deep, rays
  d -= crackDepth(r, a, ring) + notches(r, a, ring);
  if (part.role === 'heart') d -= 0.0012 * STAR(p[0], p[2]);
  return d;
}

// ---------------------------------------------------------------- colour (linear, set outright)
const BARK = lin('#2a2026'), BARKL = lin('#4a3a3c'), MOSSC = [0.03, 0.068, 0.034], MOSSL = [0.05, 0.09, 0.045];
const HEARTW = lin('#6c4a34'), SAP = lin('#a3835c'), LATE = lin('#45301f'), GOLD = lin('#d8a64c');
const _c = [0, 0, 0], _m = [0, 0, 0];
function paint(s, T) {
  const { p, n, part } = s, r = hypot(p[0], p[2]), a = atan2(-p[2], p[0]);
  if (part.role === 'stump' || part.role === 'root') {
    const A = part.at(s.u, s.v), along = part.role === 'stump' ? (A.y ?? 0) : A.s;
    alongPhoto(T.bark, s.u, along, part.uLen, part.role === 'stump' ? 0.9 : 0.6, _c);
    const l = clamp(lum(_c) / lum(T.bark.mean), 0.3, 2);
    let c = mix3(BARK, BARKL, sst(0.8, 1.5, l) * 0.6 + 0.4 * s.conv).map(x => x * (0.6 + 0.45 * l) * (1 - 0.55 * s.cav) * (1 - 0.45 * s.crev));
    if (part.role === 'stump' && !A.side && r < RIM_IN + 0.02) c = mix3(SAP, LATE, 0.5).map(x => x * 0.5); // the rim's inner wall: cut wood in shadow
    const mn = fbm3(p[0] * 2.2, p[1] * 2.2, p[2] * 2.2, 3);
    let mo = (1 - sst(0.0, 0.22 + 0.2 * mn, p[1])) * sst(-0.25, 0.2, mn + 0.1);
    mo = max(mo, sst(0.5, 0.85, n[1]) * sst(-0.2, 0.25, mn) * (part.role === 'root' ? 1 : 0.3) * (1 - sst(0.5, 0.9, p[1])));
    triplanar(T.moss, p, [0, 1, 0], 0.7, 4, _m); const ml = clamp(lum(_m) / lum(T.moss.mean), 0.4, 1.7);
    c = mix3(c, mix3(MOSSC, MOSSL, sst(0.9, 1.4, ml)).map(x => x * ml), clamp(mo) * 0.9);
    return { col: c };
  }
  // the cut: end grain, heartwood dark in the middle and sapwood paler at the bark, growth lines, rays, the crack
  const ring = part.role === 'ring' ? part.ring : -1;
  triplanar(T.wood, p, n, 0.35, 4, _m); const gl = clamp(lum(_m) / lum(T.wood.mean), 0.5, 1.6);
  if (n[1] < 0.55) { // a ring's side (seen only in the gaps)
    const c = mix3(HEARTW, SAP, sst(0.3, 0.8, r)).map(x => x * 0.55 * gl); return { col: c };
  }
  let c = mix3(HEARTW, SAP, sst(0.45, 0.78, r) * 0.85);
  c = mix3(c, LATE, growth(r, a, 3) * 0.7);
  c = mix3(c, mix3(SAP, [0.35, 0.3, 0.26], 0.3), sst(0.55, 0.92, noise3(a * 40, r * 30, 1)) * 0.35); // the oak's silver rays
  c = c.map(x => x * (0.8 + 0.3 * gl));
  const cr = crackDepth(r, a, ring), no = notches(r, a, ring);
  const inCrack = sst(0.002, 0.01, cr), inNotch = sst(0.001, 0.004, no);
  c = c.map(x => x * (1 - 0.8 * inCrack) * (1 - 0.55 * inNotch));
  // the crack and the notches hold a faint ember of the Heartfire: the rig lights them (dim while the rite is open, bright when solved)
  const glow = max(inCrack, inNotch);
  if (part.role === 'heart') { const st = STAR(p[0], p[2]); if (st > 0) return { col: mix3(c, GOLD.map(x => x * 0.7 * (0.85 + 0.3 * gl)), st), metal: st * 0.95, glow: st * 0.6 }; }
  if (glow > 0.02) c = mix3(c, lin('#ffb060').map(x => x * 0.06), glow * 0.8);
  // the weathered top: greyed where the rain sits, the gaps darker
  c = mix3(c, [0.12, 0.11, 0.12], 0.2 * sst(0.3, 0.9, fbm3(p[0] * 3, 0, p[2] * 3, 3) + 0.5)).map(x => x * (1 - 0.4 * s.cav * (1 - glow)));
  return { col: c, glow };
}

export default {
  title: 'Cut trunk with five turning rings',
  scale: 0.35, atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 256, glow: 128 },
  budget: { near: 7600, far: 1500 },
  uvTol: { near: 0.012, far: 0.05 }, maxEdge: { near: 0.4, far: 1.0 },
  source: 2.6e6, voxel: 0.012, aoReach: 0.9,
  photos: { bark: 'eldergrove_elder_bark', moss: 'thorn_moss_ground', wood: 'eldergrove_dead_bark' },
  groups: Object.fromEntries(RING_R.map((_, i) => [`ring${i + 1}`, { pivot: [0, TOPY - ringH, 0], axis: [0, 1, 0] }])),
  parts, displace, paint,
};
