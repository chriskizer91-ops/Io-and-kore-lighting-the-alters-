# The region kits (`game/src/kits/`)

What grows and stands in a region beyond the home valley's own kits (`game/src/geo.js`). Every piece is made the way
`CLAUDE.md` asks: a very detailed source model built in code (a million triangles or more), baked onto a light game
model (a near and a far version sharing one texture layout), painted from Chris's texture photos (the same photos the
edges' wall kit uses, `game/src/edges/bake/tex/`). The bake is the edges' own (`game/src/edges/bake/`, its README),
run from here: `game/src/kits/bake/bake.mjs` and `bake.py` are that bake pointed at this folder (plus one repair: a
vertex whose direction comes out empty gets its triangles' mean, as an empty one turns the screen black under bloom).

## The pieces
| Piece (source) | For | Source triangles | Near | Far | MB |
| --- | --- | --- | --- | --- | --- |
| Reed bed (`bake/pieces/reedbed.mjs`) | Bogmire Fen | 2,075,328 | 1,498 | 346 | 0.35 |
| Bulrushes (`bulrush.mjs`) | Bogmire Fen | 1,030,464 | 1,202 | 330 | 0.18 |
| Peat bank (`peatbank.mjs`) | Bogmire Fen | 2,007,648 | 1,658 | 318 | 0.22 |
| Lily pads (`lilypads.mjs`) | Bogmire Fen (and any still water) | 4,018,752 | 1,014 | 124 | 0.29 |
| Ruined house (`ruinhouse.mjs`) | the Heartwood | 3,480,192 | 4,352 | 818 | 1.99 |
| Ruined roof (`ruinroof.mjs`) | the Heartwood | 1,337,184 | 1,496 | 258 | 0.33 |
| Wild wheat (`wheat.mjs`) | Harvest Downs | 2,473,920 | 2,646 | 542 | 0.44 |
| Old corn (`corn.mjs`) | Harvest Downs | 2,143,008 | 1,800 | 310 | 0.38 |
| Hedgerow (`hedgerow.mjs`) | Harvest Downs | 3,718,080 | 1,992 | 252 | 0.86 |
| Great barn (`barn.mjs`, plan `farm/layout.mjs`) | Harvest Downs | 3,063,456 | 4,858 | 934 | 1.99 |
| Windmill (`windmill.mjs`) | Harvest Downs | 2,120,544 | 3,744 | 652 | 1.38 |
| Sea cliff (`seacliff.mjs`) | the Stormwall | 4,657,824 | 3,674 | 656 | 1.79 |
| Shingle bank (`shingle.mjs`) | the Stormwall | 2,659,104 | 1,144 | 172 | 0.53 |
| Fallen pine (`fallenpine.mjs`) | Northwood | 1,252,512 | 1,870 | 340 | 0.46 |

Harvest Downs' farmhouses reuse the Heartwood's ruined house and roof, its yard walls the edges' ruin wall; the
Stormwall's sea stacks in the coves are the edges' baked stack; Northwood's thick pines are the valley's own pine.
| Snow drift (`snowdrift.mjs`) | Frostcrown Peaks | 1,771,200 | 1,148 | 226 | 0.24 |
| Ice wall (`icewall.mjs`) | Frostcrown Peaks | 5,487,552 | 3,434 | 560 | 0.40 |
| Crevasse (`crevasse.mjs`) | Frostcrown Peaks | 8,896,608 | 3,316 | 490 | 0.42 |
| Canyon wall (`canyonwall.mjs`) | the Red Mesas | 6,964,128 | 3,348 | 548 | 0.37 |
| Butte (`butte.mjs`) | the Red Mesas | 4,164,192 | 2,436 | 394 | 0.22 |
| Cliff dwelling (`cliffdwelling.mjs`) | the Red Mesas | 12,477,024 | 4,460 | 678 | 0.35 |
| Sun temple ruin (`suntemple.mjs`) | the Red Mesas | 9,800,352 | 6,902 | 830 | 0.33 |
| Glass dune (`glassdune.mjs`) | the Glass Desert | 3,784,608 | 2,262 | 390 | 0.21 |
| Glass shards (`glassshards.mjs`) | the Glass Desert | 4,192,416 | 1,576 | 234 | 0.36 |
| Desert scrub (`scrub.mjs`) | the Red Mesas, the Glass Desert | 2,021,184 | 1,736 | 278 | 0.44 |

**The lands8 pieces** (Frostcrown Peaks, the Red Mesas, the Glass Desert) are painted from the ground textures Coven's
map of Aethermoor is painted with (sand, desert, mesa, rock, cliff, snow: `map/aethermoor-map.html`'s `layers` picture,
cut out by `tex/make_ground.py` into `tex/map_<name>.webp`) and Chris's texture photos (ice, frozen waterfall, snow,
bark, leaves). The bake looks for photos in `tex/` as well as in the edges' `bake/tex/`. The red sandstone's beds and
paint are shared by the four Red Mesas pieces (`bake/lib_sandstone.mjs`). Ice and glass get the ice blocks' faint glint
(`edges/bake/ice_material.js`); on the glass pieces the moss mask marks the sand, so the sand does not glint.
The snow itself, the red rock and the sand and glass of the ground are the region builder's terrain, painted by each
place (`regions/places/<id>.js`, `terrain`) from the same photos packed small (`tex/ground.js`). The whiteout and the
sandstorm seen at the wall are `dry/storm.js` (a ring of see-through strips just outside the border).

