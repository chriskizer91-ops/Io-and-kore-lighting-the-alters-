// The snow drift (Frostcrown Peaks' kit, region 8): a drift of wind-packed snow lying in the lee of a rock, about 9 m
// long, 3.2 m wide and 1 m tall. The wind comes from -x: the rock at the head breaks it, the drift runs out behind it
// in a long tapering tail; one flank (-z) is a steep wind-cut scarp topped by a cornice that curls over it; the back is
// carved into sastrugi (sharp ridges with long gentle backs, all lying across the wind) and rippled; a few clods of
// wind-slab have broken off the cornice and lie at the scarp's foot. Ground at y = 0 (the drift sinks into the snow
// round it, so it blends).
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
const { sin, cos, abs, max, min, pow, floor } = Math;

const parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
// the drift: a long soft body, its top falling away downwind (slant), its -z flank cut steep (the scarp)
parts.push(role(radialPart({ name: 'drift', at: [0.6, 0, 0], height: 0.95, sink: 0.7, half: [4.1, 1.6], round: 2.0, taper: [0.15, 0.25], slant: -0.12, warp: 0.25, seed: 3,
  cuts: [{ N: [0.08, 0.3, -0.95], c: [0, 0.72, -0.85] }] }), 'snow', { minTris: { near: 420, far: 90 } }));
parts.push(role(radialPart({ name: 'tail', at: [4.2, 0, 0.35], height: 0.42, sink: 0.45, half: [2.6, 1.15], round: 2.1, taper: [0.3, 0.2], slant: -0.18, warp: 0.18, yaw: -0.12, seed: 4 }), 'snow', { minTris: { near: 160, far: 36 } }));
// the cornice: a thin curling lip along the top of the scarp, hanging out over it
parts.push(role(radialPart({ name: 'cornice', at: [0.3, 0.42, -0.72], height: 0.3, sink: 0.2, half: [3.1, 0.55], round: 2.6, taper: [0.35, 0.1], slant: -0.08, warp: 0.08, lean: [-0.32, 0], seed: 5 }), 'snow', { minTris: { near: 200, far: 40 } }));
// the rock at its head, black and frost-rimed
parts.push(role(radialPart({ name: 'rock', at: [-3.5, 0, 0.1], height: 0.72, sink: 0.6, half: [0.62, 0.52], round: 2.9, taper: [0.2, 0.15], slant: 0.25, warp: 0.12, lean: [0.1, -0.08], yaw: 0.4, seed: 6,
  cuts: [{ N: [-0.7, 0.5, -0.5], c: [-0.4, 0.8, -0.3] }, { N: [0.3, 0.8, 0.5], c: [0.2, 0.95, 0.2] }] }), 'rock', { minTris: { near: 140, far: 30 } }));
// broken slab at the scarp's foot
[[-0.9, -1.75, 0.34, 0.5], [1.3, -1.62, 0.26, -0.7], [0.3, -1.95, 0.2, 1.4]].forEach(([x, z, s, y], i) => parts.push(role(radialPart({ name: `slab ${i + 1}`, at: [x, 0, z], height: s * 0.8, sink: 0.08, half: [s * 1.4, s], round: 3.6, taper: [0.1, 0.1], slant: 0.25, warp: 0.03, yaw: y, lean: [(i - 1) * 0.25, 0.2], seed: 20 + i }), 'snow', { minTris: { near: 30, far: 10 } })));

