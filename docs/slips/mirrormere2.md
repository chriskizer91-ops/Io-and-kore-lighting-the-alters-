# Slip: mirrormere2

## Report for the hub (November 30, 2026, the mirrormere2 session): done
**Play it:** `play/chapter-mirrormere.html` (rebuilt). **Look at the models on their own:**
`game/src/chapter/mirrormere/places/viewer/places-viewer.html` (one file, works offline; the list on the right).
Pictures: `docs/slips/mirrormere2/`. How the models are made: `game/src/chapter/mirrormere/places/README.md`.

**What was built.** Every first-pass place in Mirrormere now wears a proper model by `CLAUDE.md`'s rules: a source model
of 2.4 to 5.2 million triangles baked onto a light game model, painted from Chris's own texture photos, shown on the
viewer page first. Each keeps its spot, its size and what it does (marks, names, lines, finds, where the witches walk).
1. **The moon-watchers' lodge:** a round-ended hall of rubble stone, roofless, on a flagstone terrace. The round window
   in its lake wall has a ring of dressed stones and a splayed reveal holding a soft ring of straylight (the lake shows
   through it now; it was a solid white disc). One roof beam still spans the hall, one has come down at a slant; the
   watchers' bench stands under the window; their brass telescope lies on the flags with its tripod scattered; rubble at
   the fallen east end, with a clear way in. The walls' stones are the rough-wall photo itself, carved in: its dark
   mortar lines are real joints in the source model. The lodge's spot is on a bluff 21 m above the water, where the
   first pass sat half buried in the slope; the ground is now levelled to the terrace (`places/ground.js`, as
   `island.js` does for the drowned island) and the terrace's stone sides go down into the bank.
2. **The jetties:** seven baked pieces (three kinds of plank, a stringer, a post, a cross brace, the lamp post with an
   iron arm and lantern) laid along both jetties: silver-grey planks split along the grain, rusty nails, a few planks
   snapped or missing toward the far end and one hanging into the water, round posts black and green under the
   waterline. Drawn as one instanced mesh per piece (14 draws for both jetties). The witches walk on one solid deck per
   run of planks, so they no longer drop through the 7 cm gaps between planks (on the old page they fell in 41 m out); a
   missing plank still leaves a hole to fall through, as before.
3. **The drowned village:** two kinds of fieldstone house (a long house with its chimney stack, hearth and fallen roof
   beams; a small house with its gable end standing), set six times round the village as before, silt on every ledge
   and weed on the wall tops; the oak chest the Mist-Silk Robe is folded in stands at the village's middle.
4. **The three lookout cairns:** flat rim stones stacked askew under a pointed cap stone, lichen rosettes (grey-green,
   yellow, a little orange), moss low down, fallen stones at the foot.
5. **The Pearl Spring:** twelve pale water-worn stones round a shallow gravel basin (dug into the glade; no grass grows
   through the pool any more), mussel shells on its lip, and a new water surface that shines like the inside of a shell
   (the colours turn with the angle you look at it, slow rings well up from the middle).
6. **The Heron Queen's nest:** a mound 6.8 m across woven of sticks and reeds in four layers (the sticks are carved in
   the source model), a hollow lined with grey down, 26 branches poking out of its rim, five of her grey feathers as long
   as an arm lying over it. Its spot is on the crater wall 72 m above her bay; it now sits on a small levelled ledge.
7. **The purple striped wall** left of the airship on arriving was **one of the home valley's violet willow trees**
   (`geo.js` `willowLODs`, glowing purple hanging strands) that the land kit plants along the water; it stood 27 m from
   the landing. Its strands seen side-on against the dark lake read as broken stripes. Willows are now cleared round the
   landing (62 m), the lodge (36 m) and the jetties' roots (16 m), so the first view is the airship, the pines and the
   Mere (picture 01). The shared `clearProps` never cleared willows at all (its list leaves them out); Mirrormere now
   passes its own list. The rest of the shore keeps its willows (hook 1).

