// The carved owl perch (Northwood, chapter V: the Owl's Rite, docs/lore/3-places.md): the owl calls long and short,
// and the witches answer each call (a rhythm played by ear in the dark). It stands at the great altar in Eldergrove.
// A post of black pine, its corners cut away, with resin set into carved runes that glows amber (Northwood's touch:
// black pine, owl feathers, antler, glowing resin). A crossbar near the top; from its ends hang two antler tines on
// cords, a long one and a short one (the long and the short call), and owl feathers tied with red thread. On top
// sits a carved owl in the same black pine, wings folded, its eyes two drops of the glowing resin.
// Moving parts: the owl's head turns (group 'head', about y), the two tines swing on their cords (groups 'long' and
// 'short', about x and z at their knots). Ground at y = 0; the owl faces +x.
import { lathePart, loopPart, boxPart, blobPart, profile, tube, alongPhoto, barkRelief, triplanar, noise3, fbm3, worley3, hashi, clamp, sst, lerp, mix3, lin, lum, TAU } from '../bake/lib_props.mjs';
const { sin, cos, PI, abs, max, min, pow, hypot, atan2, floor, sqrt } = Math;

const parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const TOP = 1.42, BAR = 1.27, BARX = 0.46;
export const NECK = [0.0, TOP + 0.33, 0], KNOT_L = [0, BAR - 0.035, -BARX + 0.05], KNOT_S = [0, BAR - 0.035, BARX - 0.05];

// ---------------------------------------------------------------- post, crossbar, the mound at its foot
parts.push(role(boxPart({ name: 'post', half: [0.068, 0.84, 0.068], round: 5, at: [0, TOP - 0.84, 0], texScale: 0.9 }), 'pine', { minTris: { near: 300, far: 50 } }));
parts.push(role(boxPart({ name: 'crossbar', half: [0.034, 0.032, BARX], round: 5, at: [0, BAR, 0] }), 'pine', { minTris: { near: 160, far: 30 } }));
for (const z of [-1, 1]) parts.push(role(loopPart({ name: 'bar binding ' + (z > 0 ? 'right' : 'left'), R: 0.06, w: 0.005, h: 0.012, round: 4, rot: [PI / 2, 0, 0], at: [0, BAR, z * 0.09], seed: 20 + z }), 'thread', { minTris: { near: 40, far: 0 }, far: false }));
parts.push(role(blobPart({ name: 'mound', radius: d => { const a = 0.42 * (1 + 0.15 * noise3(d[0] * 2, d[2] * 2, 1)), b = d[1] > 0 ? 0.12 : 0.25, c = 0.38 * (1 + 0.12 * noise3(d[0] * 2 + 4, d[2] * 2, 2));
  return 1 / sqrt((d[0] / a) ** 2 + (d[1] / b) ** 2 + (d[2] / c) ** 2); }, at: [0, -0.02, 0], seed: 10 }), 'mound', { minTris: { near: 220, far: 40 } }));
// antler caps on the crossbar's ends, curving up
for (const z of [-1, 1]) parts.push(role(tube({ name: 'antler cap ' + (z > 0 ? 'right' : 'left'), points: [[0, BAR, z * (BARX - 0.03)], [0.0, BAR + 0.02, z * (BARX + 0.05)], [0.01, BAR + 0.09, z * (BARX + 0.09)], [0.02, BAR + 0.17, z * (BARX + 0.085)]],
  radius: t => 0.024 * (1 - 0.8 * t) + 0.003, ends: ['round', 'round'], seed: 30 + z }), 'antler', { minTris: { near: 80, far: 12 } }));

