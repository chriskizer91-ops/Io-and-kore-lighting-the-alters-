// A rush-light pole (Bogmire Fen, chapter III: the Rite of the Rush-Lights, docs/lore/3-places.md). Seven of them
// stand in a ring round the fen's great altar; lighting one also flips its two neighbours, and the rite is done when
// every flame stands. One pole, baked once, set seven times by the rig.
// A crooked post of bog oak (black wood, its grain twisting), driven into a mound of peat and moss, bound with a band
// of woven reed and two copper bands gone green, a copper roundel with the ten-pointed star nailed on (the fen altar's
// touch: the star in copper gone green). At the top an iron bracket holds a hinged rushlight nip: a pincer that
// grips a peeled rush dipped in tallow, with a counterweight knob. Lit, the nip stands up and the flame stands; dark,
// it tips over and hangs (the moving part: group 'head', turning on its hinge pin about z).
// Ground at y = 0; the bracket points to +x (the rig turns +x away from the ring's middle).
import { lathePart, loopPart, boxPart, blobPart, profile, tube, alongPhoto, barkRelief, triplanar, noise3, fbm3, hashi, clamp, sst, lerp, mix3, lin, lum, TAU } from '../bake/lib_props.mjs';
const { sin, cos, PI, abs, max, min, pow, hypot, atan2, floor } = Math;

const parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
export const HINGE = [0.205, 1.8, 0], TIP = [0.209, 2.162, 0.004];
const postC = y => [0.012 * sin(y * 1.7 + 0.4) + 0.006 * y, 0, 0.01 * sin(y * 2.3 + 1.1)]; // the post's crook
const postR = y => 0.064 + 0.01 * (1 - sst(-0.3, 0.8, y)) + 0.004 * sin(y * 9);

// ---------------------------------------------------------------- the post and what is bound to it
{ const pts = []; for (let k = 0; k <= 8; k++) { const y = lerp(-0.4, 1.86, k / 8), c = postC(y); pts.push([c[0], y, c[2]]); }
  parts.push(role(tube({ name: 'post', points: pts, radius: t => postR(lerp(-0.4, 1.86, t)), ends: ['round', 0.45], seed: 3, weight: p => (p[1] < -0.1 ? 0.3 : 1) }), 'post', { minTris: { near: 360, far: 60 } })); }
const at = y => { const c = postC(y); return [c[0], y, c[2]]; };
parts.push(role(loopPart({ name: 'collar', R: postR(1.8) + 0.004, w: 0.006, h: 0.02, round: 6, at: at(1.8), seed: 4 }), 'iron'));
parts.push(role(boxPart({ name: 'bracket', half: [0.075, 0.011, 0.0085], round: 6, at: [0.13 + postC(1.8)[0] * 0.3, 1.8, 0] }), 'iron'));
for (const z of [-0.0165, 0.0165]) parts.push(role(boxPart({ name: 'fork ' + (z > 0 ? 'back' : 'front'), half: [0.022, 0.02, 0.0042], round: 5, at: [HINGE[0], HINGE[1], z] }), 'iron', { minTris: { near: 40, far: 12 } }));
parts.push(role(loopPart({ name: 'copper band, high', R: postR(1.56) + 0.003, w: 0.004, h: 0.014, round: 6, at: at(1.56), seed: 5 }), 'copper'));
parts.push(role(loopPart({ name: 'copper band, low', R: postR(0.24) + 0.003, w: 0.004, h: 0.016, round: 6, at: at(0.24), seed: 6 }), 'copper'));
// woven reed band: over-under strands as a bumped ring
parts.push(role(loopPart({ name: 'reed band', R: postR(1.0) + 0.008, w: 0.01, h: 0.11, round: 7, at: at(1.0), seed: 7, texScale: 1.4,
  bump: (phi, a) => { if (abs(sin(a)) > 0.92) return 0; const y = sin(a) * 0.11, u = phi * 9 / PI, v = y / 0.022; const ch = (floor(u) + floor(v)) & 1; const fu = u - floor(u), fv = v - floor(v);
    return 0.0035 * (ch ? sin(fu * PI) : sin(fv * PI)) - 0.002; } }), 'reed'));
