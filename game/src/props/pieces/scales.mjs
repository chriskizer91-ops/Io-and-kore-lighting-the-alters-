// The brass scales (Harvest Downs, chapter VI: the Rite of the Last Sheaf, docs/lore/3-places.md): balance the
// harvest on a pair of scales with weights of one, three and nine (weights may go in either pan). They stand on the
// highest down, inside the chalk horse's eye.
// A drum of chalk set with flint (the downs' own stone, Harvest Downs' touch: chalk and flint, wheat, poppies), a
// turned brass column, and a beam with a pointer and the ten-pointed star at its middle. Two pans hang from the beam's
// ends on three rods each. Three bell weights of one, three and nine (each half again as big as the last, so the
// nine weighs nine), each marked with its pips. The last sheaf, tied with a plait of straw and a poppy, lies in the
// left pan.
// Moving parts: 'beam' (tips about z at the column's top), 'panL' and 'panR' (hang from the beam's ends: the rig keeps
// them level), 'w1', 'w3', 'w9' (the weights: the rig moves them between the drum's top and the pans).
// Ground at y = 0; the beam runs along x (the left pan at -x); the front is +z.
import { lathePart, loopPart, boxPart, blobPart, profile, tube, triplanar, noise3, fbm3, worley3, hashi, rng, clamp, sst, lerp, mix3, lin, lum, TAU } from '../bake/lib_props.mjs';
const { sin, cos, PI, abs, max, min, pow, hypot, atan2, floor, sqrt } = Math;

const parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const DRUM_H = 0.55, DRUM_R = 0.42, COL_TOP = 1.42;
export const FULCRUM = [0, COL_TOP + 0.035, 0], ARM = 0.4, HANG = 0.36; // beam half length, pan below the beam's ends
export const PAN_L = [-ARM, FULCRUM[1] - HANG, 0], PAN_R = [ARM, FULCRUM[1] - HANG, 0];
export const WEIGHT_HOME = { w1: [0.2, DRUM_H, 0.24], w3: [0.03, DRUM_H, 0.3], w9: [-0.2, DRUM_H, 0.24] }; // on the drum's top, in front
export const WEIGHT_SIZE = { w1: 1, w3: pow(3, 1 / 3), w9: pow(9, 1 / 3) };

// ---------------------------------------------------------------- the chalk drum and the column
parts.push(role(lathePart({ name: 'drum', profile: profile([[0, -0.15], [DRUM_R + 0.04, -0.15], [DRUM_R + 0.045, 0.06, 'sharp'], [DRUM_R, 0.09], [DRUM_R - 0.005, DRUM_H - 0.05], [DRUM_R + 0.02, DRUM_H - 0.03], [DRUM_R + 0.02, DRUM_H], [0, DRUM_H + 0.002]], 2),
  wobble: (th, s) => 0.012 * noise3(cos(th) * 2, sin(th) * 2, s * 3), seed: 3, texScale: 0.8 }), 'chalk', { minTris: { near: 600, far: 90 } }));
const COL = profile([[0, DRUM_H - 0.01], [0.1, DRUM_H - 0.01], [0.1, DRUM_H + 0.02], [0.075, DRUM_H + 0.035], [0.08, DRUM_H + 0.06], [0.045, DRUM_H + 0.1], [0.036, DRUM_H + 0.2], [0.03, 1.1], [0.042, 1.13], [0.042, 1.15], [0.03, 1.17],
  [0.026, COL_TOP - 0.08], [0.04, COL_TOP - 0.05], [0.032, COL_TOP - 0.02], [0.018, COL_TOP], [0, COL_TOP + 0.001]], 2);
parts.push(role(lathePart({ name: 'column', profile: COL, seed: 4, texScale: 1.3 }), 'brass', { minTris: { near: 420, far: 60 } }));
// the fork at the column's top that holds the beam's pin
for (const z of [-1, 1]) parts.push(role(boxPart({ name: 'fork ' + (z > 0 ? 'back' : 'front'), half: [0.022, 0.045, 0.006], round: 4, at: [0, COL_TOP + 0.02, z * 0.028] }), 'brass', { minTris: { near: 40, far: 10 } }));

