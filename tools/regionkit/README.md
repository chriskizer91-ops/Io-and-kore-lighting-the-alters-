# The region kit: how to cut a region out of the map

Turns any region on `map/aethermoor-map.html` into a playable land at the home valley's level of detail. First region
made with it: **Mirrormere** (region 2). Run everything from the repo's top folder; the game's packages must be
installed once (`cd game && npm install`).

## The files

| File | What it does |
| --- | --- |
| `tools/regionkit/regions.json` | One entry per region: its spot on the map, how its border is found, its size lever, its wall |
| `tools/regionkit/cut.py` | The cutter: finds the natural border, cuts the map's heights and ground kinds, writes the region's data file |
| `game/src/regions/<id>.js` | A region's data (written by the cutter, never by hand): a 40 m grid of heights and kinds, the border, the start spot |
| `game/src/regions/region.js` | `RegionWorld`: makes the cut detailed and playable (stands in for the valley's `World`) |
| `game/src/regions/play.js`, `index.html` | The walkable test page (walk, jump, glide, Moonleap; no creatures or altars) |
| `tools/regionkit/build.mjs` | Builds `play/region-<id>.html` |
| `tools/regionkit/bench.py` | Benchmark on all three settings, beside the home valley |
| `tools/regionkit/look.py`, `shots.py` | A quick look, and the report pictures (including the same place on the map) |
| `tools/regionkit/out/<id>.border.json` | The border in atlas pixels, for the map; the map's own numbers for the region |

## Cutting the next region, step by step

1. **Add it to `regions.json`.** `at` is the spot from `docs/regions.md` (atlas pixels). Pick a `method`:
   - `crater-lake`: the lake nearest the spot and all the land that drains into it. The border lands on the ridge
     crests round the water. Good for any lake in hills (Mirrormere; the Heartwood's lakes as a start).
   - `kind-patch`: the stretch of one or more kinds of ground round the spot (`"kinds": ["fen", "river"]`), as far as
     it runs. Good for the fen, the desert, the snowfield, the mesas, Northwood's pines, the farmland.
     `"rise": 12` keeps it to flat ground (no more than 12 m over the patch's own low ground): a fen stops where the
     land starts to climb (Bogmire Fen).
   - `lake-basins`: several small lakes near the spot (`lakeReach`, metres) and all the land that drains into any of
     them: a basin of basins, bounded by the ridge lines round the group (the Heartwood: four lakes).
   - `ridge-walk`: a forest with no water to bound it (Northwood): as far as you could walk from the spot before the
     ridges, the walk costing more the higher the ground climbs above the forest's own middle height (`floor`: the
     height percentile that is free, `climb`: metres that double the cost) and the steeper it is (`steep`). `reach` is
     the walk's length in metres; the border pulls in to the ridge flanks and runs out along the low ground.
   - `coast-band`: a slim band along a coast (the Stormwall): the mainland within `inland` metres of the sea, `reach`
     metres either way along the coast's own direction from the spot, and the sea within `offshore` metres of that
     shore. The sea is the region's main water (lifted to the game's water level).
   - New shapes are a new `method` in `find_region()`: return a mask of the cells inside.
   - `remap`: read the map's ground kinds as this place's own in the cut (`{"mesa": "grass"}`); `"sea": "lake"` makes
     the sea the region's still water, so it gets a shore, beaches and a bed (the Stormwall).
   - `ring`: a river round the region just inside its border (Harvest Downs): a water-level field whose level follows
     the lowest land within `ring` metres of the border, smoothed, so the river runs gently downhill round the vale
     while the vale itself stays dry. The wall kit's `river` shape then cuts its channel.
   `reach` is the size lever (metres from the region's heart). `margin` is real land kept outside the border (200 m)
   so the far side of the wall is not a cliff edge. `wall` names the wall on foot. `spawn: "shore"` starts by water.
   Water at more than one level: `"levels": true` (each small lake at its own height) or `"fen": true` (the fen's
   channels and pools hold water, their surface following the flat land gently downstream). The cutter then writes a
   water-level field (`coarse.w`) and the region builder draws the water at it (`world.wlAt(x, z)`).
   `sites`: places kept for ruins or a great altar (`[{ "name", "at": [ax, ay], "r" }]`): levelled, dry, cleared.
   `edge`: the region has a place file (below).
2. **Cut:** `python3 tools/regionkit/cut.py <id>`. It prints the region's area, the map's lake area and ridge heights,
   and draws `tools/regionkit/out/<id>-cut.png` (the border in gold on the map's own data). Check the picture: the
   border should follow ridges, shores or the edge of the ground kind. Narrow notches are closed automatically.
3. **Build the test page:** `node tools/regionkit/build.mjs <id>`, then `python3 tools/regionkit/look.py <id> phone`
   (load time, no errors, a first picture, the land checks).
4. **Fit the budget:** `python3 tools/regionkit/bench.py <id> --no-valley`. The "whole region at full detail" number
   should land on the valley's for each setting (432 million Phone, 1.04 billion Laptop, 1.78 billion 10M View).
   Under: raise `reach`. Over: lower it. Each try takes about a minute (`look.py <id> phone` prints the Phone number).
   Mirrormere took two tries (640 m was 82% of the budget, 900 m landed on it).
5. **Pictures:** `python3 tools/regionkit/shots.py <id>` (air, shore, ridge out and in, the wall, the forest, the
   whole region with the haze thinned, and the same place on the map with the border drawn on it).
6. **Hand the border to the hub** for the map: `tools/regionkit/out/<id>.border.json` (`borderAtlas`).

A new kind of land may want its own touches in `region.js`: `detail()` shapes the ground by kind (add snow drifts,
dunes, mesa steps, field edges there), `paint()` says what grows (the terrain shader already has sand; snow is a free
channel), `makeKinds()` places the props (each kind's mix of trees, rocks and plants), and `FARTREE` gives far trees.

## A region with a place file (Bogmire Fen, the Heartwood)
`game/src/regions/places/<id>.js` gives a region what the map's cut can't: its wall on foot from the edges' wall kit
(`game/src/edges/places.js` says which pieces; the place file brings the baked pieces it uses, so a region only carries
its own), its far land (`game/src/edges/farland_<id>.js`, cut by `sh tools/regionkit/farland.sh <id>` after every cut),
the look of its water, its own ground (`ground`, `bowl`: the fen's peat banks and channels), how its trees grow
(`treeK`, `species`, `treeScale`, `grassK`), its kits (`kinds`, `scatter`: `game/src/kits/`), its solid things
(`collide`), what the HUD calls where you are (`where`), and its benchmark stops' names (`bench`). With one:
- `build.mjs` bundles it in (`boot(R, P)`), `RegionWorld` uses it, and the test page adds `RegionEdge`
  (`game/src/regions/edge.js`): the wall's pieces placed along the border (near and far models by distance), the
  current and other pushes on foot, the edges' wind in the air (pushes harder the further out, holds her up past the
  wall so she never lands outside, the hard limit), the wind seen (`styles.js`), the far land from the frame's edge out
  to 22 km, and "Call the airship?". The region builder's own wind on foot (`windAt`) stays: it keeps her from getting
  stuck in the wall.
- The wall, the far land and the wind count against the budget (`world.stats.world`, as the bench reports it).
- Cutting it again: `python3 tools/regionkit/cut.py <id>`, `sh tools/regionkit/farland.sh <id>`,
  `node tools/regionkit/build.mjs <id>`; pictures `python3 tools/regionkit/shots_place.py <id>`; the edge tested
  `python3 tools/regionkit/edge_test.py <id>` (walking and flying at it; `out/<id>.edge.json`).

### What a place file can also give (added by `lands5`)
- `ground(world, x, z, h, L, sd, w)`: the region builder only reads the wall kit's water shapes (deep water, river,
  shore); a place raises its own land shapes (ridge, downs, cliff) here (Northwood, Harvest Downs, the Stormwall).
- `paint(world, x, z, h, slope, sd, w, BM, BM2, o)`: changes the ground's channels after the builder's own paint (the
  fields' colours, the shingle). `sandColor: [r, g, b]`: the colour of the bare-ground (sand) channel (the fields'
  gold-brown earth); others keep the old sand colour.
- `stops(world, list)`: replaces benchmark stops that need a lake (a dry place's "lake" and "far shore" stops).
- `side(world, x, z, 'land' | 'sea')` with layers marked `side` in `game/src/edges/places.js`: a wall piece for one
  side of the border only (the Stormwall's sea stacks on the sea side, rock faces along the land side's cliffs).

## A dry place (Frostcrown Peaks, the Red Mesas, the Glass Desert: lands8)
No still water anywhere, so nothing to start beside or measure round, and ground the valley's kits don't cover. The
cut: `kind-patch` (`"kinds": ["snow", "rock"]`, `["mesa", "desert"]`, `["desert"]`) and a start spot on the map,
`"spawnAt": [ax, ay]` (and `"lookAt"`), which `cut.py` writes into the data's `spawn`. The place file
(`game/src/regions/places/<id>.js`) then uses these hooks of `RegionWorld` (all optional; a place without them is cut
and drawn exactly as before):
- `dry: true`: no banks and no floor at the water line; `ground(world, x, z, h, L, sd, w, slope)` shapes the land
  (the snow's drifts and sastrugi and the crevasses; the sandstone's ledges and the canyon walls rising in steps; the
  dunes and the Old Burn).
- `grassKind(w, x, z, h, slope)`: the ground cover's density where the valley's grass has none (snow, sand, mesa), and
  `paint(world, x, z, h, slope, sd, w, BM, BM2, o)`: the place's own ground channels after the valley's (snow in the
  sand channel; the glass and the crevasses in the gravel channel; which cover in the forest channel).
- `terrain: { uniforms, decl, glsl, lit }`: the ground's own colour in the terrain shader (`glsl` sets `c`), and after
  the light (`lit` adds to `col`: the snow's glints, the glass's shine). The ground photos: `game/src/kits/tex/ground.js`.
- `grassLook(world)`: the ground cover's look (kits/dry `grassLook`: colours, height, width, and by GLSL which of two
  looks and how tall: Frostcrown's hoarfrost crust and white heather).
- `valleyK: { rock: 0, ... }`: how much of each of the valley's own kinds to keep (none of its mossy rocks on the snow).
- `spawn(world)`, `benchStops(world)`: the start and the seven benchmark stops (kits/dry `drySpawn`, `dryStops`).
- `mapColour(world, x, z, c)`: the mini map's and full map's colour for the ground (`regions/map.js`).
- `storm: { from, to, thick, col, mix }` (in `regions/edge.js`): the haze closes in and takes the storm's colour near
  the wall (the whiteout, the sandstorm); `pushNote`: what the page says when the storm pushes you back on foot.
The kits: `game/src/kits/frost/`, `mesa/`, `glass/`, `dry/` (README there).

## How the land is made (the method)

1. **The big shape is the map's.** The map holds one height and one ground kind every 40 m. The cutter finds the
   natural border on that grid (for Mirrormere: every cell whose steepest way downhill ends in the lake, which stops
   at the crater's ridge crests), rounds it off, and writes the 40 m grid of the frame round it. The whole cut is
   lifted so the region's main water sits at the game's water level (3 m); Mirrormere's lake is 18 m on the map.
2. **Upscaled smoothly** (bicubic) to the valley's fine grid, 1.56 m, so it passes exactly through the map's heights.
3. **Detail by kind of ground**, all of it averaging out over each 40 m square, so the map stays a true picture:
   spurs and gullies (more where steep), crags, ribs and rock ledges on steep ground, roots and hummocks under the
   forest, soft rolls in meadows, gullies where the map has streams, a lip of 3 to 7 m along the border so the crest
   reads as one ridge. Ground kinds blend smoothly, their edges wobbled so the 40 m grid never shows.
4. **Water:** the lake's outline comes from the map; its bed deepens from the shore (to 12 m); the bank is wide and
   gentle where the map's shore is gentle, and a narrow ledge under a cliff where the crater wall drops straight into
   the water. A pond standing higher or lower than the main water becomes wet fen ground (one water level only).
5. **What grows:** the valley's own kits and shaders: grass, flowers, oaks, birches, willows by the water, pines on
   high and steep ground, giant caps in glades, rocks, bushes, crystals, ferns, mushrooms, lilies, and new reeds and
   cattails along the shore. Far trees get one more very light level out to 2.6 times the normal tree distance.
6. **The land is drawn in 200 m chunks**, each at four levels of detail (the valley's spacing near the witch, coarser
   further off) and skipped when out of view, so a region bigger than the valley costs no more each frame.
6b. Near the witch the land is drawn on exactly the grid she walks on (1.56 m), so what you see is what you stand on.
7. **The wall on foot** is the border: from 38 m inside it to 22 m outside, pines too thick to pass with rocks and
   brush between them. A wind blows straight back in from 60 m inside the border, growing until it is faster than a
   witch can walk or dash (`world.windAt`, `WIND`); in the wall's band the trees never catch a witch, only the wind
   holds her. A hard stop 12 m inside the border is the last guard.
8. **Maps:** `game/src/regions/map.js` (mini map and full map: the region, and all of Aethermoor from
   `aethermoor-small.js`; run `python3 tools/regionkit/worldmap.py` after cutting a new region to add its border).

## Hooks for the hub (loading a region in the game)

`RegionWorld` has every method `main.js` calls on `world` (build, h, b, normal, curse, updateTiles, updateKinds,
collide, stats, sky, skyMat, ffMat, terrainTris, viewGrass, viewProps), so the swap is small:

```js
import { RegionWorld } from './regions/region.js';
import MIRRORMERE from './regions/mirrormere.js';
// line 64: the valley, or a region
world = region ? new RegionWorld(scene, Q, region) : new World(scene, Q);
// line 93: where the witches start
const SP = world.SPAWN || SPAWN;     // world.SPAWN = { x, z, yaw }
// line 480: the edge of the world on foot
if (world.holdInside) world.holdInside(w.pos); else { const ed = edgeD(w.pos.x, w.pos.z); if (ed > 0.985) { ... } }
// line 179 (an altar site too near the edge): in a region use world.wallDist(x, z) < 60
// in stepWitch, after the move is decided: the wind at the wall (see play.js, stepWitch, for the few lines)
const wind = world.windAt && world.windAt(w.pos.x, w.pos.z);
```

- The valley-only parts (creatures' spire nests, spires, the Hollow Star, the eleven altars, landmarks, wraiths, field
  rites, the mini map, the benchmark's seven valley spots) are skipped in a region for now. The region's own seven
  benchmark spots: `world.benchStops()`.
- `RegionWorld` switches off the valley's curse in the shared uniforms (`U.uRift`, the spires) and sets `U.uSize`. The
  simplest way back to the valley is to reload the page into it behind the airship's fade (or set `U.uSize` to 2000,
  `U.uRift` to 1 and each spire's `w` to 1 again).
- **For the edges slip:** `world.edgeD(x, z)` (0 at the point deepest inside, 1 at the wall, over 1 outside, like the
  valley's `edgeD`), `world.wallDist(x, z)` (metres in from the wall, negative outside), `world.deep` (metres from
  the wall to the deepest point: 1038 m for Mirrormere), `WALL` (the band and the stop, in metres, from `region.js`),
  `world.middle`. Real land runs 200 m past the border; past the frame (Mirrormere: 3.68 km square) is for the far land.
- **For the map:** `tools/regionkit/out/<id>.border.json` → `borderAtlas` (atlas pixels, anticlockwise from above).
- **Water at several levels** (the Heartwood's lakes, the fen's channels): wherever main.js uses `WL` for a witch
  (swimming, the ground she stands on, the camera's floor), use `world.wlAt ? world.wlAt(x, z) : WL` (play.js does).
- **A region with a place file:** `new RegionWorld(scene, Q, data, place)`, then
  `edge = new RegionEdge({ scene, world, U, quality, place }); await edge.build(prog);`, in `stepWitch` after the move
  `edge.step(w, dt, want)` (in place of `holdInside`; the region's own wind on foot only while on the ground), in the
  loop `edge.update(dt, player, camera.position)` and, with the kinds, `edge.updateWall(camera.position, frustum)`;
  `edge.onAirship = yes => { ... }` for the airship. All of it is in `game/src/regions/play.js`.
- **Ruins later** (the Heartwood, Harvest Downs): add `"sites": [{ "name": "...", "at": [ax, ay], "r": 40 }]` to the
  region in `regions.json`. Each site is levelled and kept clear of trees, rocks and long grass, ready for Coven's town
  models as overgrown ruins with strange light. A kind-patch cut of a dense, ruin-filled place should get a smaller
  `reach` (the ruins' triangles count against the same budget).
