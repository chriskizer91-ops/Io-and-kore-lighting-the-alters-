# Slip: chapter4

## Report for the hub (November 30, 2026, the chapter4 session) — done
**Play it:** `play/chapter-heartwood.html` (opened straight, the witches start by the green lake and Noi is waiting
there, so they can always fly on or home). Or the whole way: `play/chapter-mirrormere.html` (or home), talk to Noi,
**Climb aboard**, pick **The Heartwood** on the map ("Next in the story"), **Fly**. How the folder is laid out:
`game/src/chapter/heartwood/README.md`. Pictures: `docs/slips/chapter4/`.

**What was built** (`game/src/chapter/heartwood/`, on the `lands` session's cut of the Heartwood)
1. **The chapter page**, the chapter2 way: everything the valley has (both witches, spells, blades, the Witching Hour,
   the HUD, pause, the Heartwood's own map, the benchmark with 13 stops, the edges, save altars, the same saves).
   The title card "Chapter IV · The Tolling" on arriving, the story's lines, and the goal line.
2. **The lakes at four levels work in the real game.** The four green lakes stand at 3, 15, -8 and -14 m; `main.js`
   used one water level, so in three of them a witch would have walked on air or on the lake bed. Now she swims at
   each lake's own surface (checked in all four, `mech/mech.json`), and so do the beasts, the Gnaw and the finds.
3. **The Knell tolls.** Every 26 s the bell rings by itself: a band of violet light runs out along the ground through
   the trees (900 m), the moss round the belfry flashes violet, and every cursed beast it passes turns (its curse comes
   back by a third, and those near a witch go for her: 21 to 23 turned per stroke in the test). Calm them between tolls.
4. **The ring of the oldest trees** round the fallen belfry's clearing: ancient trunks shoulder to shoulder, briar
   between them, their branches knit overhead (the region wall's own baked trunk and briar, each baked from about
   three million triangles and painted from Chris's bark photos). It holds a witch out on foot and in the air
   (tested: held 2.4 m outside it walking and gliding at it). **One way in: the high root arch** (two great roots
   bowed between two trunks over a tangle of lower roots, its sill 6 m up), hung with a curtain of living vine.
   **Vinecall** (the valley's Alderroot Rite, already in the game) cast at its foot: the vine flings her up, the old
   oak's vines answer it and draw back, and she glides through (tested as a player plays it: 18 m inside). Rootway
   also comes up inside.
5. **The Elder Hart** in the belfry's clearing (the deer session's body, the grove antlers): it charges at every toll,
   is never hurt; calmed, it kneels and becomes Io's spirit. The Knell will not wake while it is cursed.
6. **The Knell, in three parts** (Chris's word): its six **roots of thread** (blades; each root snaps and vanishes as
   they are cut), the **wrap round the bell** (spells; it goes slack), its **heart** (great rituals only). In the fight
   it tolls every 13 s with a ring along the ground that hurts whoever stands in it (jump it), swings its timbers at
   anyone close, and flings notes of false sound. Cut loose, the bell drops and rings once, warm; the violet goes out
   of the trees.
7. **The great altar** by the ruined chapel among the oldest oak's roots (the roots run under its dais): it lights
   4 s after the Knell is cut loose (as at Mirrormere), rests and saves, the sunstone takes a charge, every beast in
   the Heartwood is freed (48) and the small Gnaw fall apart, and Noi comes if he is away.
8. **The Rite of the Rings** at the props session's cut trunk in the chapel yard: turn the five rings back so the
   years run from the heart out; turning a ring drags the ring outside it along, so they are set from the heart
   outward. Answered, the crack lights up gold. It teaches **Rootway**: at the foot of a Rootway tree (six of them:
   by the landing's lake, the oldest oak, the town gate, inside the belfry's ring, the hollow giant, the lakeside
   houses; their roots glow once it is learned, and they are on the map) a small chooser opens; pick a tree and the
   witches sink into the roots and come up there.
9. **Beasts** (`kinds.js`, the creatures session's models): red deer herds (stag and hinds), tawny owls (they swoop),
   badgers, the old grey badger digging under the walled town, wild boar, pine martens, Sapwights, a few calm ones by
   the landing. 56 on Laptop, fewer on Phone. **Gnaw:** snarls in the chapel's handbells and candlesticks and along the
   town street; **Rotwardens** walking the ruined town: small spells only scratch them (a third), blades cut them
   (three cuts free one), they hide behind their bark when half cut and send grasping roots up under a witch at range.
10. **Things to find** (`docs/lore/4-things-to-find.md`): the Acorn Knife high inside the hollow giant (its updraft
    carries you up to it), the Chapel Hood in the chapel, the Oakleaf Robe by the green water at the lakeside houses,
    the Root Bangle on the root bridge, the Belfry Clapper where the Knell falls, the Coven leaf "When the bell rings by
    itself, leave" in the town gate, a chapel hymn with no words under the cut trunk's bark, *The Heartwood Chronicle*
    in the walled town, and the memory crystal of the great bell cast and hung (in the chapel, after the Knell).
11. **Places** (`landmarks.js`): the oldest oak, the fallen belfry's stump with its fallen stones, the town gate half
    swallowed by a trunk, the hollow giant (open at its foot, an updraft inside), the root bridge (walked bank to bank,
    3.7 to 8.2 m over the water), the green lakes, the ruined chapel whose **straylight replays the bell's casting**
    as shadows on its walls (hooded figures pouring the bell, hauling it up, its first stroke; no faces), the walled
    town and the lakeside houses. The ancient trunks are the baked wall piece; the roots, the stump, the gate, the
    hollow giant and the bridge are simple shapes painted with Chris's photos (`tex.js`), a first pass like
    Mirrormere's places.
12. **The airship both ways:** from Mirrormere the map now offers the Heartwood ("Next in the story"; Bogmire still
    "Not yet"); Noi's line on landing: "Trees that size shouldn't be. Bell's been going since we crossed the ridge."
    Leaving: Home Isle and Mirrormere ("Been here").

**Numbers** (test browser: software drawing, so frames a second mean nothing; triangles and load times compare)
| Page | Before | After |
| --- | --- | --- |
| Home valley page | 14,360,311 bytes | 14,360,579 bytes (+268) |
| Home valley load (Laptop, two loads) | 12.3 s, 12.6 s | 12.5 s, 12.4 s |
| Home valley drawn at the start / whole valley | 3.39 million / 1.04 billion | 3.39 million / 1.04 billion |
| Mirrormere page | 19,070,072 bytes | 19,071,636 bytes (+1.5 KB, shared code) |
| Mirrormere load (Laptop) | 16.0 s | 15.2 s |
| Errors, both pages | 0 | 0 |

The same views before and after: `same/home_*_before_after.jpg`, `same/mirrormere_*_before_after.jpg` (identical).

The Heartwood's page: 28,902,267 bytes (28.2 MB; it carries only Chris's M7 Wickstoat of his M7 file, for its pine
marten: 2.9 MB less than the whole file). Loads in **11.3 s on Phone, 11.7 s on Laptop, 12.1 s on 10M View**; no errors.

| Benchmark stop (millions drawn) | Phone | Laptop | 10M View |
| --- | --- | --- | --- |
| Spawn on the shore | **1.46** | 2.91 | 5.40 |
| The landing by the green lake | **1.18** | 2.41 | 3.74 |
| Swimming in a green lake | **1.68** | 4.88 | 10.93 |
| Deep old forest | **1.52** | 3.41 | 7.03 |
| Across the lake, looking back | **0.92** | 1.72 | 2.77 |
| High ground, looking in | **1.60** | 5.41 | 11.34 |
| The wall, up close | **1.55** | 2.80 | 5.50 |
| In the air over the lakes | **0.97** | 1.68 | 3.36 |
| The belfry's clearing: the Knell and the Hart | **1.53** | 3.86 | 7.82 |
| The high root arch, outside | **1.68** | 4.82 | 9.10 |
| The chapel and the great altar | **1.39** | 3.99 | 11.23 |
| The walled town | **1.69** | 3.56 | 8.28 |
| A herd by the lake | **1.38** | 2.84 | 5.36 |
| Loaded / whole place | 1.80 / 448 | 2.19 / 868 | 2.15 / 1,422 |

**Phone is under 1.8 million at every stop** (highest 1.69). The first run had the belfry's clearing at 2.99 and the
arch at 3.24 million: the region's wall stands 190 m from the belfry and drew 1.4 million there. Now, in this chapter
only: the wall pieces the ring of the oldest trees hides are not drawn (all of them from inside the ring, those behind
it from outside), and on Phone the wall's briar goes to its far model at 45 m (was 70) and out of sight at 250 m (was
420), the ring's own pieces go far sooner, at most 10 beasts are awake at once, and there are 5 snarls and 3
Rotwardens instead of 8 and 4. Laptop and 10M View sit inside the valley's ranges (3.2 to 6.7 and 5.4 to 13.0).

**The whole trip, played in the test browser** (`game/src/chapter/heartwood/tests/journey.py`, no errors; the test
hands out XP to reach the level quickly):
| Moment | Level | XP | Rites | Places reached | Altars lit |
| --- | --- | --- | --- | --- | --- |
| Mirrormere, before boarding | 1 | 1,200 | Lantern, Windcall, Moonstep, Vinecall | home, Mirrormere | home, Mirrormere |
| The Heartwood, stepped off | 1 | 1,220 | the same | + the Heartwood | the same |
| The Elder Hart calmed | 1 | 1,410 | the same | | |
| The Knell cut loose, the altar lit | 1 | 1,590 | the same | | + the Heartwood (48 beasts freed) |
| The Rite of the Rings answered | 1 | 1,655 | + Rootway | | |
| Level built at a lesser altar | 2 | 1,655 | the same | | |
| Home again | 2 | 1,655 | the same | home, Mirrormere, the Heartwood | home, Mirrormere, the Heartwood |

**Pictures** (`docs/slips/chapter4/`): `journey/` 01–05 Mirrormere, Noi and the map (the Heartwood offered) ·
06–11 arriving by airship, the title card, Noi's line · 12–15 a red deer hind cursed, calming, calmed · 16–17 a toll:
the ring of corruption leaving the belfry · 22–27 the high root arch closed, Vinecall, the vines drawing back, open,
gliding through · 28–32 the Elder Hart cursed, charging at a toll, calmed, kneeling · 33–42 the Knell: in its belfry,
waking, its roots cut with blades, a toll in the fight, the wrap unwoven with spells, its heart bare, the great
ritual, cut loose · 43–44 the great altar lighting and lit · 45–49 the cut trunk, the rite's panel, the heart ring
true, solved, the crack glowing · 50–54 Rootway: the tree, the chooser, into the roots, up in the belfry's clearing ·
55–62 a lesser altar asleep, raised, the pieces (the Heartwood's own beeswax taper and acorns among them), level 2
built · 63–69 leaving with Noi, the map from the Heartwood, home again. `toll/` a ring running past open ground.
`places/` every place. `mech/` the ring holding a witch on foot and in the air, inside the hollow giant, the root
bridge (numbers in `mech.json`). `phone/` the upright phone screen, a story line, the rite's panel, Rootway's chooser.
`bench/` the results. `same/` the home valley and Mirrormere before and after.

**Files:** new `game/src/chapter/heartwood/` (with `tests/` and `tools/`), `play/chapter-heartwood.html`; changed
`game/src/main.js` (the lines below), `game/build.mjs` (the Heartwood in `CHAPTERS`), `game/src/airship/places.js`,
the shared `game/src/chapter/beasts.js`, `gnaw.js`, `bench.js`, `finds.js`, `README.md`; rebuilt `play/eleven-altars.html`
and `play/chapter-mirrormere.html`. Nothing in `regions/`, `creatures2/`, `props/`, `edges/`, `rules/`, `altars2/`,
`rites.js` or `fieldspells.js` changed.

**Hooks for the hub**
1. **`main.js`, seven lines** (the home valley is unchanged: without a chapter `wlAt` is `WL`): a new
   `const wlAt = (x, z) => (ch && ch.wlAt ? ch.wlAt(x, z) : WL);` after `let ch`, used for the swim check, the move
   check, the ground under a witch (and Moonstep's floor: `field.waterFloor() - WL + wlAt(...)`), the camera floor and
   the "under water" check when raising a witch's own altar; and `field: () => field` in the chapter's `G`, so a chapter
   can see a field rite being cast (Vinecall at the arch).
2. **Shared chapter parts** (Mirrormere passes none of these, so it plays as before: checked, same pictures and load):
   `Beasts` and `Gnaw` take `wlAt`, `fence` and their own `kinds` table; small Gnaw may have `spellK`, `bladeK` and
   `armour`; `Finds` takes `wlAt`; the benchmark parks each stop at its own lake's level. `game/src/chapter/README.md`
   has a section on them. `chapter3` works in the same files: the additions are options, so a merge should be easy.
3. **`airship/places.js`:** the Heartwood is built, with Noi's arrival line; and `choosable()` now offers "the earliest
   place in the story not yet reached whose page is built" (before: the place right after the furthest reached, even
   if unbuilt). That is what lets the map offer the Heartwood from Mirrormere while Bogmire has no page. When
   `chapter3` merges Bogmire (`built: true`), Bogmire is next again from Mirrormere, and a player who already reached
   the Heartwood keeps it.
4. **`build.mjs`:** `m7` may be a list (`heartwood: { m7: ['wickstoat'] }`): the page then carries only those of Chris's
   M7 creatures (read from `m7data.js` at build time).
5. **Rootway** lives in this chapter's save (`eleven-altars.chapters`), like Reedbreath. To join the shared rites:
   a `rootway` entry in `rites.js` `SPELLS` and a hook in `FieldRites.cast` that asks the place for its trees
   (`ch.rootway.cast(w)`); it only means anything in a place with linked trees.
6. **`fieldspells.js`** (chapter3's this round): Moonstep's shimmer and Lantern Sight's trail are drawn at `WL`; in the
   Heartwood's other lakes they would show at the wrong height (the floor itself is right, from `main.js`). There,
   `this.world.wlAt ? this.world.wlAt(x, z) : this.WL` would fix it.
7. **`rules`:** `acornKnife`, `chapelHood`, `oakleafRobe`, `rootBangle` and `belfryClapper` are not in `gear.json` yet
   (the gear session built the root bangle and the belfry clapper as looks). Found pieces wait in the chapter's save
   and go into the bag once the rules know them. `foes.json` has no rows for the Heartwood; XP uses the general deeds.
8. **`regions/edge.js`:** if the region test page wants the Phone wall settings too, they are four lines in
   `chapter/heartwood/edge.js` `build()`.

**For Chris to decide**
1. The order the goal line leads: find the way into the ring of the oldest trees (Vinecall at the high root arch, or
   the Rite of the Rings and Rootway) → calm the Elder Hart (the Knell will not wake while it is cursed) → cut the Knell
   loose → the great altar lights by itself (it stands by the chapel, 560 m from the belfry) → the rite. Should the
   witches walk to the great altar to light it instead?
2. The tolls: every 26 s while the bell stands, each one turning the cursed beasts it passes (calm them between tolls);
   every 13 s in the fight, with a ring that hurts whoever stands in it (jump it).
3. The way in: the vine curtain in the high root arch opens to Vinecall cast at its foot.
4. The Rotwardens: small spells only scratch them, blades cut them in three; they hide behind their bark when hurt.
5. The ring of the oldest trees is the region wall's own trunks and briar. The oldest oak's roots, the belfry's stump,
   the gate, the hollow giant and the root bridge are first-pass shapes painted with your photos: on the list for a
   model pass by the `CLAUDE.md` rules (with the hero ruins, `docs/assets.md` 5).

---

Branch `slip/chapter4`. Opus 5.5 at extra-high effort if usage allows, otherwise high.

## The job
Make **Chapter IV, The Tolling**, fully playable in the Heartwood, the way `chapter2` made Mirrormere:
`play/chapter-heartwood.html`, reached by airship. Read `game/src/chapter/README.md` ("Making the next chapter") and
the chapter2 report first.

1. **The land** is the `lands` session's cut (`play/region-heartwood.html`, `game/src/regions/places/heartwood.js`,
   its lakes at four levels and its four ruin sites; its report at the top of `docs/slips/lands.md`).
2. **Its chapter** (`docs/lore/2-chapters.md` IV, `3-places.md` 4, `4-things-to-find.md`, `5-encounters.md`; the lore
   wins): its beasts (red deer on the new deer body, tawny owls, badgers and the old grey one, wild boar, pine martens,
   the Sapwight: built in `game/src/creatures2/`), cursed and calmed; the Elder Hart in the fallen belfry's clearing,
   charging at every toll; the Gnaw (snarls with handbells and candlesticks, the Rotwardens, and the Knell, whose every
   stroke sends a ring of corruption through the trees); lesser altar sites and the great altar under the ruined chapel
   among the oldest oak's roots; the Rite of the Rings with the `props` session's cut trunk (`game/src/props/
   trunk_rings.js`), teaching **Rootway** (step into an old tree's roots, come up out of another linked tree); the way
   in needs **Vinecall** (the high root arch): if Vinecall is not in the game yet, make it with the rite system; its
   things to find, the landmarks (the fallen belfry, the town gate half swallowed by a trunk, the chapel's straylight),
   the title card and story lines. The Ember Line's dark hearth-stones can wait for a later round.
3. **The airship:** the map offers the Heartwood once its page exists; leaving goes back or on.
4. **Phone budget:** every benchmark stop on Phone under 1.8 million triangles drawn. The lands report says the
   Heartwood's wall is heavy (1.52 million standing at it); keep it under the line with the creatures added.
Where Chris has not answered a question yet (`docs/decisions.md` is his word), follow what Mirrormere does.

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/design.md`, `game/src/chapter/README.md`, the reports at the
top of `docs/slips/chapter2.md`, `lands.md`, `creatures.md`, `deer.md`, `props.md`, `gear.md`.

## You own
- New `game/src/chapter/heartwood/`, `play/chapter-heartwood.html`, the Heartwood's entries in `game/build.mjs`
  (`CHAPTERS`) and `game/src/airship/places.js`.
- The shared chapter parts (`game/src/chapter/*.js`): add what the Heartwood needs without changing what Mirrormere
  does (the `chapter3` session works beside you there). `rites.js` and `fieldspells.js` belong to `chapter3` this round:
  Rootway and Vinecall live in your chapter folder, and your report says how they join the shared rites later.
  `main.js`: only if a thing cannot go through `ch`; keep it to a few lines and list them.

## Done means
- The chapter2 pictures again, for the Heartwood: arriving, a beast cursed and calmed, the Elder Hart, the Knell fought
  and cut loose, the great altar lit, the rite solved, Rootway used, a level built, leaving.
- Mirrormere and the home valley still the same (load, no errors, the same pictures).
- Load time and benchmark on all three settings; Phone under 1.8 million at every stop.
- Report for the hub at the top of this slip; hooks; anything for Chris.
