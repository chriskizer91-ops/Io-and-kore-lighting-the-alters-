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
| `viewer.js`, `kit-viewer.html` | the viewer page: `#all`, `#piece-<name>` (`-far`, `-clay`, `-close`, `-maps`), `#house`; `?game` for the game's exposure |
| `pieces.js`, `sizes.js`, `build.mjs` | the viewer's list of pieces, their sizes, and its build |
| `shots.py`, `shots/` | the viewer's pictures |

## Making or changing a piece (from `game/`)
1. Write or edit `src/kits/bake/pieces/<name>.mjs` (as the edges' bake README says; `pieces/reedbed.mjs` for thin
   stems and leaves, `ruinhouse.mjs` for stonework).
2. `python3 src/kits/bake/bake.py <name>` (a minute or less; `--quick` for a rough try).
3. `node src/kits/build.mjs` (the viewer), then `python3 src/kits/shots.py <name>=piece-<name>?game` for its picture.
4. Rebuild the region pages that use it: `node ../tools/regionkit/build.mjs bogmire` (or `heartwood`).
