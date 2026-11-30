# The board

## Hub handoff (November 29, 2026, evening)
- **All seven sessions are merged into `main`** (rules, regionkit, lore, edges, altars, blades, airship, creatures) and
  the game is wired to them. `play/eleven-altars.html` is the merged game.
- **What is in the game now** (`game/src/main.js`, `game/src/index.html`):
  - **The rules** (`game/src/rules/`): a level, XP and growth. Deeds give XP: calming a beast, solving a rite,
    lighting an altar, finding a place, cutting an entity loose. Saved as `eleven-altars.rules`.
  - **Save altars** (`game/src/altars2/`): 8 lesser altars round the valley ("Raise the altar" with T or the context
    button, then "Rest": light back, game saved) and the great altar at the observatory, lit when the Hollow Star is
    banished (rests and saves by itself, Chris's decision). Waking after being overwhelmed goes to the nearest lit one.
  - **Levelling up is building an altar:** when a level is ready, a chime and a line; at a raised altar the button
    says "Build the altar" and opens the workshop on that altar; the pieces set there decide what grows; the pieces stay.
  - **Blades** (`game/src/blades/`): C or the phone's Blade button (tap to strike, hold for a heavy swing).
  - **The Witching Hour** (`game/src/trance/`, rules gauge): fills from hits, calming and cutting threads; H on a
    laptop or tap the purple Hour meter under the light bar. Kore's great ritual becomes Curtain Call while it runs.
  - **The edges** (`game/src/edges/`): the far land past the rim, the wind that pushes back, the airship offer.
  - **The airship** (`game/src/airship/`): Noi lands at the Moon Circle when the great altar is lit or when called at
    the edge. "Climb aboard" goes to the stand-in Mirrormere page for now.
  - HUD: under the light bar, "Level n" with a thin XP line, and the Hour meter. Nothing else added.
- **Numbers, merged build:** loads in 14 s in the test browser, no errors. The game file grew from 7.8 MB to 13.3 MB
  (airship 2.5 MB, altars 1.9 MB, blades 1.1 MB). Region creatures stay out of the home build (one file per region).
- **Spell numbers:** the rules' spell damage is used against beasts, never lower than before. Against the entities the
  game keeps its own numbers, because the rules' small-spell rule made the witches nearly unable to hurt them, the
  opposite of Chris's word (both hit the entities far harder, Kore extremely strong). The rules tables need that change.
- **Chris chose** (Nov 29, 17:53): a new deer body (slip `deer`), the Blade button and C stay, H and the Hour meter
  stay, build the three woven blades (slip `blades2`). Benchmark: his phone now, his laptop Nov 30 afternoon.
- **`deer` and `blades2` merged** (Nov 29, evening): one new deer body for the red deer, the lake elk and the Elder
  Hart (region creatures, so not in the home build); the three woven blades in the blades kit and the rules' gear and
  weaving tables (rules tests 23 passed, weaving check 13 passed). Game file 13.6 MB, loads with no errors. For Chris:
  the hind's and cow's new attack (they rear and strike with their forefeet): keep it?
- Session prompts page (copy buttons): https://claude.ai/artifact/FsLLT3YtPwXdCu4bvDPUkK
- Play-test page for Chris's phone (the merged game; the airship can't fly from it, the map isn't on it): https://claude.ai/artifact/BaAUFy11PzKDsQuoxknXgm
- Screenshots of the merge: `docs/merge/`.

## Running (round 2, Nov 29 evening; six sessions)
`chapter2` (owns `main.js` and `build.mjs` until merged), `lands`, `creatures5`, `creatures8`, `gear`, `props`.
Their slips say what each owns. While `chapter2` runs, the hub does not edit `main.js`.
Chris asked whether these could run as sub-agents of the hub: no for this round. This machine has 2 cores and 7 GB;
six model bakes and browser tests would crawl here and stop with the hub. Separate sessions each get their own machine.

## Next (hub)
1. Merge round 2 as each finishes; the two creatures branches both add a block to `creatures2/catalog.js` and `defs.js`.
2. Redraw the map's region outlines from the real borders (Mirrormere now; Bogmire and the Heartwood from `lands`),
   and move the "Io & Kore" pin off the "1 Home Isle" label.
3. Round 3 (after round 2): the last six lands, the Heartisle with the greatest altar, the Cold Heart and the ending,
   the storybook scenes; then a round of fixing and balance.

## Done
- Nov 29: all seven sessions merged and wired into the game (above).
- Home valley, rites, landmarks, Altar Workshop (before this repo existed; history in the old local repo).
- The ten-sided valley, in the game and on the map.
- The map made this game's own; the eleven places approved.
- Design written in order: `docs/design.md`. Slips written for seven sessions.
