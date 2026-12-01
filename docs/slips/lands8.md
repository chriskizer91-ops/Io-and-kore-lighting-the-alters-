# Slip: lands8

## Report for the hub (November 30, 2026, `slip/lands8`) — done

**Play them:** `play/region-frostcrown.html`, `play/region-mesas.html`, `play/region-glass.html` (walk, jump, glide,
Moonleap, dash; Io and Kore; the wall, the wind, the far land and the airship call; no creatures, altars or chapters
yet). All three load with no errors on all three settings. The new kit pieces: `game/src/kits/kit-viewer.html`
(`#lands8` all ten together, `#piece-<name>`, `-clay`, `-far`, `-close`, `-maps`; `?game` for the game's light).

### What was built
1. **Frostcrown Peaks** (region 8), a `kind-patch` of snow and rock: the high snowfield and the rock round it, a near
   circle **3 km across, 7.0 km²**, 1.5 to 2.57 km up on the map (67% snow, 31% rock). The snow lies smooth where it
   is deep (the map's shape with long wind drifts and sastrugi on it), blue ice where it is steep, bare rock where the
   map has rock; it glints in the moonlight close by. **A crevasse field** cracks one stretch of the glacier (cracks
   14 m deep, so a Moonleap gets you out), away from the start and the ruins. The ground cover is a crust of
   **hoarfrost feathers** on the open snow (short, glittering) and **white heather**, frost-rimed, where the wind has
   scoured the snow thin. Sites kept for the hero ruins, levelled and clear: **the ice town** (on its ledge) and **the
   observatory** (the great altar's dome).
2. **The Red Mesas** (region 9), a `kind-patch` of mesa and the desert floor round it: the high tableland at about
   850 m on the map and the canyons 600 m below it, **3.5 km across, 9.6 km²** (68% mesa, 32% canyon floor). The
   cliffs break in **bedded red sandstone** (hard beds standing out as ledges, the colour changing bed by bed, desert
   varnish streaking down the faces), the tops are bare slickrock with potholes, the canyon floors sandy washes. Dry
   bunch grass in tufts and **desert scrub** spaced out over the floors and the tops; **hoodoos and buttes**; **canyon
   walls** along the foot of every cliff; **seven cliff dwellings** up in the canyon walls over the floors; **the sun
   temple ruin** on the highest mesa (its three steps are in the ground itself, so you walk up them; its standing
   columns are solid; the platform's middle is kept clear for the great altar).
3. **The Glass Desert** (region 10), a `kind-patch` of open desert ringed by red mesas, **about 4 km across,
   9.7 km²** (99% desert). **Dunes** lie across the wind (a long gentle back, a steep slip face, ripples on them that
   catch the light); **long stretches of the dunes are glass**: dark, glossy, bottle green, amber and smoke, catching
   the moon; **the Old Burn** is a crater of black glass, 15 m deep with a splashed rim. Bunch grass in tufts, desert
   scrub between the dunes, **glass dunes** (fused crests) along the glass, and **glass shards** (the glass fields that
   ring in the wind), thickest round the Old Burn. Sites kept, levelled and clear: **the caravan town** and **the dry
   oasis** (the great altar's).
4. **Their edges**, from the edges' kit: the wall on foot along each border (Frostcrown: crevasses, seracs of blue ice
   and a whiteout that drives you back; the Mesas: canyon walls rising in steps to 180 m, red rock faces; the Glass
   Desert: a wall of sandstorm that walks you back out), the wind in the air (the edges' numbers: 1.4 m/s at the
   wall, 25 m/s halfway to the hard limit), the wind seen (driving snow, red dust, sand), the far land out to 22 km,
   and "Call the airship?". New: at Frostcrown and the Glass Desert **the storm is seen**: a curtain of driving snow
   or blowing sand stands along the border, and near the wall the haze closes in and takes its colour, so the land
   past it is lost in the whiteout or the sandstorm.
5. **Ten new kit pieces**, each a very detailed source model baked onto a near and a far game model, painted from
   images that already exist (the ground textures Coven's map of Aethermoor is painted with: sand, desert, mesa, rock,
   cliff, snow; and Chris's texture photos: ice, frozen waterfall, snow, bark, leaves):

| Piece | Source triangles | Game: near / far | MB | Picture |
| --- | --- | --- | --- | --- |
| Snow drift (a drift in a rock's lee, sastrugi, a cornice, broken slab) | 1,771,200 | 1,148 / 226 | 0.24 | `game/src/kits/shots/snowdrift.jpg` |
| Ice wall (three blocks of glacier ice, layered and fluted, snow caps, icicles) | 5,487,552 | 3,434 / 560 | 0.40 | `icewall.jpg` |
| Crevasse (two ice lips dropping into the blue dark, cornices, icicles, a snow bridge) | 8,896,608 | 3,316 / 490 | 0.42 | `crevasse.jpg` |
| Canyon wall (bedded sandstone cliff, caprock, split slabs, alcove, talus) | 6,964,128 | 3,348 / 548 | 0.37 | `canyonwall.jpg` |
| Butte (a red rock mesa in small: waisted column, caprock, apron; also the hoodoos) | 4,164,192 | 2,436 / 394 | 0.22 | `butte.jpg` |
| Cliff dwelling (alcove, stone rooms, T doorways, vigas, round tower, ladder) | 12,477,024 | 4,460 / 678 | 0.35 | `cliffdwelling.jpg` |
| Sun temple ruin (three steps, ten columns, fallen drums and lintels, the bronze sun disc) | 9,800,352 | 6,902 / 830 | 0.33 | `suntemple.jpg` |
| Glass dune (a fused dune crest, cracked into plates, sand over its horns) | 3,784,608 | 2,262 / 390 | 0.21 | `glassdune.jpg` |
| Glass shards (blades of fused glass standing out of the sand) | 4,192,416 | 1,576 / 234 | 0.36 | `glassshards.jpg` |
| Desert scrub (a creosote-like bush on a sand mound; Mesas and Glass Desert) | 2,021,184 | 1,736 / 278 | 0.44 | `scrub.jpg` |

   Clay pictures (the normal map and occlusion only) `<name>-clay.jpg`, far models `<name>-far.jpg`, all ten together
   `lands8-all.jpg`. How to make or change a piece: `game/src/kits/README.md`.

### Numbers (test browser: software drawing, so the frame rates mean nothing; the triangle counts are real)
**The whole place at full detail** (the budget; the wall, far land and wind are counted in):
| Setting | Frostcrown Peaks | The Red Mesas | The Glass Desert | Home valley (the budget) |
| --- | --- | --- | --- | --- |
| Phone | 415 million | 448 million | 444 million | 432 million |
| Laptop | 968 million | 825 million | 824 million | 1.04 billion |
| 10M View | 1.61 billion | 1.26 billion | 1.26 billion | 1.78 billion |
All three land on the valley's Phone budget (96%, 104%, 103%). On Laptop and 10M View they are under it (Frostcrown
93% and 90%, the Mesas and the Glass Desert 79% and 71%), as Bogmire and the Heartwood are.

**Drawn each frame, seven spots each** (millions; the valley: Phone 1.2 to 2.4, Laptop 3.2 to 6.7, 10M View 5.4 to 13.0):
| Spot | Frostcrown: Phone / Laptop / 10M | Spot | Mesas: Phone / Laptop / 10M | Spot | Glass: Phone / Laptop / 10M |
| --- | --- | --- | --- | --- | --- |
| Start, on the snowfield | **1.14** / 3.01 / 7.09 | Start, on the mesa top | **1.25** / 3.21 / 7.51 | Start, on the sand | **1.26** / 3.15 / 6.93 |
| The ice town | **0.92** / 1.88 / 4.13 | The sun temple | **1.02** / 2.58 / 6.04 | The caravan town | **0.94** / 1.87 / 4.37 |
| The deep snowfield | **1.23** / 3.17 / 7.31 | Across the tableland | **1.28** / 3.13 / 7.35 | Among the dunes | **1.37** / 3.18 / 6.72 |
| Across the snow, looking back | **0.93** / 1.08 / 1.24 | Across the mesa, looking back | **0.80** / 0.91 / 1.14 | Across the desert, looking back | **1.32** / 3.17 / 7.36 |
| High on the peaks, looking in | **1.22** / 2.13 / 3.92 | On a high rim, looking in | **1.18** / 1.49 / 3.27 | On a mesa foot, looking in | **0.88** / 1.17 / 2.33 |
| The wall, up close | **0.75** / 0.92 / 1.24 | The wall, up close | **0.92** / 1.76 / 2.86 | The wall, up close | **1.05** / 1.93 / 3.26 |
| In the air over the peaks | **0.81** / 1.20 / 3.17 | In the air over the canyons | **0.75** / 1.09 / 3.28 | In the air over the glass | **0.84** / 1.16 / 3.16 |
**Phone stays under 1.8 million everywhere** (highest: 1.23 Frostcrown, 1.28 the Mesas, 1.37 the Glass Desert).
Load: Frostcrown 16.6 / 16.9 / 18.6 s, the Mesas 18.2 / 19.1 / 20.2 s, the Glass Desert 23.7 / 25.7 / 26.6 s (Phone /
Laptop / 10M View; Bogmire was 15.7 to 17.2). Page files 4.6, 5.5 and 4.0 MB. Numbers:
`tools/regionkit/out/frostcrown.bench.json`, `mesas.bench.json`, `glass.bench.json`.

**The edge, tested** (`tools/regionkit/edge_test.py`, game time): walking straight out and dashing every chance for
16 s at three places round each border, she was held 41 to 48 m in from Frostcrown's border (in the whiteout, among
the seracs), 37 m in from the Mesas' (at the foot of the canyon walls) and 45 to 50 m in from the Glass Desert's (in
the sandstorm); walking back she was 84 to 95 m in after 6 s. Never stuck. Gliding out and dashing for 45 s: stopped
439 and 248 m past Frostcrown's border, 212 and 483 m past the Mesas' and 242 m past the Glass Desert's; she never
landed outside, and "Call the airship?" came up every time (after 18 and 19 s, 25 and 20 s, and 38 s). One flight at
the Glass Desert ran into the foot of a red mesa that stands just outside the border there: the mesa itself stopped
her 50 m out, low down, and with her feet on its slope the call did not come in the 45 s (the call waits until she is
in the air, pushing out). Over open sand it works as everywhere else.
`tools/regionkit/out/<id>.edge.json`.

**The cut against the map:** the land keeps the map's shape square by square (40 m): 5.0 m on average off the map at
Frostcrown (the drifts, the crevasse field and the lip along the border), 2.2 m in the Glass Desert (the dunes), 37.8 m
in the Mesas, where the canyon walls rise in steps to 180 m inside the border on purpose (the wall's band is counted in).
Each dry place is lifted so all its ground stands 8 m and more over the game's water level (there is no water in them).

### Pictures
- Frostcrown: `tools/regionkit/shots/frostcrown-sheet.jpg` (on foot, from the air, at the wall, looking back from the
  wall, the wall from above, an ice wall, the crevasse field, the ice town's ledge); singles `frostcrown-*.jpg`; the
  phone screen `frostcrown-phone-screen.jpg`; **the same place on the map** `frostcrown-map.jpg`; the cut on the map's
  data `tools/regionkit/out/frostcrown-cut.png`; the whole place with the haze thinned `frostcrown-air-clear.jpg`.
- The Red Mesas: `mesas-sheet.jpg` (on foot, from the air, at the wall, looking back, the wall from above, the sun
  temple, a cliff dwelling, a butte, down in a canyon); singles, `mesas-phone-screen.jpg`, `mesas-map.jpg`,
  `out/mesas-cut.png`.
- The Glass Desert: `glass-sheet.jpg` (on foot, from the air, at the wall, looking back, the wall from above, a glass
  dune, the glass shards, the Old Burn); singles, `glass-phone-screen.jpg`, `glass-map.jpg`, `out/glass-cut.png`.
- The kit: `game/src/kits/shots/` (each piece in the game's light, its clay and far pictures, all ten together).

### For the map (the hub redraws the outlines)
The borders' points, in atlas pixels, anticlockwise: `tools/regionkit/out/frostcrown.border.json` (33 points),
`mesas.border.json` (29 points) and `glass.border.json` (94 points), `borderAtlas`. The region pages' world map has
them (`game/src/regions/aethermoor-small.js`, written by `worldmap.py`).

### Mirrormere, Bogmire and the Heartwood: the same
Rebuilt with this branch's region builder, their pages load with no errors and give exactly the numbers in their
bench files (Phone, whole place: 447,288,303, 436,835,386 and 446,703,301 triangles, the same to the triangle; the
land checks the same to the last digit). Every new hook below is optional and does nothing for a place without it.
Their pages in `play/` are left as they are on `main` (not rebuilt here, so this branch only adds to `play/`).

### Hooks for the hub
- **New, optional hooks in the shared region builder** (each marked `(lands8)` in the code; a place without them is
  cut and drawn exactly as before): `regions/region.js` (`dry`, `grassKind`, `paint`, `terrain`, `grassLook`,
  `valleyK`, `spawn`, `benchStops`), `regions/edge.js` (`storm`), `regions/map.js` (`mapColour`), `regions/play.js`
  (`pushNote`), `tools/regionkit/cut.py` (`spawnAt`, `lookAt`, `dry`), `kits/bake/bake.py` (photos from `kits/tex/`
  too), the kit viewer (`#lands8`, `?open`, `shine`). All written up in `tools/regionkit/README.md` ("A dry place").
- **Region ids:** `frostcrown`, `mesas`, `glass` (as in `game/src/edges/places.js`). The creatures' folders for them
  are `frostcrown`, `mesas` and `desert` (the Glass Desert's), so the Glass Desert's page wants `desert` for its
  creatures in `build.mjs`.
- **No water in these places:** `world.wlAt()` is the game's water level everywhere and all the ground stands above
  it, so nothing swims; a chapter's water (the oasis) would need its own.
- **The great altars' sites** (`world.sites`, levelled and clear): Frostcrown's observatory (`sites[1]`; the ice town
  is `sites[0]`), the Mesas' sun temple (`sites[0]`: the altar stands on the temple's platform, **1.6 m over the
  site**: `world.temple.top`), the Glass Desert's dry oasis (`sites[1]`; the caravan town is `sites[0]`).
- `game/src/edges/places.js`: unchanged (the three places' walls are its entries as the edges session wrote them).
- `game/src/regions/aethermoor-small.js` is written again by `worldmap.py` with the three new borders (if another
  lands session's branch also rewrites it, run `python3 tools/regionkit/worldmap.py` after the merge).
- New files: `tools/regionkit/sheet.py` (the report sheets), and `edge_test.py` takes `foot=` and `air=` (where round
  the border to test).

### Left, and for Chris
- **Frostcrown's border is a circle**, the snowfield and the rock round it. Cut along its snow line alone (the first
  try, 4.8 km²) it was too small for the budget, with only snow and heather to fill it. If the snow line reads better,
  it is one line in `tools/regionkit/regions.json` (`"kinds": ["snow"]`), and the place gets smaller and lighter.
- **Much of each place's budget is the cover close by**: the hoarfrost and heather at Frostcrown, the bunch grass and
  the scrub in the Mesas and the Glass Desert (open places have little else to carry it). Each has one number for it
  if the phone wants less (`HOAR`, `TUFT`, `SCRUB_K` in the place files and `kits/mesa/index.js`).
- **The Glass Desert loads slowest** (about 24 s in the test browser, against 16 for Bogmire): it is the biggest frame
  (4.4 km). Its Phone numbers hold.
- The hero ruins are later work, as the master list has them: Frostcrown's ice town and dead Moonwell and the
  observatory (the Moonwell lies outside this cut, at (3522, 645)), the Mesas' ten-sided tower (outside, at
  (3525, 1588)), the Glass Desert's caravan town and dry oasis (on the map they sit on a mesa outside the desert, so
  the sites are kept just inside, below it). The sites are levelled and waiting.
- Laptop and 10M View sit at 70 to 93% of the valley's budget: room for more if Chris's laptop benchmark shows it.

---

Branch `slip/lands8`. Opus 5.5 at high effort (extra-high for the model work if usage allows).

## The job
Cut **Frostcrown Peaks (8), the Red Mesas (9) and the Glass Desert (10)** out of the map with the region builder, the way the `lands` session made Bogmire Fen and the
Heartwood: land only, a walkable test page for each (`play/region-<place>.html`), with their walls, wind and far land.
Their creatures are built already (`creatures5` and `creatures8`); their chapters come in a later round.

1. **Cut each** with `tools/regionkit/` (its README; the lands report at the top of `docs/slips/lands.md` shows the
   newer steps: place files, `farland.sh`, `edge_test.py`). Shapes (`docs/regions.md`, `docs/lore/3-places.md`):
   Frostcrown, snowfields 1.8 to 2.6 km high, about 3 km, crevasses and a whiteout for its wall; the Red Mesas, mesa
   ground, about 2.5 km, canyon walls; the Glass Desert, open desert, about 4 km, a wall of sandstorm. The open places
   will want the region kit's `kind-patch`. Each lands on the valley's triangle budget (the builder's bench step).
2. **Their edges** from the edges' wall kit and the region kit's wind and far land; "Call the airship?" at each.
3. **The ground cover and kits they need** (`docs/assets.md` 5 and 6), by `CLAUDE.md`'s model rules (a very detailed
   source of a million triangles or more baked onto the game model, painted from images that already exist; a viewer
   page and screenshots): snow, ice walls and crevasses (Frostcrown); red rock mesas and canyon walls, and the cliff dwellings and sun
   temple ruins (the Red Mesas); glass dunes, sand and the sandstorm (the Glass Desert). New pieces go in `game/src/kits/` beside the lands session's.
4. **Phone budget:** every benchmark stop on Phone under 1.8 million triangles drawn (Chris's Pixel 7a).

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/design.md`, `docs/regions.md`, `docs/lore/3-places.md`, the
reports at the top of `docs/slips/lands.md`, `regionkit.md` and `edges.md`, `tools/regionkit/README.md`,
`game/src/kits/README.md`.

## You own
- Your places' entries in `tools/regionkit/regions.json` (add them at the end), their data and place files in
  `game/src/regions/`, their far land, their entries in `game/src/edges/places.js`, and new kit pieces in
  `game/src/kits/`. Another lands session works in the same folders this round: add, don't rewrite. A new cut method
  goes in as a new function; a change to how existing places are cut is a hook for the hub.
- `play/region-<place>.html` for your three.

## Done means
- For each place: the cut on the map (its border in gold), pictures from the air, on foot, at the wall and looking
  back, the same view on the map; load time and benchmark on all three settings, Phone under 1.8 million everywhere.
- Viewer screenshots of each new kit piece with its triangles (source and game) and MB.
- The borders' points for the map (`tools/regionkit/out/<id>.border.json`).
- Mirrormere, Bogmire and the Heartwood still the same (their pages load, same numbers).
- Report for the hub at the top of this slip; hooks for the hub; anything for Chris.
