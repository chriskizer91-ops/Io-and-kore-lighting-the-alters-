// Lily pads (Bogmire Fen's kit, region 3; also the Heartwood's green lakes): a raft of water-lily leaves on the black
// water, about 2.2 m across. Eleven round pads from 12 to 30 cm, each split to its middle, their rims curled up a
// little, one older one torn and browning, lying overlapped; two white lilies open among them and a closed bud.
// The water surface is y = 0; the pads float at it (a few millimetres up), their undersides just under it.
import { noise3, fbm3, rng, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
import { tubePart, discPart, norm } from '../../../edges/bake/lib_wood.mjs';
const { sin, cos, PI, abs, max, min, pow, sqrt, atan2 } = Math;

const R = rng(4404), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);

// pads: thick discs lying flat (axis up), the notch a narrow wedge taken out of the outline, the rim curled up
const pads = [];
for (let k = 0; k < 11; k++) {
  let x, z, r, tries = 0;
  do { const a = R() * TAU, d = 0.95 * sqrt(R()); x = cos(a) * d; z = sin(a) * d; r = 0.12 + 0.18 * R() * R(); tries++; } while (tries < 40 && pads.some(q => Math.hypot(q.x - x, q.z - z) < (q.r + r) * 0.7));
  const notch = R() * TAU, old = k === 7, y = 0.004 + k * 0.0015;
  pads.push({ x, z, r, notch, old });
  const outline = a => { const da = abs(((a - notch + PI * 3) % TAU) - PI); return r * (da < 0.12 ? 0.08 + 0.92 * sst(0.0, 0.12, da) : 1) * (1 + 0.025 * noise3(cos(a) * 3 + k, sin(a) * 3, 1)) * (old ? 1 - 0.18 * sst(0.4, 0.8, noise3(cos(a) * 2, sin(a) * 2, 5)) : 1); };
  parts.push(role(discPart({ name: `pad ${k + 1}`, at: [x, y, z], axis: [0, 1, 0], up: [1, 0, 0], radius: outline, thick: (a, q) => 0.004 + 0.002 * (1 - q), seed: 10 + k }), 'pad', { minTris: { near: 24, far: 10 }, pad: pads[k] }));
}
// two open lilies and a bud: each a few rings of petals (flattened tubes, cupped), a gold heart
const flowers = [];
[[0.35, -0.2, 1], [-0.5, 0.4, 1], [0.1, 0.55, 0]].forEach(([fx, fz, open], f) => {
  const c = [fx, 0.02, fz]; flowers.push(c);
  const rings = open ? [[10, 0.07, 0.5], [8, 0.06, 0.95], [6, 0.045, 1.3]] : [[5, 0.05, 1.45]];
  rings.forEach(([n, L, rise], ri) => { for (let k = 0; k < n; k++) {
    const a = k / n * TAU + ri * 0.31 + f, d = [cos(a), 0, sin(a)], tip = [c[0] + d[0] * L * cos(rise * 0.55), c[1] + L * sin(rise * 0.85) + 0.01, c[2] + d[2] * L * cos(rise * 0.55)];
    const mid = [c[0] + d[0] * L * 0.55, c[1] + L * 0.3 * sin(rise) + 0.008, c[2] + d[2] * L * 0.55];
    parts.push(role(tubePart({ name: `petal ${f}-${ri}-${k}`, points: [c, mid, tip], up: [0, 1, 0], radius: t => (open ? 0.014 : 0.012) * sin(PI * min(1, 0.1 + t * 0.92)), section: th => 0.12 + 0.88 * abs(sin(th)), ends: ['round', 'round'], seed: 100 + f * 40 + ri * 10 + k, far: false }), 'petal', { minTris: { near: 6 }, bud: !open }));
  } });
  if (open) parts.push(role(tubePart({ name: `heart ${f}`, points: [[c[0], c[1] - 0.005, c[2]], [c[0], c[1] + 0.02, c[2]], [c[0], c[1] + 0.035, c[2]]], radius: t => 0.018 * (1 - 0.3 * t), ends: [0.6, 0.6], seed: 300 + f, far: false }), 'heart', { minTris: { near: 10 } }));
});

