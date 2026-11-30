# Work orders (slips)

One slip per session. Each session works on its own branch `slip/<name>`, only in the files its slip says it owns,
and never on `main`. The hub (Chris's main conversation) merges finished branches into the game.

| Slip | What | When | Depends on |
| --- | --- | --- | --- |
| `rules.md` | The growth rules: XP, levels as altars, gear, passives, Witching Hour, combos, weaving. Logic and tests only | Start now | nothing |
| `lore.md` | The lore bible (story, chapters, the eleven places, things to find, encounters, Grey Hat) and the master list of every model to build | Start now | nothing |
| `regionkit.md` | The region builder: cut any region out of the map into a playable land shaped by the land itself, on a fixed triangle budget. First: Mirrormere | Start now | nothing |
| `edges.md` | Region edges: the wind that pushes back, the walls on foot, the far land, the airship call | Sunday | nothing (hooks for the hub) |
| `altars.md` | Lesser altars (tables), great altars (dais and arch), and levelling up by building an altar | Sunday | `rules` (reads its data) |
| `blades.md` | The ritual blades, blade attacks, and how the Witching Hour looks | Sunday | nothing |
| `airship.md` | Grey Hat, the airship, and travelling between regions | Sunday | nothing |
| `creatures.md` | Beasts and entities for regions 2 to 4 (Mirrormere, Bogmire Fen, the Heartwood) | Sunday | nothing |
| `deer.md` | A proper deer body for the deer, the elk and the Elder Hart | Nov 29 evening | `creatures` (merged) |
| `blades2.md` | The three woven blades: Tide Crescent, Antler Scythe, Noon Crescent | Nov 29 evening | `blades`, `rules` (merged) |
| `chapter2.md` | Chapter II playable at Mirrormere, and the chapter page every later place reuses (owns `main.js` this round) | Round 2 | everything merged |
| `lands.md` | Bogmire Fen and the Heartwood cut from the map, with their walls, far land and ground cover | Round 2 | `regionkit`, `edges` |
| `creatures5.md` | Every creature for Northwood, Harvest Downs and the Stormwall | Round 2 | `creatures`, `deer` |
| `creatures8.md` | Every creature for Frostcrown, the Red Mesas and the Glass Desert | Round 2 | `creatures`, `deer` |
| `gear.md` | Gear, offering and weaving screens; the rules' fighting numbers to Chris's word; bangles and charms | Round 2 | `rules`, `blades2` |
| `props.md` | Rite props for places 3 to 11, statues of the First Coven, altar looks by place, the Mesas' ruins | Round 2 | nothing |
| `chapter3.md` | Chapter III playable at Bogmire Fen; Reedbreath and Featherfoot travel (owns `rites.js`, `fieldspells.js`) | Round 3 | round 2 merged |
| `chapter4.md` | Chapter IV playable in the Heartwood (Rootway, Vinecall in its own folder) | Round 3 | round 2 merged |
| `lands5.md` | Northwood, Harvest Downs and the Stormwall cut from the map, with walls, far land and kits | Round 3 | `lands` |
| `lands8.md` | Frostcrown Peaks, the Red Mesas and the Glass Desert cut from the map, with walls, far land and kits | Round 3 | `lands` |
| `heartisle.md` | The Heartisle: its land, Hearthstone Keep and ten towers, the greatest altar, its creatures and the Cold Heart | Round 3 | round 2 merged |
| `mirrormere2.md` | Proper models for Mirrormere's lodge, jetties, drowned village, cairns, spring and nest | Round 3 | `chapter2` |

## How every slip ends
1. Write a short **Report for the hub** at the top of your slip (on your branch): what was built, screenshots, simple
   numbers, what is left, anything Chris must decide.
2. Push your branch.
3. Tell Chris in plain words that the slip is done and what he can look at. He passes it to the hub, which merges it.

## Rules that save everyone time
- Don't edit `game/src/main.js`, `game/src/world.js`, `docs/BOARD.md` or `docs/decisions.md`. If you need a change
  there, write it as a short "hook for the hub" in your report (where, what, why), and the hub makes it.
- Put new code in your own folder (each slip names it). Your module should be usable with one or two lines from
  `main.js`; say which lines in your report.
- Test in headless Chrome (`tools/tests/` has examples). SwiftShader is slow: count game time, not real time.
- Ask Chris only what only Chris can answer, in plain words. Otherwise make the sensible call and say so in your report.