**The models** (viewer pictures 20 to 27 show each whole, close, as clay (only the baked relief and shading) and its maps)
| Place | Source model | Game model (far) | Bytes |
| --- | --- | --- | --- |
| The lodge | 5,218,272 | 10,996 (1,502) | 1,005 KB |
| The jetty pieces | 3,013,056 | 1,886 (172); both jetties laid: 62,352 (6,070) | 245 KB |
| The drowned village | 3,210,048 | long house 3,738, small house 2,436, chest 360 (916) | 549 KB |
| A lookout cairn (all three) | 2,406,816 | 2,834 (372) | 360 KB |
| The Pearl Spring | 2,407,968 | 4,808 (532) | 479 KB |
| The Heron Queen's nest | 3,008,160 | 6,528 (474) | 298 KB |
Photos: `shared_stone_wall_rough`, `shared_stone_ashlar`, `wilds_boulder_stone`, `shared_rock_cliff`,
`eldergrove_dead_bark`, `shared_bark_pine` (the copies in `game/src/edges/bake/tex/`, read only). Near and far models
swap with distance (sooner on Phone).

**Numbers** (test browser: software drawing, so frames a second mean nothing; triangles and load times compare)
| | Before | After |
| --- | --- | --- |
| Mirrormere's page | 18,623 KB | 21,571 KB (+2.9 MB, the six bakes) |
| Load, Laptop | 15.6 s, 15.8 s | 16.2 s, 16.2 s, 15.5 s |
| Load, Phone | 16.0 s, 14.6 s | 15.2 s, 15.7 s, 15.7 s |
| Errors and warnings on loading | 0 | 0 |

The benchmark on all three settings ("Run all three settings", `tests/bench.py`; picture 40), millions drawn:
| Stop | Phone before / after | Laptop before / after | 10M View before / after |
| --- | --- | --- | --- |
| Spawn on the shore | 1.12 / 1.12 | 1.69 / 1.70 | 2.45 / 2.45 |
| The landing, the lodge and the jetties | 1.25 / 1.25 | 2.76 / 2.76 | 4.94 / 4.88 |
| Swimming in the lake | 0.88 / 0.88 | 1.30 / 1.30 | 1.42 / 1.43 |
| Deep forest | 1.51 / 1.52 | 3.59 / 3.62 | 8.24 / 8.54 |
| Far shore, looking back | 0.87 / 0.84 | 1.39 / 1.23 | 3.12 / 2.28 |
| Ridge top, looking in | 1.47 / 1.48 | 3.60 / 3.51 | 7.62 / 7.61 |
| The wall, up close | 1.18 / 1.18 | 2.61 / 2.62 | 5.36 / 5.36 |
| In the air over the crater | 0.82 / 0.81 | 1.09 / 1.09 | 1.24 / 1.24 |
| The drowned altar | 1.06 / 1.06 | 1.51 / 1.51 | 1.60 / 1.58 |
| A herd on the shore | **1.60** / **1.60** | 3.35 / 3.36 | 6.98 / 6.98 |
| Loaded / whole place | 1.80 / 1.79 · 448 / 448 | 2.05 / 2.05 | 2.38 / 2.37 |
Phone stays under 1.8 million at every stop (highest 1.60, the herd, as before). The landing stop's draws went from 347
to 357 on Phone. The stops mostly look away from the places, so the places' own views were counted too, on Phone
(the same spots as the pictures): the lodge 1.07 to 1.18, the jetties 0.99 to 1.15, the village 1.13 to 1.14, the cairns
1.29 to 1.52, the spring 1.35, the nest 1.05 million drawn (each within 0.07 of before; the spring 0.07 fewer).

**The whole trip** (`game/src/chapter/tests/journey.py`, no errors): home → Noi → the map → Mirrormere (arrived, the
title card, picture 30) → a beast calmed → Stillwater → the False Moon cut loose (53 beasts freed) → the great altar
lit → the rite (Reedbreath) → under the water in the drowned village (picture 31) → level 2 built at a lesser altar →
leaving with Noi (picture 32) → home again (picture 33). Level 1 → 2, Reedbreath learned, Mirrormere reached and lit.
Walked by hand too: standing on both jetties (middle and far end) and on the lodge's floor; walking in through the
fallen east end and up to the round end's wall (the walls are solid).

**Pictures** (`docs/slips/mirrormere2/`): 01–16 before | after in the game from the same spot (01 the arrival, 02–05 the
lodge from the bank, from the lake, inside, its window, 06–09 the jetties, 10–11 the drowned village, 12–14 the cairns,
15 the spring, 16 the nest) · 20–27 the viewer · 30–33 the trip · 40 the benchmark.

