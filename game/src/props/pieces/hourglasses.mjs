// The seven-minute and the four-minute hourglass (the Glass Desert, chapter X: the Rite of the Glass,
// docs/lore/3-places.md): measure exactly nine minutes with a seven-minute and a four-minute glass (turn them; on the
// panel the sand runs in fast time). They stand at the dry oasis.
// A low table of palm wood on a step of fused glass (the Glass Desert's touch: glass of every colour, sand, brass
// astrolabes, palm wood), a brass astrolabe ring set into its top. On it two brass yokes, each holding an hourglass by
// pins at its waist so it can be turned over: the seven-minute glass (0.56 m) and the four-minute glass (0.4 m),
// each a frame of two palm-wood ends and three brass posts round two glass bulbs. (The sand is the rig's: it runs.)
// Moving parts: 'g7', 'g4' (each frame turns over about x at its waist) and 'g7glass', 'g4glass' (the bulbs, turned
// with them). Ground at y = 0; the glasses stand along x, the table's front toward +z.
import { lathePart, loopPart, boxPart, blobPart, profile, tube, triplanar, alongPhoto, noise3, fbm3, worley3, hashi, rng, clamp, sst, lerp, mix3, lin, lum, TAU } from '../bake/lib_props.mjs';
const { sin, cos, PI, abs, max, min, pow, hypot, atan2, floor, sqrt } = Math;

const parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const STEP = 0.12, TOP = 0.74; // the glass step's height; the table top
export const GLASSES = { g7: { x: -0.3, H: 0.56, R: 0.13 }, g4: { x: 0.32, H: 0.4, R: 0.095 } };
for (const [k, G] of Object.entries(GLASSES)) G.c = [G.x, TOP + 0.06 + G.H / 2 + 0.03, 0];

// ---------------------------------------------------------------- the step of fused glass, the table
parts.push(role(boxPart({ name: 'glass step', half: [0.95, STEP / 2 + 0.06, 0.55], round: 5, at: [0, STEP / 2 - 0.06, 0], warp: q => { q[1] += 0.02 * noise3(q[0] * 3, 0, q[2] * 3); }, texScale: 0.8 }), 'fused', { minTris: { near: 500, far: 80 } }));
parts.push(role(boxPart({ name: 'table top', half: [0.78, 0.035, 0.34], round: 7, at: [0, TOP - 0.035, 0], texScale: 1.1 }), 'palm', { along: 'x', minTris: { near: 300, far: 40 } }));
for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(role(tube({ name: `leg ${sx}${sz}`, points: [[sx * 0.66, STEP - 0.01, sz * 0.24], [sx * 0.65, (STEP + TOP) / 2, sz * 0.235], [sx * 0.64, TOP - 0.05, sz * 0.23]], radius: t => 0.04 - 0.008 * t, ends: [0.5, 0.5], seed: 3 }), 'palm', { along: 'y', minTris: { near: 80, far: 12 } }));
// the astrolabe set into the table's top, between the glasses
parts.push(role(loopPart({ name: 'astrolabe ring', R: 0.12, w: 0.012, h: 0.006, round: 4, at: [0.0, TOP + 0.002, 0.18], seed: 4 }), 'brass', { minTris: { near: 120, far: 20 } }));
parts.push(role(lathePart({ name: 'astrolabe plate', profile: profile([[0, TOP - 0.004], [0.11, TOP - 0.004], [0.11, TOP + 0.003], [0, TOP + 0.004]], 1), at: [0, 0, 0.18], seed: 5, texScale: 2 }), 'astro', { minTris: { near: 80, far: 12 } }));

