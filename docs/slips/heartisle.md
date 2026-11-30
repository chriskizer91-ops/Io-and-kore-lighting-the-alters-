# Slip: heartisle

## Report for the hub (November 30, 2026, the `heartisle` session)

**Done** on branch `slip/heartisle`. Three pages to open (each one file, works offline, on a phone too):
- **`play/region-heartisle.html`** (29.5 MB): the Heartisle to walk: the island in the Hearthsea with Hearthstone Keep
  in ruin on it, the old road up from the drowned causeway, the sea and its current for a wall.
- **`play/heartisle-viewer.html`** (27.2 MB): every piece of the keep on its own with its numbers (and its far model,
  clay and close-up), the whole keep, the keep at night, the greatest altar dark and lit. On a phone the list of pieces
  folds behind one **Pieces ▾** button, and the numbers open when the name is tapped.
- **`play/creatures-heartisle.html`** (14.9 MB): the Heartisle's creatures, cursed and freed, day and night, every move
  a button (the creatures viewer's controls).

### For Chris, in plain words
- The last island is built. It is about 2 km across, open grass, the sea all round. You cannot swim off it: the
  current pushes you back. Fly too far and the airship asks if you want to leave.
- Hearthstone Keep stands on it in ruin: a ring wall with ten round towers (every other one broken), each tower
  looking toward one of the ten great altars; the great hall in the middle; the keep's own tall tower behind it; the
  long hall of hats and veils with the First Coven's statues in its niches (hooded and veiled, no face); and the old
  causeway running out to sea under the water, its stones just awash.
- The greatest altar is in the great hall: a ten-sided star floor with ten arches round it meeting in one crown, each
  arch in the stone of the region it faces with that region's flowers at its foot. Dark it is pale stone and gold;
  lit, its gold lines, moons and stars glow. For the chapter: light a brazier on every tower and turn its mirror to the
  star, and when all ten beams meet the altar lights (picture: `heartisle-keep-air-lit.jpg`, the ten beams).
- The creatures: wild ponies, swans and hares; **the Hearth Swan**, a great black swan with embers smouldering in its
  feathers (freed, it is Io's spirit: it flies low with both witches on its back and rains healing light); and **the
  Gnaw's Cold Heart**, a serpent of threads wound round the Heartfire's glowing root, biting it, its cold heart of ice
  hanging in its coils. At the end it pulls itself through a door of threads; cut loose, the root blazes gold.
- On a phone it stays under the limit everywhere: the most drawn at any stop is **1.25 million** (the limit is 1.8).

### Pictures (`docs/slips/heartisle/`)
- **The land:** `heartisle-air.jpg`, `heartisle-air-clear.jpg` (from the air), `heartisle-foot.jpg` (on foot, on the old
  road), `heartisle-wall.jpg`, `heartisle-wallIn.jpg`, `heartisle-back.jpg`, `heartisle-wallAir.jpg` (the sea wall: the
  current, the low rocks in the race), `heartisle-phone-screen.jpg`, `heartisle-map.jpg` (on the Aethermoor map, its
  border in gold).
- **The keep in the land:** `heartisle-keep-air.jpg`, `heartisle-road.jpg` (walking up to it), `heartisle-statues.jpg`
  (the hall of hats and veils), `heartisle-hall.jpg` (the great hall, the altar dark), `heartisle-wallwalk.jpg` (on the
  ring wall), `heartisle-causeway.jpg` (the drowned causeway, looking back), `heartisle-rite.jpg` (the altar lit, the
  towers' beams coming in), `heartisle-keep-air-lit.jpg` (the Rite of Ten Roots done).
- **The keep's models:** `keep_pieces.jpg` (all eleven pieces, a clay proof, a far model and two close-ups), `keep.jpg`,
  `keep-night.jpg`; **the altar:** `altar.jpg` (dark), `altar-lit.jpg`, `altar-close.jpg`.
- **The creatures:** `<key>_close.jpg` (cursed and freed, night and day) and `<key>_moves.jpg` (every move) for `pony`,
  `swan`, `hare_isle`, `hearthswan`, `hearthswan_spirit`, `coldheart`; clay proofs `hearthswan_clay.jpg`,
  `pony_clay.jpg` (source model, game model plain, game model wearing the bake).
- **Phone:** `phone_creatures.jpg`, `phone_keepviewer.jpg`, `heartisle-phone-screen.jpg`.

### The land
- Cut by the region kit with a new way for an island (`tools/regionkit/island.py`, regions.json `"method": "island"`):
  the map's island round the keep is much bigger than 2 km (about 15 km² of land), so the keep's end of it is made an
  island of its own: a strait of strong current 700 m wide cuts it off, the coast falls to the sea over 420 m, and the
  spit running north from the keep is sunk into a bar a couple of metres down (the drowned causeway lies on it).
- **2.42 km² of land, 4.4 km² in all** (the rest is the sea out to the wall), 3,280 m frame, the keep on its site.
- The wall (`game/src/edges/places.js`, the heartisle entry): the shore drops away, low sea stacks in the race, and a
  current that walks a swimmer back. **Edge test** (`tools/regionkit/edge_test.py`): on foot she is held 52 to 55 m in
  from the border at all three places tried and walks back in; in the air she glides at most 405 m past the border,
  never lands outside, and the airship asks after 16.6 s.
- Benchmark (`tools/regionkit/bench.py heartisle`; software drawing, so frames a second are only for comparing):

| | Phone | Laptop | 10M View |
|---|---|---|---|
| Load (the valley's) | 21.9 s (27.1) | 22.5 s (25.9) | 23.5 s (31.3) |
| Whole region (the valley's budget) | 428 M (432 M) | 1,044 M (1,045 M) | 1,754 M (1,780 M) |
| Most drawn at a stop | **1.25 M** | 3.15 M | 7.05 M |

| Stop (millions drawn: Phone / Laptop / 10M View) | | | |
|---|---|---|---|
| Start, at the causeway's foot | 1.15 | 2.73 | 6.24 |
| Swimming in the Hearthsea | 0.92 | 1.53 | 3.53 |
| In the great hall, at the altar | 1.04 | 1.34 | 3.19 |
| On the ring wall, looking in | 0.97 | 1.05 | 1.39 |
| On the drowned causeway, looking back | 0.85 | 0.88 | 0.91 |
| Across the island, looking back | 1.25 | 3.15 | 7.05 |
| The current, up close | 0.63 | 0.64 | 0.64 |
| In the air over the keep | 0.85 | 1.59 | 4.26 |

- The keep counts in the whole: 259,634 triangles for the altar, the ten statues and the ten braziers, plus the 65 baked
  pieces as kinds. The grass is 0.94 of the valley's so the whole sits inside the valley's budget.

### Hearthstone Keep (`game/src/heartisle/`)
Every piece built as CLAUDE.md asks: a detailed source model (2 to 12.5 million triangles) baked onto a near and a far
game model, painted from photos that already exist (the edges session's stone photos: `wilds_boulder_stone`,
`eldergrove_ruin_stone`, `shared_stone_ashlar`, `shared_stone_wall_rough`, `shared_rock_cliff`, `thorn_moss_ground`,
`wick_leaf_canopy`), with coursed blocks, mortar, grime, moss, and sea weed and salt below the tide line. Each has its
own viewer page and pictures. The plan is `layout.mjs`; `keep.js` sets it on the site.

| Piece | Source | Game near | Far | MB | In the keep |
|---|---|---|---|---|---|
| Curtain wall | 8,532,000 | 4,076 | 934 | 2.20 | 4 |
| Curtain wall (walk whole) | 6,978,240 | 4,048 | 926 | 2.34 | 5 |
| The gate | 11,893,824 | 3,564 | 866 | 1.94 | 1 |
| Tower (whole) | 6,498,432 | 6,000 | 900 | 1.47 | 5 |
| Tower (broken) | 3,888,000 | 5,920 | 970 | 1.92 | 5 |
| Great hall, a wall and its window | 11,702,016 | 2,702 | 556 | 1.85 | 6 |
| Great hall, a broken wall | 6,976,224 | 2,724 | 536 | 1.76 | 3 |
| Great hall, the north wall and its door | 12,485,952 | 2,690 | 536 | 2.07 | 1 |
| The keep tower | 5,156,352 | 6,712 | 1,096 | 2.12 | 1 |
| Hall of hats and veils (one bay) | 9,974,592 | 3,764 | 800 | 2.17 | 5 |
| The drowned causeway (one length) | 2,066,688 | 2,032 | 476 | 0.99 | 29 |
| **The greatest altar's canopy** (one bay and the crown) | 3,210,912 | 10,390 | 1,304 | 0.68 | 1 (the bay ten times) |

- The ring: radius 105 m, towers 24 m (broken ones 17.5 m), walls 12 m with a walk at 10.2 m you can stand on, the
  gate on the north stretch toward the road. The great hall 22 m across, its walls set apart at the ten corners so the
  towers' beams reach the star; the statues' hall runs north between two of the beams.
- **The greatest altar** (`altar.js`): the dais is the altars kit's own greatest star floor (7,632 triangles, baked from
  38.8 million, read only from `altars2/`), 1.2 times as big; the canopy is new: ten piers, ten arches (arch k toward
  tower k, in tower k's region's stone and metal), one crown 24.6 m up, with the kit's lanterns, candles, roots, brass
  sky and a hanging ten-pointed star, and each region's touch at its arch's foot. 143,924 triangles near, 20,292 far.
- **Things you can stand on:** the dais steps, the wall walk and tower tops, the causeway's paving (the place's floor).
- **The Rite of Ten Roots** (for the chapter): `world.place.keep.rite.light(k)`, `.aimIn(k)` (turns tower k's mirror
  to the star), `.solved()`, `.onSolved = fn`, `.all()`; when all ten are lit and aimed the altar kindles over 6 s.
  `KEEP.altar.setLit(0..1)`, `.light(sec)`, `.rest()` (the save pulse). Braziers are the props session's `Brazier`.

### The creatures (`game/src/creatures2/heartisle/`, a block at the end of `catalog.js` and `defs.js`)

| Creature | Source | Game | MB | Moves |
|---|---|---|---|---|
| Wild pony | 1,906,840 | 31,118 | 1.51 | stand, walk, run, attack (a buck), flinch, calmed, thank-you (a bow), grazing |
| Swan | 1,805,548 | 27,046 | 1.32 | stand, Swim, Fly, Threaten and hiss, flinch, calmed, thank-you, Dabbling |
| Brown hare | (Harvest Downs' own, reused) | 35,686 | 1.52 | as Harvest Downs' |
| **The Hearth Swan** (great beast) | 5,052,888 | 35,058 | 2.91 | the swan's, plus **Throw embers** |
| The Hearth Swan, Io's spirit | (the same model, lit from within) | 35,058 | | stand, **Carry and heal** |
| **The Gnaw's Cold Heart** | the root 6,190,896 | 124,770 drawn (root 12,850 + threads) | 3.05 | stand, Gnaw the root, Constrict, Lash a coil, flinch, Through the door, cut loose |

- The swans float low in the water (their feet out of sight under it) and fly with the neck stretched out; the Hearth
  Swan's embers smoulder along its folded feathers and burn gold when freed.
- The Cold Heart is fought like the False Moon, in three parts: `me.parts.coils` (blades), `.spokes` (spells), `.heart`
  (a great ritual), each cut away with `me.cut(name)`. "Through the door" is the ending: the door of threads opens, it
  unwinds off the root and pulls itself through.
- The spirit has two seats on its back for the game to set Io and Kore on: `me.seats[0]` (Io, in front) and `[1]`.

### Hooks (lines outside this slip's own files, all small and only for places that ask for them)
- `game/src/regions/region.js` (4 lines): an island's water counts as sea (`data.island`); a place may paint its own
  marks (`place.paint`), set its own benchmark stops (`place.benchStops`), and add its own triangles to the count
  (`place.extraTris`).
- `game/src/regions/play.js` (6 lines): a place may give things to stand on (`place.floor`), its own update each frame
  (`place.update`), and a benchmark stop may give its height (`y`).
- `tools/regionkit/cut.py`: the `island` method and a spawn given by hand; `tools/regionkit/farland.sh` makes the far
  land from the same reshaped map; new `tools/regionkit/island.py`.
- **The map:** `map/aethermoor-map.html` still shows the big island. To match the region, a `tools/mapedit/` script
  should run `python3 tools/regionkit/island.py heartisle --map-out <map>` on Coven's map (it changes only the heights
  and kinds round the Heartisle). The map's own little keep at (2340, 1240) can stay.
- `altars2/` is read only: used as it is (the greatest layout's floor, steps and centre stone; `stoneMaterial`,
  `REGIONS`, the props' touches, lantern, sky ring, roots, star). Nothing needed changing there.
- A bug to know about in `game/src/props/baked.js`: a **clone** of `propMaterial` gets copies of its textures that
  never see the maps arrive (it draws flat). The altar points its clones back at the shared textures; other places
  that clone it will need the same.
- The creatures viewer (`creatures5`'s, copied) fades its water out at 1 m from the middle whatever the beast's size;
  the copy here fades at the pool's own size.
- **Placing the creatures in the land** is the chapter's: the ponies on the grass inside the ring, swans and the Hearth
  Swan by the drowned causeway, hares along the ring wall. The Cold Heart's room **under the keep is not built**.

### Left, or for the next round
- The Cold Heart's room under the great hall (an undercroft or cave round the root).
- The pony's mane stands up in a fan when it grazes or bows.
- The statues of the First Coven are small and dark in the hall of hats and veils by night; a lamp there would help.

### Choices for Chris
1. How do the witches get down to the Cold Heart: stairs from the great hall into a cave round the root, or the hall
   floor breaking open under the altar when it is lit?
2. The island is the keep's end of the map's big island, cut off by a strait of current. Keep it so, or make the map's
   island itself smaller?

## The slip

Branch `slip/heartisle`. Opus 5.5 at extra-high effort if usage allows, otherwise high.

## The job
Build what the last place needs, **the Heartisle** (Chapter XI, The Eleventh Altar; `docs/lore/3-places.md` 11,
`2-chapters.md` XI, `5-encounters.md`, `docs/assets.md`), so its chapter can be made in the next round:

1. **Its land:** cut it with the region builder (`tools/regionkit/`, the lands report shows the steps): the island in
   the Hearthsea, open grass, the sea with currents too strong to swim for its wall, about 2 km. The map already builds
   Hearthstone Keep's ring wall with ten towers at (2340, 1240). A walkable test page: `play/region-heartisle.html`.
2. **Hearthstone Keep, in ruin:** the ring wall, the ten towers (each facing one of the ten great altars), the keep and
   its great hall, the drowned causeway, the First Coven's hall of hats and veils (the `props` session's statues: no
   face ever shows), by `CLAUDE.md`'s model rules.
3. **The greatest altar:** the grandest version of the great altars' shared design (`game/src/altars2/`): a ten-sided
   dais in the keep's great hall, ten arches, one toward each region, meeting in one crown overhead, a piece of each
   region's touch on each arch. Its lit and dark looks.
4. **Its creatures** (the creatures sessions' way: `game/src/creatures2/README.md`): wild ponies, swans, hares; the
   great beast **the Hearth Swan** (a great black swan whose wings carry embers; freed, a spirit that carries both
   witches and heals them as it flies); the Gnaw's **Cold Heart** (Chris), coiled round the Heartfire's root under the
   keep and gnawing at it, wearing no stolen thing.
5. **Phone budget:** every benchmark stop on Phone under 1.8 million triangles drawn.

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/design.md`, `docs/lore/`, `docs/assets.md`, the reports at the
top of `docs/slips/lands.md`, `altars.md`, `creatures.md`, `creatures5.md`, `props.md`.

## You own
- The Heartisle's entry in `tools/regionkit/regions.json` (at the end), its data and place files in `game/src/regions/`,
  its far land and its entry in `game/src/edges/places.js` (two lands sessions work in the same folders: add, don't
  rewrite).
- New `game/src/creatures2/heartisle/` and your block at the end of `creatures2/catalog.js` and `defs.js`, marked with
  this slip's name; your own viewer page `play/creatures-heartisle.html`.
- New `game/src/heartisle/` for the keep, the towers and the greatest altar (the altars kit in `altars2/` is read only:
  the lines it would need are hooks), and `play/region-heartisle.html`.

## Done means
- Pictures of the island from the air and on foot, the keep and towers, the greatest altar dark and lit, every creature
  cursed and freed with its moves, and the Cold Heart; source and game triangles and MB for each model.
- Load time and benchmark on all three settings for the land; Phone under 1.8 million everywhere.
- Report for the hub at the top of this slip; hooks; anything for Chris.
