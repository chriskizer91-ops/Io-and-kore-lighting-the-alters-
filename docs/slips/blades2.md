# Slip: blades2

Branch `slip/blades2`. Model build: Opus 5.5 at high or extra-high effort.

## The job
Chris (Nov 29): "Yes, we should build the three extra blades." These are the woven blades the lore suggests
(`docs/lore/4-things-to-find.md`, Weaving): two fully learned pieces laid on an altar make a new one.

1. **Tide Crescent** (Io): woven from the Heron-Bill Knife and the Pearl-Shell Bangle. Its gifts: Tidewhisper, Undertow.
2. **Antler Scythe** (Kore): woven from the Wolf's-Tooth Scythe and the Antler Bangle. Its gifts: Reaping Arc, Kindred.
3. **Noon Crescent** (Io): woven from the Sun-Bronze Knife and the Glass Knife. Its gifts: Brass Flare, Shardstep.

Build each the way the blades session built the other seventeen (`game/src/blades/`, its report in
`docs/slips/blades.md`): one piece of code that makes the game model and a detail model of a million triangles or
more, the detail baked onto the game model, colours taken from Chris's lore art (`game/src/blades/palette.md`) and
from the two pieces it is woven from, so each reads as the child of both. Fit each to its witch's hand, sheath or
back hook, with its own swing colours and sparks, and add it to the blades viewer and the test clearing.

Add the three to the rules' weaving recipes (`game/src/rules/data/recipes.json`) so weaving can make them. Today the
rules' gear list (`gear.json`) holds 16 pieces and none of the six parents (Heron-Bill Knife, Pearl-Shell Bangle,
Wolf's-Tooth Scythe, Antler Bangle, Sun-Bronze Knife, Glass Knife): add those six and the three woven blades, with
stand-in numbers in the same style as the others. Run the rules tests (`node tools/tests/rules/run.mjs`) and keep
them passing.

## Read first
`docs/slips/blades.md` (the report), `docs/lore/4-things-to-find.md`, `docs/decisions.md`, `game/src/rules/README.md`
if there is one.

## You own
- `game/src/blades/` (the three new blades, the catalog, the viewer and the test clearing).
- `game/src/rules/data/recipes.json` and `game/src/rules/data/gear.json` (the new entries only).
- `play/blades-test.html` (rebuilt).

## Done means
- Viewer screenshots of each blade alone and in its witch's hand, with game and detail triangles and MB.
- A swing strip of each (quick strike and heavy swing on a creature and an entity).
- The rules tests passing, with the number of tests.
- No faces in any picture. Report for the hub at the top of this slip; hooks for the hub.