// ---------------------------------------------------------------- the owl: body (fixed), head (turns)
const BODY = [0.0, TOP + 0.19, 0];
const bodyR = d => { // an egg leaning back a little: broad shoulders, a full chest toward +x, flat across its back
  const [x, y, z] = d, ry = y > 0 ? 0.19 : 0.2, rx = x > 0 ? 0.15 : 0.135, rz = 0.145 * (1 - 0.08 * max(0, y));
  return 1 / sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2) * (1 + 0.04 * max(0, x) * (1 - abs(y)));
};
parts.push(role(blobPart({ name: 'owl body', radius: bodyR, at: BODY, seed: 40, texScale: 1.6 }), 'owlbody', { minTris: { near: 500, far: 80 } }));
// the folded wings, lying along the sides, their tips crossing over the tail
for (const z of [-1, 1]) parts.push(role(blobPart({ name: 'wing ' + (z > 0 ? 'r' : 'l'), radius: d => 1 / sqrt((d[0] / 0.125) ** 2 + (d[1] / (d[1] > 0 ? 0.15 : 0.19)) ** 2 + (d[2] / 0.05) ** 2), rot: [z * 0.12, 0, -0.28], at: [-0.025, TOP + 0.16, z * 0.1], seed: 44 + z, texScale: 1.4 }), 'owlbody', { wing: z, minTris: { near: 200, far: 30 } }));
// the tail: a short wedge down the back over the post
parts.push(role(boxPart({ name: 'owl tail', half: [0.025, 0.07, 0.065], round: 3, rotM: null, rot: [0, 0, -0.35], at: [-0.11, TOP + 0.02, 0], texScale: 1.4 }), 'owlbody', { minTris: { near: 60, far: 12 } }));
// feet: three toes forward, gripping the post's top
for (const z of [-0.045, 0.045]) for (const k of [-1, 0, 1]) parts.push(role(tube({ name: `toe ${z > 0 ? 'r' : 'l'}${k + 1}`, points: [[0.02, TOP + 0.02, z], [0.06, TOP + 0.01, z + k * 0.014], [0.078, TOP - 0.012, z + k * 0.02]], radius: t => 0.011 * (1 - 0.6 * t), seed: 50 + k }), 'owlbody', { minTris: { near: 24, far: 0 }, far: false }));
const head = (p, extra = {}) => Object.assign(p, { group: 'head' }, extra);
const HEAD = [0.014, TOP + 0.415, 0];
const headR = d => { const [x, y, z] = d; const r = 1 / sqrt((x / (x > 0 ? 0.122 : 0.118)) ** 2 + (y / (y > 0 ? 0.1 : 0.11)) ** 2 + (z / 0.135) ** 2);
  return r * (1 - 0.1 * pow(max(0, x), 3) * (1 - abs(y))); }; // the facial disc is flatter
parts.push(head(role(blobPart({ name: 'owl head', radius: headR, at: HEAD, seed: 41, texScale: 2.0 }), 'owlhead', { minTris: { near: 520, far: 80 } })));
for (const z of [-1, 1]) parts.push(head(role(tube({ name: 'ear tuft ' + (z > 0 ? 'r' : 'l'), points: [[0.03, HEAD[1] + 0.07, z * 0.075], [0.01, HEAD[1] + 0.105, z * 0.09], [-0.02, HEAD[1] + 0.125, z * 0.1]], radius: t => 0.016 * (1 - t) + 0.002, section: a => 1 / sqrt(cos(a) ** 2 * 3 + sin(a) ** 2), ends: ['round', 'round'], seed: 60 + z }), 'owlhead', { minTris: { near: 40, far: 8 } })));
parts.push(head(role(blobPart({ name: 'beak', radius: d => { const k = d[0] > 0 ? 1 - 0.55 * pow(d[0], 2) : 1; return 0.022 * k / sqrt(d[0] ** 2 * 0.25 + d[1] ** 2 + d[2] ** 2 * 1.5); }, rot: [0, 0, -0.55], at: [HEAD[0] + 0.108, HEAD[1] - 0.025, 0], seed: 62 }), 'beak', { minTris: { near: 40, far: 8 } })));
export const EYES = [-1, 1].map(z => [HEAD[0] + 0.104, HEAD[1] + 0.012, z * 0.048]);
for (const e of EYES) parts.push(head(role(blobPart({ name: 'eye ' + (e[2] > 0 ? 'r' : 'l'), radius: d => 0.024 / sqrt(d[0] ** 2 * 2.6 + d[1] ** 2 + d[2] ** 2), at: e, seed: 63 }), 'resin', { minTris: { near: 60, far: 10 } })));

