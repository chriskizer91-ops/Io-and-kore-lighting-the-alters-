# Slip: mirrormere2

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
