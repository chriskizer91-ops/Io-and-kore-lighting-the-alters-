# Slip: chapter3

Branch `slip/chapter3`. Opus 5.5 at extra-high effort if usage allows, otherwise high.

## The job
Make **Chapter III, Lamps of the Black Fen**, fully playable at Bogmire Fen, the way `chapter2` made Mirrormere:
`play/chapter-bogmire.html`, reached by airship from Mirrormere. Read `game/src/chapter/README.md` ("Making the next
chapter") and the chapter2 report first: the chapter page, the shared parts and the tests are all there.

1. **The land** is the `lands` session's cut (`play/region-bogmire.html`, `game/src/regions/places/bogmire.js`; its
   report at the top of `docs/slips/lands.md`). The lore's drowned stilt town lies just outside that cut, near
   (1752, 2512): bring it inside if a re-cut with a longer reach stays on the triangle budget (you own Bogmire's entry
   in `tools/regionkit/regions.json` this round), otherwise set the town's rooftops in the fen's water inside the border.
2. **Its chapter** (`docs/lore/2-chapters.md` III, `3-places.md` 3, `4-things-to-find.md`, `5-encounters.md`; the lore
   wins): its beasts (fen toads, eels, marsh lanterns, bitterns, water voles, Bogcaps: built in `game/src/creatures2/`),
   cursed and calmed; Old Gulp, the fen toad; the Gnaw (snarls with dead lamps and lamp-hooks, the pole-walkers, and the
   Lantern Choir); lesser altar sites and the great altar on the peat island in the dark heart; the Rite of the
   Rush-Lights with the `props` session's ring of seven rush-light poles (`game/src/props/rush_ring.js`, its hooks in
   `docs/slips/props.md`), teaching **Featherfoot**; its things to find and landmarks; the title card and story lines.
3. **Reedbreath must travel:** the way to the dark heart goes under the drowned thickets, so Mirrormere's Reedbreath
   (today in `chapter/mirrormere/index.js`, Mirrormere only: chapter2's hook 3) moves into the shared rites so it works
   in every place once learned. Leave Mirrormere's own copy in place and say in your report which lines the hub removes.
4. **The airship:** Mirrormere's map offers Bogmire once its page exists; leaving Bogmire goes back or on.
5. **Phone budget:** every benchmark stop on Phone under 1.8 million triangles drawn (Chris's Pixel 7a).
Where Chris has not answered a question yet (`docs/decisions.md` is his word), follow what Mirrormere does.

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/design.md`, `game/src/chapter/README.md`, the reports at the
top of `docs/slips/chapter2.md`, `lands.md`, `creatures.md`, `props.md`, `gear.md`.

## You own
- New `game/src/chapter/bogmire/`, `play/chapter-bogmire.html`, Bogmire's entries in `game/build.mjs` (`CHAPTERS`) and
  `game/src/airship/places.js`, Bogmire's entry in `tools/regionkit/regions.json` and its data files.
- `game/src/rites.js` and `game/src/fieldspells.js` (for Reedbreath and Featherfoot travelling).
- The shared chapter parts (`game/src/chapter/*.js`): add what Bogmire needs without changing what Mirrormere does
  (the `chapter4` session works beside you there). `main.js`: only if a thing cannot go through `ch`; keep it to a few
  lines and list them. Everything else is read only; changes there are hooks for the hub.

## Done means
- The chapter2 pictures again, for Bogmire: arriving, a beast cursed and calmed, Old Gulp, the Lantern Choir fought and
  cut loose, the great altar lit, the rite solved, Featherfoot and Reedbreath in use, a level built, leaving.
- Mirrormere and the home valley still the same (load, no errors, the same pictures).
- Load time and benchmark on all three settings; Phone under 1.8 million at every stop.
- Report for the hub at the top of this slip; hooks; anything for Chris.