// ---------------------------------------------------------------- the two antler tines on their cords (they swing)
function tine(name, knot, len, group, seed) {
  const cordEnd = [knot[0], knot[1] - 0.1, knot[2]], g = (p, e = {}) => Object.assign(p, { group }, e);
  parts.push(g(role(tube({ name: name + ' cord', points: [knot, [knot[0], knot[1] - 0.05, knot[2] + 0.002], cordEnd], radius: t => 0.0035, seed }), 'thread', { minTris: { near: 30, far: 6 } })));
  parts.push(g(role(loopPart({ name: name + ' knot', R: 0.012, w: 0.0045, h: 0.006, round: 3, at: [cordEnd[0], cordEnd[1] - 0.004, cordEnd[2]], seed: seed + 1 }), 'thread', { minTris: { near: 30, far: 0 }, far: false })));
  const P = [cordEnd, [cordEnd[0] + 0.01, cordEnd[1] - len * 0.35, cordEnd[2] + 0.012], [cordEnd[0] + 0.03, cordEnd[1] - len * 0.75, cordEnd[2] + 0.01], [cordEnd[0] + 0.055, cordEnd[1] - len, cordEnd[2] - 0.005]];
  parts.push(g(role(tube({ name: name + ' tine', points: P, radius: t => 0.022 * (1 - 0.75 * pow(t, 1.3)) + 0.003, ends: [0.5, 'round'], seed: seed + 2, texScale: 1.3 }), 'antler', { minTris: { near: 120, far: 20 } })));
}
tine('long', KNOT_L, 0.44, 'long', 70);
tine('short', KNOT_S, 0.22, 'short', 80);
// owl feathers tied beside them (fixed): flat vanes on a quill
function feather(name, at, len, yaw, droop, seed) {
  const d = [sin(yaw) * 0.25, -1, cos(yaw) * 0.12];
  const P = [at, [at[0] + d[0] * len * 0.3, at[1] - len * 0.33, at[2] + d[2] * len * 0.3], [at[0] + d[0] * len * 0.6 + droop, at[1] - len * 0.66, at[2] + d[2] * len * 0.6], [at[0] + d[0] * len + droop * 1.5, at[1] - len, at[2] + d[2] * len]];
  parts.push(role(tube({ name, points: P, radius: t => 0.02 * pow(sin(min(1, t * 1.15) * PI * 0.92 + 0.12), 0.7) + 0.0015, section: a => 1 / sqrt(cos(a) ** 2 + (sin(a) * 9) ** 2), up: [1, 0, 0], ends: ['round', 'round'], seed, texScale: 1.2 }), 'feather', { minTris: { near: 50, far: 0 }, far: false, len }));
}
feather('feather l1', [0.0, BAR - 0.03, -BARX + 0.12], 0.17, 0.4, 0.01, 90); feather('feather l2', [0.01, BAR - 0.03, -BARX + 0.16], 0.13, -0.5, -0.008, 91);
feather('feather r1', [0.0, BAR - 0.03, BARX - 0.12], 0.16, -0.3, 0.012, 92); feather('feather r2', [0.01, BAR - 0.03, BARX - 0.16], 0.12, 0.6, -0.01, 93);

