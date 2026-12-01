// The Heron Queen's nest (Mirrormere; the game's line: "sticks and reeds as big as a cart, with feathers like grey
// cloaks"): Stillwater's nest on the bank above her bay. A low, wide mound woven of sticks and reeds, a hollow in the
// top lined with grey down, branches as long as a man poking out of its rim every way, and her shed feathers, each as
// long as an arm, lying over it. The woven mass is one surface whose fine relief is the sticks themselves: three layers
// of sticks laid round the nest at wandering angles, each a little proud of the one under it, the gaps between them dark.
// Ground at y = 0, the nest round the y axis: 6.8 m across, its rim 1.15 m high, the hollow's floor 0.45 m up.
import { tube, lathePart, noise3, fbm3, worley3, hashi, clamp, sst, lerp, mix3, lin, lum, L, woodColour } from './common.mjs';
import { profile } from '../bake/lib_props.mjs';
const { sin, cos, abs, max, min, pow, PI, hypot, atan2, floor, sqrt } = Math;

export const NEST = { r: 3.4, rim: 1.15, floor: 0.45, hollow: 1.6 };
const parts = [];
const rimWob = (th) => 0.06 * sin(th * 3 + 1) + 0.05 * noise3(cos(th) * 1.4, sin(th) * 1.4, 4);
parts.push(Object.assign(lathePart({ name: 'woven mound', profile: profile([[0, -0.2], [2.6, -0.18], [3.35, -0.05], [3.4, 0.25], [3.15, 0.75], [2.7, 1.08], [2.2, 1.15], [1.75, 0.95], [1.3, 0.62], [0.6, 0.47], [0, NEST.floor]], 3),
  wobble: (th, s) => rimWob(th) * sst(0.2, 0.6, s) * sst(0.95, 0.7, s), seed: 1, weight: p => (p[1] < -0.05 ? 0.15 : 1), texScale: 1.35 }), { role: 'mass', minTris: { near: 2600, far: 300 } }));

// branches poking out of the mound: each starts inside the weave and leaves it at a slant, a few snapped short
const STICKS = [];
for (let k = 0; k < 26; k++) {
  const a = k / 26 * PI * 2 + 0.2 * sin(k * 3.7), out = hashi(k, 1), len = 0.9 + 1.4 * hashi(k, 2), lift = (hashi(k, 3) - 0.35) * 0.9, tw = (hashi(k, 4) - 0.5) * 1.2;
  const r0 = 2.2 + 0.9 * out, y0 = 0.35 + 0.65 * hashi(k, 5) * (1 - 0.6 * out), d = [cos(a + tw), lift, sin(a + tw)], l = hypot(...d);
  const P0 = [cos(a) * r0, y0, sin(a) * r0], P2 = [P0[0] + d[0] / l * len, P0[1] + d[1] / l * len, P0[2] + d[2] / l * len];
  const bend = 0.12 * (hashi(k, 6) - 0.5), P1 = [lerp(P0[0], P2[0], 0.5) + bend, lerp(P0[1], P2[1], 0.5) + 0.04, lerp(P0[2], P2[2], 0.5) - bend];
  const back = [P0[0] - d[0] / l * 0.5, P0[1] - d[1] / l * 0.5, P0[2] - d[2] / l * 0.5];   // its root hidden in the weave
  const rad = 0.03 + 0.032 * hashi(k, 7);
  STICKS.push(k);
  parts.push(Object.assign(tube({ name: 'branch ' + (k + 1), points: [back, P0, P1, P2], radius: t => rad * (1 - 0.45 * t), ends: [0.5, hashi(k, 8) > 0.5 ? 0.35 : 'round'], seed: 20 + k }),
    { role: 'stick', seed: 20 + k, minTris: { near: 50, far: 0 }, far: false, kind: hashi(k, 9) }));
}
// her feathers: long grey vanes on a pale quill, lying over the rim and in the hollow
const FEATH = [[0.5, 1.45, 1.3], [1.9, 1.2, 1.1], [3.4, 1.55, 1.45], [4.6, 1.0, 0.95], [5.6, 1.7, 1.25]];
const TOPP = [[0, 0.45], [0.6, 0.47], [1.3, 0.62], [1.75, 0.95], [2.2, 1.15], [2.7, 1.08], [3.15, 0.75], [3.4, 0.25]];
const topAt = r => { for (let i = 0; i < TOPP.length - 1; i++) if (r <= TOPP[i + 1][0]) return lerp(TOPP[i][1], TOPP[i + 1][1], (r - TOPP[i][0]) / (TOPP[i + 1][0] - TOPP[i][0])); return 0.2; };
FEATH.forEach(([a, len, rr], i) => {
  const P = []; for (let k = 0; k <= 4; k++) { const t = k / 4, r = rr + len * 0.8 * t, aa = a + 0.3 * t * (i % 2 ? 1 : -1); P.push([cos(aa) * r, topAt(r) + 0.11 + 0.02 * sin(t * 6), sin(aa) * r]); }
  parts.push(Object.assign(tube({ name: 'feather ' + (i + 1), points: P, up: [0, 1, 0], radius: t => 0.11 * pow(sin(min(1, t * 1.08) * PI * 0.92 + 0.1), 0.6) * (0.9 + 0.1 * sin(i)) + 0.004,
    section: a => 1 / sqrt(cos(a) ** 2 * 60 + sin(a) ** 2), ends: ['round', 'round'], seed: 60 + i }), { role: 'feather', seed: 60 + i, len, minTris: { near: 130, far: 10 } }));
});

