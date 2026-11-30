// The three plinths the standing stones of the Still Mere turn on: low, worn, round-shouldered drums of the same pale
// green stone, a groove worn into each where the stone has turned for centuries, moss in the joints. Baked like the stones.
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, hex } from '../lib.mjs';

const GAP = 2.7;
const parts = [0, 1, 2].map(i => radialPart({ name: 'plinth ' + (i + 1), at: [(i - 1) * GAP, 0, 0], height: 0.34, sink: 0.35, half: [0.86 + 0.04 * i, 0.84 + 0.03 * i], round: 2.3, taper: [0.08, 0.08], slant: 0, warp: 0.04, lean: [0.015 * (i - 1), 0.01], yaw: i * 0.4, seed: 31 + i }));
const C1 = {};
function displace(p, n, level, part) {
  const L = part.local(p[0], p[1], p[2]), s = part.seed, r = Math.hypot(L[0], L[2]);
  let d = fbm3(L[0] * 1.6 + s, L[1] * 1.6, L[2] * 1.6, 3) * 0.02;
  if (level === 'mid') return d;
  d += fbm3(L[0] * 10 + s, L[1] * 10, L[2] * 10, 3) * 0.005;
  worley3(L[0] * 12 + s, L[1] * 12, L[2] * 12, C1, s); d -= sst(0.2, 0.03, C1.f1) * 0.004;
  // the ring worn where the stone turns: a shallow groove on the top, just outside the stone's foot
  const top = sst(0.5, 0.9, n[1]); d -= top * Math.exp(-Math.pow((r - 0.58) / 0.05, 2)) * 0.012;
  // the rim's chips
  d -= sst(0.3, 0.0, Math.abs(n[1]) - 0.3) * Math.max(0, fbm3(L[0] * 7, s, L[2] * 7, 2)) * 0.02;
  return d;
}
const CELADON = hex('#98b2a4'), MOSS = hex('#4e6a3a');
function paint(s, T) {
  const p = s.p, n = s.n;
  let col = mix3(triplanar(T.stone, p, n, 1.3), triplanar(T.ashlar, p, n, 2.0), 0.45);
  const lum = col[0] * 0.2126 + col[1] * 0.7152 + col[2] * 0.0722;
  col = mix3(col, [CELADON[0] * lum * 2.4, CELADON[1] * lum * 2.4, CELADON[2] * lum * 2.4], 0.6);
  const mo = Math.min(1, s.crev * 0.8 + sst(0.45, 0.7, noise3(p[0] * 3, p[1] * 6, p[2] * 3)) * (1 - sst(0.5, 0.9, n[1])) * 0.7);
  col = mix3(col, [MOSS[0] * 0.35, MOSS[1] * 0.35, MOSS[2] * 0.35], mo * 0.75);
  col = mix3(col, [col[0] * 0.5, col[1] * 0.5, col[2] * 0.5], s.cav * 0.6);
  return { col, moss: 0 };
}
export default {
  title: 'The plinths of the standing stones',
  atlas: 1024, maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 1500, far: 300 }, maxEdge: { near: 0.5, far: 1.5 },
  spacing: 0.006, rockLuminance: 0.11, voxel: 0.05, aoReach: 1.2, ground: 0,
  detail: { photo: 'wilds_boulder_stone', tile: 0.9, size: 256 },
  photos: { stone: 'wilds_boulder_stone', ashlar: 'shared_stone_ashlar' },
  parts, displace, paint,
};