// ---------------------------------------------------------------- each glass: a yoke (fixed), its frame (turns) and its bulbs (glass, turn)
for (const [key, G] of Object.entries(GLASSES)) {
  const { x, H, R, c } = G, yokeW = R + 0.06, g = key, gg = key + 'glass';
  // the yoke: a turned foot, two uprights to the pins at the waist
  parts.push(role(lathePart({ name: key + ' yoke foot', profile: profile([[0, TOP - 0.002], [yokeW + 0.04, TOP - 0.002], [yokeW + 0.04, TOP + 0.02], [yokeW - 0.02, TOP + 0.04], [0, TOP + 0.045]], 2), sz: 0.45, at: [x, 0, 0], seed: 10 }), 'brass', { minTris: { near: 120, far: 20 } }));
  for (const s of [-1, 1]) {
    parts.push(role(tube({ name: `${key} upright ${s}`, points: [[x + s * yokeW, TOP + 0.03, 0], [x + s * (yokeW + 0.01), (TOP + c[1]) / 2, 0], [x + s * yokeW, c[1] + 0.02, 0]], radius: t => 0.011, ends: [0.4, 'round'], seed: 11 + s }), 'brass', { minTris: { near: 50, far: 10 } }));
    parts.push(role(lathePart({ name: `${key} pin ${s}`, profile: profile([[0, R - 0.005], [0.008, R - 0.005], [0.008, yokeW - 0.01], [0.014, yokeW - 0.008], [0.014, yokeW + 0.012], [0, yokeW + 0.014]], 1), rot: [0, 0, -s * PI / 2], at: c, seed: 13 }), 'brass', { group: g, minTris: { near: 40, far: 8 } }));
  }
  // the frame: two palm-wood ends with brass rims, three brass posts
  for (const s of [-1, 1]) {
    const y = c[1] + s * (H / 2 - 0.018);
    parts.push(role(lathePart({ name: `${key} end ${s}`, profile: profile([[0, -0.018], [R + 0.035, -0.018], [R + 0.04, 0], [R + 0.035, 0.018], [0, 0.018]], 2), wobble: th => 0.06 * pow(abs(cos(th * 1.5)), 8), at: [x, y, 0], seed: 14 + s }), 'palm', { group: g, along: 'r', minTris: { near: 140, far: 20 } }));
    parts.push(role(loopPart({ name: `${key} rim ${s}`, R: R + 0.03, w: 0.006, h: 0.012, round: 4, at: [x, y - s * 0.02, 0], seed: 16 }), 'brass', { group: g, minTris: { near: 80, far: 12 } }));
  }
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + PI / 2, r = R + 0.022, px = x + cos(a) * r, pz = -sin(a) * r;
    parts.push(role(lathePart({ name: `${key} post ${k + 1}`, profile: profile([[0, -H / 2 + 0.03], [0.008, -H / 2 + 0.03], [0.008, -H / 2 + 0.06], [0.011, -H / 2 + 0.07], [0.006, -0.05], [0.01, -0.03], [0.012, 0], [0.01, 0.03], [0.006, 0.05], [0.011, H / 2 - 0.07], [0.008, H / 2 - 0.06], [0.008, H / 2 - 0.03], [0, H / 2 - 0.03]], 2), at: [px, c[1], pz], seed: 17 + k }), 'brass', { group: g, minTris: { near: 70, far: 10 } })); }
  // the bulbs: one turned glass, two round chambers meeting at a narrow neck
  const B = []; { const n = 40; for (let i = 0; i <= n; i++) { const t = i / n, y = -H / 2 + 0.036 + t * (H - 0.072), u = abs(t - 0.5) * 2, r = R * (0.08 + 0.92 * pow(sin(min(1, u * 1.08) * PI / 2), 0.7) * (1 - 0.35 * pow(u, 6))); B.push([r, y]); } }
  parts.push(role(lathePart({ name: `${key} bulbs`, profile: profile([[0, -H / 2 + 0.035], ...B, [0, H / 2 - 0.035]], 1), at: c, seed: 20, texScale: 1.2 }), 'glass', { group: gg, minTris: { near: 300, far: 40 } }));
}

