// The statues of the First Coven (docs/assets.md 5; docs/lore: the hall of hats and veils on the Heartisle, and the
// ruins of every place). Larger than life, worn by centuries of rain, moss on every upward face. Never a face: the
// hooded one's face is a hollow of shadow under its hood; the veiled one's veil falls to its breast. The hands are
// hidden in wide sleeves meeting at the waist. They stand on a plinth carved with the ten-pointed star in a
// ten-sided frame (the First Coven's mark).
// makeStatue('hooded' | 'veiled') gives the piece. Ground at y = 0; the statue faces +z.
import { lathePart, loopPart, boxPart, blobPart, profile, tube, triplanar, noise3, fbm3, worley3, hashi, clamp, sst, lerp, mix3, lin, lum, TAU } from '../bake/lib_props.mjs';
const { sin, cos, PI, abs, max, min, pow, hypot, atan2, floor, sqrt } = Math;

export function makeStatue(kind) {
  const parts = [], role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
  const veiled = kind === 'veiled', PT = 0.42; // the plinth's top
  // ---------------------------------------------------------------- plinth
  parts.push(role(boxPart({ name: 'plinth', half: [0.5, 0.26, 0.46], round: 7, at: [0, PT - 0.26, 0], texScale: 0.8 }), 'plinth', { minTris: { near: 500, far: 80 } }));
  parts.push(role(boxPart({ name: 'plinth cap', half: [0.47, 0.035, 0.43], round: 6, at: [0, PT + 0.01, 0], texScale: 0.8 }), 'plinth', { minTris: { near: 160, far: 30 } }));
  // ---------------------------------------------------------------- the robe: a long gown with deep folds, the hem spread on the plinth
  const robeFold = (th, s) => { const k = (1 - sst(0.55, 0.9, s)); // folds hang from the waist and fade toward the chest
    return k * (0.09 * pow(abs(sin(th * 3.5 + 0.4 + 0.3 * sin(s * 3))), 1.6) - 0.05 + 0.03 * sin(th * 9 + s * 4)) + 0.02 * noise3(cos(th) * 2, sin(th) * 2, s * 4); };
  const ROBE = profile([[0, PT + 0.012], [0.44, PT + 0.012], [0.45, PT + 0.05], [0.38, PT + 0.35], [0.31, PT + 0.75], [0.26, 1.2], [0.27, 1.42], [0.3, 1.55], [0.24, 1.66], [0.12, 1.72], [0, 1.74]], 3);
  parts.push(role(lathePart({ name: 'robe', profile: ROBE, sz: 0.78, wobble: robeFold, seed: 3 }), 'robe', { minTris: { near: 1400, far: 240 } }));
  // a girdle of plaited cord at the waist, its ends hanging in front
  parts.push(role(loopPart({ name: 'girdle', R: 0.268, w: 0.016, h: 0.018, round: 3, at: [0, 1.17, 0], rot: [0, 0, 0], bump: (phi, a) => 0.004 * sin(phi * 40 + a * 2), seed: 5 }), 'cord', { minTris: { near: 120, far: 20 } }));
  for (const s of [-1, 1]) parts.push(role(tube({ name: 'girdle end ' + s, points: [[s * 0.05, 1.15, 0.22], [s * 0.07, 0.95, 0.25], [s * 0.065, 0.72, 0.27]], radius: t => 0.016 * (1 + 0.5 * sst(0.85, 1, t)), ends: ['round', 'round'], seed: 6 + s, texScale: 1.2 }), 'cord', { minTris: { near: 60, far: 0 }, far: false }));
  // ---------------------------------------------------------------- sleeves: wide, meeting at the front; the hands inside them
  for (const s of [-1, 1]) parts.push(role(tube({ name: 'sleeve ' + (s < 0 ? 'left' : 'right'), points: [[s * 0.27, 1.56, -0.02], [s * 0.31, 1.38, 0.05], [s * 0.2, 1.24, 0.19], [s * 0.04, 1.2, 0.25]],
    radius: t => 0.07 + 0.06 * pow(t, 1.5) + 0.03 * sst(0.85, 1, t), section: (a, t) => 1 + 0.12 * sin(a * 3 + t * 5) * t, ends: ['round', 0.25], seed: 8 + s, texScale: 1.1 }), 'robe', { minTris: { near: 380, far: 60 } }));
  // ---------------------------------------------------------------- the mantle over the shoulders (a thin closed shell)
  const MANT = profile([[0, 1.8], [0.13, 1.78], [0.3, 1.62], [0.36, 1.46], [0.37, 1.36, 'sharp'], [0.35, 1.36, 'sharp'], [0.33, 1.46], [0.27, 1.6], [0.11, 1.75], [0, 1.77]], 2);
  if (!veiled) parts.push(role(lathePart({ name: 'mantle', profile: MANT, sz: 0.8, wobble: (th, s) => 0.05 * sin(th * 6 + 1.1) * sst(0.2, 0.5, s) * (1 - sst(0.6, 0.8, s)) + 0.015 * noise3(cos(th) * 3, sin(th) * 3, 2), seed: 11 }), 'robe', { minTris: { near: 700, far: 100 } }));
  // ---------------------------------------------------------------- the head: a deep hood (its face a hollow), or a veil to the breast
  const HC = [0, 1.9, 0.02], tilt = veiled ? 0.08 : 0.2; // the head bowed a little
  const fwd = [0, -sin(tilt), cos(tilt)];
  if (!veiled) {
    const hoodR = d => { // a rounded hood with a soft peak at the back, its front a deep opening
      const [x, y, z] = d, rx = 0.17, ry = y > 0 ? 0.2 : 0.23, rz = z < 0 ? 0.22 : 0.16;
      let r = 1 / sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2);
      const f = x * fwd[0] + y * fwd[1] + z * fwd[2], open = sst(0.55, 0.82, f + 0.06 * (y < 0 ? y : 0)); // the opening: deep in the middle, a lip round it
      r -= 0.12 * open * open - 0.012 * sst(0.45, 0.6, f) * (1 - sst(0.62, 0.75, f));
      return r + 0.012 * sin(atan2(x, -z) * 5 + y * 3) * sst(0.2, -0.4, f);
    };
    parts.push(role(blobPart({ name: 'hood', radius: hoodR, at: HC, seed: 13, texScale: 1.6 }), 'hood', { minTris: { near: 900, far: 140 } }));
  } else {
    // the head under the veil, then the veil: a shell from the crown to the breast, its folds deepening as it falls
    parts.push(role(blobPart({ name: 'head', radius: d => 1 / sqrt((d[0] / 0.125) ** 2 + (d[1] / 0.15) ** 2 + (d[2] / 0.13) ** 2), at: [0, 1.88, 0.03], seed: 13 }), 'veil', { minTris: { near: 200, far: 30 } }));
    const VEIL = profile([[0, 2.07], [0.1, 2.05], [0.16, 1.96], [0.165, 1.85], [0.2, 1.74], [0.33, 1.6], [0.38, 1.4, 'sharp'], [0.36, 1.4, 'sharp'], [0.31, 1.6], [0.18, 1.73], [0.145, 1.85], [0.14, 1.96], [0.08, 2.03], [0, 2.04]], 2);
    parts.push(role(lathePart({ name: 'veil', profile: VEIL, sz: 0.92, at: [0, 0, 0.02], wobble: (th, s) => (0.13 * pow(abs(sin(th * 4.5 + 0.7 + 0.4 * sin(th * 2))), 1.4) - 0.05) * sst(0.12, 0.42, s) * (1 - sst(0.55, 0.88, s)) * (s < 0.5 ? 1 : 0.6) + 0.012 * noise3(cos(th) * 3, sin(th) * 3, s * 3), seed: 14, texScale: 1.3 }), 'veil', { minTris: { near: 900, far: 140 } }));
    parts.push(role(loopPart({ name: 'circlet', R: 0.158, w: 0.008, h: 0.014, round: 4, at: [0, 1.97, 0.03], rot: [-0.1, 0, 0], sz: 1, seed: 15 }), 'circlet', { minTris: { near: 120, far: 20 } }));
    parts.push(role(lathePart({ name: 'circlet moon', profile: profile([[0, -0.006], [0.04, -0.006], [0.042, 0], [0.04, 0.006], [0, 0.006]], 1), rot: [PI / 2, 0, 0], at: [0, 2.0, 0.19], seed: 16 }), 'moon', { minTris: { near: 60, far: 10 } }));
  }
  // ---------------------------------------------------------------- weathering
  const STAR = (x, y, R0) => { const r = hypot(x, y), a = atan2(y, x), q = ((a / TAU * 10) % 1 + 1) % 1, tip = abs(q - 0.5) * 2, R = R0 * lerp(0.42, 1, pow(tip, 1.2)); return sst(R + 0.003, R - 0.003, r); };
  const DEC = (x, y, R0) => { const a = atan2(y, x), k = ((a / TAU * 10) % 1 + 1) % 1, r = hypot(x, y) * cos((k - 0.5) * TAU / 10); return sst(0.008, 0.004, abs(r - R0)); };
  const markAt = p => (p[2] > 0.44 && abs(p[1] - (PT - 0.24)) < 0.2) ? max(STAR(p[0], p[1] - (PT - 0.24), 0.14), DEC(p[0], p[1] - (PT - 0.24), 0.17)) : 0;
  function displace(p, n, level, part, u, v) {
    const W = worley3(p[0] * 14, p[1] * 14, p[2] * 14, {}, 5);
    if (level === 'mid') return 0;
    let d = 0.004 * fbm3(p[0] * 25, p[1] * 25, p[2] * 25, 3) - 0.004 * sst(0.25, 0.0, W.f1) * (W.id > 0.7 ? 1 : 0) - 0.0025 * sst(0.05, 0.0, W.f2 - W.f1) * sst(0.3, 0.6, noise3(p[0] * 4, p[1] * 4, p[2] * 4));
    if (part.role === 'robe' || part.role === 'veil') d += 0.0016 * sin((p[1] * 60 + noise3(p[0] * 6, p[1] * 2, p[2] * 6) * 4)); // the carver's chisel lines down the cloth
    if (part.role === 'cord') d += 0.003 * sin((p[0] + p[2]) * 160 + p[1] * 100);
    if (part.role === 'plinth' && n[2] > 0.7) d -= 0.008 * markAt(p);
    if (part.role === 'hood') { const q = [p[0] - HC[0], p[1] - HC[1], p[2] - HC[2]], l = hypot(...q) || 1, f = (q[0] * fwd[0] + q[1] * fwd[1] + q[2] * fwd[2]) / l; d *= 1 - sst(0.6, 0.75, f); } // the hollow stays smooth and dark
    return d;
  }
  // ---------------------------------------------------------------- colour (linear, set outright): grey stone with a lilac cast, moss, lichen
  const STONE = lin('#6e6a74'), STONED = lin('#3e3a44'), MOSSC = [0.03, 0.068, 0.034], MOSSL = [0.06, 0.1, 0.05], LICH = lin('#9aa088'), VOID = [0.004, 0.003, 0.006];
  const _c = [0, 0, 0], _m = [0, 0, 0];
  function paint(s, T) {
    const { p, n, part } = s;
    triplanar(T.stone, p, n, 0.9, 4, _c); const l = clamp(lum(_c) / lum(T.stone.mean), 0.4, 1.8);
    let c = mix3(STONED, STONE, 0.35 + 0.4 * l + 0.25 * s.conv).map(x => x * 0.32 * (1 - 0.55 * s.cav) * (1 - 0.45 * s.crev));
    // rain streaks down the faces, darker under the folds
    c = c.map(x => x * (1 - 0.25 * sst(0.3, 0.8, noise3(p[0] * 30, p[1] * 2, p[2] * 30)) * (1 - abs(n[1]))));
    if (part.role === 'plinth' && n[2] > 0.7) c = c.map(x => x * (1 - 0.5 * markAt(p)));
    if (part.role === 'moon' || part.role === 'circlet') c = c.map(x => x * 1.15);
    // lichen in pale rosettes; moss on what faces up and in the deep folds, thickest low down and on the shoulders
    const W = worley3(p[0] * 11, p[1] * 11, p[2] * 11, {}, 9), li = sst(0.35, 0.18, W.f1) * (W.id > 0.78 ? 1 : 0) * 0.8;
    c = mix3(c, LICH.map(x => x * 0.16), li * 0.7);
    const mn = fbm3(p[0] * 4, p[1] * 4, p[2] * 4, 3);
    let mo = sst(0.45, 0.9, n[1]) * sst(-0.25, 0.15, mn + 0.15) + s.crev * 0.6 * sst(-0.2, 0.3, mn) + (1 - sst(0.0, 0.25, p[1])) * 0.8;
    triplanar(T.moss, p, n, 0.5, 4, _m); const ml = clamp(lum(_m) / lum(T.moss.mean), 0.4, 1.7);
    c = mix3(c, mix3(MOSSC, MOSSL, sst(0.9, 1.4, ml)).map(x => x * ml), clamp(mo) * 0.85);
    // the hood's hollow: no face, only dark
    if (part.role === 'hood') { const q = [p[0] - HC[0], p[1] - HC[1], p[2] - HC[2]], ll = hypot(...q) || 1, f = (q[0] * fwd[0] + q[1] * fwd[1] + q[2] * fwd[2]) / ll; c = mix3(c, VOID, sst(0.55, 0.7, f)); }
    return { col: c };
  }
  return {
    title: veiled ? 'Statue of the First Coven (veiled)' : 'Statue of the First Coven (hooded)',
    scale: 0.3, atlas: 1024,
    maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 128, glow: 128 },
    budget: { near: 6200, far: 1100 },
    uvTol: { near: 0.008, far: 0.03 }, maxEdge: { near: 0.35, far: 0.9 },
    source: 1.8e6, voxel: 0.01, aoReach: 0.8,
    photos: { stone: 'wilds_boulder_stone', moss: 'thorn_moss_ground' },
    parts, displace, paint,
  };
}
