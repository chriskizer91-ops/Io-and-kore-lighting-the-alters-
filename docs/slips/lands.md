# Slip: lands

## Report for the hub (November 29, 2026, evening, `slip/lands`) — done

**Play them:** `play/region-bogmire.html` and `play/region-heartwood.html` (walk, jump, glide, Moonleap, dash; Io and
Kore; the wall, the wind, the far land and the airship call; no creatures or altars yet). Both load with no errors on
all three settings. The new kit pieces: `game/src/kits/kit-viewer.html` (`#all`, `#piece-<name>`, `#house`).

### What was built
1. **Bogmire Fen** (region 3), cut with the region kit as a `kind-patch` of fen and channels, kept to flat ground
   (a new `rise` limit, so the border stops where the land starts to climb: the north side follows the fen's own edge).
   6.9 km² inside the border (the valley is 3.1, Mirrormere 5.2): open, almost flat, so it is the largest. 73% fen,
   26% channels and pools. **Its water is black water**: every channel and pool of the map holds it, the surface
   following the flat land gently downstream (3 m to 14 m on the map), peat-dark with little sky in it. The fen
   ground is low peat banks, tussocks and the odd drier hummock just above the water; a few birches and the odd willow.
   **The dark heart** (the great altar's peat island) is kept as a dry, cleared site at (1800, 2385).
2. **The Heartwood** (region 4), cut with a new method, `lake-basins`: four small lakes and all the land that drains
   into any of them, so the border sits on the ridge lines round the group. 3.1 km² (dense, so smaller). Pine 37%,
   broadleaf 30%, lakes 23%. **Each lake sits at its own level** (30, 36, 47 and 59 m on the map), the green lakes.
   The trees grow enormous (oaks 1.35 to 1.85 times the valley's). **Four ruin sites**, levelled and cleared: the
   walled town (eight ruined houses along a street, four with what is left of their roofs, a broken town wall round
   it), the chapel, the fallen belfry and the lakeside houses. **The strange light burns in every window and doorway**
   (amber in some houses, violet in others, slowly breathing). The houses' walls are solid: you walk in at the door.
3. **Their edges**, from the edges' kit: the wall on foot placed along each region's own border (Bogmire: deep black
   water, drowned thickets and drowned stumps, a current dragging you back; the Heartwood: ancient trunks shoulder to
   shoulder, briar between them, the old town walls), the wind in the air (the edges' numbers: 1.4 m/s at the wall,
   25 m/s halfway to the hard limit), its mist and drifting seeds, the far land past the frame out to 22 km (cut from
   the map round each place, `make_farland.py`), and "Call the airship?".
4. **Six new kit pieces**, each a very detailed source model baked onto a near and a far game model, painted from
   Chris's texture photos (the same ones the wall kit uses), each with viewer pictures:

| Piece | Source triangles | Game: near / far | MB | Picture |
| --- | --- | --- | --- | --- |
| Reed bed (42 stems, leaves, purple-brown plumes, a mound of old stems) | 2,075,328 | 1,498 / 346 | 0.35 | `game/src/kits/shots/reedbed.jpg` |
| Bulrushes (strap leaves, velvet heads, one gone to fluff) | 1,030,464 | 1,202 / 330 | 0.18 | `bulrush.jpg` |
| Peat bank (a cut bank in two steps, bedding, spade marks, bog oak, turf) | 2,007,648 | 1,658 / 318 | 0.22 | `peatbank.jpg`, `peatbank-clay.jpg` |
| Lily pads (eleven pads, two white lilies, a bud) | 4,018,752 | 1,014 / 124 | 0.29 | `lilypads.jpg` |
| Ruined house (two storeys, gable, door, five windows, rubble) | 3,480,192 | 4,352 / 818 | 1.99 | `ruinhouse.jpg`, `ruinhouse-clay.jpg` |
| Ruined roof (ridge beam, rafters, slates and moss) | 1,337,184 | 1,496 / 258 | 0.33 | `ruinroof.jpg`, `house-with-light.jpg` |

   The black water is a look on the water, not a model. How to make or change a piece: `game/src/kits/README.md`.

### Numbers (test browser: software drawing, so the frame rates mean nothing; the triangle counts are real)
**The whole place at full detail** (the budget; the wall, far land and wind are counted in):
| Setting | Bogmire Fen | The Heartwood | Home valley (the budget) |
| --- | --- | --- | --- |
| Phone | 437 million | 447 million | 432 million |
| Laptop | 839 million | 867 million | 1.04 billion |
| 10M View | 1.31 billion | 1.42 billion | 1.78 billion |
Both land on the valley's Phone budget (101% and 103%; Mirrormere 101%). On Laptop and 10M View they are under it.

**Drawn each frame, seven spots each** (millions; the valley: Phone 1.2 to 2.4, Laptop 3.2 to 6.7, 10M View 5.4 to 13.0):
| Spot | Bogmire: Phone / Laptop / 10M | Spot | Heartwood: Phone / Laptop / 10M |
| --- | --- | --- | --- |
| Start, on the peat | **1.34** / 3.22 / 7.59 | Spawn on the shore | **1.26** / 2.71 / 5.24 |
| Wading the channels | **1.30** / 3.30 / 7.82 | Swimming in a green lake | **1.62** / 4.98 / 12.55 |
| Reed beds | **1.24** / 2.78 / 6.98 | Deep old forest | **1.33** / 3.44 / 8.20 |
| Across the channels, looking back | **1.27** / 2.21 / 3.88 | Across the lake, looking back | **0.90** / 1.44 / 1.88 |
| A peat hummock, looking in | **1.08** / 1.76 / 3.56 | High ground, looking in | **1.45** / 3.43 / 7.54 |
| The wall, up close | **0.94** / 0.96 / 0.98 | The wall, up close | **1.52** / 2.70 / 5.12 |
| In the air over the fen | **0.85** / 1.27 / 2.56 | In the air over the lakes | **0.82** / 1.39 / 2.95 |
**Phone stays under 1.8 million everywhere** (highest: 1.34 Bogmire, 1.62 the Heartwood's lake). Load: Bogmire 15.7 /
16.7 / 17.2 s, the Heartwood 11.0 / 11.2 / 11.9 s (Phone / Laptop / 10M View). Page files 5.1 MB and 7.4 MB. Numbers:
`tools/regionkit/out/bogmire.bench.json`, `heartwood.bench.json`.

**The edge, tested** (`tools/regionkit/edge_test.py`, game time): walking straight out and dashing every chance for
16 s at three places round each border, she was held 50 to 51 m in from Bogmire's border (in the black water, among
the thickets) and 37 to 49 m in from the Heartwood's; walking back she was 74 to 84 m in after 6 s. Never stuck.
Gliding out and dashing for 45 s: stopped 248 m past Bogmire's border and 309 m past the Heartwood's, never landed
outside, and "Call the airship?" came up (after 36 s and 25 s). `tools/regionkit/out/<id>.edge.json`.

**The cut against the map:** Bogmire's map water inside 0.04 km² of lake plus 26% channels; the border's ground is
10 m (middle) above the fen's lowest water, highest 22 m. The fen is pulled down toward its water on purpose ("almost
flat"), so its ground sits on average 8.9 m off the map's (square by square). The Heartwood's ridge is 192 m above its
main lake (highest 330 m); 6.3 m on average off the map (the lake bowls and banks at four levels, and the lip along
the border; Mirrormere measured the same way is 5.5 m).

### Pictures
- Bogmire: `tools/regionkit/shots/bogmire-sheet.jpg` (on foot, from the air, at the wall, looking back from the wall,
  the wall from above, reed beds, lily pads, the whole fen); singles `bogmire-*.jpg`; the phone screen
  `bogmire-phone-screen.jpg`; **the same place on the map** `bogmire-map.jpg`; the cut `bogmire-0-cut-on-the-map-data.png`.
- The Heartwood: `tools/regionkit/shots/heartwood-sheet.jpg` (on foot, from the air, at the wall, looking back, the
  wall from above, the walled town with light in its windows, the town from above, the chapel); singles
  `heartwood-*.jpg`, `heartwood-phone-screen.jpg`, `heartwood-map.jpg`, `heartwood-0-cut-on-the-map-data.png`.
- The kit: `game/src/kits/shots/` (each piece in the game's light, the clay pictures, all pieces together).

### For the map (the hub redraws the outlines)
The borders' points, in atlas pixels, anticlockwise: `tools/regionkit/out/bogmire.border.json` (65 points) and
`heartwood.border.json` (37 points), `borderAtlas`. The region pages' world map already has them
(`game/src/regions/aethermoor-small.js`, written by `worldmap.py`). On the big map the old ten-sided outline still
shows (`bogmire-map.jpg`).

### Hooks for the hub
- Everything is in `tools/regionkit/README.md` ("A region with a place file", "Hooks for the hub"). In short: a
  region may have `game/src/regions/places/<id>.js`; then `new RegionWorld(scene, Q, data, place)`, and
  `RegionEdge` (`game/src/regions/edge.js`): `build`, `step(w, dt, want)` in `stepWitch`, `update(...)` and
  `updateWall(...)` in the loop, `onAirship`. `game/src/regions/play.js` shows every line.
- **Water at several levels:** wherever main.js uses `WL` for a witch (swimming, the ground she stands on, the
  camera), use `world.wlAt(x, z)` in a region. Mirrormere is unchanged (one level; checked: same numbers as `main`).
- `chapter2`'s page: Bogmire's and the Heartwood's creatures and altars go on these lands; the great altars' sites are
  kept: the fen's dark heart (`world.sites[0]`), and in the Heartwood the chapel ("under the ruined chapel").
- In `game/src/edges/places.js` I changed only Bogmire's entry: the drowned thickets from 0.93 (was 0.88) every 7 m
  (was 6) and the stumps from 0.95 every 9 m (was 7), so the wall fits the Phone budget on this large fen.
- New files: `tools/regionkit/farland.sh` (the far land for a place, after each cut), `shots_place.py`, `edge_test.py`.

### Left, and for Chris
- The ruins are ruined town houses (with and without roofs) and the town walls; the chapel is a bigger house for now.
  The hero ruins (Dawnroost's chapel and fallen belfry, Bogmire's drowned stilt town, which lies outside this cut at
  (1752, 2512)) are still later work (`docs/assets.md` 5).
- The Heartwood's wall is heavy at near detail (133 million of its 447): standing at it on Phone draws 1.52 million,
  so it holds; if the phone dips there, its briar can be spaced wider.
- Laptop and 10M View sit at about 80% of the valley's budget in both places: room for more if Chris's laptop
  benchmark (Nov 30) shows it.
- For Chris: the fen's water is very dark (black water, as the lore says); if it reads too dark on the phone, it is
  one number in `game/src/regions/places/bogmire.js` (`water`).

---

Branch `slip/lands`. Opus 5.5 at high effort (extra-high for the model work if usage allows).

## The job
Cut the next two places out of the map with the region builder, the way Mirrormere was made:
**Bogmire Fen** (Chapter III, Lamps of the Black Fen) and **the Heartwood** (Chapter IV, The Tolling). Land only:
walkable test pages like `play/region-mirrormere.html`. Their creatures are already built; the `chapter2` session is
making the page that will bring creatures and altars into every place.

1. **Cut each** with `tools/regionkit/` (its README: about six commands a region). Bogmire: `kind-patch` on fen and
   river, about 3 km, open and almost flat. The Heartwood: mixed old forest with small lakes, about 1.5 km, dense, with
   Coven's towns as ruins (`docs/regions.md`, `docs/lore/3-places.md` 3 and 4). Each lands on the valley's triangle
   budget (the builder's bench step).
2. **Their edges:** the wind, the walls on foot from the edges' wall kit (Bogmire: deep black water, drowned thicket
   and drowned stumps; the Heartwood: ancient trunks, briar, ruin walls), and the far land (`make_farland.py`).
3. **The ground cover they need**, as new kits built by `CLAUDE.md`'s model rules (a very detailed source of a million
   triangles or more baked onto the game model, painted from images that already exist; a viewer page and screenshots):
   Bogmire's reed beds, bulrushes and peat banks, lily pads and black water (`docs/assets.md` 6); for the Heartwood,
   the home valley's oak, birch, pine and fern kits, plus broken ruin walls and roofs of Coven's towns with the
   strange light in their windows (`docs/assets.md` 5).
4. **Phone budget:** Chris's Pixel 7a is smooth up to about 1.8 million triangles drawn (`docs/design.md`, Budget).
   Every benchmark stop on Phone stays under that.

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/design.md`, `docs/regions.md`, the reports at the top of
`docs/slips/regionkit.md` and `docs/slips/edges.md`, `tools/regionkit/README.md`.

## You own
- `tools/regionkit/`, `game/src/regions/` (the builder, its data files, its test page), new `game/src/kits/`.
- In `game/src/edges/`: `places.js` entries and far-land data for Bogmire and the Heartwood only.
- `play/region-bogmire.html`, `play/region-heartwood.html`.

## Done means
- For each place: the cut on the map (its border in gold), pictures from the air, on foot, at the wall and looking
  back, the same view on the map; load time and benchmark on all three settings, Phone under 1.8 million everywhere.
- Viewer screenshots of each new kit piece with its triangles (source and game) and MB.
- The borders' points for the map (the hub redraws the map's outlines).
- Report for the hub at the top of this slip; hooks for the hub.
