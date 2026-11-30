# Slip: creatures8

Branch `slip/creatures8`. Opus 5.5 at extra-high effort if usage allows, otherwise high.

## The job
Build every creature for **Frostcrown Peaks (8), the Red Mesas (9) and the Glass Desert (10)**: Chapter VIII Crown of Frost, IX The Third Sun and X The Hourglass. The same way the `creatures` session built regions 2 to 4
(its report at the top of `docs/slips/creatures.md`, and `game/src/creatures2/README.md`), and the `deer` session
built the deer.

1. **From the master list** (`docs/assets.md` 1a, 1b, 1c; the lore wins where they differ: `docs/lore/3-places.md`,
   `5-encounters.md`): for each of these places, its **beasts** (each with a cursed look and a freed look on the same
   model), its **great beast** (cursed and freed; freed, it is also Io's glowing spirit), and its **Gnaw** (the husks
   and the place's great Gnaw: threads of violet and magenta knotted round a stolen thing; cut loose, the thing drops,
   ordinary). Reuse and recolour where the list says so (Chris's M7 creatures are read only: copy, never change them).
2. **By `CLAUDE.md`'s model rules:** a very detailed source (a million triangles or more) baked onto the game model,
   painted from images that already exist (Chris's art, his texture packs, the Coven and Aethermoor M7 assets).
3. **Their moves**, with the same names as the other creatures (stand, walk, run, attack, flinch, calmed, thank-you,
   wild life; the Gnaw's own), and how each is calmed or cut loose, in the catalog like the others.
4. **Sizes:** each place's creatures go in that place's own file; keep each beast in the range of the existing ones
   (20,000 to 45,000 triangles in the game), and say each place's total MB.

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/assets.md`, `docs/lore/`, the reports at the top of
`docs/slips/creatures.md` and `docs/slips/deer.md`, `game/src/creatures2/README.md`.

## You own
- `game/src/creatures2/` folders frostcrown, mesas, desert (new).
- Your rows in `game/src/creatures2/catalog.js` and `defs.js`: add them as one block at the end, with a comment naming
  this slip (another creatures session is adding its own block at the same time).
- `game/src/creatures2/common/`: you may add new files; a change to an existing file there is a hook for the hub.
- Your own viewer page `play/creatures-creatures8.html` (do not rebuild `play/creatures-viewer.html`: it is 27 MB already).

## Done means
- Viewer screenshots of every creature, cursed and freed, side on and three-quarter; a strip of each one's moves.
- Triangles (source and game) and MB for each, and each place's total.
- No character's face is ever shown (animals are fine).
- Report for the hub at the top of this slip; hooks for the hub; anything Chris must decide.