// ---------------------------------------------------------------- fine shape and colour
const PALM = lin('#6a4a30'), PALMD = lin('#2e1e14'), BRASS = lin('#b0974c'), BRASSD = lin('#4e4020'), GLASSC = lin('#d8e8f0'), FUSED = [lin('#3a8a7a'), lin('#c0603a'), lin('#4a5ab0'), lin('#c0a040'), lin('#8a3a8a')];
function astro(x, z) { const r = hypot(x, z - 0.18), a = atan2(z - 0.18, x); let d = sst(0.004, 0.002, abs(r - 0.075)) + sst(0.004, 0.002, abs(r - 0.04)); for (let k = 0; k < 10; k++) { const da = abs(((a - k * TAU / 10 + PI) % TAU + TAU) % TAU - PI) * r; if (r > 0.04 && r < 0.1) d = max(d, sst(0.003, 0.0015, da)); } return min(1, d); }
function displace(p, n, level, part, u, v) {
  if (level === 'mid') return 0;
  switch (part.role) {
    case 'palm': { const a = part.along === 'x' ? p[0] : part.along === 'y' ? p[1] : hypot(p[0] - (part.name.startsWith('g7') ? GLASSES.g7.x : GLASSES.g4.x), p[2]);
      const b = part.along === 'x' ? p[2] * 0.3 + p[1] : part.along === 'y' ? atan2(p[2], p[0]) * 0.05 : atan2(p[2], p[0] - 0.0) * 0.02;
      return 0.0012 * sin(b * 700 + 2 * noise3(a * 5, b * 20, 1)) + 0.0008 * noise3(a * 30, b * 200, 2); } // palm wood's long fibres
    case 'brass': case 'astro': return 0.0003 * noise3(p[0] * 400, p[1] * 400, p[2] * 400) - (part.role === 'astro' && n[1] > 0.7 ? 0.0008 * astro(p[0], p[2]) : 0);
    case 'fused': return 0.004 * fbm3(p[0] * 8, p[1] * 8, p[2] * 8, 3) + 0.0015 * sst(0.1, 0.0, worley3(p[0] * 9, p[1] * 9, p[2] * 9, {}, 2).f2 - worley3(p[0] * 9, p[1] * 9, p[2] * 9, {}, 2).f1);
    case 'glass': return 0.0002 * noise3(p[0] * 300, p[1] * 300, p[2] * 300);
  }
  return 0;
}
const _c = [0, 0, 0], W = {};
function paint(s, T) {
  const { p, n, part } = s;
  switch (part.role) {
    case 'palm': { triplanar(T.wood, p, n, 0.25, 4, _c); const l = clamp(lum(_c) / lum(T.wood.mean), 0.5, 1.6);
      return { col: mix3(PALMD, PALM, 0.4 + 0.4 * l + 0.2 * s.conv).map(x => x * 0.5 * (1 - 0.4 * s.cav)), metal: 0.05 }; }
    case 'brass': case 'astro': { const g = sst(0.0, 0.6, fbm3(p[0] * 30, p[1] * 30, p[2] * 30, 3) + 0.5 * s.cav); let c = mix3(BRASS, BRASSD, g * 0.6).map(x => x * 0.6 * (1 + 0.5 * s.conv));
      if (part.role === 'astro' && n[1] > 0.7) c = mix3(c, BRASSD.map(x => x * 0.4), astro(p[0], p[2]));
      return { col: c, metal: 0.88 * (1 - 0.4 * g) }; }
    case 'fused': { worley3(p[0] * 9, p[1] * 9, p[2] * 9, W, 2); const base = FUSED[floor(W.id * 5)], edge = sst(0.12, 0.0, W.f2 - W.f1);
      triplanar(T.grain, p, n, 0.6, 4, _c); const l = clamp(lum(_c) / lum(T.grain.mean), 0.5, 1.6); // (the snow photo's grain only)
      const c = mix3(base.map(x => x * 0.11 * l), lin('#c8b080').map(x => x * 0.12), edge * 0.7); return { col: c, metal: 0.4, glow: 0.08 * (1 - edge) }; }
    case 'glass': return { col: GLASSC.map(x => x * 0.05), glow: 0.03 };
  }
  return { col: [0.05, 0.05, 0.05] };
}

export default {
  title: 'Seven-minute and four-minute hourglasses',
  scale: 0.18, atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 256, glow: 128 },
  budget: { near: 7600, far: 1200 },
  uvTol: { near: 0.004, far: 0.014 }, maxEdge: { near: 0.25, far: 0.6 },
  source: 2.0e6, voxel: 0.006, aoReach: 0.5,
  photos: { wood: 'eldergrove_dead_bark', grain: 'shared_snow' },
  groups: { g7: { pivot: GLASSES.g7.c }, g4: { pivot: GLASSES.g4.c }, g7glass: { pivot: GLASSES.g7.c, glass: true }, g4glass: { pivot: GLASSES.g4.c, glass: true } },
  parts, displace, paint,
};
