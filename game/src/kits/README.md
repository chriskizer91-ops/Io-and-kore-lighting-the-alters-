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

## Making or changing a piece (from `game/`)
1. Write or edit `src/kits/bake/pieces/<name>.mjs` (as the edges' bake README says; `pieces/reedbed.mjs` for thin
   stems and leaves, `ruinhouse.mjs` for stonework).
2. `python3 src/kits/bake/bake.py <name>` (a minute or less; `--quick` for a rough try).
3. `node src/kits/build.mjs` (the viewer), then `python3 src/kits/shots.py <name>=piece-<name>?game` for its picture.
4. Rebuild the region pages that use it: `node ../tools/regionkit/build.mjs bogmire` (or `heartwood`, `northwood`,
   `harvest`, `stormwall`).
