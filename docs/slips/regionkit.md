# regionkit: the region builder (first region: Mirrormere)

## Report for the hub (November 28, 2026, `slip/regionkit`)

## Update after Chris tried it (November 28, 2026, same branch)

Chris played `play/region-mirrormere.html` on his phone and found three things; all three are fixed.

1. **Ground floating near the start.** At a spot by the start, the grass and the ground the witches walked on stood
   above the ground you could see. Cause: the drawn ground used fewer points than the walking ground (one every 3.9 m
   on Phone, 2 m on Laptop), and at the little cliffs near the start it cut the corner, up to 11 m too low. Now the
   land near the witch is drawn on the very 1.56 m grid she walks on, on every setting, so the two are the same
   ground; further off it uses every 2nd, 4th and 8th point as before. The finest pieces are built only near the
   witch and let go behind her, so a phone never holds the whole region at full detail.
2. **World map and mini map.** The test page now has the valley's round mini map (top right; 96 px on a phone, tap it
   or press M) and a full map with two pages: **This region** (the border in gold, the land past the wall dimmed, the
   start, a 500 m bar) and **Aethermoor** (the whole continent painted from the map's data, the eleven places from
   `docs/regions.md`, Mirrormere's border, and an arrow where the witches are). New: `game/src/regions/map.js`,
   `game/src/regions/aethermoor-small.js` (made by `tools/regionkit/worldmap.py`).
3. **Getting stuck at the edge.** The thick pines of the wall caught the witches, and the hard stop pushed them back
   into the trees. Now the edge is a **strong wind** blowing straight back into the region: it starts 60 m from the
   border and grows until it is faster than a witch can walk or dash, with motes of air and leaves streaming past,
   and the place name reads "In the wind off the rim". In the wall's band the trees no longer catch anyone; only the
   wind holds you. Test: at four places round the crater, holding forward and dashing for 20 seconds of game time,
   the witch was held 38 to 39 m from the border every time (at the edge of the thick pines), and walking back she
   was 81 to 85 m in again after 6 seconds. Never stuck. Hooks: `world.windAt(x, z)` (which way and how hard), `WIND`
   in `region.js`; the `edges` slip can take over the look of the wind.

**New numbers** (the finer ground counts a little more): whole place at full detail Phone 447 million (valley 432),
Laptop 1.05 billion (1.04), 10M View 1.82 billion (1.78), 1 to 3.5% over; drawn each frame Phone 0.58 to 1.3 million,
Laptop 0.60 to 3.5 million, 10M View 0.63 to 8.5 million, all under the valley's; loads in 14.9 to 15.9 s. Pictures:
`tools/regionkit/shots/mirrormere-sheet-2.jpg` and `mirrormere-10` to `-15`.

### First report

**Done.** A tool that cuts any region out of the Aethermoor map and makes it playable at the home valley's level of
detail, proved on **Mirrormere**: `play/region-mirrormere.html` (walk, jump, glide, Moonleap, dash; Io and Kore; no
creatures or altars). Loads with no errors on all three settings. The method for the next regions is in
`tools/regionkit/README.md` (about six commands a region).

**What Mirrormere is.** The whole crater round the lake: every bit of land that drains into the lake, so the border
sits on the ridge crests (the cutter found it from the map's heights; nobody drew it). 5.2 km² inside the border (the
valley is 3.1 km²): bigger, because a quarter of it is water and most of the rest is forest, so it lands on the same
triangle budget. The lake is 1.3 km² with steep crater walls about 320 m high; a start spot on the north shore. The
wall on foot: a band of pines too thick to pass, with rocks and brush, from 38 m inside the border; walking stops 12 m
inside it. Real land carries on 200 m past the border so the far side of the wall is ground, not an edge.

**The shape matches the map** (cut versus map):

| Check | Map | The cut in the game |
| --- | --- | --- |
| Lake area | 1.29 km² | 1.30 km² |
| Ridge height above the lake, along the border (middle value) | 315 m | 320 m (the 3 to 7 m lip that makes the crest read as one ridge) |
| Highest point of the ridge | 435 m | 440 m |
| Ground height, square by square (40 m), away from the water | | within 0.8 m on average |
| Ground height in the first 40 m from the shore | | about 12 m lower on average: the walkable banks and ledges at the water's edge |

**Triangles, beside the home valley** (benchmark in the test browser, software graphics; the counts are real):

| Setting | Whole place at full detail: Mirrormere / valley | Drawn each frame (7 spots): Mirrormere / valley | Loaded: Mirrormere / valley |
| --- | --- | --- | --- |
| Phone | 438 million / 432 million | 0.46 to 1.0 million / 1.2 to 2.4 million | 0.5 million / 6.9 million |
| Laptop | 1.05 billion / 1.04 billion | 0.57 to 3.4 million / 3.2 to 6.7 million | 1.1 million / 8.6 million |
| 10M View | 1.82 billion / 1.78 billion | 0.59 to 8.4 million / 5.4 to 12.7 million | 1.3 million / 8.8 million |

Mirrormere lands on the budget on all three settings (within 1 to 2%). It draws less each frame because its land is
drawn in 200 m pieces, finer near the witch, and pieces out of view are switched off ("loaded" counts what is switched
on). **Load time** (same test browser, same way of timing): Mirrormere 15.6 to 17.4 s, the valley 17.6 to 21.1 s.
**Frame rate** in the test browser (only good for comparing): Mirrormere Phone 4 to 7, Laptop 1 to 4, 10M View 1 to 4;
the valley Phone 3 to 5, Laptop 1 to 2, 10M View about 1. All numbers: `tools/regionkit/out/mirrormere.bench.json`.

**Pictures** (`tools/regionkit/shots/`): `mirrormere-sheet.jpg` (all of them on one page), from the air over the
crater, the whole crater with the night haze thinned, the same place on the map with the border drawn in gold, on the
shore, on the ridge looking out (the thick pines of the wall) and in, the wall up close, the deep forest, the phone
screen (name, a small numbers button, Dash and Jump only), and the border on the map's own data
(`mirrormere-0-cut-on-the-map-data.png`).

**Mirrormere's border, ready for the map** (46 points, atlas pixels, anticlockwise; also in
`tools/regionkit/out/mirrormere.border.json` as `borderAtlas`):
`1430,2603.2 1450,2592.8 1478,2587.2 1494,2579.2 1519.1,2554 1519.9,2534 1516.1,2522 1516.1,2502 1520.8,2490 1539.1,2470
1540.1,2454 1543.9,2442 1543.9,2394 1542,2389.3 1538,2388.2 1518,2399.2 1510,2399.1 1498,2387.6 1491.1,2370 1482,2360.9
1470,2360.1 1458,2363.9 1442,2364.1 1414,2371.9 1386,2372.9 1370,2391.1 1350,2391.3 1330,2403.2 1322,2404.8 1290,2420.8
1250,2451.2 1232.4,2458 1228.9,2462 1224.8,2474 1224.9,2482 1228,2486 1274,2531.2 1302,2540.8 1330,2567.2 1338,2571.2
1354,2572.8 1370,2580.8 1378,2588.4 1384.8,2602 1390,2607.1 1414,2607.2`
(Its middle is about atlas 1410, 2475: about 200 m south-east of the spot in `docs/regions.md`.)

