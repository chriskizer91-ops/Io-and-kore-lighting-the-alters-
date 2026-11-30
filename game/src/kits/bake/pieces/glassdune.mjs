// The glass dune (the Glass Desert's kit, region 10): the crest of a dune that the First Coven's fire melted, long
// ago, when they burned the first Gnaw here; about 13 m along its crest, 2 m tall, 5 m across. A crescent of fused
// glass: its back (the windward side, -z) a smooth long slope, its front a sheer slip face where the melt ran and
// froze in drips and folds; the glass cracked into plates, bubbled, its colour changing along it (bottle green,
// amber, smoke); sand drifted back over both horns and against its foot; broken plates lying in the sand below the
// face. Ground at y = 0.
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
import { tubePart } from '../../../edges/bake/lib_wood.mjs';
const { abs, floor, min, max, sin, cos, PI, pow } = Math;
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const parts = [];
// the glass crest: a bent ridge, wedge-shaped in section (tall on top, flat underneath), tapering into the sand at
// both horns
parts.push(role(tubePart({ name: 'crest', points: [[-6.6, 0.2, 1.4], [-3.4, 1.0, 0.1], [0, 1.3, -0.4], [3.4, 1.0, 0.1], [6.6, 0.2, 1.4]], up: [0, 1, 0],
  radius: t => 0.2 + 1.0 * pow(sin(PI * t), 0.7), section: (a, t) => (1 + 0.85 * pow(max(0, cos(a)), 3)) * (1 - 0.45 * pow(max(0, -cos(a)), 2)) * (1 + 0.25 * sin(a) * (sin(a) > 0 ? 1 : -0.6)), ends: [0.35, 0.35], seed: 301 }), 'glass', { minTris: { near: 900, far: 150 } }));
// (the melt's folds and drips down the slip face are in its relief: displace)
// the sand: over both horns, and drifted against the foot of the face
for (const s of [-1, 1]) parts.push(role(radialPart({ name: `horn sand ${s}`, at: [s * 6.2, 0, 1.0], height: 0.75, sink: 0.4, half: [2.2, 1.9], round: 2, taper: [0.3, 0.3], warp: 0.25, seed: 320 + s }), 'sand', { minTris: { near: 160, far: 30 } }));
parts.push(role(radialPart({ name: 'foot sand', at: [0, 0, 2.1], height: 0.7, sink: 0.4, half: [6.4, 1.9], round: 2, taper: [0.2, 0.3], warp: 0.3, seed: 325 }), 'sand', { minTris: { near: 200, far: 36 } }));
parts.push(role(radialPart({ name: 'back sand', at: [0, 0, -1.3], height: 1.0, sink: 0.5, half: [6.2, 2.1], round: 2, taper: [0.2, 0.3], warp: 0.3, seed: 326 }), 'sand', { minTris: { near: 200, far: 36 } }));
// broken plates in the sand below the face
for (let i = 0; i < 6; i++) { const R = j => hashi(i, 330, j), q = 0.35 + 0.5 * R(0);
  parts.push(role(radialPart({ name: `plate ${i + 1}`, at: [-5 + 10 * R(1), 0.05, 3.0 + 1.6 * R(2)], height: 0.09, sink: 0.04, half: [q, q * 0.7], round: 6, taper: [0.05, 0.05], warp: 0.02, yaw: R(3) * TAU, lean: [(R(4) - 0.5) * 0.7, (R(5) - 0.5) * 0.7], seed: 340 + i,
    cuts: [{ N: [0.8, 0, 0.6], c: [q * 0.6, 0, 0] }, { N: [-0.5, 0, 0.86], c: [0, 0, q * 0.5] }] }), 'glass', { minTris: { near: 24, far: 6 } })); }

