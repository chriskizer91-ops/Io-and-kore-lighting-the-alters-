# Slip: lands5

## Report for the hub (November 30, 2026, `slip/lands5`) — done

**Play them:** `play/region-northwood.html`, `play/region-harvest.html`, `play/region-stormwall.html` (walk, jump, glide,
Moonleap, dash; Io and Kore; the wall, the wind, the far land and "Call the airship?"; no creatures or altars yet). All
three load with no errors on all three settings. The new kit pieces: `game/src/kits/kit-viewer.html#piece-<name>`.

### What was built
1. **Northwood** (region 5), cut with a new method, `ridge-walk`: the map is pine all round the spot with no water to
   bound it, so the border is "as far as you could walk before the ridges": the walk costs more the higher the ground
   climbs above the wood's middle height and the steeper it is, so the border pulls in to the ridge flanks and runs
   out along the low ground. 4.6 km² inside the border; pine 96%. **The wall:** the ground rises into a ridge (the
   kit's `ridge`, 60 m), pines planted too thick to pass for about 60 m along it, fallen trunks with their root plates up
   (the edges' deadfall). Inside: old tall pines shoulder to shoulder (a few birches), fallen pines across the needles
   (new piece), ferns, seven charcoal clearings. The great altar's grove, Eldergrove, is 2 km east on the map, outside
   this cut (see "Left").
2. **Harvest Downs** (region 6), the map's farmland (`kind-patch`), 3.1 km², farmland 94%. **A river round the vale**
   (new cut option `ring`: its water follows the lowest land just inside the border, so it runs gently downhill round the
   vale while the vale stays dry), 3 to 4 m deep, with the edges' current carrying you back to your bank, and the
   **high chalk downs** rising gently off the far bank (110 m). Inside: a **patchwork of fields**, each farm's rows at
   its own angle (`game/src/kits/farm/fields.js`): wild wheat with poppies and cornflowers, old corn taller than a witch,
   fallow meadow, stubble; the ground painted to match (warm gold-brown earth); **hedgerows** along the field lines.
   **Four farm sites**, levelled and cleared: the windmill on its rise, the great barn (with the strange light, violet,
   in its hayloft) and its farmhouse, the north farm, the east farm (farmhouses are the Heartwood's ruined house and
   roof, amber light in their windows; yard walls from the edges' ruin wall). Walls of barn, houses and mill are solid.
3. **The Stormwall** (region 7), cut with a new method, `coast-band`: the mainland within 820 m of the sea along 4.3 km
   of coast, and the sea 220 m out, so the border on that side runs on the water. 7.5 km² inside (2.1 of it sea).
   The map paints this coast as red mesa and desert; here (new cut option `remap`) it is **granite and sea heath**, and
   **the sea is the region's water** (shore, shingle beaches, a bed deepening to 12 m). The headlands rise to 760 m
   straight out of the water, coves between them, an islet off the north headland. **The wall, by side** (new: `side`
   on a wall layer): on the land side, sheer cliffs rising to the headlands' height (peaks and notches along the top,
   buttresses and bays at the foot) with the edges' rock faces along them; on the sea side the edges' sea stacks and
   the surf throwing you back. Inside: sea cliffs at the foot of the headlands' faces, shingle banks in the coves,
   a few sea stacks in the coves (new pieces, and the edges' stack).
4. **Eight new kit pieces**, each a very detailed source model baked onto a near and a far game model, painted from
   Chris's texture photos already in the repo (`game/src/edges/bake/tex/`), with viewer pictures:

| Piece | For | Source triangles | Game: near / far | MB | Picture (`game/src/kits/shots/`) |
| --- | --- | --- | --- | --- | --- |
| Wild wheat (stalks with ears, poppies, cornflowers) | Harvest Downs | 2,473,920 | 2,646 / 542 | 0.44 | `wheat.jpg` |
| Old corn (nine dry maize stalks, husked ears, tassels) | Harvest Downs | 2,143,008 | 1,800 / 310 | 0.38 | `corn.jpg` |
| Hedgerow (10 m of overgrown hawthorn, haws) | Harvest Downs | 3,718,080 | 1,992 / 252 | 0.86 | `hedgerow.jpg` |
| Great barn (flint walls, chalk quoins, roof frame) | Harvest Downs | 3,063,456 | 4,858 / 934 | 1.99 | `barn.jpg` |
| Windmill (stone tower mill, stock and one sail) | Harvest Downs | 2,120,544 | 3,744 / 652 | 1.38 | `windmill.jpg` |
| Sea cliff (granite face, sea notch, zoned lichens) | the Stormwall | 4,657,824 | 3,674 / 656 | 1.79 | `seacliff.jpg` |
| Shingle bank (storm beach, driftwood, wrack) | the Stormwall | 2,659,104 | 1,144 / 172 | 0.53 | `shingle.jpg` |
| Fallen pine (snapped stump, two lengths, fungi) | Northwood | 1,252,512 | 1,870 / 340 | 0.46 | `fallenpine.jpg` |

   All eight side by side: `game/src/kits/shots/lands5-all.jpg`. How they are made: `game/src/kits/README.md`.

### Numbers (test browser: software drawing, so the frame rates mean nothing; the triangle counts are real)
**The whole place at full detail** (the budget; the wall, far land and wind counted in):
| Setting | Northwood | Harvest Downs | The Stormwall | Home valley (the budget) |
| --- | --- | --- | --- | --- |
| Phone | 430 million | 431 million | 448 million | 432 million |
| Laptop | 976 million | 866 million | 1.03 billion | 1.04 billion |
| 10M View | 1.72 billion | 1.38 billion | 1.71 billion | 1.78 billion |

All three land on the valley's Phone budget (100%, 100%, 104%; Mirrormere 103%, Bogmire 101%, the Heartwood 103%).

**Drawn each frame, seven stops each** (millions, Phone / Laptop / 10M View):
| Northwood | | Harvest Downs | | The Stormwall | |
| --- | --- | --- | --- | --- | --- |
| Start, under the pines | **1.51** / 4.36 / 9.39 | Start, in the fields | **1.29** / 3.40 / 7.98 | Start, on the shingle | **1.34** / 2.89 / 5.80 |
| A charcoal clearing | **1.39** / 4.25 / 9.54 | The great barn | **1.06** / 2.59 / 6.07 | Swimming in the cove | **0.87** / 0.89 / 0.97 |
| Deep pines | **1.53** / 4.11 / 9.66 | The windmill | **1.11** / 2.96 / 7.15 | On the headland | **1.29** / 2.48 / 4.41 |
| Across the wood, looking back | **1.59** / 4.09 / 9.66 | Across the vale, looking back | **1.28** / 3.25 / 7.55 | Across the cove, looking back | **0.66** / 0.74 / 1.34 |
| Up on the ridge, looking in | **1.38** / 3.03 / 7.40 | Up on the downs, looking in | **1.23** / 3.24 / 7.66 | High on the cliffs, looking in | **1.29** / 2.72 / 5.45 |
| The wall, up close | **1.39** / 3.37 / 7.03 | The river, up close | **0.75** / 0.89 / 1.22 | The wall, up close | **1.38** / 3.03 / 5.91 |
| In the air over the pines | **1.11** / 2.61 / 5.32 | In the air over the vale | **0.76** / 1.21 / 3.35 | In the air over the coast | **0.83** / 1.14 / 2.30 |

**Phone stays under 1.8 million everywhere** (highest: 1.59 in Northwood). Load (Phone / Laptop / 10M View): Northwood
10.5 / 14.5 / 17.1 s, Harvest Downs 18.3 / 20.2 / 21.0 s, the Stormwall 26.5 / 27.2 / 28.0 s (its frame is the largest,
4.8 km, half of it sea). Page files 3.6 MB, 12.0 MB (the barn, windmill, farmhouses and crops), 6.6 MB. Numbers:
`tools/regionkit/out/<id>.bench.json`.

**The edge, tested** (`tools/regionkit/edge_test.py`, game time). On foot, walking straight out and dashing for 16 s at
three places round each border, she was held 37 to 38 m in from Northwood's border (in the thick pines), 48 to 50 m in
from Harvest Downs' (in the river) and 49 to 71 m in from the Stormwall's (at the cliffs' foot or in the surf); walking
back she was 44 to 88 m in after 6 s. Never stuck. Gliding out and dashing for 45 s: stopped 259 m past Northwood's
border, 165 m past Harvest Downs' and 341 m past the Stormwall's, never landed outside, and "Call the airship?" came up
after 19 s, 45 s and 14 s. (A glide started 70 m up over Northwood's ridge: 260 m out, the call after 18 s.)

**The cut against the map** (`world.measure()`): Northwood's border ridge 108 m (middle) above its lowest ground, highest
275 m; the ground 10 m off the map on average (the wall's ridge is raised on purpose). Harvest Downs: 7 m off the map
(the river's channel and the downs past it). The Stormwall: the land-side cliffs are raised to the headlands' height, so
its ground is 35 m off the map on average; everywhere else it follows the map.

### Pictures (`tools/regionkit/shots/`)
- Sheets: `northwood-sheet.jpg`, `harvest-sheet.jpg`, `stormwall-sheet.jpg` (on foot, from the air, at the wall,
  looking back, the wall from above, the place's own close-ups, the same place on the map).
- Singles `<id>-foot.jpg`, `-air.jpg`, `-air-clear.jpg`, `-wall.jpg`, `-wallIn.jpg`, `-wallAir.jpg`, `-back.jpg`, the
  phone screen `<id>-phone-screen.jpg`, **the same place on the map** `<id>-map.jpg`, the cut `<id>-0-cut-on-the-map-data.png`;
  close-ups: Northwood `-fallen`, `-clearing`, `-deep`; Harvest Downs `-mill`, `-barn`, `-wheat`, `-corn`, `-hedge`,
  `-farmAir`; the Stormwall `-cliff`, `-shingle`, `-stack`.

### For the map (the hub redraws the outlines)
The borders' points, in atlas pixels, anticlockwise: `tools/regionkit/out/northwood.border.json`, `harvest.border.json`,
`stormwall.border.json` (`borderAtlas`). The region pages' world map already has them (`worldmap.py` was run).

### Mirrormere, Bogmire and the Heartwood: unchanged
Rebuilt with the new hooks and measured again on all three settings: the whole place exactly as before (Phone 447, 437
and 447 million; Laptop 1,054, 839 and 867 million; 10M View 1,821, 1,314 and 1,421 million), and every stop within 0.003
million on Phone (within 0.11 million on the other two settings: the wind's drifting motes). Their pages
load with no errors. (Their page files changed only by the new hooks' few lines and the world map's three new borders.)

### Hooks for the hub (the merge: round 3's lands sessions add to the same files)
- **`tools/regionkit/regions.json`**: three entries at the end (`northwood`, `harvest`, `stormwall`).
- **`tools/regionkit/cut.py`**: new methods `ridge-walk` and `coast-band` (new functions/branches), new options `ring`
  and `remap` (only read when a region has them), and a window running off the map's edge is now filled with sea
  (Harvest Downs' window crosses the north edge; other regions' windows are unchanged, same cuts).
- **`game/src/regions/region.js`** (small, each a no-op for a place without it): `place.paint(...)` after the ground's
  paint; `place.stops(world, list)` for the benchmark stops; `place.sandColor` for the bare-ground colour (a uniform;
  default the old colour).
- **`game/src/regions/edge.js`**: a wall layer with `side` is placed only where `place.side(world, x, z, side)` says
  (the Stormwall).
- **`game/src/kits/ruins/glow.js`**: `windowGlow(houses, windows)` takes an optional list of openings (the barn's
  hayloft); default as before.
- **`game/src/edges/places.js`**: Northwood's pine and deadfall bands narrowed (0.94 and 0.93: the kit's 0.86 made a
  135 m belt of 127,000 pines on this cut, over the Phone budget at the ridge); Harvest Downs' downs moved to rise off
  the far bank (0.97 to 1.2, 110 m: at 0.95 to 1.0 they stood as a sheer curtain); the Stormwall's layers marked by
  `side`, cliff from 0.88. The region builder only reads the kit's water shapes; the land shapes (ridge, downs, cliff)
  are raised by each place file's `ground`. Documented in `tools/regionkit/README.md` ("What a place file can also give").
- **`tools/regionkit/shots_place.py`**: close-up views for the three. New: `game/src/regions/places/{northwood,harvest,
  stormwall}.js`, `game/src/kits/{farm,coast,pinewood}/`, `game/src/edges/farland_{northwood,harvest,stormwall}.js`.
- For the chapters: the sites are `world.sites` in Harvest Downs (windmill, great barn, north farm, east farm; the
  barn's hayloft light is `world.barnGlow`); the Stormwall's islet off the north headland suits the lighthouse and
  causeway; Northwood's charcoal clearings are `world._clear`.

### Left, and for Chris
- **Eldergrove** (Northwood's great altar grove in the lore) sits on the map 2 km east of the spot, outside this
  1.5 km-ish cut; the chapter can put the ring of oldest pines in one of the clearings, or the hub can move the spot.
- Not modelled yet (hero ruins, `docs/assets.md` 5): the chalk horse on the highest down, the barrows, Northwood's
  logging town and sawmill, the Stormwall's lighthouse, causeway, cove hamlets and twin towers.
- The Stormwall's land-side cliffs read as a great dark wall from the air; if Chris wants them more broken, it is the
  `ground` in `game/src/regions/places/stormwall.js`.
- On the big map the Stormwall still shows as red mesa and desert (the map's own colours); in the game it is granite
  and heath. The hub may want the map's colours there changed to match.
- Harvest Downs' page is the heaviest (12 MB) because it carries the barn, windmill, farmhouse and crop models.
- For Chris: do the fields' colours and the wild wheat feel right at night? And the Stormwall's coast as granite rather
  than red rock?

---

Branch `slip/lands5`. Opus 5.5 at high effort (extra-high for the model work if usage allows).

## The job
Cut **Northwood (5), Harvest Downs (6) and the Stormwall (7)** out of the map with the region builder, the way the `lands` session made Bogmire Fen and the
Heartwood: land only, a walkable test page for each (`play/region-<place>.html`), with their walls, wind and far land.
Their creatures are built already (`creatures5` and `creatures8`); their chapters come in a later round.

1. **Cut each** with `tools/regionkit/` (its README; the lands report at the top of `docs/slips/lands.md` shows the
   newer steps: place files, `farland.sh`, `edge_test.py`). Shapes (`docs/regions.md`, `docs/lore/3-places.md`):
   Northwood, deep pine, dense, about 1.5 km, trees too thick and ridges for its wall; Harvest Downs, ruined farms
   and patchwork fields, about 2.5 km, high downs and a wide river round the vale; the Stormwall, a slim band of high
   ground on the east coast (about 1 by 4 km) with the sea on one side, likely a new cut method for a coast or a ridge
   line (the region kit's README says how to add one). Each lands on the valley's triangle budget (the builder's bench step).
2. **Their edges** from the edges' wall kit and the region kit's wind and far land; "Call the airship?" at each.
3. **The ground cover and kits they need** (`docs/assets.md` 5 and 6), by `CLAUDE.md`'s model rules (a very detailed
   source of a million triangles or more baked onto the game model, painted from images that already exist; a viewer
   page and screenshots): wheat and corn fields, hedgerows, the ruined farms and a windmill (Harvest Downs); sea cliffs, sea stacks and
   shingle (the Stormwall); Northwood's pines from the home valley's kit, with fallen trunks and ridges. New pieces go in `game/src/kits/` beside the lands session's.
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
