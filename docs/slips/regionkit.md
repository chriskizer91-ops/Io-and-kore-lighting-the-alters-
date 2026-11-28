# regionkit: the region builder (first region: Mirrormere)

Branch: `slip/regionkit` (from `main`)      Written: November 27, 2026 by the hub

## The job
Make a tool that turns any region on the map into a playable land with the home valley's level of detail, starting
from the map's own height and ground data. Prove it on **Mirrormere** (region 2: a lake in a crater ringed by wooded
ridges).

**Shapes fit the land** (Chris, November 27): a region is not a fixed shape. Its border follows the land (a coast, a
ridge, a river, a crater rim). **Every region has the same triangle budget** (`docs/design.md`, Budget), so a dense
region is smaller and a sparse one larger. You set each region's real border and size; `docs/regions.md` has first
guesses.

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
1. **Cut.** For a region's centre (atlas pixels, `docs/regions.md`), find its natural border on the map (ridge lines,
   shores, rivers) and take the map's heights and ground kinds inside it plus a margin. The map is coarse (40 m), so
   the cut is the big shape only. Write each region's border as a list of points so the map can draw it.
2. **Make it detailed.** Upscale smoothly to a grid as fine as the home valley's (about 1.6 m) and add detail by ground kind:
   ridges and rocks where it's steep, banks and reeds by water, forest floor under pines, fields' edges, snow drifts,
   and so on. The shape must still match the map, so the map stays a true picture.
3. **The edge on foot.** The border becomes the region's natural wall (`docs/regions.md` names each one). For
   Mirrormere: steep wooded crater ridges. Give the edge a distance-from-border measure the `edges` slip can use (0 in
   the middle, 1 at the wall), like `edgeD()` in `game/src/world.js`. Leave the wind and the airship to `edges`.
4. **Fit the budget.** Measure triangles drawn and loaded (the same way as the Budget table) and size the region so it
   lands on the budget for each quality setting.
5. **Dress it.** Grass, flowers, trees, rocks, water at the right level, using the home valley's kits. Match the home
   valley's look and frame rate.
6. **A test page.** The witches can walk, jump and glide in Mirrormere. Spawn on the shore. No creatures or altars yet.
7. **Write down the method** so the other regions can be made the same way, quickly. Ruins come later (Coven's town
   models, overgrown, with strange light); leave room for them in the Heartwood and Harvest Downs notes.

## Done means
- `play/region-mirrormere.html` loads with no errors; load time and frame rate measured beside the home valley's.
- Screenshots: from the air over the crater, on the shore, on the ridge looking out, and the same spot on the map
  for comparison.
- Two numbers that prove the shape matches the map: the lake's area and the ridge's height, cut versus map.
- Mirrormere's size and its triangle numbers (drawn and loaded) for each setting, beside the home valley's.
- Mirrormere's border as points, ready for the map.
- A short "how to cut the next region" note, and the hooks the hub needs to load a region in the game.