// ---------------------------------------------------------------- carving
const RUNES = [[0.95, 'a'], [0.72, 'b'], [0.5, 'c']]; // heights of the three resin runes on the post's front (+x)
function rune(y, z) { // a carved owl's-eye rune: a ring with a dot, and a crescent under it (0 outside, 1 in the cut)
  let d = 0; for (const [ry] of RUNES) { const dy = y - ry, r = hypot(dy, z); d = max(d, sst(0.022, 0.018, r) * sst(0.009, 0.013, r), sst(0.007, 0.005, r));
    const r2 = hypot(dy + 0.04, z), cres = sst(0.024, 0.02, r2) * sst(0.012, 0.016, hypot(dy + 0.032, z)); d = max(d, cres); }
  return d;
}
const featherScallop = (p, sx, sy) => { // rows of carved feathers, each a rounded tip overlapping the next
  const u = p[0] * sx, v = p[1] * sy, row = floor(v), off = (row & 1) * 0.5, cu = u + off, iu = floor(cu), fu = cu - iu - 0.5, fv = v - row;
  return -0.0035 * sst(0.75, 1, hypot(fu * 1.25, (1 - fv) * 0.9)) + 0.0012 * (1 - fv);
};
function displace(p, n, level, part, u, v) {
  if (level === 'mid') return part.role === 'mound' ? 0.03 * fbm3(p[0] * 6, p[1] * 6, p[2] * 6, 2) : 0;
  switch (part.role) {
    case 'pine': { // knife-cut faces, the grain up the post, the runes on its front
      const along = part.name === 'post' ? p[1] : p[2], across = part.name === 'post' ? atan2(p[2], p[0]) * 0.07 : p[1] + p[0];
      let d = 0.0012 * barkRelief(across * 8, along, 0.006, part.name === 'post' ? 2 : 4) + 0.0006 * sst(0.3, 0.7, noise3(across * 40, along * 6, 3)) - 0.0018 * abs(sin(along * 9 + noise3(across, along, 1)));
      if (part.name === 'post' && n[0] > 0.7) d -= 0.006 * rune(p[1], p[2]);
      return d; }
    case 'owlbody': { if (part.name.startsWith('toe')) return 0.0008 * sin(p[0] * 300); const q = [p[0] - BODY[0], p[1] - BODY[1], p[2] - BODY[2]];
      // the folded wings: two shields on the sides, their long primaries running down and back; the chest in small scallops
      if (part.wing) return 1.8 * featherScallop([q[0] * 0.8 - q[1] * 0.3, q[1] * 1.2 + q[0] * 0.5, 0], 26, 12) - 0.004 * pow(abs(sin((q[1] - q[0] * 0.5) * 60)), 6) * sst(0.02, -0.1, q[1]); // coverts, then the long primaries
      return 1.6 * featherScallop([atan2(q[2], q[0]) * 0.15, q[1], 0], 40, 32); }
    case 'owlhead': { const q = [p[0] - HEAD[0], p[1] - HEAD[1], p[2] - HEAD[2]]; if (part.name.startsWith('ear')) return 0.0012 * sin(p[1] * 260);
      if (q[0] > 0.03) { // the facial disc: carved rings round each eye, a ridge down the middle
        let d = 0; for (const z of [-0.045, 0.045]) { const r = hypot(q[1] - 0.012, q[2] - z); d += 0.0015 * sin(r * 260) * sst(0.075, 0.03, r); }
        return d - 0.004 * sst(0.0, 0.08, q[0]) * (1 - sst(0.0, 0.02, abs(q[2]))) * 0 + 0.002 * sst(0.012, 0.0, abs(q[2])); }
      return 1.4 * featherScallop([atan2(q[2], q[0]) * 0.1, q[1], 0], 55, 50); }
    case 'antler': return -0.0016 * pow(abs(noise3(p[0] * 30, p[1] * 120, p[2] * 30)), 0.6) + 0.0008 * noise3(p[0] * 300, p[1] * 300, p[2] * 300);
    case 'mound': return 0.012 * fbm3(p[0] * 14, p[1] * 14, p[2] * 14, 3) + 0.004 * pow(abs(noise3(p[0] * 50, p[1] * 50, p[2] * 50)), 0.5);
    case 'feather': { const A = part.at(u, v); return 0.0006 * sin(A.s * 900 * (1 + 0.2 * noise3(A.s * 20, 0, 1))) * sst(0.3, 0.6, abs(cos(A.a))); }
    case 'thread': return 0.0005 * sin((p[0] + p[1] + p[2]) * 900);
  }
  return 0;
}

// ---------------------------------------------------------------- colour (linear, set outright)
const PINE = lin('#1e181c'), PINEL = lin('#4a3c3a'), RESIN = lin('#ffa23a'), RESIND = lin('#a8501a'), ANT = lin('#a8927a'), ANTD = lin('#4e3c2c'), ANTL = lin('#f0e6d4'),
  FEATH = lin('#7a6a5c'), FEATHD = lin('#3a2e2a'), THREAD = lin('#7a2f3e'), FLOOR = lin('#1c1812'), MOSSC = [0.03, 0.068, 0.034], MOSSL = [0.05, 0.09, 0.045];
