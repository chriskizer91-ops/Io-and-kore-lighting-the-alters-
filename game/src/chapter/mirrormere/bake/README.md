# The standing stones of the Still Mere: how they are made

Mirrormere's rite prop (docs/lore/4-things-to-find.md, "Rite tools": three turning standing stones with carved signs).
Made by `CLAUDE.md`'s model rules with the edges session's bake kit (`game/src/edges/bake/`, its README explains every
step), copied here so nothing in `edges/` changes: `bake.mjs`, `bake.py`, `lib.mjs`, `simplify.mjs`.

| Piece | Source model | Game model | Maps | Bytes |
| --- | --- | --- | --- | --- |
| `pieces/stones.mjs`: three square-cut pillars, weathered (pits, hairline cracks, chipped edges, broken heads), each carved on its four sides with a sign (`../glyphs.js`) inlaid with silver | 2,873,664 triangles (4.2 mm apart) | 5,398 triangles (three stones, about 1,800 each) | colour, normal 2048², occlusion and inlay 1024²; 333 texels a metre | 953 KB |
| `pieces/plinths.mjs`: the three worn drums they turn on, a groove worn where the stones turn | 1,021,824 triangles | 1,498 triangles | colour, normal 1024² | 341 KB |

Painted from Chris's stone photos (Coven's texture packs, as the edges kit took them): `wilds_boulder_stone`,
`shared_stone_ashlar`, `shared_rock_cliff`, tinted to the Mirror's pale green (celadon, as the great altar's stone).
The carvings are distance fields of the signs' own paths (the same paths the rite's panel draws), cut 14 mm deep with a
round bottom and a crisp lip; the bake's "moss" plane carries the silver inlay, which the game makes glow
(`../stonesmodel.js`), brightly once the rite is answered.

From `game/`:
```
python3 src/chapter/mirrormere/bake/bake.py stones      # about 45 s (add --quick for a rough try)
python3 src/chapter/mirrormere/bake/bake.py plinths     # about 10 s
node src/chapter/mirrormere/viewer/build.mjs            # the viewer page: viewer/stones-viewer.html (#all #close #lit #clay #maps)
```