// the copper roundel with the star, on the side facing the ring's middle (-x)
parts.push(role(lathePart({ name: 'roundel', profile: profile([[0, 0], [0.046, 0], [0.047, 0.003], [0.044, 0.005], [0, 0.0055]], 2), rot: [0, 0, PI / 2], at: [postC(1.32)[0] - postR(1.32) + 0.006, 1.32, postC(1.32)[2]], seed: 8, texScale: 2 }), 'roundel', { minTris: { near: 60, far: 10 } }));
for (const k of [0, 1]) parts.push(role(blobPart({ name: 'nail ' + k, radius: d => 0.006 * (d[0] < 0 ? 1 : 0.4) / Math.sqrt(d[0] * d[0] * 0.35 + d[1] * d[1] + d[2] * d[2]), at: [postC(1.32)[0] - postR(1.32) - 0.002, 1.32 + (k ? 0.038 : -0.038), 0], seed: 9 + k }), 'iron', { minTris: { near: 16, far: 0 }, far: false }));
// the mound of peat and moss it is driven into
parts.push(role(blobPart({ name: 'mound', radius: d => { const a = 0.4 * (1 + 0.15 * noise3(d[0] * 2, d[2] * 2, 1)), b = d[1] > 0 ? 0.13 : 0.25, c = 0.34 * (1 + 0.12 * noise3(d[0] * 2 + 4, d[2] * 2, 2));
  return 1 / Math.sqrt((d[0] / a) ** 2 + (d[1] / b) ** 2 + (d[2] / c) ** 2); }, at: [0, -0.02, 0], seed: 10 }), 'mound', { minTris: { near: 240, far: 40 } }));

// ---------------------------------------------------------------- the head (turns on the hinge pin): the nip, the rush, the counterweight
const H = HINGE, head = (p, extra = {}) => Object.assign(p, { group: 'head' }, extra);
parts.push(head(role(lathePart({ name: 'hinge pin', profile: profile([[0, -0.02], [0.006, -0.02], [0.006, -0.016], [0.0105, -0.0125], [0.0105, 0.0125], [0.006, 0.016], [0.006, 0.02], [0, 0.02]], 2), rot: [PI / 2, 0, 0], at: H, seed: 11 }), 'iron')));
parts.push(head(role(tube({ name: 'stem', points: [[H[0], H[1] + 0.006, 0], [H[0] + 0.001, H[1] + 0.05, 0], [H[0] + 0.002, H[1] + 0.085, 0]], radius: t => 0.0062 - 0.001 * t, seed: 12 }), 'iron')));
for (const s of [-1, 1]) parts.push(head(role(tube({ name: 'jaw ' + (s > 0 ? 'back' : 'front'), points: [[H[0] + 0.002, H[1] + 0.08, 0], [H[0] + 0.003, H[1] + 0.105, s * 0.016], [H[0] + 0.004, H[1] + 0.145, s * 0.011], [H[0] + 0.004, H[1] + 0.168, s * 0.0058]],
  radius: t => 0.0042 - 0.0012 * t, section: a => 1 / Math.sqrt(cos(a) ** 2 + (sin(a) * 1.8) ** 2), seed: 13 + s }), 'iron')));
parts.push(head(role(tube({ name: 'counterweight arm', points: [[H[0] - 0.006, H[1] - 0.004, 0], [H[0] - 0.03, H[1] - 0.03, 0], [H[0] - 0.042, H[1] - 0.058, 0]], radius: t => 0.0055, seed: 15 }), 'iron')));
parts.push(head(role(blobPart({ name: 'counterweight', radius: d => 0.021 * (1 + 0.05 * noise3(d[0] * 3, d[1] * 3, d[2] * 3)) * (d[1] > 0.6 ? 0.85 : 1), at: [H[0] - 0.045, H[1] - 0.075, 0], seed: 16 }), 'iron')));
parts.push(head(role(tube({ name: 'rush', points: [[H[0] + 0.004, H[1] + 0.06, 0.0], [H[0] + 0.005, H[1] + 0.2, 0.002], [TIP[0], TIP[1], TIP[2]]], radius: t => 0.0052 * (1 - 0.15 * t), ends: ['round', 0.7], seed: 17, texScale: 1.5 }), 'rush')));