**Files** (all in `game/src/chapter/mirrormere/`): new `places/` (the pieces, the bake (a copy of the props session's
bake), the baked models, the game side, the viewer page), `landmarks.js` (the places now wear the models; the first
pass's shapes are gone), `index.js` (willows cleared, the landmarks handed the shared uniforms and the setting),
`bake/lib.mjs` and the new copies `bake/lib_wood.mjs`, `bake/lib_stone.mjs` (two small additions, used by the new
pieces only; the standing stones bake as before), and `play/chapter-mirrormere.html`. Nothing outside
`game/src/chapter/mirrormere/` and `play/chapter-mirrormere.html` changed. The game side reads models with the props
session's loader (`props/baked.js`, read only).

**Hooks for the hub**
1. `regions` / regionkit: the land kit plants the home valley's violet willows all along Mirrormere's shore (`region.js`
   trees: `sd < 22` → willow). Mirrormere is "a lake among pines"; a Mirrormere willow (pale green, silver) or none
   there would be the regionkit's change. Mirrormere now clears them only round the landing, the lodge and the jetties.
2. `chapter/land.js` `clearProps`: its default list of things to clear leaves out `willow`, so a chapter's cleared spots
   still keep their willows. Adding it there would help every chapter (Mirrormere passes its own list).
3. The sites the chapter finds (`sites.js`) put the lodge on a bluff 21 m above the lake and the nest on the crater wall
   72 m above the Heron Queen's bay; both are now levelled under them (`places/ground.js`). If the regionkit keeps room
   for places in a future cut (`regions.json` `sites`), the lodge and the nest could be given gentler ground.
4. Test note: the walking test at the trip test's game speed (`S.dtMax = 0.2`, steps of almost a metre) can step a
   witch through a 0.6 m wall; at the normal step (0.05) the walls hold. `Solids.push` checks only where she is.

**For Chris to decide**
1. The violet willows elsewhere along Mirrormere's shore: keep them, or give the Mere its own (hook 1)?
2. The lodge stands on a terrace on its bluff, and the nest on a ledge of the crater wall: are those the right spots,
   or should either move somewhere gentler (it would change where they are found)?
3. The window's straylight: a soft pale ring in the opening (picture 05). Brighter, or as it is?

---

Branch `slip/mirrormere2`. Opus 5.5 at extra-high effort if usage allows, otherwise high.

## The job
Chapter II is playable, but some of Mirrormere's places are simple first-pass shapes (the chapter2 report, "For Chris
to decide" 6). Give them proper models by `CLAUDE.md`'s rules (a very detailed source of a million triangles or more
baked onto the game model, painted from images that already exist; a viewer page and screenshots first):

1. **The moon-watchers' lodge** and its **jetties** (Noi lands here: it is the first thing seen in Chapter II).
2. **The drowned village** under the lake (seen with Reedbreath, walking the lake bed).
3. **The three lookout cairns**, **the Pearl Spring** and **the Heron Queen's nest**.
4. **The purple striped wall beside the landing** (left of the airship in the arrival view:
   `docs/slips/chapter2/07_arrived_title_card.jpg`): it reads as broken stripes. Find what it is (the lodge's stand-in,
   the wind, the Gnaw?) and make it read properly, or take it out if it is a leftover.

Each keeps its place, its size and what it does in the chapter (where the witches walk, what is found there); only the
look gets better. Phone budget: every Mirrormere benchmark stop on Phone stays under 1.8 million triangles drawn
(today's highest is 1.60 at the herd; the landing is 1.25).

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, the report at the top of `docs/slips/chapter2.md`,
`game/src/chapter/README.md`, `docs/lore/3-places.md` 2, and how the stones were baked (`game/src/chapter/mirrormere/bake/`).

## You own
- `game/src/chapter/mirrormere/` (the models and the lines that place them), `play/chapter-mirrormere.html`.
- The shared chapter parts and `main.js` are read only this round (`chapter3` and `chapter4` work there): hooks.

## Done means
- Before and after pictures of each place, in the game, from the same spot; viewer pictures with triangles and MB.
- Mirrormere's journey test (`game/src/chapter/tests/journey.py`) still passes; load time and benchmark on all three
  settings, Phone under 1.8 million at every stop.
- Report for the hub at the top of this slip; hooks.
