# Slip: chapter4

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
