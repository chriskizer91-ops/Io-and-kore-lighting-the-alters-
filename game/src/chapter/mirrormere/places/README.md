# Mirrormere's places: how they are made (`game/src/chapter/mirrormere/places/`)

The slip `docs/slips/mirrormere2.md` gave Mirrormere's first-pass places proper models, by `CLAUDE.md`'s rules: a very
detailed source model (2.4 to 5.2 million triangles) baked onto a light game model, painted from Chris's own photos (his
texture packs, as the edges session copied them into `game/src/edges/bake/tex/`), shown on a viewer page first.

Look at them: `viewer/places-viewer.html` (one file, works offline; the list on the right; `#lodge`, `#jetty`,
`#village`, `#cairn`, `#spring`, `#nest`, each also `-close`, `-far`, `-clay`, `-maps`; `?game` for the game's light).

| Place | Piece | Source model | Game model (far) | Texels a metre | Bytes |
| --- | --- | --- | --- | --- | --- |
| The moon-watchers' lodge | `pieces/lodge.mjs` | 5,218,272 | 10,996 (1,502) | 79 | 1,005 KB |
| The jetties (seven pieces, laid along both) | `pieces/jetty.mjs` | 3,013,056 | 1,886 (172) | 172 | 245 KB |
| The drowned village (two houses, the chest) | `pieces/village.mjs` | 3,210,048 | 6,534 (916) | 62 | 549 KB |
| A lookout cairn (all three) | `pieces/cairn.mjs` | 2,406,816 | 2,834 (372) | 164 | 360 KB |
| The Pearl Spring | `pieces/spring.mjs` | 2,407,968 | 4,808 (532) | 89 | 479 KB |
| The Heron Queen's nest | `pieces/nest.mjs` | 3,008,160 | 6,528 (474) | 54 | 298 KB |

Photos used: `shared_stone_wall_rough` (the rubble walls: its stones and mortar are laid on the walls and carved into
them, its dark mortar lines becoming real joints), `shared_stone_ashlar` (the flags, the window's dressed ring),
`wilds_boulder_stone`, `shared_rock_cliff` (cairn, spring), `eldergrove_dead_bark` (the silver-grey jetty planks,
beams, the chest), `shared_bark_pine` (the nest's sticks).

## Files
| File | What |
| --- | --- |
| `pieces/<name>.mjs` | a place's source: its parts (shapes), the fine carving (`displace`), the paint (`paint`), its groups |
| `pieces/common.mjs` | what they share: planks, weathered wood's grain and colour, the lake's waterline and algae, rubble stone from the photo, lichen and moss, a wall section along a straight or curved path (`wallPart`), a wall panel with a round window through it (`windowPart`) |
| `bake/bake.mjs`, `bake/bake.py`, `bake/lib_props.mjs` | the bake: a copy of the props session's (`game/src/props/bake/`), with the wall kit's close-up grain photo (`detail`) added; it uses the wall kit's tools as copied in `../bake/` |
| `baked/<name>.baked.js` | what the game loads: near and far models per group, and the maps (WebP) |
| `model.js` | the game side: the material (the props' light, metal and glow, with the wall kit's close-up grain), meshes, instanced meshes, near and far swapping |
| `jetty.js` | a jetty laid out from its pieces (planks every 0.55 m, posts every 2.6 m, braces, the lamp post), and its deck to walk on |
| `ground.js` | the land under the places: the lodge's terrace levelled into the bank, the spring's basin, a pad under the nest, grass kept off |
| `water.js` | the Pearl Spring's water: pale and shining like the inside of a shell, the colours turning with the angle |
| `catalog.js`, `viewer/` | the viewer page |

Two small additions to the copied wall-kit tools in `../bake/` (only these pieces use them; the standing stones bake as
before): `lib_wood.mjs` `surfacePart` takes `weightU` (less texture for what is buried), and `lib.mjs` `packCharts` packs
pieces of more than seven parts at one even density.

## Making or changing a place
From `game/`:
```
python3 src/chapter/mirrormere/places/bake/bake.py lodge       # 20 s to a minute (add --quick for a rough look)
node src/chapter/mirrormere/places/viewer/build.mjs             # the viewer page
node build.mjs mirrormere --play                                # the chapter page
```
`../landmarks.js` places them in the game (each keeps the first pass's spot, size, marks and solids).