// ---------------------------------------------------------------- shape
const W1 = {};
function sastrugi(p) {   // sharp crests with long gentle backs, across the wind (x); bent and broken by noise
  const s = p[0] * 2.6 + 1.6 * noise3(p[2] * 0.7, p[1], 3) + 0.4 * noise3(p[0] * 2, p[2] * 2, 7), f = s - floor(s);
  return (f < 0.22 ? f / 0.22 : 1 - (f - 0.22) / 0.78) * sst(0.3, 0.65, noise3(p[0] * 0.6 + 2, p[2] * 1.5, 1));
}
function displace(p, n, level, part) {
  if (part.role === 'rock') {
    let d = 0.06 * fbm3(p[0] * 1.2, p[1] * 1.2, p[2] * 1.2, 3); if (level === 'mid') return d;
    worley3(p[0] / 0.3, p[1] / 0.3, p[2] / 0.3, W1, 2); d -= 0.012 * sst(0.0, 0.08, W1.f2 - W1.f1) - 0.012;
    return d + 0.006 * fbm3(p[0] * 20, p[1] * 20, p[2] * 20, 2);
  }
  const top = sst(0.2, 0.75, n[1]);
  let d = 0.06 * fbm3(p[0] * 0.5, p[1] * 0.5, p[2] * 0.5, 2) * top;
  if (level === 'mid') return d + 0.05 * sastrugi(p) * top;
  d += 0.075 * sastrugi(p) * top;                                                  // sastrugi
  d += 0.008 * sin(p[0] * 31 + 3 * noise3(p[0] * 3, p[2] * 3, 0)) * top;           // wind ripples on them
  d -= 0.03 * sst(0.25, -0.2, n[1]) * (0.5 + 0.5 * noise3(p[0] * 5, p[1] * 8, p[2] * 5));  // the scarp: wind-scoured, fluted
  d -= 0.012 * (1 - abs(noise3(p[0] * 2.4, p[1] * 14, p[2] * 2.4)) * 2) * sst(0.25, -0.2, n[1]);
  worley3(p[0] / 0.05, p[1] / 0.05, p[2] / 0.05, W1, 9); d += 0.0025 * (0.5 - W1.f1);  // grains of old snow
  return d;
}

// ---------------------------------------------------------------- colour (set outright, linear; the snowfield's own)
const SNOW = [0.3, 0.33, 0.41], SNOWL = [0.36, 0.39, 0.47], BLUE = [0.12, 0.18, 0.3], ROCK = [0.05, 0.05, 0.065], RIME = [0.3, 0.33, 0.4];
const _a = [0, 0, 0], _b = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'rock') {
    triplanar(T.rock, p, n, 1.4, 4, _a); const l = clamp(lum(_a) / lum(T.rock.mean), 0.4, 1.9);
    let c = ROCK.map(x => x * l * (1 - 0.5 * s.cav));
    const rime = sst(0.1, 0.6, n[1]) * sst(0.3, 0.7, s.ao) + sst(-0.6, -0.95, n[0]) * 0.8 * sst(0.4, 0.6, noise3(p[0] * 4, p[1] * 4, p[2] * 4)); // snow on top, rime on the windward face
    return { col: mix3(c, RIME, clamp(rime)), moss: 0 };
  }
  triplanar(T.snow, p, n, 2.2, 4, _a); triplanar(T.fresh, p, n, 1.3, 4, _b);
  const l = 0.6 * clamp(lum(_a) / lum(T.snow.mean), 0.6, 1.5) + 0.4 * clamp(lum(_b) / lum(T.fresh.mean), 0.6, 1.5);
  let c = mix3(SNOW, SNOWL, sst(0.95, 1.2, l) + 0.3 * sastrugi(p)).map(x => x * (0.9 + 0.1 * l));
  // blue in the hollows and under the cornice (the light coming through the snow), bluer down the scarp
  c = mix3(c, BLUE, clamp(0.55 * s.crev + 0.6 * s.cav + 0.45 * (1 - s.ao) + 0.25 * sst(0.3, -0.3, n[1])));
  return { col: c, moss: 0 };
}

export default {
  title: 'Snow drift',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 980, far: 170 },
  maxEdge: { near: 1.2, far: 3.5 },
  uvTol: { near: 0.08, far: 0.3 },
  spacing: 0.0085,
  voxel: 0.05, aoReach: 2.2, aoRays: 36,
  gain: 1,
  detail: { photo: 'shared_snow', tile: 1.2, size: 256 },
  photos: { snow: 'map_snow', fresh: 'shared_snow', rock: 'map_snowrock' },
  parts, displace, paint,
};