// ---------------------------------------------------------------- the beam (tips): bar, pointer, star roundel, end hooks
const beam = (p, e = {}) => Object.assign(p, { group: 'beam' }, e);
parts.push(beam(role(boxPart({ name: 'beam', half: [ARM + 0.015, 0.014, 0.009], round: 5, warp: q => { q[1] += 0.012 * (1 - pow(q[0] / ARM, 2)) * (q[1] > 0 ? 1.4 : 0.6); }, at: FULCRUM, texScale: 1.4 }), 'brass', { minTris: { near: 140, far: 24 } })));
parts.push(beam(role(lathePart({ name: 'star roundel', profile: profile([[0, -0.012], [0.055, -0.012], [0.058, -0.008], [0.058, 0.008], [0.055, 0.012], [0, 0.012]], 2), rot: [PI / 2, 0, 0], at: [0, FULCRUM[1] + 0.012, 0], seed: 5, texScale: 2.2 }), 'brassStar', { minTris: { near: 120, far: 20 } })));
parts.push(beam(role(tube({ name: 'pointer', points: [[0, FULCRUM[1] + 0.06, 0.013], [0, FULCRUM[1] + 0.16, 0.013], [0, FULCRUM[1] + 0.27, 0.013]], radius: t => 0.0055 * (1 - 0.75 * t) + 0.0012, ends: ['round', 'round'], seed: 6 }), 'brass')));
parts.push(beam(role(lathePart({ name: 'pin', profile: profile([[0, -0.04], [0.007, -0.04], [0.008, -0.034], [0.006, -0.03], [0.006, 0.03], [0.008, 0.034], [0.007, 0.04], [0, 0.04]], 1), rot: [PI / 2, 0, 0], at: FULCRUM, seed: 7 }), 'brass')));
for (const s of [-1, 1]) {
  parts.push(beam(role(lathePart({ name: 'end knob ' + (s < 0 ? 'l' : 'r'), profile: profile([[0, -0.02], [0.018, -0.016], [0.022, 0], [0.016, 0.016], [0, 0.022]], 2), at: [s * (ARM + 0.02), FULCRUM[1], 0], seed: 8 }), 'brass')));
  parts.push(beam(role(loopPart({ name: 'hook ' + (s < 0 ? 'l' : 'r'), R: 0.014, w: 0.003, h: 0.003, round: 2, rot: [PI / 2, 0, 0], at: [s * ARM, FULCRUM[1] - 0.026, 0], seed: 9 + s }), 'brass', { minTris: { near: 60, far: 10 } })));
}

// ---------------------------------------------------------------- the pans (hang): dish, three rods, a ring at the top
function pan(side, group) {
  const P0 = side < 0 ? PAN_L : PAN_R, g = (p, e = {}) => Object.assign(p, { group }, e), top = [P0[0], FULCRUM[1] - 0.04, 0];
  parts.push(g(role(lathePart({ name: 'pan ' + group, profile: profile([[0, -0.012], [0.05, -0.012], [0.12, 0.0], [0.165, 0.032], [0.17, 0.04], [0.165, 0.042], [0.115, 0.006], [0.05, -0.004], [0, -0.004]], 2), at: P0, seed: 10 + side, texScale: 1.3 }), 'pan', { minTris: { near: 300, far: 40 } })));
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + PI / 6, r = 0.158, b = [P0[0] + cos(a) * r, P0[1] + 0.04, -sin(a) * r];
    parts.push(g(role(tube({ name: `rod ${group} ${k + 1}`, points: [b, [lerp(b[0], top[0], 0.5), lerp(b[1], top[1], 0.5), lerp(b[2], top[2], 0.5)], [top[0], top[1] - 0.006, top[2]]], radius: t => 0.0028, seed: 12 + k }), 'brass', { minTris: { near: 24, far: 6 } })));
    parts.push(g(role(blobPart({ name: `rod foot ${group} ${k + 1}`, radius: () => 0.006, at: b, seed: 15 + k }), 'brass', { minTris: { near: 16, far: 0 }, far: false }))); }
  parts.push(g(role(loopPart({ name: 'ring ' + group, R: 0.011, w: 0.0032, h: 0.0032, round: 2, at: [top[0], top[1] + 0.005, 0], rot: [0, 0, 0], seed: 18 }), 'brass', { minTris: { near: 40, far: 0 }, far: false })));
}
pan(-1, 'panL'); pan(1, 'panR');