function displace(p, n, level, part, u, v) {
  if (level === 'mid') return 0;
  if (part.role === 'pad') {
    const A = part.at(u, v), P = part.pad, top = A.face === 1;
    // veins: from the middle out, slightly sunk; a waxy smoothness between; the rim turned up
    const ang = atan2(p[2] - P.z, p[0] - P.x), rr = Math.hypot(p[0] - P.x, p[2] - P.z) / P.r;
    const vein = pow(abs(cos(ang * 13 + 0.5 * noise3(rr * 3, ang, 1))), 30) * sst(0.1, 0.4, rr);
    return (top ? -0.0012 * vein + 0.0004 * fbm3(p[0] * 60, 0, p[2] * 60, 2) : 0.001 * vein) + 0.006 * sst(0.8, 1.0, rr) * (top ? 1 : 1) * (A.face === 0 ? 0 : 1);
  }
  const A = part.at(u, v);
  if (part.role === 'heart') return A.r * 0.12 * (1 - abs(noise3(p[0] * 300, p[1] * 300, p[2] * 300)) * 2);
  return A.r * (0.04 * cos(A.a * 6) + 0.02 * noise3(A.s * 60, A.a, part.seed));
}

const PAD = [0.035, 0.07, 0.03], PAD_L = [0.06, 0.1, 0.045], UNDER = [0.08, 0.03, 0.04], OLD = [0.12, 0.08, 0.035], PETAL = [0.55, 0.52, 0.5], PETAL_T = [0.62, 0.45, 0.55], HEART = [0.5, 0.33, 0.05];
const _c = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'pad') {
    const A = part.at(s.u, s.v), P = part.pad;
    if (A.face === -1) return { col: UNDER, moss: 0 };                                                    // the purple-red underside
    triplanar(T.leaf, p, [0, 1, 0], 0.5, 4, _c);
    const l = clamp(lum(_c) / lum(T.leaf.mean), 0.5, 1.7), rr = Math.hypot(p[0] - P.x, p[2] - P.z) / P.r, ang = atan2(p[2] - P.z, p[0] - P.x);
    let c = mix3(PAD, PAD_L, 0.5 + 0.5 * noise3(p[0] * 4, 0, p[2] * 4)).map(x => x * l);
    c = mix3(c, c.map(x => x * 1.35), pow(abs(cos(ang * 13)), 30) * sst(0.1, 0.4, rr) * 0.7);           // veins paler
    c = mix3(c, UNDER.map(x => x * 0.9), sst(0.92, 1.0, rr) * (A.face === 0 ? 1 : 0.6));                  // the rim's red edge
    if (P.old) c = mix3(c, OLD, sst(0.3, 0.75, noise3(p[0] * 5, 0, p[2] * 5) + rr * 0.4));
    return { col: c.map(x => x * (1 - 0.4 * s.cav)), moss: 0 };
  }
  if (part.role === 'heart') return { col: HEART.map(x => x * (0.8 + 0.4 * noise3(p[0] * 200, p[1] * 200, p[2] * 200))), moss: 0 };
  const A = part.at(s.u, s.v);
  return { col: mix3(PETAL, PETAL_T, sst(0.5, 1, A.t) * (part.bud ? 1 : 0.35)).map(x => x * (1 - 0.35 * s.cav)), moss: 0 };
}

export default {
  title: 'Lily pads',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 700, far: 110 },
  minTris: { near: 6, far: 6 },
  maxEdge: { near: 0.25, far: 0.8 },
  uvTol: { near: 0.03, far: 0.12 },
  spacing: 0.0016,
  voxel: 0.01, aoReach: 0.5, aoRays: 32, ground: -1,
  gain: 1,
  photos: { leaf: 'wick_leaf_canopy' },
  weight: p => p.role === 'petal' ? 0.6 : 1,
  parts, displace, paint,
};
