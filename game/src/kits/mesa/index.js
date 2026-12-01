// The Red Mesas' kit in the game: canyon walls, buttes, cliff dwellings and the sun temple ruin (baked models:
// kits/bake/pieces/), and where they go. The region builder (regions/region.js) calls mesaKinds(Q) for the kinds and
// mesaScatter() to place them.
import { noise, fbm, smooth } from '../../noise.js';
import SCRUB from '../bake/scrub.baked.js';
import { dryKind, faceTo, downhill } from '../dry/index.js';
import CANYONWALL from '../bake/canyonwall.baked.js';
import BUTTE from '../bake/butte.baked.js';
import CLIFFDWELLING from '../bake/cliffdwelling.baked.js';
import SUNTEMPLE from '../bake/suntemple.baked.js';

export function mesaKinds(Q) {
  const T = Q.treeD;
  return [
    dryKind('canyonwall', CANYONWALL, [T[0] * 2.6, T[2] * 1.5], { h: 18, solid: 3.5, cap: [300, 2400] }),
    dryKind('butte', BUTTE, [T[0] * 2.4, T[2] * 1.5], { h: 15, solid: 2.6, cap: [200, 1500] }),
    dryKind('cliffdwelling', CLIFFDWELLING, [T[0] * 2.8, T[2] * 1.4], { h: 10, cap: [12, 40] }),
    dryKind('suntemple', SUNTEMPLE, [T[0] * 3, T[2] * 1.6], { h: 9, cap: [2, 2] }),
    dryKind('scrub', SCRUB, [Q.smallD * 1.2, T[1] * 1.1], { h: 1.4, cap: [700, 5000] }),
  ];
}
export function mesaScatter(world, K, R, { clear }) {
  const H0 = world.HALF, put = (k, x, y, z, rot, s) => K[k].items.push([x, y, z, rot, s]);
  // the canyon walls: at the foot of every cliff (their backs to it, their faces out over the canyon floor), and a few
  // higher up the faces
  const walls = [], near = (L, x, z, r) => L.some(w => Math.abs(w[0] - x) < r && Math.abs(w[1] - z) < r);
  for (let z = -H0; z < H0; z += 7) for (let x = -H0; x < H0; x += 7) {
    const px = x + R() * 7, pz = z + R() * 7; if (world.wallDist(px, pz) < 140 || clear(px, pz, 24)) continue;
    const dh = downhill(world, px, pz, 4); if (dh.s < 0.85) continue;
    // down to where the cliff eases out onto the floor below
    let fx = px, fz = pz, k = 0; for (; k < 30; k++) { const d2 = downhill(world, fx, fz, 4); if (d2.s < 0.35) break; fx += d2.x * 3; fz += d2.z * 3; }
    if (k >= 30 || near(walls, fx, fz, 13)) continue;
    walls.push([fx, fz]); put('canyonwall', fx - dh.x * 2.5, world.h(fx, fz) - 0.4, fz - dh.z * 2.5, faceTo(dh.x, dh.z) + (R() - 0.5) * 0.25, 0.85 + R() * 0.5);
  }
  const high = [];
  for (let z = -H0; z < H0; z += 19) for (let x = -H0; x < H0; x += 19) {
    const px = x + R() * 19, pz = z + R() * 19; if (world.wallDist(px, pz) < 160 || clear(px, pz, 24)) continue;
    const dh = downhill(world, px, pz, 5); if (dh.s < 1.1 || R() > 0.35 || near(high, px, pz, 30)) continue;
    high.push([px, pz]); put('canyonwall', px - dh.x * 4, world.h(px, pz) - 3.5, pz - dh.z * 4, faceTo(dh.x, dh.z) + (R() - 0.5) * 0.3, 0.9 + R() * 0.6);
  }
  // buttes and hoodoos: standing alone on the open tops and canyon floors, at many sizes
  const buttes = [];
  for (let z = -H0; z < H0; z += 34) for (let x = -H0; x < H0; x += 34) {
    const px = x + R() * 34, pz = z + R() * 34; if (world.wallDist(px, pz) < 150 || clear(px, pz, 40)) continue;
    const dh = downhill(world, px, pz, 5); if (dh.s > 0.25) continue;
    const grove = smooth(0.5, 0.75, noise(px * 0.004 - 11, pz * 0.004 + 6) * 0.8 + fbm(px * 0.02, pz * 0.02, 2) * 0.3 + 0.1);
    if (R() > 0.35 * grove || near(buttes, px, pz, 22)) continue;
    const s = R() < 0.6 ? 0.35 + R() * 0.4 : 0.8 + R() * 0.9;                                            // hoodoos, and the odd small butte
    buttes.push([px, pz]); put('butte', px, world.h(px, pz) - 0.3 * s, pz, R() * 6.283, s);
  }
  // the cliff dwellings: in the canyon walls over the canyon floors, a handful, well apart
  const homes = [];
  for (const w of K.canyonwall.items) {
    if (homes.length >= 7) break;
    const [x, y, z, rot] = w, d = world.weights(x, z, ['desert']).desert; if (d < 0.4 || world.wallDist(x, z) < 220 || near(homes, x, z, 260) || R() > 0.3) continue;
    homes.push([x, z]); const fx = -Math.sin(rot), fz = -Math.cos(rot);
    put('cliffdwelling', x + fx * 0.5, y + 6 + R() * 8, z + fz * 0.5, rot, 0.95 + R() * 0.15);             // up in the wall, over the floor
  }
  world.dwellings = homes;
  // desert scrub: spaced out over the canyon floors and the mesa tops (each bush keeps its distance: they share the
  // little water), none on the cliffs
  scrubField(world, K, R, clear, (x, z) => { const w = world.weights(x, z, ['desert', 'mesa']); return (w.desert * 0.9 + w.mesa * 0.55) * (1 - smooth(0.25, 0.45, world.slopeAt(x, z))); }, SCRUB_K);
  // the sun temple: on the highest mesa, round the great altar's site (the platform's middle is kept clear for it)
  const t = world.sites.find(s => /temple/i.test(s.name)), yaw = 0.4;
  if (t) {
    put('suntemple', t.x, t.h - 0.04, t.z, yaw, 1.0);
    // where its columns stand (as pieces/suntemple.mjs lays them: ten round the ring, the seventh fallen), for the
    // place's collide(); the column tops (metres over the site): four full, the rest broken off
    const c = Math.cos(yaw), s = Math.sin(yaw), cols = [];
    for (let i = 0; i < 10; i++) { if (i === 6) continue; const a = i / 10 * Math.PI * 2 + 0.31, lx = Math.cos(a) * 6.4, lz = Math.sin(a) * 6.4;
      cols.push({ x: t.x + lx * c + lz * s, z: t.z - lx * s + lz * c, top: t.h + 1.6 + ([0, 3, 5, 8].includes(i) ? 7.8 : 4) }); }
    world.temple = { x: t.x, z: t.z, h: t.h, top: t.h + 1.6, cols };
  }
}

const SCRUB_K = 1.3;   // the scrub's density (a budget lever)
// scrub over a place: a jittered 7.5 m grid, kept where share(x, z) (0..1) says, times k
export function scrubField(world, K, R, clear, share, k) {
  const H0 = world.HALF;
  for (let z = -H0; z < H0; z += 7.5) for (let x = -H0; x < H0; x += 7.5) {
    const px = x + R() * 7.5, pz = z + R() * 7.5; if (world.wallDist(px, pz) < 25 || clear(px, pz, 8)) continue;
    const s = share(px, pz) * smooth(0.25, 0.55, noise(px * 0.01 + 3, pz * 0.01 - 8) * 0.8 + 0.2); if (R() > s * k) continue;
    K.scrub.items.push([px, world.h(px, pz) - 0.05, pz, R() * 6.283, 0.6 + R() * 0.7]);
  }
}