// ---------------------------------------------------------------- the sheaf (in the left pan, moving with it)
const SHEAF = [PAN_L[0], PAN_L[1] + 0.0, 0];
{ const g = (p, e = {}) => Object.assign(p, { group: 'panL' }, e);
  // the stalks lying along z (across the pan), bound at the middle: a waisted bundle
  const L = 0.34;
  parts.push(g(role(lathePart({ name: 'sheaf stalks', profile: profile([[0, -L / 2], [0.03, -L / 2], [0.045, -L / 2 + 0.03], [0.05, -0.05], [0.032, 0], [0.05, 0.05], [0.06, L / 2 - 0.04], [0.065, L / 2], [0, L / 2 + 0.005]], 2),
    rot: [PI / 2, 0, 0], sx: 1, sz: 0.62, at: [SHEAF[0], SHEAF[1] + 0.045, SHEAF[2] - 0.02], seed: 20, texScale: 1.4 }), 'straw', { minTris: { near: 260, far: 40 } })));
  parts.push(g(role(loopPart({ name: 'sheaf band', R: 0.036, w: 0.006, h: 0.014, round: 3, rot: [PI / 2, 0, 0], at: [SHEAF[0], SHEAF[1] + 0.045, SHEAF[2] - 0.02], bump: (phi, a) => 0.002 * sin(phi * 14 + a * 2), seed: 21 }), 'plait', { minTris: { near: 80, far: 0 }, far: false })));
  // the ears at the head end (+z), a spray of plump heads
  const R = rng(77);
  for (let k = 0; k < 16; k++) { const a = R() * TAU, rr = 0.018 + 0.03 * sqrt(R()), z0 = SHEAF[2] - 0.02 + L / 2 - 0.01, at = [SHEAF[0] + cos(a) * rr * 1.25, SHEAF[1] + 0.045 + sin(a) * rr * 0.8, z0 + 0.02 + R() * 0.03];
    const dir = [cos(a) * 0.35, sin(a) * 0.25 + 0.1, 1];
    parts.push(g(role(blobPart({ name: 'ear ' + k, radius: d => { const t = d[2]; return 0.012 / sqrt(d[0] ** 2 + d[1] ** 2 + (t / 3.2) ** 2) * (1 + 0.12 * sin(t * 40 + a)); }, rotM: null, rot: [-dir[1] * 0.8, dir[0] * 0.8, 0], at, seed: 30 + k }), 'ear', { minTris: { near: 24, far: 0 }, far: false })));
  }
  // a poppy tucked under the band
  parts.push(g(role(blobPart({ name: 'poppy', radius: d => 0.024 * (1 - 0.45 * max(0, -d[1])) * (1 + 0.15 * cos(atan2(d[2], d[0]) * 4)) / sqrt(d[0] ** 2 + (d[1] * 1.8) ** 2 + d[2] ** 2), at: [SHEAF[0] + 0.01, SHEAF[1] + 0.09, SHEAF[2] - 0.035], seed: 40 }), 'poppy', { minTris: { near: 60, far: 0 }, far: false })));
}

// ---------------------------------------------------------------- the three weights (each its own group)
for (const [w, n] of [['w1', 1], ['w3', 3], ['w9', 9]]) {
  const k = WEIGHT_SIZE[w] * 0.042, at = WEIGHT_HOME[w], g = (p, e = {}) => Object.assign(p, { group: w }, e);
  parts.push(g(role(lathePart({ name: 'weight ' + n, profile: profile([[0, 0], [k * 1.0, 0], [k * 1.02, k * 0.12], [k * 0.92, k * 0.2], [k * 0.86, k * 0.7], [k * 0.62, k * 1.05], [k * 0.4, k * 1.18], [k * 0.3, k * 1.3], [k * 0.36, k * 1.38], [0, k * 1.42]], 2), at, seed: 50 + n, texScale: 1.6 }), 'weight', { pips: n, k, minTris: { near: 180, far: 30 } })));
  parts.push(g(role(loopPart({ name: 'handle ' + n, R: k * 0.36, w: k * 0.07, h: k * 0.07, round: 2, rot: [PI / 2, 0, 0], at: [at[0], at[1] + k * 1.62, at[2]], seed: 60 + n }), 'brass', { minTris: { near: 60, far: 12 } })));
}

