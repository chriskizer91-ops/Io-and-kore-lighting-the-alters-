# The board

## Hub handoff (December 1, 2026)
- **Round 3 is merged into `main`** (chapter3, chapter4, lands5, lands8, heartisle, mirrormere2). Every page rebuilt
  from the merged code and loaded on a phone-sized screen with no errors (home, three chapters, ten lands).
  - **Chapters playable:** II Mirrormere (21.6 MB, its places now proper models), III Bogmire Fen (24.0 MB),
    IV the Heartwood (28.3 MB): `play/chapter-<place>.html`, all reached by airship. Home valley 14.0 MB.
  - **Lands cut:** all ten places outside the home valley (`play/region-<place>.html`); the Heartisle with Hearthstone
    Keep, its ten towers and the greatest altar. Every creature is built, the Heartisle's included (the Cold Heart).
  - **The map:** the real borders of all ten cut places.
- **Merge notes:** the three lands branches each added cut methods and region hooks; kept side by side (`cut.py`:
  ridge-walk, coast-band, island, dry places; `region.js`: lands5's `stops(world, list)` and the long `paint` call, which
  the Heartisle's place file now follows). The two chapter branches' shared-part options are joined (`kinds`/`small`,
  `keepOut`/`fence`, `wlAt` handed in or the land's). **chapter4's seven `main.js` lines were not in its branch**;
  added at the merge, fitted to chapter3's `wlAt`. The Red Mesas' airship page is `region-mesas.html`.
- **Left from the reports (hub):** remove Mirrormere's own copy of Reedbreath (chapter3's hook 2: harmless while it
  stays); Bogmire's and the Heartwood's found gear is not in the rules' `gear.json` yet (waits in the chapter saves);
  `fieldspells.js` draws Moonstep's shimmer at one water level (chapter4's hook 6); the big map still shows the
  Heartisle's whole island (heartisle's `island.py --map-out`); the Stormwall is painted red rock on the big map.
- **For Chris:** 23 questions from the six reports, each with its picture, on one page with answer buttons and a
  "Copy my answers" button: https://claude.ai/artifact/2BFasZEQ39wmoc2vZEpEbS (it links the chapters and the lands).
- Play pages: home https://claude.ai/artifact/BaAUFy11PzKDsQuoxknXgm · II https://claude.ai/artifact/6b9VuGh9QmdBdpfn3ihke9 ·
  III https://claude.ai/artifact/QkDhxJhhpLw8TV2LbRXENW · IV https://claude.ai/artifact/DYjXYphN2zjUh1hZHHs2HR
- Session prompts page (copy buttons): https://claude.ai/artifact/FsLLT3YtPwXdCu4bvDPUkK

## Earlier handoff (November 30, morning)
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
- **Chris decided** (Nov 30, `docs/decisions.md`): small spells stay weak on the Gnaw (blades and great rituals are
  required); every great Gnaw is fought in the False Moon's three parts; Bogmire's black water stays; the hinds and
  cows keep rearing to strike.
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

## Round 3 (done, merged Dec 1)
`chapter3` (Bogmire Fen's chapter; owns `rites.js`, `fieldspells.js`), `chapter4` (the Heartwood's chapter), `lands5`
(Northwood, Harvest Downs, the Stormwall), `lands8` (Frostcrown, the Red Mesas, the Glass Desert), `heartisle` (its
land, the keep and towers, the greatest altar, its creatures, the Cold Heart), `mirrormere2` (Mirrormere's places
modelled properly). Their slips say what each owns. The hub keeps `main.js` (chapters may add a few listed lines).

## Next (hub)
1. Chris's answers to the 23 questions (the review page) into `docs/decisions.md`; then the changes they ask for.
2. Round 4: chapters V to XI on their lands (Northwood, Harvest Downs, the Stormwall, Frostcrown, the Red Mesas, the
   Glass Desert, the Heartisle and the ending), the storybook scenes, and a model pass on the first-pass shapes the
   chapter reports list; then a round of fixing and balance.

## Done
- Dec 1: round 3 merged (chapter3, chapter4, lands5, lands8, heartisle, mirrormere2); all pages rebuilt and loaded.
- Nov 30: round 2 merged (chapter2, lands, creatures5, creatures8, gear, props) and wired; the map redrawn.
- Nov 29: all seven sessions merged and wired into the game (above).
- Home valley, rites, landmarks, Altar Workshop (before this repo existed; history in the old local repo).
- The ten-sided valley, in the game and on the map.
- The map made this game's own; the eleven places approved.
- Design written in order: `docs/design.md`. Slips written for seven sessions.
