# The board

## Hub handoff (November 30, 2026, morning)
- **Round 2 is merged into `main`** (chapter2, lands, creatures5, creatures8, gear, props) and wired:
  - **Chapter II is playable:** `play/chapter-mirrormere.html`, reached by airship from the home valley (and back).
    The whole trip test passed after the merge with no errors (`game/src/chapter/tests/journey.py`: home → Mirrormere →
    False Moon cut loose (52 beasts freed) → the rite (Reedbreath) → level 2 built → home). One page per place:
    `cd game && node build.mjs --play` builds the home valley (14.0 MB) and Mirrormere (18.6 MB).
  - **Gear** (`game/src/gear/`): the Gear screen in the pause menu, the altar sheet after resting (lay a piece down,
    weave two), the bangles and charms on the witches, and the rules' fighting numbers to Chris's word (the witches
    hit the Gnaw hard, Kore the hardest; beasts unchanged). Rules tests: 32 passed.
  - **Altar looks:** a level built at Mirrormere lays its own pieces (lily-pad jar, pearls, heron skull, water lilies;
    `props/altar-looks/`, wired into the workshop and the level-up; Bogmire's and the Heartwood's are ready too).
  - **Lands:** Bogmire Fen and the Heartwood are cut (`play/region-bogmire.html`, `play/region-heartwood.html`, land
    only), with six new kit pieces (reed beds, bulrushes, peat banks, lily pads, ruined house and roof).
  - **Creatures:** every creature for places 5 to 10 (61 in all, viewers `play/creatures-creatures5.html` and
    `-creatures8.html`). Region creatures stay out of the pages that do not use them (`build.mjs` stubs other places'
    data; the Glass Desert's folder `desert` was added to that list at the merge).
  - **Props:** the rite props for places 3 to 11 and two statues of the First Coven (`play/props-viewer.html`).
  - **The map** (`tools/mapedit/map_ui.js`, rebuilt with `patch_island.py`): the eleven places in the story's order,
    the real borders of Mirrormere, Bogmire and the Heartwood drawn over the trees, "Place n of 11", and the witches'
    pin no longer sits on the place's own label.
  - Story lines sit higher on an upright phone at home too (chapter2's hook 6).
- **Merge notes:** the two creatures blocks are both kept at the end of `creatures2/catalog.js` and `defs.js`. The gear
  hooks were applied with chapter2's new great-ritual line (`/tmp` copy of `src/gear/hooks.py`; the lines are in main.js).
  The trip test now lays Mirrormere's own pieces (lily-pad jar, pearls).
- **For Chris to decide** (from the reports): small spells on the Gnaw in full, or weak so blades and great rituals
  matter most (gear); the False Moon in three parts (blades for the rim, spells for the spokes, a great ritual for the
  heart) as the pattern for every great Gnaw (chapter2); Bogmire's very dark water (lands); the hinds and cows rearing
  to strike (deer). The rest of the reports' choices were sensible defaults and stand unless he says otherwise.
- Session prompts page (copy buttons): https://claude.ai/artifact/FsLLT3YtPwXdCu4bvDPUkK
- Play-test page for Chris's phone (the home valley): https://claude.ai/artifact/BaAUFy11PzKDsQuoxknXgm

## Earlier handoff (November 29, evening)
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

## Ready to start (round 3, when Chris starts them)
`chapter3` (Bogmire Fen's chapter; owns `rites.js`, `fieldspells.js`), `chapter4` (the Heartwood's chapter), `lands5`
(Northwood, Harvest Downs, the Stormwall), `lands8` (Frostcrown, the Red Mesas, the Glass Desert), `heartisle` (its
land, the keep and towers, the greatest altar, its creatures, the Cold Heart), `mirrormere2` (Mirrormere's places
modelled properly). Their slips say what each owns. The hub keeps `main.js` (chapters may add a few listed lines).

## Next (hub)
1. Merge round 3 as each finishes: `chapter3` and `chapter4` both touch the shared chapter parts, `build.mjs` and
   `airship/places.js`; `lands5`, `lands8` and `heartisle` all add to `tools/regionkit/regions.json`, `edges/places.js`
   and the creature lists.
2. Redraw the map's borders as each place is cut (`tools/mapedit/map_ui.js`, `BORDERS`, then `patch_island.py`).
3. Round 4: chapters V to XI on their lands, the storybook scenes and the ending; then a round of fixing and balance.

## Done
- Nov 30: round 2 merged (chapter2, lands, creatures5, creatures8, gear, props) and wired; the map redrawn.
- Nov 29: all seven sessions merged and wired into the game (above).
- Home valley, rites, landmarks, Altar Workshop (before this repo existed; history in the old local repo).
- The ten-sided valley, in the game and on the map.
- The map made this game's own; the eleven places approved.
- Design written in order: `docs/design.md`. Slips written for seven sessions.