The black water is a look, not a model: the region builder's water (`regions/region.js`, `levelWater`) tinted by the
place (`regions/places/bogmire.js`, `water`). The strange light in the ruins' windows is `ruins/glow.js` (two triangles
a window). The Heartwood's town walls reuse the edges' baked ruin wall.

## Files
| File | What it is |
| --- | --- |
| `bake/pieces/<name>.mjs` | a piece's source model, shape (`displace`) and paint (`paint`) |
| `bake/<name>.baked.js` | the baked piece the game loads (written by `bake.py`; never by hand) |
| `fen/index.js` | the fen's kinds for the region builder and where they grow (`fenKinds`, `fenScatter`) |
| `ruins/layout.mjs` | the ruined house's plan: walls, openings (shared by the bake and the game) |
| `ruins/index.js` | the ruins' kinds, where they stand (the region's sites), and their solid walls (`ruinCollide`) |
| `ruins/glow.js` | the strange light in the windows |
| `farm/fields.js` | Harvest Downs' patchwork of fields (each farm's rows at its own angle), shared by the paint and the crops |
| `farm/index.js`, `farm/layout.mjs` | the crops, hedgerows and farmsteads, their solid walls; the barn's plan and hayloft light |
| `coast/index.js` | the Stormwall's sea cliffs, shingle and cove stacks |
| `pinewood/index.js` | Northwood's thick pine wall, fallen pines and ferns |
| `viewer.js`, `kit-viewer.html` | the viewer page: `#all`, `#piece-<name>` (`-far`, `-clay`, `-close`, `-maps`), `#house`; `?game` for the game's exposure |
| `pieces.js`, `sizes.js`, `build.mjs` | the viewer's list of pieces, their sizes, and its build |
| `shots.py`, `shots/` | the viewer's pictures |
| `frost/index.js`, `mesa/index.js`, `glass/index.js` | the lands8 places' kinds and where they go (`frostKinds`, `frostScatter`...) |
| `dry/index.js`, `dry/storm.js` | what the three dry places share: start spot, benchmark stops, the ground cover's look, kinds with the glint, the storm at the wall |
| `tex/make_ground.py`, `tex/map_*.webp`, `tex/ground.js` | the ground photos from Coven's map textures, and the small packed ones for the ground's shader |

## Making or changing a piece (from `game/`)
1. Write or edit `src/kits/bake/pieces/<name>.mjs` (as the edges' bake README says; `pieces/reedbed.mjs` for thin
   stems and leaves, `ruinhouse.mjs` for stonework).
2. `python3 src/kits/bake/bake.py <name>` (a minute or less; `--quick` for a rough try).
3. `node src/kits/build.mjs` (the viewer), then `python3 src/kits/shots.py <name>=piece-<name>?game` for its picture.
4. Rebuild the region pages that use it: `node ../tools/regionkit/build.mjs bogmire` (or `heartwood`, `northwood`,
   `harvest`, `stormwall`).
4. Rebuild the region pages that use it: `node ../tools/regionkit/build.mjs bogmire` (or `heartwood`, `frostcrown`,
   `mesas`, `glass`).
Viewer options (lands8): `?open` leaves out the ground disc (to see down into the crevasse); pieces marked `shine` in
`pieces.js` are shown with the glint they have in the game.
