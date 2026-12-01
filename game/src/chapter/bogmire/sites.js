// Where everything in Bogmire Fen stands, found from the land when the page loads (as Mirrormere's sites.js does, so
// a newer cut of the fen carries its chapter along): Noi's landing on a peat island near the start; the dark heart (the
// regionkit's kept site: the great altar's peat island), its moat of deep black water and the ring of drowned thickets
// round it; the rite's ring of rush-lights and Old Gulp on the island; the drowned stilt town (its rooftops out of a
// pool, inside the border: the lore's own spot, (1752, 2512) on the map, lies 580 m past the wall); the ferry chain
// across a channel; the eel weirs; the bell buoy; the peat cutters' huts by a mire flat; the dead lamp-poles; the
// lesser altars; and where the beasts and the small Gnaw live.
// Every search is a fixed scan, so the same land always gives the same places. Coordinates: metres, +x east, +z north.
const { hypot, atan2, abs, min, max, PI, cos, sin } = Math;
export const HEART = { island: 36, moatIn: 42, moatOut: 78, band: [50, 67], web: 72 };   // metres from the dark heart's middle

export function findSites(W) {
  const H = W.HALF, sd = (x, z) => W.shoreAt(x, z), inside = (x, z) => W.wallDist(x, z), wl = (x, z) => W.wlAt(x, z);
  const depth = (x, z) => wl(x, z) - W.h(x, z);
  const slope = (x, z, r = 5) => max(...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => abs(W.h(x + a, z + b) - W.h(x, z)) / r));
  const scan = (step, fn, lim = H) => { const out = []; for (let z = -lim + step / 2; z < lim; z += step) for (let x = -lim + step / 2; x < lim; x += step) { if (inside(x, z) < 40) continue; const v = fn(x, z); if (v !== null && v !== undefined && v !== false) out.push(typeof v === 'object' ? { x, z, ...v } : { x, z, s: v }); } return out; };
  const around = (c, R, step, fn) => { const out = []; for (let z = c.z - R; z <= c.z + R; z += step) for (let x = c.x - R; x <= c.x + R; x += step) { const v = fn(x, z); if (v !== null && v !== undefined && v !== false) out.push({ x, z, s: v }); } return out; };
  const best = (L, key = 's') => L.reduce((a, b) => (!a || b[key] > a[key] ? b : a), null);
  const spread = (L, n, minGap, avoid = [], first = null) => {
    const out = first ? [first] : []; const far = p => min(...[...out, ...avoid].map(q => hypot(p.x - q.x, p.z - q.z)), 1e9);
    while (out.length < n) { let b = null, bd = -1; for (const p of L) { const d = far(p); if (d > bd) { bd = d; b = p; } } if (!b || bd < minGap) break; out.push(b); }
    return out;
  };
  const S = {};
  // the dark heart: the region's kept site (levelled, dry, cleared by the region builder)
  const site = W.sites.find(t => /dark heart/i.test(t.name)) || W.sites[0] || { x: W.middle.x, z: W.middle.z, r: 36 };
  S.heart = { x: site.x, z: site.z, r: HEART.island, wl: wl(site.x, site.z) };
  const nearHeart = (x, z, pad = 0) => hypot(x - S.heart.x, z - S.heart.z) < HEART.moatOut + pad;
  // the landing: a peat island near the cut's start: the flattest dry ground with water round it, room for the ship
  const sp = W.SPAWN;
  S.landing = best(around(sp, 160, 4, (x, z) => { const d = hypot(x - sp.x, z - sp.z), s = sd(x, z); if (d > 160 || s < 8 || s > 34 || inside(x, z) < 120 || nearHeart(x, z, 140)) return null; return -(slope(x, z, 6) * 40 + d * 0.012 + abs(s - 14) * 0.04); }));
  { const e = 4, gx = sd(S.landing.x + e, S.landing.z) - sd(S.landing.x - e, S.landing.z), gz = sd(S.landing.x, S.landing.z + e) - sd(S.landing.x, S.landing.z - e), l = hypot(gx, gz) || 1;
    S.landing.out = { x: gx / l, z: gz / l }; S.landing.yaw = atan2(S.heart.x - S.landing.x, S.heart.z - S.landing.z) + PI / 2; }
  // the witches, when they come on foot: a few steps from the landing, looking toward the dark heart
  { const a = atan2(S.heart.x - S.landing.x, S.heart.z - S.landing.z); S.spawn = { x: S.landing.x + sin(a) * 10, z: S.landing.z + cos(a) * 10, yaw: a };
    if (sd(S.spawn.x, S.spawn.z) < 3) S.spawn = { x: S.landing.x + S.landing.out.x * 8, z: S.landing.z + S.landing.out.z * 8, yaw: a }; }
  // the way in: the side of the heart facing the landing; the Lantern Choir hangs over the moat on the far side
  S.heart.face = atan2(S.landing.x - S.heart.x, S.landing.z - S.heart.z);
  const onIsland = (a, r) => ({ x: S.heart.x + sin(S.heart.face + a) * r, z: S.heart.z + cos(S.heart.face + a) * r });
  S.altar = { ...onIsland(0, 0), rot: S.heart.face };                          // the great altar in the island's middle, facing the way in
  S.ring = { ...onIsland(PI * 0.62, 17) };                                      // the rite's ring of rush-lights, to one side
  S.gulp = { ...onIsland(-PI * 0.55, 19) };                                     // Old Gulp's seat, on the other side
  S.choir = { ...onIsland(PI, 46), a: S.heart.face + PI };                      // over the black water behind the altar
  S.dive = { ...onIsland(0, (HEART.band[0] + HEART.band[1]) / 2) };            // where to go under the thickets: toward the landing
  // the drowned stilt town: the deepest wide pool on the side of the fen nearest the lore's spot (out past the wall)
  const LORE = { x: (1752 - W.D.atlas.centre[0]) * 10, z: -(2512 - W.D.atlas.centre[1]) * 10 };
  const pool = (x, z) => { let n = 0; for (let a = 0; a < 8; a++) for (const r of [20, 40]) if (depth(x + cos(a * PI / 4) * r, z + sin(a * PI / 4) * r) > 1.4) n++; return n / 16; };
  S.town = best(scan(12, (x, z) => { if (depth(x, z) < 2 || inside(x, z) < 150 || nearHeart(x, z, 120)) return null; const p = pool(x, z); if (p < 0.6) return null; return p * 400 - hypot(x - LORE.x, z - LORE.z) * 0.5; }));
  S.town.lore = LORE;
  // the ferry chain: across a channel 25 to 70 m wide, the crossing nearest the way from the landing to the heart
  const mid = { x: (S.landing.x + S.heart.x) / 2, z: (S.landing.z + S.heart.z) / 2 };
  const cross = (x, z) => { // a straight crossing of water through (x, z), dry ground 8 m or more back at both ends
    let bestC = null;
    for (let k = 0; k < 8; k++) { const a = k * PI / 8, dx = sin(a), dz = cos(a); let r1 = 0, r2 = 0;
      while (r1 < 50 && depth(x + dx * r1, z + dz * r1) > 0.2) r1 += 2; while (r2 < 50 && depth(x - dx * r2, z - dz * r2) > 0.2) r2 += 2;
      if (r1 >= 50 || r2 >= 50 || r1 + r2 < 25) continue; if (!bestC || r1 + r2 < bestC.w) bestC = { w: r1 + r2, a, r1, r2 }; }
    return bestC;
  };
  S.ferry = best(scan(10, (x, z) => { if (depth(x, z) < 1.6 || inside(x, z) < 160 || nearHeart(x, z, 60)) return null; const c = cross(x, z); if (!c) return null; return { s: -hypot(x - mid.x, z - mid.z) - abs(c.w - 40), c }; }));
  if (S.ferry) { const c = S.ferry.c; S.ferry.yaw = c.a; S.ferry.ends = [{ x: S.ferry.x + sin(c.a) * (c.r1 + 3), z: S.ferry.z + cos(c.a) * (c.r1 + 3) }, { x: S.ferry.x - sin(c.a) * (c.r2 + 3), z: S.ferry.z - cos(c.a) * (c.r2 + 3) }]; }
  // the bell buoy: out in the widest open water
  S.buoy = best(scan(16, (x, z) => { if (depth(x, z) < 2 || inside(x, z) < 160 || nearHeart(x, z, 80) || hypot(x - S.town.x, z - S.town.z) < 250) return null; return pool(x, z) * 100 - abs(sd(x, z) + 40) * 0.2; }));
  // the eel weirs: a narrow channel (8 to 24 m across), a lines of stakes across it, away from the other places
  const used = [S.landing, S.heart, S.town, S.ferry, S.buoy].filter(Boolean);
  S.weirs = best(scan(10, (x, z) => { const d = depth(x, z); if (d < 0.8 || d > 3 || inside(x, z) < 160 || used.some(u => hypot(x - u.x, z - u.z) < 220)) return null;
    let k0 = null; for (let k = 0; k < 8; k++) { const a = k * PI / 8, dx = sin(a), dz = cos(a); let r1 = 0, r2 = 0; while (r1 < 20 && depth(x + dx * r1, z + dz * r1) > 0.2) r1 += 1; while (r2 < 20 && depth(x - dx * r2, z - dz * r2) > 0.2) r2 += 1; if (r1 < 20 && r2 < 20 && r1 + r2 > 7 && (!k0 || r1 + r2 < k0.w)) k0 = { w: r1 + r2, a }; }
    return k0 ? { s: -k0.w - hypot(x - S.landing.x, z - S.landing.z) * 0.01, w: k0.w, a: k0.a } : null; }));
  if (S.weirs) S.weirs.yaw = S.weirs.a;
  used.push(S.weirs);
  // the mire: a wide, flat stretch of peat just above the water (soft black mud, it sucks at your feet)
  S.mire = best(scan(14, (x, z) => { const d = depth(x, z); if (d > -0.15 || d < -0.9 || slope(x, z, 6) > 0.06 || inside(x, z) < 180 || used.some(u => hypot(x - u.x, z - u.z) < 200)) return null;
    let n = 0; for (let a = 0; a < 8; a++) for (const r of [10, 20]) { const dd = depth(x + cos(a * PI / 4) * r, z + sin(a * PI / 4) * r); if (dd < -0.1 && dd > -1.1) n++; } return n - hypot(x - S.landing.x, z - S.landing.z) * 0.004; }));
  if (S.mire) S.mire.r = 24;
  used.push(S.mire);
  // the peat cutters' huts: on dry ground at the mire's far side from the landing
  if (S.mire) { const a = atan2(S.mire.x - S.landing.x, S.mire.z - S.landing.z);
    S.huts = best(around({ x: S.mire.x + sin(a) * 38, z: S.mire.z + cos(a) * 38 }, 30, 3, (x, z) => (sd(x, z) > 6 && depth(x, z) < -0.9 ? -slope(x, z, 4) * 30 - hypot(x - S.mire.x, z - S.mire.z) * 0.02 : null))) || { x: S.mire.x + sin(a) * 36, z: S.mire.z + cos(a) * 36 };
    S.huts.yaw = a + PI; }
  // lesser altars: flat, dry peat, spread over the fen (the first close to the landing)
  const keepOff = [...used, S.huts].filter(Boolean);
  const land = scan(14, (x, z) => { const s = sd(x, z); if (s < 14 || inside(x, z) < 170 || slope(x, z, 4) > 0.1 || depth(x, z) > -0.6 || nearHeart(x, z, 60)) return null; return 1; });
  const near = best(land.filter(p => hypot(p.x - S.landing.x, p.z - S.landing.z) > 40).map(p => ({ ...p, s: -hypot(p.x - S.landing.x, p.z - S.landing.z) })));
  S.lesser = spread(land.filter(p => keepOff.every(q => hypot(p.x - q.x, p.z - q.z) > 60)), 7, 300, [], near).map((p, i) => ({ id: 'bogmire-lesser-' + (i + 1), kind: 'lesser', x: p.x, z: p.z, rot: atan2(S.heart.x - p.x, S.heart.z - p.z) }));
  // the dead lamp-poles: along the channels' banks all over the fen; every flame leans toward the dark heart
  S.poles = spread(scan(10, (x, z) => { const s = sd(x, z); return s > -3 && s < 4 && inside(x, z) > 120 && !nearHeart(x, z, 30) ? 1 : null; }), 46, 110, [S.landing]);
  // where the beasts live: bitterns in the shallows among the reeds, toads and voles on the banks, eels in the deep
  // channels, marsh lanterns round the poles, bogcaps on the dry hummocks; snarls in the dead lamps by the poles,
  // pole-walkers out on the black water
  const avoidStart = [S.landing, S.spawn];
  const shallow = (x, z) => { const d = depth(x, z); return d > 0.15 && d < 1.0; };
  S.bitterns = spread(scan(8, (x, z) => (shallow(x, z) && inside(x, z) > 110 && !nearHeart(x, z, 20) ? 1 : null)), 10, 140, avoidStart);
  S.toads = spread(scan(8, (x, z) => { const s = sd(x, z); return s > 1 && s < 10 && inside(x, z) > 110 && !nearHeart(x, z, 20) ? 1 : null; }), 9, 160, [...S.bitterns, ...avoidStart]);
  S.voles = spread(scan(8, (x, z) => { const s = sd(x, z); return s > 0.5 && s < 5 && inside(x, z) > 110 && !nearHeart(x, z, 20) ? 1 : null; }), 6, 220, [...S.toads, ...avoidStart]);
  S.eels = spread(scan(10, (x, z) => (depth(x, z) > 1.8 && sd(x, z) > -30 && inside(x, z) > 110 && !nearHeart(x, z, 10) ? 1 : null)), 8, 170, []);
  S.lanterns = S.poles.filter((_, i) => i % 6 === 1).slice(0, 6);
  S.caps = spread(scan(12, (x, z) => { const s = sd(x, z); return s > 20 && inside(x, z) > 140 && depth(x, z) < -1.2 && !nearHeart(x, z, 20) ? 1 : null; }), 6, 260, avoidStart);
  S.snarls = S.poles.filter((p, i) => i % 4 === 2 && hypot(p.x - S.landing.x, p.z - S.landing.z) > 70).slice(0, 9);
  S.walkers = spread(scan(14, (x, z) => (depth(x, z) > 2 && inside(x, z) > 150 && !nearHeart(x, z, 40) ? 1 : null)), 5, 380, avoidStart);
  // the first cursed beasts they meet: a few on the banks a short walk from the landing (the rest are spread far apart)
  S.first = spread(around(S.spawn, 170, 6, (x, z) => { const d = hypot(x - S.spawn.x, z - S.spawn.z), s = sd(x, z); return d > 70 && d < 170 && s > 0.5 && s < 9 && inside(x, z) > 110 ? 1 : null; }), 3, 40, avoidStart);
  // a few already calm, near the landing, so the first thing they meet is friendly
  S.calm = around(S.spawn, 80, 4, (x, z) => { const d = hypot(x - S.spawn.x, z - S.spawn.z), s = sd(x, z); return d > 22 && d < 80 && s > 1 && s < 30 ? 1 : null; }).filter((_, i) => i % 11 === 0).slice(0, 4);
  return S;
}