const _c = [0, 0, 0], _m = [0, 0, 0];
function paint(s, T) {
  const { p, n, part } = s;
  switch (part.role) {
    case 'pine': case 'owlbody': case 'owlhead': case 'beak': {
      triplanar(T.pine, p, n, part.role === 'pine' ? 0.5 : 0.3, 4, _c); const l = clamp(lum(_c) / lum(T.pine.mean), 0.4, 1.8);
      let c = mix3(PINE, PINEL, 0.25 * l + 0.65 * s.conv).map(x => x * (0.8 + 0.25 * l) * (1 - 0.6 * s.cav));
      if (part.role === 'beak') c = mix3(c, lin('#2e2424'), 0.5).map(x => x * 1.3);
      if (part.role === 'owlhead' && !part.name.startsWith('ear')) { const q0 = p[0] - HEAD[0]; c = c.map(x => x * (1 + 0.9 * sst(0.04, 0.1, q0))); } // the facial disc, worn paler by hands
      let glow = 0;
      if (part.name === 'post' && n[0] > 0.7) { const r = rune(p[1], p[2]); if (r > 0.05) { c = mix3(c, RESIN.map(x => x * 0.18), r); glow = r * 0.8; } }
      return { col: c, metal: 0.04, glow }; }
    case 'resin': { const q = n[0], pupil = sst(0.93, 0.97, q); const c = mix3(mix3(RESIND, RESIN, 0.4 + 0.6 * sst(0.2, 0.9, q)).map(x => x * 0.22), [0.004, 0.003, 0.003], pupil);
      return { col: c, metal: 0.35, glow: 0.9 * (1 - pupil) }; }
    case 'antler': { const v = clamp(noise3(p[0] * 40, p[1] * 160, p[2] * 40) * 0.5 + 0.5), tip = part.name.includes('cap') ? sst(BAR + 0.08, BAR + 0.17, p[1]) : 0;
      let c = mix3(ANTD, ANT, 0.55 + 0.45 * v).map(x => x * (1 - 0.6 * s.cav) * 0.55); c = mix3(c, ANTL.map(x => x * 0.5), max(tip, 0.4 * s.conv)); return { col: c, metal: 0.05 }; }
    case 'feather': { const A = part.at(s.u, s.v), t = A.s / (part.len || 0.15), bar = sst(0.4, 0.6, sin(t * 38 + noise3(t * 6, 0, 1))), quill = sst(0.85, 1, abs(cos(A.a)));
      let c = mix3(FEATHD, FEATH, 0.35 + 0.65 * bar).map(x => x * 0.5); c = mix3(c, lin('#d8ccb8').map(x => x * 0.4), sst(0.75, 1, t) * 0.6); return { col: c }; }
    case 'thread': return { col: THREAD.map(x => x * 0.6) };
    case 'mound': { triplanar(T.floor, p, n, 0.6, 4, _c); const l = clamp(lum(_c) / lum(T.floor.mean), 0.4, 1.8);
      let c = FLOOR.map(x => x * l); const mo = sst(-0.25, 0.25, fbm3(p[0] * 5, p[1] * 5, p[2] * 5, 3) + 0.1) * sst(-0.2, 0.5, n[1]);
      triplanar(T.moss, p, n, 0.4, 4, _m); const ml = clamp(lum(_m) / lum(T.moss.mean), 0.4, 1.7);
      c = mix3(c, mix3(MOSSC, MOSSL, sst(0.9, 1.4, ml)).map(x => x * ml * 0.7), mo);
      return { col: c.map(x => x * (1 - 0.4 * s.cav)) }; }
  }
  return { col: [0.05, 0.05, 0.05] };
}

export default {
  title: 'Carved owl perch',
  scale: 0.2, atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 256, glow: 256 },
  budget: { near: 6400, far: 1100 },
  uvTol: { near: 0.004, far: 0.015 }, maxEdge: { near: 0.25, far: 0.6 },
  source: 2.2e6, voxel: 0.006, aoReach: 0.5,
  photos: { pine: 'shared_bark_pine', moss: 'thorn_moss_ground', floor: 'thorn_bramble_ground' },
  groups: { head: { pivot: NECK, axis: [0, 1, 0] }, long: { pivot: KNOT_L }, short: { pivot: KNOT_S } },
  parts, displace, paint,
};