// ---------------------------------------------------------------- fine shape
const STAR = (x, y, R0) => { const r = hypot(x, y), a = atan2(y, x), q = ((a / TAU * 10) % 1 + 1) % 1, tip = abs(q - 0.5) * 2, R = R0 * lerp(0.42, 1, pow(tip, 1.2)); return sst(R + 0.0012, R - 0.0012, r); };
function pipsAt(p, part) { // dots punched round the weight's shoulder: 1, 3 or 9
  const at = WEIGHT_HOME[part.group], k = part.k, y = p[1] - at[1]; if (abs(y - k * 0.45) > k * 0.12) return 0;
  const a = atan2(p[2] - at[2], p[0] - at[0]); let d = 0; const n = part.pips;
  for (let i = 0; i < n; i++) { const ai = PI / 2 + (i - (n - 1) / 2) * 0.32 * (n > 3 ? 0.75 : 1), da = abs(((a - ai + PI) % TAU + TAU) % TAU - PI) * k * 0.88, dy = y - k * 0.45; d = max(d, sst(0.0045, 0.0028, hypot(da, dy))); }
  return d;
}
function displace(p, n, level, part, u, v) {
  if (level === 'mid') return part.role === 'chalk' ? 0.006 * fbm3(p[0] * 8, p[1] * 8, p[2] * 8, 2) : 0;
  switch (part.role) {
    case 'chalk': { // chalk blocks with flint nodules set in, the top worn smooth
      const W = worley3(p[0] * 9, p[1] * 9, p[2] * 9, {}, 3), flint = sst(0.24, 0.16, W.f1) * (W.id > 0.62 ? 1 : 0) * (1 - sst(DRUM_H - 0.06, DRUM_H - 0.03, p[1]));
      return 0.004 * flint + 0.0025 * fbm3(p[0] * 40, p[1] * 40, p[2] * 40, 3) - 0.004 * sst(0.06, 0.0, W.f2 - W.f1) * (1 - flint) + (p[1] > DRUM_H - 0.01 ? 0.001 * noise3(p[0] * 60, 0, p[2] * 60) : 0); }
    case 'brass': case 'pan': case 'weight': return 0.0003 * noise3(p[0] * 400, p[1] * 400, p[2] * 400) - 0.0005 * sst(0.6, 0.85, noise3(p[0] * 90, p[1] * 90, p[2] * 90)) - (part.role === 'weight' ? 0.0012 * pipsAt(p, part) : 0);
    case 'brassStar': { if (abs(n[2]) < 0.6) return 0; return 0.0012 * STAR(p[0], p[1] - (FULCRUM[1] + 0.012), 0.04) - 0.0006 * sst(0.046, 0.048, hypot(p[0], p[1] - FULCRUM[1] - 0.012)); }
    case 'straw': { const A = part.at(u, v); return 0.0016 * sin(A.th * 120 + noise3(A.y * 4, A.th, 1) * 3) * (1 - abs(cos(A.th * 0.5)) * 0) + 0.0008 * noise3(p[0] * 200, p[1] * 200, p[2] * 30); }
    case 'ear': return 0.0018 * abs(sin(p[2] * 260)) - 0.0009;
    case 'plait': return 0.0012 * sin((p[0] + p[1]) * 400);
    case 'poppy': return 0.001 * sin(atan2(p[2] - 0.0, p[0] + ARM) * 12);
  }
  return 0;
}

// ---------------------------------------------------------------- colour (linear, set outright)
const BRASS = lin('#ae9446'), BRASSL = lin('#e0c878'), BRASSD = lin('#5a4a24'), PATINA = lin('#55684a'), CHALK = lin('#c8c2b8'), FLINT = lin('#2a2a32'), FLINTL = lin('#6a6a78'),
  STRAW = lin('#c9a85c'), STRAWD = lin('#7a6030'), EAR = lin('#d6b268'), POPPY = lin('#b0202a'), GOLD = lin('#d8a64c');
