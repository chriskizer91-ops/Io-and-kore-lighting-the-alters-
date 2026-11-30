// Where everything in the Heartwood stands, found from the land itself when the page loads (so a newer cut of the
// region carries its chapter along). The regionkit kept four ruin sites (the walled town, the chapel, the fallen belfry
// and the lakeside houses); from them and the land come: the landing by a green lake (Noi's spot), the Knell in its
// fallen belfry and the ring of the oldest trees round its clearing with the high root arch, the great altar by the
// chapel among the oldest oak's roots, the cut trunk of the Rite of the Rings, the town gate half swallowed by a trunk,
// the hollow giant, the root bridge, the Rootway trees, the lesser altars, and where the beasts and the Gnaw live.
// Every search is a fixed scan, so the same land always gives the same places. Coordinates: metres, +x east, +z north.
const { hypot, atan2, abs, min, max, cos, sin, PI } = Math;

export const RING_R = 46;          // the ring of the oldest trees round the belfry's clearing (metres from its middle)

export function findSites(W) {
  const H = W.HALF, sd = (x, z) => W.shoreAt(x, z), inside = (x, z) => W.wallDist(x, z), wl = (x, z) => W.wlAt(x, z);
  const dry = (x, z, m = 0.6) => W.h(x, z) > wl(x, z) + m;
  const slope = (x, z, r = 5) => max(...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => abs(W.h(x + a, z + b) - W.h(x, z)) / r));
  const scan = (step, fn) => { const out = []; for (let z = -H + step / 2; z < H; z += step) for (let x = -H + step / 2; x < H; x += step) { const v = fn(x, z); if (v !== null && v !== undefined && v !== false) out.push(typeof v === 'object' ? { x, z, ...v } : { x, z, s: v }); } return out; };
  const around = (c, R, step, fn) => { const out = []; for (let z = c.z - R; z <= c.z + R; z += step) for (let x = c.x - R; x <= c.x + R; x += step) { const v = fn(x, z); if (v !== null && v !== undefined && v !== false) out.push({ x, z, s: v }); } return out; };
  const best = (L, key = 's') => L.reduce((a, b) => (!a || b[key] > a[key] ? b : a), null);
  const spread = (L, n, minGap, avoid = [], first = null) => {
    const out = first ? [first] : []; const far = p => min(...[...out, ...avoid].map(q => hypot(p.x - q.x, p.z - q.z)), 1e9);
    while (out.length < n) { let b = null, bd = -1; for (const p of L) { const d = far(p); if (d > bd) { bd = d; b = p; } } if (!b || bd < minGap) break; out.push(b); }
    return out;
  };
  const normal = (x, z) => { const e = 4, gx = sd(x + e, z) - sd(x - e, z), gz = sd(x, z + e) - sd(x, z - e), l = hypot(gx, gz) || 1; return { x: gx / l, z: gz / l }; }; // away from the water
  const site = name => W.sites.find(t => t.name === name) || W.sites[0];
  const houses = (W.ruins && W.ruins.houses) || [];
  const nearestHouse = p => houses.reduce((a, h) => (!a || hypot(h.x - p.x, h.z - p.z) < hypot(a.x - p.x, a.z - p.z) ? h : a), null);
  const clearOfHouses = (x, z, r) => houses.every(h => hypot(h.x - x, h.z - z) > r + 7.5 * h.s);
  const S = { houses };
  S.town = site('The walled town'); S.chapel = site('The chapel'); S.belfry = site('The fallen belfry'); S.lakeside = site('The lakeside houses');
  const sitesAll = [S.town, S.chapel, S.belfry, S.lakeside];

  // the landing: Noi comes down by a green lake, on the flattest dry ground near the cut's start, back from the water
  const sp = W.SPAWN;
  S.landing = best(around(sp, 110, 3, (x, z) => { const d = hypot(x - sp.x, z - sp.z), s = sd(x, z); if (d > 110 || s < 9 || s > 45 || inside(x, z) < 110 || !dry(x, z, 1.5)) return null; return -(slope(x, z, 6) * 40 + d * 0.02 + abs(s - 18) * 0.05); }))
    || { x: sp.x, z: sp.z, s: 0 };
  { const n = normal(S.landing.x, S.landing.z); S.landing.yaw = atan2(n.x, n.z) + PI / 2; S.landing.out = n; }
  S.spawn = { x: S.landing.x + S.landing.out.x * 10, z: S.landing.z + S.landing.out.z * 10, yaw: atan2(-S.landing.out.x, -S.landing.out.z) };
  S.lake = { x: S.landing.x - S.landing.out.x * 30, z: S.landing.z - S.landing.out.z * 30 };       // the green lake Noi lands by

  // the fallen belfry: the Knell stands in its clearing, away from the ruined house the kit put there; the ring of the
  // oldest trees closes the clearing in, with one way through: the high root arch
  { const B = S.belfry, h = nearestHouse(B); let ax = 1, az = 0; if (h) { const l = hypot(B.x - h.x, B.z - h.z) || 1; ax = (B.x - h.x) / l; az = (B.z - h.z) / l; }
    S.knell = { x: B.x + ax * 5, z: B.z + az * 5, yaw: atan2(-ax, -az) };
    S.tower = { x: S.knell.x + ax * 10 + az * 3, z: S.knell.z + az * 10 - ax * 3, yaw: atan2(ax, az) };   // the belfry's stump, the way it fell
    S.ring = { x: B.x, z: B.z, r: RING_R }; }
  // the arch: where the ground outside the ring is easiest to stand on, turned toward the walled town (the old road)
  { const R = S.ring, toTown = atan2(S.town.z - R.z, S.town.x - R.x); let bestA = null, bs = -1e9;
    for (let k = 0; k < 72; k++) { const a = k / 72 * PI * 2, ox = R.x + cos(a) * (R.r + 14), oz = R.z + sin(a) * (R.r + 14);
      if (inside(ox, oz) < 120 || !dry(ox, oz, 1)) continue;
      const da = abs(((a - toTown + PI * 3) % (PI * 2)) - PI), s = -slope(ox, oz, 6) * 30 - abs(W.h(ox, oz) - W.h(R.x + cos(a) * R.r, R.z + sin(a) * R.r)) * 0.6 - da * 6;
      if (s > bs) { bs = s; bestA = a; } }
    const a = bestA ?? toTown; S.arch = { a, x: R.x + cos(a) * R.r, z: R.z + sin(a) * R.r, foot: { x: R.x + cos(a) * (R.r + 7), z: R.z + sin(a) * (R.r + 7) }, inner: { x: R.x + cos(a) * (R.r - 8), z: R.z + sin(a) * (R.r - 8) } };
    S.arch.yaw = atan2(cos(a), sin(a)); }                                                                       // faces out
  // the Elder Hart's spot in the clearing, between the arch and the bell
  S.hart = { x: (S.knell.x * 0.45 + S.arch.inner.x * 0.55), z: (S.knell.z * 0.45 + S.arch.inner.z * 0.55) };

  // the great altar: by the ruined chapel, on its level ground, clear of the house's walls; the oldest oak beyond it, its
  // roots running under the dais; the cut trunk of the Rite of the Rings in the chapel yard beside them
  { const C = S.chapel, h = nearestHouse(C) || { x: C.x, z: C.z, s: 1 };
    S.chapelHouse = h;
    const cand = []; for (let k = 0; k < 48; k++) for (const r of [15, 17, 19, 21]) { const a = k / 48 * PI * 2, x = C.x + cos(a) * r, z = C.z + sin(a) * r;
      if (!clearOfHouses(x, z, 5.2) || !dry(x, z, 1.2) || inside(x, z) < 140) continue; cand.push({ x, z, s: -slope(x, z, 5) * 60 - abs(r - 17) * 0.3 - hypot(x - S.belfry.x, z - S.belfry.z) * 0.002 }); }
    const g = best(cand) || { x: C.x + 18, z: C.z };
    const ox = g.x - h.x, oz = g.z - h.z, ol = hypot(ox, oz) || 1;
    S.great = { x: g.x, z: g.z, rot: atan2(h.x - g.x, h.z - g.z) };                                               // the arch looks at the chapel
    S.oak = { x: g.x + ox / ol * 15, z: g.z + oz / ol * 15 };
    // the trunk: beside the altar, off the line to the oak, on flat ground
    const side = [1, -1].map(k => ({ x: g.x + (-oz / ol) * 10 * k + ox / ol * 3, z: g.z + (ox / ol) * 10 * k + oz / ol * 3 })).map(p => ({ ...p, s: -slope(p.x, p.z, 3) * 50 + (clearOfHouses(p.x, p.z, 2) ? 0 : -100) + (dry(p.x, p.z, 1) ? 0 : -100) }));
    S.rings = best(side); S.rings.yaw = atan2(g.x - S.rings.x, g.z - S.rings.z); }

  // the walled town's gate: in the gap the kit left in the town wall for the road (ruins/index.js PLANS), half swallowed
  // by an old trunk
  { const T = S.town, e = 30, gx = W.mapH(T.x + e, T.z) - W.mapH(T.x - e, T.z), gz = W.mapH(T.x, T.z + e) - W.mapH(T.x, T.z - e), a0 = atan2(-gx, gz) || 0;
    const a = 0.05 * PI * 2 + a0, r = 50; S.gate = { x: T.x + cos(a) * r, z: T.z + sin(a) * r, yaw: -a + PI / 2, out: { x: cos(a), z: sin(a) } };
    S.gate.trunk = { x: S.gate.x + cos(S.gate.yaw) * 4.2, z: S.gate.z - sin(S.gate.yaw) * 4.2 }; }

  // the hollow giant: an old tree you can climb inside, on flat forest floor well away from the ruins and the lakes
  S.hollow = best(scan(12, (x, z) => { if (inside(x, z) < 170 || sd(x, z) < 45 || slope(x, z, 6) > 0.25) return null; const far = min(...sitesAll.map(t => hypot(x - t.x, z - t.z)), hypot(x - S.landing.x, z - S.landing.z));
    if (far < 160) return null; return W.b(x, z, 1) * 2 - abs(far - 260) * 0.004 - slope(x, z, 6) * 6; })) || { x: S.town.x - 200, z: S.town.z - 200 };

  // the root bridge: roots grown right across a narrow neck of a green lake, bank to bank
  { let bb = null;
    for (const p of scan(8, (x, z) => (sd(x, z) < -3 && inside(x, z) > 140 ? 1 : null))) {
      for (let k = 0; k < 12; k++) { const a = k / 12 * PI, dx = cos(a), dz = sin(a); let L1 = -1, L2 = -1;
        for (let t = 1; t < 40; t += 1) { if (L1 < 0 && sd(p.x + dx * t, p.z + dz * t) > 1) L1 = t; if (L2 < 0 && sd(p.x - dx * t, p.z - dz * t) > 1) L2 = t; if (L1 > 0 && L2 > 0) break; }
        if (L1 < 0 || L2 < 0) continue; const span = L1 + L2; if (span < 14 || span > 38) continue;
        const A = { x: p.x + dx * (L1 + 3), z: p.z + dz * (L1 + 3) }, B = { x: p.x - dx * (L2 + 3), z: p.z - dz * (L2 + 3) };
        if (!dry(A.x, A.z, 0.8) || !dry(B.x, B.z, 0.8)) continue;
        const s = -abs(span - 24) * 0.4 - abs(W.h(A.x, A.z) - W.h(B.x, B.z)) * 0.8 - slope(A.x, A.z, 4) * 8 - slope(B.x, B.z, 4) * 8 - abs(L1 - L2) * 0.3;
        if (!bb || s > bb.s) bb = { s, a: A, b: B, wl: wl(p.x, p.z), mid: { x: (A.x + B.x) / 2, z: (A.z + B.z) / 2 } }; } }
    S.bridge = bb; }

  // the Rootway trees: old trees whose roots are linked under the forest. Step into one's roots, come up out of another.
  const exitOf = (p, toward, d = 5) => { const dx = toward.x - p.x, dz = toward.z - p.z, l = hypot(dx, dz) || 1; return { x: p.x + dx / l * d, z: p.z + dz / l * d }; };
  const byLake = best(around(S.landing, 60, 4, (x, z) => { const d = hypot(x - S.landing.x, z - S.landing.z), s = sd(x, z); if (d < 26 || d > 60 || s < 8 || !dry(x, z, 1.5) || slope(x, z, 4) > 0.3) return null; return -abs(d - 38) * 0.1 - slope(x, z, 4) * 20; })) || { x: S.landing.x + 30, z: S.landing.z };
  const byLakeside = best(around(S.lakeside, 70, 4, (x, z) => { const d = hypot(x - S.lakeside.x, z - S.lakeside.z); if (d < S.lakeside.r + 10 || d > 70 || !dry(x, z, 1.5) || slope(x, z, 4) > 0.3 || !clearOfHouses(x, z, 4)) return null; return -abs(d - 48) * 0.1 - slope(x, z, 4) * 20; })) || { x: S.lakeside.x + 50, z: S.lakeside.z };
  S.trees = [
    { id: 'lake', name: 'the green lake, by the landing', x: byLake.x, z: byLake.z, r: 3.4 },
    { id: 'oak', name: 'the oldest oak, by the chapel', x: S.oak.x, z: S.oak.z, r: 6.5, big: true },
    { id: 'gate', name: 'the town gate', x: S.gate.trunk.x, z: S.gate.trunk.z, r: 4.8, big: true },
    { id: 'belfry', name: "the belfry's clearing", x: S.ring.x + cos(S.arch.a + 1.9) * (RING_R - 9), z: S.ring.z + sin(S.arch.a + 1.9) * (RING_R - 9), r: 3.4, inRing: true },
    { id: 'hollow', name: 'the hollow giant', x: S.hollow.x, z: S.hollow.z, r: 8, big: true },
    { id: 'lakeside', name: 'the lakeside houses', x: byLakeside.x, z: byLakeside.z, r: 3.4 },
  ];
  for (const t of S.trees) {
    // where each comes up: toward its place (the oak's on its far side from the great altar, clear of the altar's reach)
    const toward = t.id === 'oak' ? { x: 2 * S.oak.x - S.great.x, z: 2 * S.oak.z - S.great.z } : t.id === 'gate' ? S.town : t.id === 'belfry' ? S.knell : t.id === 'lakeside' ? S.lakeside : t.id === 'lake' ? S.landing : { x: t.x + 10, z: t.z };
    t.exit = exitOf(t, toward, t.r + 2.6);
  }

  // lesser altars: flat, dry, clear ground spread round the Heartwood (the first close to the landing)
  const keepOff = [S.landing, S.great, S.oak, S.rings, S.gate, S.hollow, ...S.trees, ...(S.bridge ? [S.bridge.mid] : [])];
  const land = scan(12, (x, z) => { const s = sd(x, z); if (s < 14 || inside(x, z) < 160 || slope(x, z, 4) > 0.18 || !dry(x, z, 1)) return null;
    if (sitesAll.some(t => hypot(x - t.x, z - t.z) < t.r + 22) || hypot(x - S.ring.x, z - S.ring.z) < RING_R + 20) return null; return 1; });
  const near = best(land.filter(p => hypot(p.x - S.landing.x, p.z - S.landing.z) > 40).map(p => ({ ...p, s: -hypot(p.x - S.landing.x, p.z - S.landing.z) })));
  S.lesser = spread(land.filter(p => keepOff.every(q => hypot(p.x - q.x, p.z - q.z) > 40)), 7, 230, [], near)
    .map((p, i) => ({ id: 'heartwood-lesser-' + (i + 1), kind: 'lesser', x: p.x, z: p.z, rot: atan2(S.great.x - p.x, S.great.z - p.z) }));

  // where the beasts live: red deer herds on the open ground by the lakes, owls, badgers, boar and martens under the trees,
  // Sapwights among the oldest trunks, the old grey badger digging under the walled town; snarls in the chapel's things
  // and along the town street, Rotwardens walking the town
  const avoidStart = [S.landing, S.spawn], ringFar = (x, z, k = 14) => hypot(x - S.ring.x, z - S.ring.z) > RING_R + k;
  const ground = (x, z, minIn = 140) => inside(x, z) > minIn && dry(x, z, 0.8) && ringFar(x, z) && slope(x, z, 4) < 0.45;
  S.herds = spread(scan(16, (x, z) => { const s = sd(x, z); if (s < 22 || s > 170 || !ground(x, z, 150) || W.b(x, z, 1) > 0.65 || slope(x, z, 6) > 0.25) return null; return 1; }), 4, 300, avoidStart);
  const forest = scan(14, (x, z) => (ground(x, z) && sd(x, z) > 20 && W.b(x, z, 1) > 0.3 ? 1 : null));
  S.owls = spread(forest, 8, 200, [...avoidStart, ...S.herds]);
  S.badgers = spread(forest, 6, 230, [...avoidStart, ...S.owls]);
  S.boars = spread(forest, 5, 260, [...avoidStart, ...S.herds, ...S.badgers]);
  S.martens = spread(forest, 6, 220, [...avoidStart, ...S.boars, ...S.owls]);
  S.sapwights = spread(forest.filter(p => sitesAll.every(t => hypot(p.x - t.x, p.z - t.z) > t.r + 30)), 4, 300, [...avoidStart, S.hollow]);
  S.oldBadger = (() => { const T = S.town; const c = best(around(T, 70, 4, (x, z) => { const d = hypot(x - T.x, z - T.z); if (d < 20 || d > 44 || !clearOfHouses(x, z, 3) || !dry(x, z)) return null; return -abs(d - 30); })); return c || { x: T.x + 30, z: T.z }; })();
  S.snarls = spread([...around(S.chapel, 36, 4, (x, z) => (hypot(x - S.chapel.x, z - S.chapel.z) > 9 && clearOfHouses(x, z, 1.5) && dry(x, z) ? 1 : null)),
    ...around(S.town, 46, 4, (x, z) => (hypot(x - S.town.x, z - S.town.z) < 44 && clearOfHouses(x, z, 1.5) && dry(x, z) ? 1 : null))], 8, 22, [S.great, S.rings]);
  S.wardens = spread(around(S.town, 40, 4, (x, z) => (clearOfHouses(x, z, 2.5) && dry(x, z) ? 1 : null)), 4, 18, [S.oldBadger]);
  S.calm = around(S.spawn, 70, 4, (x, z) => { const d = hypot(x - S.spawn.x, z - S.spawn.z); return d > 20 && d < 70 && sd(x, z) > 6 && ground(x, z, 120) ? 1 : null; }).filter((_, i) => i % 9 === 0).slice(0, 4);
  return S;
}
