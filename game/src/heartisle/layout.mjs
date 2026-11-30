// Hearthstone Keep's plan (the Heartisle, region 11, Chapter XI: The Eleventh Altar). Shared by the bakes
// (game/src/heartisle/bake/pieces/*.mjs) and the game (keep.js), so every stone, beam and door lines up.
// Metres, in the keep's own frame: the middle of the great hall's floor at y = 0 (the levelled site), +x east, +z north
// (as in a region's local frame), angles as bearings: 0 north, clockwise (x = sin a, z = cos a).
//
// The map builds the keep's shape (map/aethermoor-map.html, Hearthstone Keep at atlas 2340, 1240): a ring wall with ten
// towers, the keep in the middle. Here, at full size:
//   the ring wall     ten towers on a ring 105 m across the middle, the curtain wall between them (12 m high)
//   the ten towers    one at each corner, each facing one of the ten great altars (its window and its brazier's mirror
//                     turned to that altar's bearing); a brazier on each top for the Rite of Ten Roots
//   the gate          in the north wall, where the old road comes up from the drowned causeway
//   the great hall    the keep's heart: ten-sided, 22 m to its corners, its roof fallen in, ten tall windows, one toward
//                     each tower, so the ten beams pass through them to the star on the greatest altar's floor
//   the keep tower    the tall ten-sided tower against the hall's south side, broken off at 34 m
//   the hall of hats and veils   the First Coven's long hall from the gate to the great hall, its statues in niches
//                     along both sides (hooded, veiled: never a face); it lies between two of the beams
//   the causeway      the old road from the gate down to the north shore, then the drowned causeway out along the
//                     sunken spit (the map's spit north of the keep), its stones awash
const D2R = Math.PI / 180;
export const RING = { R: 105, towerR: 6.2, towerH: 24, brokenH: 17.5, wallH: 12, wallT: 3.0, walkY: 10.2 };
// the ten towers, at the ten corners (bearing 18 + 36 k), each turned to its great altar (docs/lore/3-places.md;
// bearings from the Heartisle to each region's spot on the map, matched in order round the ring)
export const ALTAR_BEARING = { home: 232.6, mirrormere: 218.7, bogmire: 202.9, heartwood: 253.8, northwood: 296.0, harvest: 335.7, stormwall: 104.4, frostcrown: 68.8, redmesas: 98.7, glassdesert: 125.4 };
const ORDER_ROUND = ['frostcrown', 'redmesas', 'stormwall', 'glassdesert', 'bogmire', 'mirrormere', 'home', 'heartwood', 'northwood', 'harvest'];
export const TOWERS = ORDER_ROUND.map((region, k) => {
  const a = 18 + 36 * k;
  // every other tower stands whole to its top; the rest are broken lower (the Dimming, five hundred years)
  return { k, region, bearing: a, faces: ALTAR_BEARING[region], x: Math.sin(a * D2R) * RING.R, z: Math.cos(a * D2R) * RING.R, broken: k % 2 === 1 };
});
// the curtain wall: ten stretches, k from tower k to tower k + 1 (the gate's stretch is the north one, 342 to 18)
export const WALLS = TOWERS.map((t, k) => { const u = TOWERS[(k + 1) % 10], mx = (t.x + u.x) / 2, mz = (t.z + u.z) / 2;
  return { k, from: t.k, to: u.k, x: mx, z: mz, yaw: Math.atan2(u.x - t.x, u.z - t.z), len: Math.hypot(u.x - t.x, u.z - t.z), gate: k === 9 }; });
export const GATE = { bearing: 0, x: 0, z: RING.R * Math.cos(18 * D2R), w: 6, h: 8 };
export const HALL = { R: 22, H: 17, wallT: 2.4, windowSill: 3.2, windowTop: 13.5, windowW: 4.2, doorW: 5, doorH: 9 };
// a window toward each tower (at the tower's bearing), the north door between two of them (bearing 0)
export const HALL_WINDOWS = TOWERS.map(t => ({ bearing: t.bearing }));
export const KEEP_TOWER = { bearing: 180, d: HALL.R + 5.5, R: 6.2, H: 34 };
// the hall of hats and veils: from inside the gate to the great hall's north door, between the beams at 342 and 18
export const STATUE_HALL = { z0: HALL.R + 6, z1: RING.R * Math.cos(18 * D2R) - 10, w: 11, H: 9.5, niches: 7 };
// where the greatest altar stands (the middle of the great hall) and its floor (the dais' foot is at y = 0)
export const ALTAR = { x: 0, z: 0, y: 0 };
// the old road and the drowned causeway, keep frame (x, z): up the slope from the north shore to the gate; from the
// shore (index COAST) on, the causeway on the sunken spit
export const ROAD = [[0, 106], [6, 250], [12, 400], [24, 620], [38, 780], [48, 880], [54, 960], [58, 1100], [61, 1260], [63, 1420]];
export const COAST = 5;
export const CAUSEWAY = { w: 7, top: -0.25, every: 20 };
// the beam from tower k's brazier to the star (the Rite of Ten Roots): from the top of the tower to the floor's middle
export function beam(k, y0 = 0) { const t = TOWERS[k]; return { from: [t.x, (t.broken ? RING.brokenH : RING.towerH) + 1.6 + y0, t.z], to: [0, 1.25 + y0, 0] }; }