// ---------------------------------------------------------------- the weave: sticks in three layers
// for a point on the mound: which stick of which layer is on top there, how far it stands out, and where along it
const LAY = [{ psi: 0.1, w: 0.085 }, { psi: -0.55, w: 0.075 }, { psi: 0.7, w: 0.095 }, { psi: 1.35, w: 0.07 }];
const _W = { h: 0, k: -1, id: 0, along: 0, d: 1 };
function weave(p) {
  const r = hypot(p[0], p[2]) || 1, tc = [-p[2] / r, 0, p[0] / r], ra = [p[0] / r, 0, p[2] / r];
  let best = -1e9, bk = -1, bid = 0, bal = 0, bd = 1;
  for (let k = 0; k < LAY.length; k++) {
    const Lk = LAY[k], psi = Lk.psi + 0.35 * noise3(p[0] * 0.35 + k * 7, p[1] * 0.35, p[2] * 0.35), c = cos(psi), s = sin(psi);
    const D = [tc[0] * c + ra[0] * s * 0.3, s * 0.95, tc[2] * c + ra[2] * s * 0.3], dl = hypot(...D); D[0] /= dl; D[1] /= dl; D[2] /= dl;
    // two directions square to the stick: E1 roughly out of the surface, E2 across
    const E2 = [D[1] * ra[2] - D[2] * 0, D[2] * ra[0] - D[0] * ra[2], D[0] * 0 - D[1] * ra[0]], e2 = hypot(...E2) || 1; E2[0] /= e2; E2[1] /= e2; E2[2] /= e2;
    const al = p[0] * D[0] + p[1] * D[1] + p[2] * D[2], ac = p[0] * E2[0] + p[1] * E2[1] + p[2] * E2[2];
    const w = Lk.w, ci = floor(ac / w);
    for (let j = ci - 1; j <= ci + 1; j++) {
      const off = hashi(j, k, 3), seg = 0.55 + 0.75 * hashi(j, k, 4), segi = floor((al + off * 3) / seg), h0 = hashi(j, segi, k + 11);
      if (h0 < 0.22) continue;                                                       // a gap: the layer under shows
      const cen = (j + 0.5 + 0.35 * (hashi(j, segi, k + 12) - 0.5)) * w, rad = w * (0.36 + 0.14 * hashi(j, segi, k + 13)), dd = abs(ac - cen);
      if (dd >= rad) continue;
      const tAl = ((al + off * 3) / seg) - segi, endK = sst(0.0, 0.08, tAl) * sst(1.0, 0.92, tAl);
      const hh = sqrt(rad * rad - dd * dd) * endK + k * 0.008;
      if (hh > best) { best = hh; bk = k; bid = hashi(j, segi, k + 14); bal = al; bd = dd / rad; }
    }
  }
  _W.h = best > -1e8 ? best : -0.015; _W.k = bk; _W.id = bid; _W.along = bal; _W.d = bd; return _W;
}

// ---------------------------------------------------------------- relief
function displace(p, n, level, part, u, v) {
  if (level === 'mid') return part.role === 'mass' ? 0.06 * fbm3(p[0] * 0.9, p[1] * 0.9, p[2] * 0.9, 3) + 0.03 * noise3(p[0] * 2.5, p[1] * 2.5, p[2] * 2.5) : 0;
  switch (part.role) {
    case 'mass': { const W = weave(p), hollow = sst(1.9, 1.2, hypot(p[0], p[2])) * sst(0.9, 0.5, p[1]);
      return (W.h - 0.02) * (1 - 0.7 * hollow) + hollow * 0.008 * fbm3(p[0] * 14, p[1] * 14, p[2] * 14, 3); }               // the hollow: down, soft
    case 'stick': { const A = part.at(u, v); return 0.0015 * noise3(A.s * 30, cos(A.a) * 2, sin(A.a) * 2 + part.seed) - 0.001 * pow(abs(sin(A.s * 40 + A.a)), 8); }
    case 'feather': { const A = part.at(u, v), t = A.s / part.len, side = sin(A.a);   // barbs: fine ridges running out and back from the quill
      const barb = sin((A.s * 1 + abs(cos(A.a)) * 0.6) * 260 + noise3(A.s * 9, 0, part.seed) * 4);
      const quill = sst(0.12, 0.0, abs(cos(A.a) - 1) + abs(cos(A.a) + 1) < 0.1 ? 1 : 0);
      return 0.0006 * barb * sst(0.05, 0.15, t) - 0.0025 * sst(0.85, 1.0, t) * pow(abs(noise3(A.s * 20, cos(A.a) * 5, 1)), 2); }
  }
  return 0;
}