// ---------------------------------------------------------------- fine shape
const STAR = (x, y) => { const r = hypot(x, y), a = atan2(y, x), k = ((a / TAU * 10) % 1 + 1) % 1, tip = abs(k - 0.5) * 2, R = 0.032 * lerp(0.42, 1, pow(tip, 1.2)); return sst(R + 0.001, R - 0.001, r); };
function displace(p, n, level, part, u, v) {
  if (level === 'mid') return part.role === 'mound' ? 0.03 * fbm3(p[0] * 6, p[1] * 6, p[2] * 6, 2) : 0;
  switch (part.role) {
    case 'post': { const A = part.at(u, v); if (A.cap > 0.5) return 0.002 * noise3(p[0] * 80, p[1] * 80, p[2] * 80);
      const tw = A.a * A.r + A.s * 0.06; // the grain twists up the post
      return 0.0045 * barkRelief(tw, A.s, 0.009, 2) - 0.004 * pow(1 - abs(noise3(tw * 6, A.s * 0.6, 3) * 2), 18) + 0.0012 * fbm3(p[0] * 120, p[1] * 40, p[2] * 120, 2); }
    case 'iron': return -0.0012 * sst(0.55, 0.85, noise3(p[0] * 160, p[1] * 160, p[2] * 160)) + 0.0004 * noise3(p[0] * 400, p[1] * 400, p[2] * 400);
    case 'copper': return 0.0005 * noise3(p[0] * 300, p[1] * 300, p[2] * 300) - 0.0006 * sst(0.4, 0.8, noise3(p[0] * 90, p[1] * 120, p[2] * 90));
    case 'reed': return 0.0007 * noise3(p[0] * 50, p[1] * 600, p[2] * 50);
    case 'roundel': { if (n[0] > -0.6) return 0; const y = p[1] - 1.32, z = p[2]; return 0.0012 * STAR(z, y) - 0.0006 * sst(0.039, 0.041, hypot(y, z)) * (1 - sst(0.041, 0.043, hypot(y, z))) + 0.0003 * noise3(y * 200, z * 200, 3); }
    case 'mound': return 0.012 * fbm3(p[0] * 14, p[1] * 14, p[2] * 14, 3) + 0.004 * pow(abs(noise3(p[0] * 50, p[1] * 50, p[2] * 50)), 0.5);
    case 'rush': { const A = part.at(u, v); return 0.0004 * sin(A.a * 14) + 0.0004 * noise3(p[0] * 300, p[1] * 300, p[2] * 300) - (A.t > 0.9 ? 0.0015 * sst(0.9, 1, A.t) : 0); }
  }
  return 0;
}

// ---------------------------------------------------------------- colour (linear, set outright)
const BOG = lin('#1d171a'), BOGL = lin('#3a3036'), IRON = lin('#2c282b'), RUST = lin('#5c3424'), COPPER = lin('#8c5a3c'), VERD = lin('#3a7464'), VERDL = lin('#5c9c86'),
  REED = lin('#7a6638'), REEDD = lin('#352b1a'), TALLOW = lin('#a3946a'), CHAR = lin('#161010'), EMBER = lin('#ff8a3a'), PEAT = lin('#20170f'), MOSSC = [0.03, 0.068, 0.034], MOSSL = [0.05, 0.09, 0.045];