**What was built** (all new, nothing outside the slip's folders):
- `tools/regionkit/`: the cutter (`cut.py`), the region list (`regions.json`), the page builder (`build.mjs`), the
  benchmark beside the valley (`bench.py`), a quick look (`look.py`), the pictures (`shots.py`), `README.md`.
- `game/src/regions/region.js`: `RegionWorld`, the region land module (stands in for the valley's `World`).
- `game/src/regions/mirrormere.js`: Mirrormere's data, written by the cutter (50 KB).
- `game/src/regions/play.js`, `index.html`: the test page; `play/region-mirrormere.html`: built.
- Reeds and cattails along the shore (new, in the valley's kit style) and a very light far level for the trees, so
  the forest across the crater still stands past the normal tree distance.

**Hooks for the hub** (details and code in `tools/regionkit/README.md`, "Hooks for the hub"):
1. `main.js` line 64: `world = region ? new RegionWorld(scene, Q, region) : new World(scene, Q);`
2. Line 93: start at `world.SPAWN` (x, z, yaw) in a region.
3. Line 480: in a region call `world.holdInside(w.pos)` instead of the valley's rim clamp.
4. Line 179: in a region an altar site is too near the edge when `world.wallDist(x, z) < 60`.
5. Skip the valley-only parts in a region (spires, Hollow Star, the eleven altars, landmarks, wraiths, field rites,
   mini map); the region's benchmark spots are `world.benchStops()`.
6. `RegionWorld` switches off the valley's curse in the shared uniforms; going back to the valley is simplest as a
   page reload behind the airship's fade.
7. The map: redraw Mirrormere's outline from the points above.

**For the `edges` slip:** `world.edgeD(x, z)` is 0 at the point deepest inside, 1 at the wall, over 1 outside (like the
valley's `edgeD`); `world.wallDist(x, z)` is metres in from the wall (negative outside); `world.deep` is 1038 m for
Mirrormere; `WALL` (in `region.js`) holds the thick band and the stop. Past the 3.68 km frame is for the far land.

**Left for later:** creatures and altars (other slips); running streams (the map's streams are gullies with wet beds
for now: one water level per region); ruins (a `sites` list in `regions.json` levels and clears ground for them,
ready for the Heartwood and Harvest Downs); the other eight regions (the `kind-patch` method is tested on Bogmire Fen's
data (tried as a cut; not yet built into a page). The benchmark on Chris's own laptop and phone may move the budget; a region then only needs its
`reach` changed and one re-cut.

**Nothing for Chris to decide.** Calls made: Mirrormere is the whole crater (the largest size that fits the budget);
the start is on the north shore; the far side of the wall is 200 m of real land.

---
## The work order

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