// ---------------------------------------------------------------- colour
const REED = lin('#8a7a52'), REEDD = lin('#4e4630'), DOWN = lin('#8c8c8a'), GREY = lin('#6e7276'), GREYD = lin('#33363a'), QUILL = lin('#c8c4ba');
const _c = [0, 0, 0];
function paint(s, T) {
  const { p, n, part } = s;
  switch (part.role) {
    case 'mass': {
      const W = weave(p), r = hypot(p[0], p[2]), hollow = sst(1.9, 1.2, r) * sst(0.9, 0.5, p[1]);
      let col;
      if (W.k < 0) col = [0.006, 0.005, 0.004];                                                    // the dark between the sticks
      else if (W.id < 0.38) { const g = noise3(W.along * 6, W.id * 40, 2) * 0.5 + 0.5; col = mix3(REEDD, REED, 0.35 + 0.65 * g).map(x => x * 0.5); }   // reeds, straw-dry
      else { const ph = L.texAt(W.id < 0.7 ? T.bark : T.dead, W.d * 0.2 + W.id * 7, W.along * 1.5, _c), l = clamp(lum(ph) / lum((W.id < 0.7 ? T.bark : T.dead).mean), 0.4, 1.8);
        col = mix3(lin('#2a221c'), lin('#6a6056'), (W.id < 0.7 ? 0.25 : 0.55) * l).map(x => x * (0.9 + 0.2 * W.id)); }
      col = col.map(x => x * (0.55 + 0.45 * (1 - W.d * W.d)) * (1 - 0.5 * s.cav));               // each stick rounded: darker toward its sides
      // the hollow: grey down and moulted fluff, a few white plumes
      col = mix3(col, DOWN.map(x => x * (0.42 + 0.2 * noise3(p[0] * 9, p[1] * 9, p[2] * 9))), clamp(hollow * 0.9));
      // the bank's damp and moss at the mound's foot
      col = mix3(col, lin('#2a3a22').map(x => x * 0.5), sst(0.35, 0.0, p[1]) * sst(0.2, 0.7, noise3(p[0] * 2, 3, p[2] * 2) * 0.5 + 0.5) * 0.8);
      return { col };
    }
    case 'stick': { const A = part.at(s.u, s.v); return { col: woodColour(part.kind < 0.5 ? T.dead : T.bark, A.s, A.a * 0.03, s, { tone: part.kind < 0.5 ? 0.62 : 0.45, warm: 0.5, contrast: 0.8 }) }; }
    case 'feather': { const A = part.at(s.u, s.v), t = A.s / part.len, edge = abs(sin(A.a)), quill = sst(0.25, 0.05, edge);
      const bars = sst(0.3, 0.7, noise3(A.s * 2, cos(A.a), part.seed) * 0.5 + 0.5);
      let col = mix3(GREY, GREYD, sst(0.6, 1.0, t) * 0.8 + 0.2 * bars).map(x => x * (0.45 + 0.1 * noise3(A.s * 40, cos(A.a) * 8, 3)));
      col = mix3(col, QUILL.map(x => x * 0.5), quill * sst(0.05, 0.12, t));
      col = mix3(col, lin('#dcdad4').map(x => x * 0.45), sst(0.25, 0.0, t) * 0.6);               // the downy base, near white
      return { col: col.map(x => x * (1 - 0.4 * s.cav)) };
    }
  }
  return { col: [0.05, 0.05, 0.05] };
}

export default {
  title: "The Heron Queen's nest",
  scale: 0.6, atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 128, glow: 128 },
  budget: { near: 5600, far: 520 },
  uvTol: { near: 0.03, far: 0.1 }, maxEdge: { near: 0.8, far: 2.5 },
  source: 3.0e6, voxel: 0.025, aoReach: 1.2, ground: 0,
  detail: { photo: 'shared_bark_pine', tile: 0.5, size: 256 },
  photos: { bark: 'shared_bark_pine', dead: 'eldergrove_dead_bark' },
  parts, displace, paint,
};
