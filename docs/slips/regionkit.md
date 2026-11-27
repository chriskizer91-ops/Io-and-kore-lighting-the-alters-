# regionkit: the region builder (first region: Mirrormere)

Branch: `slip/regionkit` (from `main`)      Written: November 27, 2026 by the hub

## The job
Make a tool that turns any of the ten regions on the map into a playable 2 km ten-sided land with the home valley's
level of detail, starting from the map's own height and ground data. Prove it on **Mirrormere** (region 2: a lake in
a crater ringed by wooded ridges).

Read first: `docs/regions.md`, `docs/design.md` (the World part, especially region edges), `docs/decisions.md`.
Read the home valley's land code to learn how it looks so good: `game/src/world.js` (height, biomes, grass, trees,
water), `game/src/geo.js` (trees, rocks, plants), `game/src/layout.js`.

## You own
- `tools/regionkit/` (new): the cutter (reads `map/aethermoor-map.html`'s height and ground pictures; see
  `tools/mapedit/patch_island.py` for how to read them: height = (R*256+G)/10 - 100 in map units of 10 m, ground kind
  in R, 1 map pixel = 40 m in those pictures).
- `game/src/regions/` (new): the region land module and each region's data file (`mirrormere.js`, ...).
- `play/region-mirrormere.html` (new): a walkable test page for the region.

## What to build
1. **Cut.** For a region's centre (atlas pixels, `docs/regions.md`), take the map's heights and ground kinds over the
   2 km ten-sided cut plus a margin. The map is coarse (40 m), so the cut is the big shape only.
2. **Make it detailed.** Upscale smoothly to the home valley's grid (2 km, `N = 1280`) and add detail by ground kind:
   ridges and rocks where it's steep, banks and reeds by water, forest floor under pines, fields' edges, snow drifts,
   and so on. The shape must still match the map, so the map stays a true picture.
3. **The edge on foot.** The ten-sided crest at 970 m from the middle (same as `edgeD()` in `game/src/world.js`)
   becomes the region's natural wall. For Mirrormere: steep wooded crater ridges. Leave the wind and the airship to
   the `edges` slip; just make the ground right.
4. **Dress it.** Grass, flowers, trees, rocks, water at the right level, using the home valley's kits. Match the home
   valley's look and frame rate.
5. **A test page.** The witches can walk, jump and glide in Mirrormere. Spawn on the shore. No creatures or altars yet.
6. **Write down the method** so regions 3 to 10 can be made the same way, quickly.

## Done means
- `play/region-mirrormere.html` loads with no errors; load time and frame rate measured beside the home valley's.
- Screenshots: from the air over the crater, on the shore, on the ridge looking out, and the same spot on the map
  for comparison.
- Two numbers that prove the shape matches the map: the lake's area and the ridge's height, cut versus map.
- A short "how to cut the next region" note, and the hooks the hub needs to load a region in the game.
