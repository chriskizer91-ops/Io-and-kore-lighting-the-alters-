// A length of the drowned causeway (layout.mjs ROAD, CAUSEWAY): the First Coven's road out from the Heartisle along
// the sunken spit, its top a hand's breadth under the Hearthsea now. 20 m of it: a body of dressed stone 7 m wide, its
// top paved in big flagstones (worn, cracked, some lifted, some gone), its kerbs broken to stubs, the stones that fell
// from them lying in the water beside it; weed and barnacles below the water, salt above it. The game lays one every
// 20 m along the drowned stretch. Its own frame: x along the causeway, the paving's top at y = 0, the water at y = 0.25.
import { sectionPart } from '../../../edges/bake/lib_stone.mjs';
import { displace, paint, fallen, heap, COMMON } from '../masonry.mjs';

const L = 10.1, W = 3.5, SEA = 0.25, PARTS = [];
const mason = (face, top, extra = {}) => ({ kind: 'paving', face, sea: SEA, ground: -4, ivy: 0, weather: () => 0.5, rim: 0.4, dressed: true, topAt: () => top, ...extra });
const body = sectionPart({ name: 'causeway', x0: -L, x1: L, yb: -4.5, yt: 0, t: W, rt: 0.12, rb: 0.6, batter: -0.08, warp: 0.05, seed: 3 });
body.mason = mason(0, 0); PARTS.push(body);
// the kerbs: stubs of a low wall along both edges, most of it gone
const KERB = [[-1, [[-10.1, -6.4, 0.55], [-3.9, -1.2, 0.35], [2.6, 4.4, 0.62], [7.1, 10.1, 0.45]]], [1, [[-10.1, -8.0, 0.4], [-5.2, -2.6, 0.62], [0.8, 3.1, 0.3], [5.9, 9.3, 0.55]]]];
for (const [s, runs] of KERB) runs.forEach(([x0, x1, h], i) => {
  const p = sectionPart({ name: 'kerb ' + (s < 0 ? 'left ' : 'right ') + (i + 1), x0, x1, yb: -0.2, yt: h, t: 0.28, rt: 0.04, rb: 0.03, batter: 0.02, warp: 0.02, seed: 11 + i + (s < 0 ? 0 : 10), at: [0, 0, s * (W - 0.35)],
    tops: [[x1 - 0.3, h - 0.08, 0.35, 0.03], [x0 + 0.3, h - 0.1, -0.3, -0.02]] });
  p.mason = { kind: 'wall', face: 20 + i + (s < 0 ? 0 : 10), sea: SEA, ground: -0.2, dressed: true, rim: 0.3, topAt: () => h, weather: () => 0.6 }; PARTS.push(p);
});
// what fell into the water beside it
[[[-4.4, -0.7, -4.6], 0.9, 0.45, 0.28, [0.2, 0.3], 0.6], [[3.6, -0.9, 4.7], 1.0, 0.42, 0.3, [-0.25, 0.15], 1.4], [[8.4, -0.8, -4.9], 0.8, 0.42, 0.28, [0.1, -0.3], -0.6], [[-8.6, -0.9, 4.4], 0.9, 0.44, 0.3, [0.3, 0.1], 2.2]]
  .forEach(([at, len, h, t, lean, yaw], i) => PARTS.push(fallen(sectionPart, 'fallen block ' + (i + 1), at, len, h, t, lean, yaw, 41 + i, { sea: SEA, ground: -1.2 })));
// a lifted flagstone, canted on its neighbours
{ const p = sectionPart({ name: 'lifted flagstone', x0: -0.6, x1: 0.6, yb: -0.12, yt: 0.12, t: 0.45, rt: 0.03, rb: 0.03, batter: 0, warp: 0.01, seed: 61, at: [1.8, 0.05, -1.1], yaw: 0.4, lean: [0.12, 0.08] }); p.mason = { kind: 'block', sea: SEA, ground: -0.2 }; PARTS.push(p); }
PARTS.forEach((p, i) => { p.index = i; });
export default {
  title: 'The drowned causeway, one length',
  atlas: 2048,
  maps: { col: 2048, nx: 2048, ny: 2048, ao: 1024, moss: 1024 },
  budget: { near: 1800, far: 320 },
  maxEdge: { near: 2.2, far: 9 },
  uvTol: { near: 0.06, far: 0.25 },
  spacing: 0.02,
  ...COMMON,
  ground: -4.5,
  voxel: 0.07,
  weight: p => (p.mason.kind === 'block' ? 0.6 : p.index === 0 ? 1.2 : 1),
  parts: PARTS,
  displace, paint,
};
