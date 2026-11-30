# Slip: gear

Branch `slip/gear`. Opus 5.5 at high effort (extra-high for the two models if usage allows).

## The job
The rules can already equip, offer and weave (`game/src/rules/`), but there are no screens for them. Make the
screens, fix the rules' fighting numbers to Chris's word, and build the two pieces of gear that show on the witches.

1. **The Gear screen** (from the pause menu): each witch's five slots (blade, hat, robe, bangle, charm), what she
   carries, and swapping. Every change shows its numbers before and after, in plain words. A blade change shows on
   her at once (`blades.setBlade(w, bladeForGear(id))`, the `blades2` report's hook 2).
2. **At an altar** (the context button already says Raise, Build or Rest there): offer a piece or learned gear
   (`offer`), and weave two fully learned pieces into a new one (`weave`), showing the recipe and what it makes.
3. **Phone first and uncluttered:** no new buttons on the play screen; the Gear screen lives in the pause menu, the
   altar actions behind the context button. Big targets, one column.
4. **The rules' fighting numbers, to Chris's word** (`docs/decisions.md`, Nov 29: "Both do far more damage to the
   entities that are fought, and Kore's power is seriously, extremely strong"). Today the rules' small-spell rule makes
   the entities nearly immune: Io's Starbolt does 1 to a Blight Wraith where the game does 20, and Kore's Jest Sparks
   do 0 where the game does 8, so the game keeps its own numbers against entities (`spellPower()` in `main.js`).
   Retune the tables so the rules give at least the game's numbers against entities, with Kore clearly the stronger,
   and add tests that say so. Wire up Kindred's effect (`kindredHour`, the `blades2` report). Keep all tests passing.
5. **Two gear models** (`docs/assets.md` 3) by `CLAUDE.md`'s model rules: the bangles (one wrist model, its look
   swapped) and the charms at the belt (moon locket, rabbit's tooth and the rest), fitted to the witches like the
   blades were (`game/src/blades/` shows how), with a viewer page and screenshots.

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/design.md` (Growing), the reports at the top of
`docs/slips/rules.md`, `altars.md`, `blades.md`, `blades2.md`; `docs/lore/4-things-to-find.md`.

## You own
- `game/src/rules/` (code and data) and `tools/tests/rules/`.
- New `game/src/gear/` (the screens and the two models) and `play/gear-test.html`.
- `main.js` belongs to the `chapter2` session this round: the lines the game needs go in your report as hooks.

## Done means
- Phone and laptop screenshots of the Gear screen, a swap with its numbers, an offering, and a weave at an altar.
- The rules tests passing, with the new ones; a table of the old and new damage numbers against a beast and an entity.
- Viewer screenshots of the bangles and charms on both witches, with triangles and MB. No faces in any picture.
- Report for the hub at the top of this slip; hooks for the hub.
