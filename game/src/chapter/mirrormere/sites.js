// Where everything in Mirrormere stands, found from the land itself when the page loads (so a newer cut of the region
// carries its chapter along): the drowned island in the middle of the lake, the landing and the lodge on the north
// shore, the three standing stones, Stillwater's bay, the drowned village under the east shore, the Pearl Spring, the
// lookout cairns on the crater rim, the lesser altars, and where the beasts and the small Gnaw live.
// Every search is a fixed scan, so the same land always gives the same places. Coordinates: metres, +x east, +z north.
const { hypot, atan2, abs, min, max, PI } = Math;

export function findSites(W, WL) {
  const H = W.HALF, sd = (x, z) => W.shoreAt(x, z), inside = (x, z) => W.wallDist(x, z);
  const slope = (x, z, r = 5) => max(...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => abs(W.h(x + a, z + b) - W.h(x, z)) / r));
  const scan = (step, fn) => { const out = []; for (let z = -H + step / 2; z < H; z += step) for (let x = -H + step / 2; x < H; x += step) { const v = fn(x, z); if (v !== null && v !== undefined && v !== false) out.push(typeof v === 'object' ? { x, z, ...v } : { x, z, s: v }); } return out; };
  const around = (c, R, step, fn) => { const out = []; for (let z = c.z - R; z <= c.z + R; z += step) for (let x = c.x - R; x <= c.x + R; x += step) { const v = fn(x, z); if (v !== null && v !== undefined && v !== false) out.push({ x, z, s: v }); } return out; };
  const best = (L, key = 's', lowest = false) => L.reduce((a, b) => (!a || (lowest ? b[key] < a[key] : b[key] > a[key]) ? b : a), null);
  // farthest-point picks: n points from candidates, each as far as it can be from those chosen (and from `avoid`)
  const spread = (L, n, minGap, avoid = [], first = null) => {
    const out = first ? [first] : []; const far = p => min(...[...out, ...avoid].map(q => hypot(p.x - q.x, p.z - q.z)), 1e9);
    while (out.length < n) { let b = null, bd = -1; for (const p of L) { const d = far(p); if (d > bd) { bd = d; b = p; } } if (!b || bd < minGap) break; out.push(b); }
    return out;
  };
  const normal = (x, z) => { const e = 4, gx = sd(x + e, z) - sd(x - e, z), gz = sd(x, z + e) - sd(x, z - e), l = hypot(gx, gz) || 1; return { x: gx / l, z: gz / l }; }; // pointing away from the water
  const S = {};
  // the lake's middle: the water furthest from any shore. The drowned island and its great altar stand there.
  S.middle = best(scan(8, (x, z) => (inside(x, z) > 100 ? -sd(x, z) : null)));
  S.island = { x: S.middle.x, z: S.middle.z, r: 15 };
  // the landing: the flattest dry ground near the cut's start, a little back from the water, with room for the ship
  const sp = W.SPAWN;
  S.landing = best(around(sp, 90, 3, (x, z) => { const d = hypot(x - sp.x, z - sp.z), s = sd(x, z); if (d > 90 || s < 9 || s > 40 || inside(x, z) < 90) return null; return -(slope(x, z, 6) * 40 + d * 0.02 + abs(s - 16) * 0.05); }));
  { const n = normal(S.landing.x, S.landing.z); S.landing.yaw = atan2(n.x, n.z) + PI / 2; S.landing.out = n; }   // her side to the shore
  // the witches, when they come on foot: a few steps inland of the landing
  S.spawn = { x: S.landing.x + S.landing.out.x * 9, z: S.landing.z + S.landing.out.z * 9, yaw: atan2(-S.landing.out.x, -S.landing.out.z) };
  // the moon-watchers' lodge, along the shore from the landing, looking out over the lake; its jetties into the water
  S.lodge = best(around(S.landing, 120, 4, (x, z) => { const d = hypot(x - S.landing.x, z - S.landing.z), s = sd(x, z); if (d < 34 || d > 120 || s < 7 || s > 22) return null; return -(slope(x, z, 7) * 30 + abs(d - 60) * 0.05); }));
  { const n = normal(S.lodge.x, S.lodge.z); S.lodge.yaw = atan2(-n.x, -n.z); S.lodge.out = n; }
  S.jetties = [-1, 1].map(k => {
    const a = { x: S.lodge.x + S.lodge.out.z * 14 * k, z: S.lodge.z - S.lodge.out.x * 14 * k }; let x = a.x, z = a.z;
    for (let i = 0; i < 80 && sd(x, z) > 0.5; i++) { x -= S.lodge.out.x; z -= S.lodge.out.z; }              // walk down to the water
    return { x, z, yaw: atan2(-S.lodge.out.x, -S.lodge.out.z), len: 34 + (k > 0 ? 10 : 0) };
  });
  // the three standing stones: on a shore with open water between them and the island, a long walk from the landing
  S.stones = best(scan(4, (x, z) => {
    const s = sd(x, z), dl = hypot(x - S.landing.x, z - S.landing.z); if (s < 5 || s > 14 || dl < 260 || inside(x, z) < 90) return null;
    const dx = S.island.x - x, dz = S.island.z - z, l = hypot(dx, dz); if (sd(x + dx / l * 30, z + dz / l * 30) > -3) return null;
    return -(slope(x, z, 6) * 30 + abs(dl - 420) * 0.01 + abs(s - 8) * 0.1);
  }));
  S.stones.yaw = atan2(S.island.x - S.stones.x, S.island.z - S.stones.z);                                  // they look at the island
  // Stillwater's bay: shallows on the far side of the lake from the landing, the bank behind her open
  const shallow = (x, z) => { const s = sd(x, z); return s < -1.5 && s > -6 && W.h(x, z) > WL - 1.0; };
  S.queen = best(scan(6, (x, z) => (shallow(x, z) && inside(x, z) > 120 ? hypot(x - S.landing.x, z - S.landing.z) - hypot(x - S.stones.x, z - S.stones.z) * 0.4 : null)));
  S.nest = best(around(S.queen, 60, 3, (x, z) => { const s = sd(x, z), d = hypot(x - S.queen.x, z - S.queen.z); if (s < 6 || s > 16 || d > 60) return null; return -(slope(x, z, 4) * 20 + d * 0.05); }));
  // the drowned village: under the east shore, in water deep enough to walk under with Reedbreath (4.5 to 7 m)
  S.village = best(scan(6, (x, z) => { const s = sd(x, z), d = WL - W.h(x, z); if (s > -12 || d < 4.5 || d > 7) return null; return x - abs(z - S.middle.z) * 0.3; }));
  // the Pearl Spring: a still, flat glade in the forest, well back from the lake
  S.spring = best(scan(8, (x, z) => { const s = sd(x, z); if (s < 70 || s > 260 || inside(x, z) < 160) return null; return -(slope(x, z, 6) * 40) + W.b(x, z, 1) * 2 - hypot(x - S.queen.x, z - S.queen.z) * 0.001; }));
  // lookout cairns: three high, open places on the crater rim, far apart
  const rim = scan(16, (x, z) => { const d = inside(x, z); if (d < 48 || d > 95) return null; return W.h(x, z) - slope(x, z, 6) * 30; }).sort((a, b) => b.s - a.s).slice(0, 400);
  S.cairns = spread(rim, 3, 500, [], rim[0]);
  // lesser altars: flat, dry, clear ground, spread round the crater (the first close to the landing)
  const land = scan(12, (x, z) => { const s = sd(x, z); if (s < 16 || inside(x, z) < 150 || slope(x, z, 4) > 0.16) return null; return 1; });
  const keepOff = [S.landing, S.lodge, S.stones, S.nest, S.spring, ...S.cairns];
  const near = best(land.filter(p => hypot(p.x - S.landing.x, p.z - S.landing.z) > 45 && hypot(p.x - S.lodge.x, p.z - S.lodge.z) > 40).map(p => ({ ...p, s: -hypot(p.x - S.landing.x, p.z - S.landing.z) })));
  S.lesser = spread(land.filter(p => keepOff.every(q => hypot(p.x - q.x, p.z - q.z) > 50)), 7, 300, [], near).map((p, i) => ({ id: 'mirrormere-lesser-' + (i + 1), kind: 'lesser', x: p.x, z: p.z, rot: atan2(S.island.x - p.x, S.island.z - p.z) }));
  // where the beasts live: elk on open ground near the water, herons in the shallows, otters on the banks, pike in the
  // weedy shallows, dragonflies among the reeds; snarls along the shore where people once fished
  const avoidStart = [S.landing, S.spawn];
  S.herds = spread(scan(16, (x, z) => { const s = sd(x, z); if (s < 25 || s > 110 || inside(x, z) < 140 || W.b(x, z, 1) > 0.6 || slope(x, z, 6) > 0.25) return null; return 1; }), 4, 380, avoidStart);
  S.herons = spread(scan(6, (x, z) => (shallow(x, z) && inside(x, z) > 100 ? 1 : null)), 11, 120, [S.queen, ...avoidStart]);
  S.otters = spread(scan(6, (x, z) => { const s = sd(x, z); return s > -3 && s < 3 && inside(x, z) > 100 ? 1 : null; }), 6, 200, [...S.herons, ...avoidStart]);
  S.pike = spread(scan(8, (x, z) => { const s = sd(x, z); return s < -8 && s > -24 && inside(x, z) > 100 ? 1 : null; }), 8, 160, []);
  S.flies = spread(scan(6, (x, z) => { const s = sd(x, z); return s > -2.5 && s < 2 && W.b2(x, z, 0) > 0.5 && inside(x, z) > 100 ? 1 : null; }), 5, 260, avoidStart);
  S.snarls = spread(scan(6, (x, z) => { const s = sd(x, z); return s > 2 && s < 16 && inside(x, z) > 100 && slope(x, z, 4) < 0.6 ? 1 : null; }), 8, 160, [S.landing], S.jetties[1] && { x: S.jetties[1].x + S.lodge.out.x * 10, z: S.jetties[1].z + S.lodge.out.z * 10 });
  // a few already calm, near the landing, so the first thing they meet is friendly
  S.calm = around(S.spawn, 70, 4, (x, z) => { const d = hypot(x - S.spawn.x, z - S.spawn.z), s = sd(x, z); return d > 20 && d < 70 && s > 4 && s < 40 ? 1 : null; }).filter((_, i) => i % 9 === 0).slice(0, 4);
  return S;
}
