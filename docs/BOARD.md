# The board

## Hub handoff (November 27, 2026)
- The game (`game/`, playable at `play/eleven-altars.html`) is the home valley: 2 km, 11 altars (6 with rite
  puzzles that teach travel spells), the Altar Workshop with 3 build sites, landmarks, freed creatures, saved rites.
- **The valley is ten-sided** now (rounded decagon, 2 km across, rim crest 970 m from the middle; `edgeD()` in
  `game/src/world.js`). Every landmark kept its place. Loads in about 11 s in the test browser, no errors.
- **The map** (`map/aethermoor-map.html`) has the ten-sided valley written into the south-west island at true scale
  (atlas 420, 2732; 1 atlas pixel = 10 m).
- **The map is this game's own:** no mist, Coven's names and zone lines hidden; the ten regions drawn as ten-sided
  outlines with numbered names, the airship's dashed route, an "Io & Kore" pin, and a Regions list that flies to
  each (`tools/mapedit/map_ui.js`, `map_ui.css`; pictures in `docs/map/`).
- **Eleven places approved by Chris** (Nov 27, evening) in `docs/regions.md`: ten regions with shapes that fit the
  land on one triangle budget, plus the Heartisle for the greatest altar. Nature and ruins only; Grey Hat is the one
  friendly face. The map still shows the first ten-sided proposal: **the hub redraws its outlines** once `regionkit`
  sets real borders, and fixes the "Io & Kore" pin covering the "1 Home Isle" label when zoomed out.
- **Budget measured** in the home valley (`docs/design.md`, Budget). Waiting for a benchmark on Chris's laptop and phone.
- The first ten-sided region proposal is kept for the record (`docs/ten-regions.png`, `docs/regions/`).
- Chris answered the open questions (all in `docs/decisions.md`). Still open: the entities' name, which more M7
  creatures come over, the game's final name.
- The old plan doc on claude.ai is out of date; `docs/design.md` replaces it.
- **Benchmark built** (pause menu > Benchmark; `#bench-phone` / `#bench-laptop` / `#bench-ultra`; `game/src/bench.js`):
  7 fixed spots, real frame rate and triangles drawn, "Run all three settings", "Copy results". Stats panel now says
  drawn now / loaded / whole valley at full detail. Waiting for Chris's numbers from his laptop and phone.
- Session prompts page (copy buttons): https://claude.ai/artifact/FsLLT3YtPwXdCu4bvDPUkK
- Hub to-do: redraw the map's outlines when borders are set.

## Next
0. Chris is moving this game's conversations to a new claude.ai project. Its knowledge needs only `docs/START-HERE-sessions.md`; everything else is here.
1. Three sessions start now: `rules`, `regionkit` and `lore` (`docs/slips/`). The Sunday sessions read `lore` first.
2. Sunday: `edges`, `altars`, `blades`, `airship`, `creatures` start together.
3. The hub merges each finished branch, tests it in the home valley and reports to Chris with screenshots.

## Running
- `slip/rules`: running (23 tests on its branch). Tell it: the witches hit the Gnaw very hard, and Kore's power is extremely strong (Chris, Nov 29).
- `slip/regionkit`: running (Mirrormere playable on its branch).
- `slip/lore`: **done and merged** into `main` (Nov 29): `docs/lore/`, `docs/assets.md` (168 rows). Its answers are in `docs/decisions.md`; the Grimoire's witches pages now speak only of Io and Kore.

## Done
- Home valley, rites, landmarks, Altar Workshop (before this repo existed; history in the old local repo).
- The ten-sided valley, in the game and on the map.
- The map made this game's own; the eleven places approved.
- Design written in order: `docs/design.md`. Slips written for seven sessions.