const _c = [0, 0, 0], _m = [0, 0, 0];
function paint(s, T) {
  const { p, n, part } = s;
  switch (part.role) {
    case 'post': { const A = part.at(s.u, s.v);
      alongPhoto(T.oak, s.u, A.s + A.a * 0.02, part.uLen, 0.32, _c); const l = clamp(lum(_c) / lum(T.oak.mean), 0.3, 2);
      let c = mix3(BOG, BOGL, sst(0.9, 1.6, l) * 0.7 + 0.5 * s.conv).map(x => x * (0.7 + 0.35 * l) * (1 - 0.5 * s.cav));
      const mo = (1 - sst(0.04, 0.3, p[1])) * sst(-0.2, 0.3, fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 2) + 0.15);
      triplanar(T.moss, p, [0, 1, 0], 0.4, 4, _m); const ml = clamp(lum(_m) / lum(T.moss.mean), 0.4, 1.7);
      c = mix3(c, mix3(MOSSC, MOSSL, sst(0.9, 1.4, ml)).map(x => x * ml), clamp(mo));
      return { col: c, metal: 0.06 }; }
    case 'iron': { const ru = sst(0.1, 0.6, fbm3(p[0] * 60, p[1] * 60, p[2] * 60, 3) + 0.25 * s.cav);
      return { col: mix3(IRON, RUST, ru * 0.8).map(x => x * (1 + 0.6 * s.conv)), metal: 0.75 * (1 - ru) }; }
    case 'copper': case 'roundel': { const g = sst(-0.45, 0.15, fbm3(p[0] * 50, p[1] * 50, p[2] * 50, 3) + 0.4 * s.cav - 0.5 * s.conv); // copper gone green
      let c = mix3(COPPER, mix3(VERD, VERDL, sst(0.2, 0.7, noise3(p[0] * 140, p[1] * 140, p[2] * 140))), g);
      if (part.role === 'roundel') { const y = p[1] - 1.32, z = p[2], st = n[0] < -0.6 ? STAR(z, y) : 0; c = mix3(c, mix3(COPPER, VERD, 0.35), st * 0.75); return { col: c, metal: 0.85 * (1 - g) + st * 0.3 }; }
      return { col: c, metal: 0.85 * (1 - g) }; }
    case 'reed': { const a = atan2(-(p[2]), p[0]), y = p[1] - 1.0, u = a * 9 / PI, v = y / 0.022, ch = (floor(u) + floor(v)) & 1, fu = u - floor(u), fv = v - floor(v);
      const edge = ch ? sst(0, 0.12, fu) * sst(1, 0.88, fu) : sst(0, 0.12, fv) * sst(1, 0.88, fv);
      const c = mix3(REEDD, REED, edge * (0.75 + 0.25 * noise3(p[0] * 30, p[1] * 300, p[2] * 30))).map(x => x * (0.85 + 0.3 * noise3(u * 3, v * 3, 1)));
      return { col: c }; }
    case 'mound': { triplanar(T.peat, p, n, 0.5, 4, _c); const l = clamp(lum(_c) / lum(T.peat.mean), 0.4, 1.8);
      let c = PEAT.map(x => x * l); const mo = sst(-0.25, 0.25, fbm3(p[0] * 5, p[1] * 5, p[2] * 5, 3) + 0.2) * sst(-0.2, 0.5, n[1]);
      triplanar(T.moss, p, n, 0.4, 4, _m); const ml = clamp(lum(_m) / lum(T.moss.mean), 0.4, 1.7);
      c = mix3(c, mix3(MOSSC, MOSSL, sst(0.9, 1.4, ml)).map(x => x * ml * 0.75), mo);
      return { col: c.map(x => x * (1 - 0.4 * s.cav)) }; }
    case 'rush': { const A = part.at(s.u, s.v), burnt = sst(0.86, 0.97, A.t), tipGlow = sst(0.94, 1, A.t);
      let c = TALLOW.map(x => x * (0.8 + 0.25 * noise3(p[0] * 200, p[1] * 40, p[2] * 200)));
      c = mix3(c, CHAR, burnt); c = mix3(c, EMBER.map(x => x * 0.25), tipGlow);
      return { col: c, glow: tipGlow }; }
  }
  return { col: [0.05, 0.05, 0.05] };
}

export default {
  title: 'Rush-light pole',
  scale: 0.22, atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 256, glow: 128 },
  budget: { near: 1700, far: 360 },
  uvTol: { near: 0.004, far: 0.015 }, maxEdge: { near: 0.25, far: 0.6 },
  source: 1.6e6, voxel: 0.006, aoReach: 0.5,
  photos: { oak: 'thorn_bark_black', moss: 'thorn_moss_ground', peat: 'bogmire_bank_grass' },
  groups: { head: { pivot: HINGE, axis: [0, 0, 1] } },
  parts, displace, paint,
};
