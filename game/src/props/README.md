# The props (`game/src/props/`)

The things each place's story and rites need (slip `docs/slips/props.md`): the rite props for places 3 to 11, the
statues of the First Coven, and the first places' looks for the altar pieces. Every model is made by `CLAUDE.md`'s
rules: a very detailed source model (1.6 to 2.6 million triangles) baked onto a light game model, painted from Chris's
texture photos and the colours of his lore art, shown on a viewer page before it goes into the game.

Look at them: `play/props-viewer.html` (one file, works offline; tap the name for the list, the buttons work the
moving parts, drag to turn). Pictures: `shots/`.

## What is here
| File | What |
| --- | --- |
| `pieces/<name>.mjs` | a prop's source: its parts (shapes), the fine carving (`displace`), the paint (`paint`), its moving groups |
| `bake/bake.mjs`, `bake/bake.py` | the bake (the wall kit's bake, `../edges/bake/`, made for props: moving groups, metal and glow) |
| `bake/lib_props.mjs` | the shapes: turned (`lathePart`), rounded box (`boxPart`), ring (`loopPart`), any closed shape round a centre (`blobPart`), and the wall kit's tube |
| `baked/<name>.baked.js` | what the game loads: near and far models for each moving group, and the maps (WebP) |
| `baked.js` | the game side: `buildProp(data)` and the material (lit like the valley's props at night; metal, glow, a lamp of its own, glass) |
| `rig.js` | what every prop's rig shares: smooth moves (`move`), a flame |
| `trunk_rings.js`, `rush_ring.js`, `owl_perch.js`, `scales.js`, `statues.js`, `lens_prisms.js`, `orrery_rings.js`, `singing_stones.js`, `hourglasses.js`, `braziers.js` | one rig per prop: what the hub imports |
| `altar-looks/looks.js` | the altar pieces' looks by place (Workshop kit pieces; `REGION_LOOKS`, `lookFor(kind, region)`) |
| `catalog.js`, `viewer.js`, `build.mjs` | the viewer page |
| `tests/shots.py`, `tests/proof.py`, `tests/source.js` | pictures from the viewer; the bake proved (source model as clay beside the game model) |

## Making or changing a prop
1. Write or change `pieces/<name>.mjs` (copy one that is close). Parts carry `group` (a moving piece) and `role` (for
   paint and carving). `groups` in the piece gives each moving group its pivot; `loose: true` for a piece lifted from
   place to place (it casts no baked shadow), `glass: true` for see-through glass and ice.
2. From `game/`: `python3 src/props/bake/bake.py <name>` (10 to 20 seconds; `--quick` for a rough look in 6).
3. `node src/props/build.mjs`, then pictures: `python3 src/props/tests/shots.py <out>=<viewer hash>`; the proof:
   `python3 src/props/tests/proof.py <name>=r=..&y=..&ty=..&a=..` (needs the bake's `.cache`, so run after a bake).

Photos used (Chris's texture packs, as the edges session copied them into `../edges/bake/tex/`, read only):
`eldergrove_elder_bark`, `eldergrove_dead_bark`, `thorn_bark_black`, `shared_bark_pine`, `thorn_moss_ground`,
`thorn_bramble_ground`, `bogmire_bank_grass`, `shared_stone_wall_rough`, `wilds_boulder_stone`, `shared_rock_cliff`,
`shared_snow`, `shared_ice`. Metal, glass and inlay colours are the blades' measured palette from the lore art
(`../blades/palette.md`) and the altars' (brass, gold, bone, red thread).