const _c = [0, 0, 0];
function paint(s, T) {
  const { p, n, part } = s;
  switch (part.role) {
    case 'chalk': { triplanar(T.chalk, p, n, 0.6, 4, _c); let l = clamp(lum(_c) / lum(T.chalk.mean), 0.5, 1.6);
      const W = worley3(p[0] * 9, p[1] * 9, p[2] * 9, {}, 3), flint = sst(0.24, 0.16, W.f1) * (W.id > 0.62 ? 1 : 0) * (1 - sst(DRUM_H - 0.06, DRUM_H - 0.03, p[1]));
      if (p[1] > DRUM_H - 0.035) l = 1.05 + 0.15 * fbm3(p[0] * 20, 0, p[2] * 20, 3); // the worn chalk top: no joints
      let c = CHALK.map(x => x * 0.42 * l * (1 - 0.35 * s.cav) * (0.85 + 0.15 * s.ao)); c = mix3(c, mix3(FLINT, FLINTL, sst(0.2, 0.05, W.f1) * 0.6 + 0.3 * s.conv).map(x => x * 0.6), flint);
      c = mix3(c, [0.04, 0.06, 0.035], sst(0.08, 0.0, p[1]) * 0.7); // grass stain at the foot
      return { col: c, metal: flint * 0.2 }; }
    case 'brass': case 'pan': case 'weight': case 'brassStar': {
      const g = sst(0.1, 0.7, fbm3(p[0] * 30, p[1] * 30, p[2] * 30, 3) + 0.5 * s.cav), worn = sst(0.2, 0.9, s.conv);
      let c = mix3(mix3(BRASS, BRASSD, 0.35), PATINA, g * 0.35); c = mix3(c, BRASSL, worn * 0.6).map(x => x * 0.55);
      let metal = 0.9 - 0.35 * g;
      if (part.role === 'weight') { const pp = pipsAt(p, part); c = mix3(c, BRASSD.map(x => x * 0.4), pp); }
      if (part.role === 'brassStar' && abs(n[2]) > 0.6) { const st = STAR(p[0], p[1] - (FULCRUM[1] + 0.012), 0.04); c = mix3(c, GOLD.map(x => x * 0.75), st); metal = max(metal, st); return { col: c, metal, glow: st * 0.35 }; }
      if (part.role === 'pan' && n[1] > 0.5 && p[1] > PAN_L[1] - 0.005) c = c.map(x => x * 0.8); // the pan's well-used inside
      return { col: c, metal }; }
    case 'straw': { const A = part.at(s.u, s.v), str = 0.5 + 0.5 * sin(A.th * 120 + noise3(A.y * 4, A.th, 1) * 3);
      return { col: mix3(STRAWD, STRAW, 0.45 + 0.55 * str).map(x => x * 0.55 * (1 - 0.5 * s.cav)) }; }
    case 'plait': return { col: mix3(STRAWD, STRAW, 0.5 + 0.5 * sin((p[0] + p[1]) * 400)).map(x => x * 0.5) };
    case 'ear': return { col: EAR.map(x => x * (0.5 + 0.15 * abs(sin(p[2] * 260)))) };
    case 'poppy': return { col: mix3(POPPY.map(x => x * 0.5), [0.01, 0.01, 0.01], sst(0.85, 0.95, n[1])) };
  }
  return { col: [0.05, 0.05, 0.05] };
}

export default {
  title: 'Brass scales, their weights and the last sheaf',
  scale: 0.16, atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 256, glow: 128 },
  budget: { near: 8200, far: 1300 },
  uvTol: { near: 0.003, far: 0.012 }, maxEdge: { near: 0.2, far: 0.5 },
  source: 2.4e6, voxel: 0.005, aoReach: 0.4,
  photos: { chalk: 'shared_stone_wall_rough' },
  groups: { beam: { pivot: FULCRUM, axis: [0, 0, 1] }, panL: { pivot: [PAN_L[0], FULCRUM[1] - 0.03, 0] }, panR: { pivot: [PAN_R[0], FULCRUM[1] - 0.03, 0] },
    w1: { pivot: WEIGHT_HOME.w1, loose: true }, w3: { pivot: WEIGHT_HOME.w3, loose: true }, w9: { pivot: WEIGHT_HOME.w9, loose: true } },
  parts, displace, paint,
};
