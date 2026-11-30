# Slip: blades2

## Report for the hub (November 29, 2026, `slip/blades2`)

**Done.** The three woven blades are built the way the other seventeen were, fitted to the witches, swinging with
their own colours and sparks, in the viewer and the test clearing, and in the rules' gear and weaving tables. Checked
in the test clearing and in the real merged game (a scratch build with one test line). No errors. No face in any
picture: Io's stop below her hat brim, Kore is seen from behind.

**Try it:** `play/blades-test.html`. **1** steps through Io's knives (the Tide Crescent comes after the Heron-Bill, the
Noon Crescent after the Glass Knife), **2** through Kore's (the Antler Scythe after the Wolf's-Tooth). `#viewer` has a
button for each.

### 1. The blades
Each takes its colours from the two pieces it is woven from, so it reads as the child of both (`palette.md`).
Code: `game/src/blades/woven.js`, using more.js's own knife and scythe patterns.

| Blade | Woven from | Look | In the game | Detail model | Strength (stand-in) |
| --- | --- | --- | --- | --- | --- |
| Tide Crescent (Io) | Heron-Bill Knife + Pearl-Shell Bangle | the heron's grey-blue steel bent into a crescent, a rolling tide line along the bevel, the heron's pearls, a moon over three waves; a fluted mother-of-pearl shell guard, a grip of nacre scales in sea-blue thread, a pearl resting in the silver crescent pommel | 4,816 | 1.08 M | 1.36 |
| Antler Scythe (Kore) | Wolf's-Tooth Scythe + Antler Bangle | the wolf's-tooth blade in smoke-dark steel, engraved with antler branches and the Bare Crown's ring; a black pine snath with amber resin that glows; antler rings; a crown of seven antler points on a knobbled burr at the collar; the wolf's tooth and an antler tine hang together on red thread | 15,872 | 1.29 M | 1.78 |
| Noon Crescent (Io) | Sun-Bronze Knife + Glass Knife | a full bronze crescent with a band of clear desert glass fused on as its edge, a high sun whose rays run out into the glass, turquoise on the spine; red leather and sand cord on the grip; the sun-disc pommel with a glass bead at its heart | 5,552 | 1.09 M | 2.55 |

**Swings and sparks:** Tide: deep blue to white, spray drawn into the cut (an undertow) with pearl glints. Antler:
umber to antler white, amber resin sparks and bone flecks. Noon: gold to white, noon motes and glass shards.

**Size:** the game file grows by **0.26 MB** (13.64 to 13.90 MB), all of it baked detail but 14 KB of code. **Graphics
memory doesn't change:** the three share the two painted sheets that already exist (Tide and Antler on regions 2 to 6,
Noon on regions 7 to 11), which had room (rows used 1,336 to 1,684 and 1,336 to 1,398, of 2,048). Both sheets were
re-baked (4.6 minutes); every other blade on them kept its detail level and numbers. The Antler Scythe is the heaviest
blade because of its crown (15,872; the Ossuary Scythe is 12,208), 7% of Kore's 229,000.

### 2. Fighting (stand-in numbers, measured in the test clearing)
On a Blight Wraith (700): the three-strike combo, then the heavy swing and its wave. Each sits just above its parents:

| Blade | Combo | Heavy + wave | Its parents |
| --- | --- | --- | --- |
| Tide Crescent | 22, 22, 33 | 71 + 46 | Heron-Bill 21, 21, 31; 68 + 44 |
| Antler Scythe | 39, 39, 61 | 150 + 89 | Wolf's-Tooth 37, 37, 58; 143 + 85 |
| Noon Crescent | 41, 41, 61 | 133 + 87 | Sun-Bronze 36, 36, 54; 117 + 77. Glass 38, 38, 58; 125 + 82 |

On the Rot-Stag (calmed, never hurt): Tide 7, 7, 10; Antler 12, 12, 18; Noon 12, 12, 18.
**In the real valley:** Tide and Noon calmed beasts (7 and 12 a hit), the Antler Scythe freed a Thornhound; on a Blight
Wraith the Noon Crescent cut 41, 41 and the Antler Scythe 39, 39.
Seen while testing, not changed: a witch can't swing while her great ritual is still playing (the game's own rule), so
after swapping to the ally in the middle of one, her first strikes do nothing until it ends.

### 3. The rules
- `gear.json`: **+9** (Heron-Bill Knife, Pearl-Shell Bangle, Wolf's-Tooth Scythe, Antler Bangle, Sun-Bronze Knife, Glass
  Knife, and the three woven blades), now 25. Each woven blade hits harder than both parents: Heron-Bill 13 to Tide 17;
  Wolf's-Tooth 22 to Antler 27; Sun-Bronze 24 and Glass 26 to Noon 31.
- `recipes.json`: **+3** (`tide`, `antler`, `noon`), now 6.
- `abilities.json`: **+6. This file wasn't on the slip's list; my call.** The six gifts (Crescent Cut, Undertow,
  Reaping Arc, Kindred, Brass Flare, Shardstep) weren't in the rules yet, and the rules' data check (one of the 23
  tests) rejects gear that teaches an unknown ability. New entries only, stand-in numbers from the lore's table.
  The lore lists Undertow as Kore's; Io can learn it too, because the Tide Crescent is Io's and teaches it. Kindred's
  effect (`kindredHour`) isn't read by the rules code yet.
- **Rules tests: 23 passed, 0 failed.** Weaving check (`cd game && node src/blades/weave-check.mjs`): **13 passed**.
  Each recipe asks first while the gifts are unlearned, weaves once they are learned, and the blade can be worn;
  the data check is empty.

### 4. Hooks for the hub
1. Nothing new in `main.js` for the blades themselves: `blades.setBlade(W.io, 'tide')`, `'noon'`;
   `blades.setBlade(W.kore, 'antler')`.
2. When the gear screens come (wearing, weaving): `import { bladeForGear } from './blades/catalog.js'` and
   `blades.setBlade(w, bladeForGear(gearId))`. `GEAR_BLADE` covers all 13 blades in the rules' gear.
3. Rebuild `play/eleven-altars.html` after merging (the two re-baked sheets).
4. The branch starts from `main` at 4fa88e2, with the blades already merged.

### 5. Pictures (`game/src/blades/shots/`)
`14-woven-blades-viewer.jpg` (each alone with its numbers, and close-ups), `15-woven-blades-on-the-witches.jpg`
(sheathed, in hand, slung), `16-tide-crescent-swings.jpg`, `17-antler-scythe-swings.jpg`, `18-noon-crescent-swings.jpg`
(strike 1 and 3 on a Wraith, heavy held, heavy swing, its wave, a strike on the Rot-Stag),
`19-woven-blades-in-the-real-valley.jpg`, `20-woven-blades-bake.jpg` (each game model beside its detail model).

### 6. Left, and for Chris
- Strengths, attacks and the six gifts' numbers are stand-ins for the rules to tune.
- For Chris, only if he wants a change: the Antler Scythe's crown is seven antler points rising round the collar (the
  Bare Crown's ring, made small).
- Files: `game/src/blades/` (new `woven.js` and `weave-check.mjs`; catalog, models, more, attacks, viewer; two
  re-baked sheets and `numbers.js`; `palette.md`; pictures 14 to 20), `play/blades-test.html`, and in
  `game/src/rules/data/` the new entries in `gear.json`, `recipes.json` and `abilities.json`. Nothing else changed.

---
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