const W1 = {};
// cracks: the glass broken into plates (cellular), the cracks a thin groove
function crack(p) { worley3(p[0] / 0.38, p[1] / 0.38, p[2] / 0.38, W1, 6); return (1 - sst(0, 0.04, W1.f2 - W1.f1)) * sst(0.3, 0.55, noise3(p[0] * 0.5, p[1] * 0.5, p[2] * 0.5)); }
function displace(p, n, level, part) {
  if (part.role === 'sand') {
    let d = 0.05 * fbm3(p[0] * 0.5, p[1] * 0.5, p[2] * 0.5, 2); if (level === 'mid') return d;
    return d + 0.012 * sin(p[0] * 0.4 + p[2] * 9 + 2 * noise3(p[0] * 0.8, 0, p[2] * 0.8)) * sst(0.3, 0.8, n[1]) + 0.002 * fbm3(p[0] * 30, p[1] * 30, p[2] * 30, 2);
  }
  let d = 0.04 * fbm3(p[0] * 0.35, p[1] * 0.35, p[2] * 0.35, 2);
  if (level === 'mid') return d;
  d -= 0.018 * crack(p);
  d += 0.035 * sin(p[0] * 3.1 + 2.5 * noise3(p[0] * 0.8, p[1] * 0.4, p[2] * 0.8)) * sst(0.0, 0.6, p[2]) * sst(0.7, 0.1, n[1]);     // the melt's folds and drips down the face
  worley3(p[0] / 0.06, p[1] / 0.06, p[2] / 0.06, W1, 8); d -= 0.004 * max(0, 1 - W1.f1 / 0.4) * sst(0.55, 0.75, noise3(p[0] * 2, p[1] * 2, p[2] * 2));  // bubbles broken open
  return d;
}
const SAND = [0.21, 0.16, 0.095], SAND2 = [0.3, 0.235, 0.145], G1 = [0.012, 0.05, 0.035], G2 = [0.07, 0.04, 0.012], G3 = [0.02, 0.02, 0.028], EDGE = [0.16, 0.2, 0.17];
const _a = [0, 0, 0], _b = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'sand') { triplanar(T.sand, p, n, 1.6, 4, _a); triplanar(T.desert, p, n, 3.3, 4, _b);
    const l = 0.6 * clamp(lum(_a) / lum(T.sand.mean), 0.5, 1.6) + 0.4 * clamp(lum(_b) / lum(T.desert.mean), 0.5, 1.6);
    const c = mix3(SAND, SAND2, sst(0.85, 1.2, l)).map(x => x * (0.85 + 0.2 * l) * (1 - 0.4 * s.cav)); return { col: c, moss: 1, over: c }; }   // moss = 1: the sand (no glint)
  // the glass: its colour by long flows along the crest; darker in its depth, a pale frosted rim at every edge and crack
  triplanar(T.ice, p, n, 1.8, 4, _a); const l = clamp(lum(_a) / lum(T.ice.mean), 0.5, 1.7);
  const hue = 0.5 + 0.42 * noise3(p[0] * 0.42 + 4, p[1] * 0.6, p[2] * 0.42) + 0.1 * noise3(p[0] * 2, p[1] * 2, p[2] * 2);
  let c = mix3(mix3(G1, G2, sst(0.38, 0.62, hue)), G3, sst(0.7, 0.85, hue));
  c = c.map(x => x * (0.7 + 0.5 * l));
  c = mix3(c, EDGE, clamp(0.45 * s.conv + 0.25 * crack(p)));
  c = mix3(c, SAND, 0.5 * sst(0.4, 0.9, n[1]) * sst(0.45, 0.7, noise3(p[0] * 1.2, p[1], p[2] * 1.2)));                 // sand blown into the hollows on top
  return { col: c, moss: 0 };
}
export default {
  title: 'Glass dune',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 2200, far: 360 },
  maxEdge: { near: 1.4, far: 5 },
  uvTol: { near: 0.1, far: 0.3 },
  spacing: 0.0115,
  voxel: 0.06, aoReach: 2.5, aoRays: 36,
  gain: 1,
  detail: { photo: 'frozen_waterfall_ice', tile: 1.2, size: 256 },
  photos: { sand: 'map_sand', desert: 'map_desert', ice: 'frozen_waterfall_ice' },
  parts, displace, paint,
};
