# The board

## Hub handoff (November 27, 2026)
- The game (`game/`, playable at `play/eleven-altars.html`) is the home valley: 1.6 km, 11 altars (6 with rite
  puzzles that teach travel spells), the Altar Workshop with 3 build sites, landmarks, freed creatures, saved rites.
- **The valley is ten-sided** now (rounded decagon, 2 km across, rim crest 970 m from the middle; `edgeD()` in
  `game/src/world.js`). Every landmark kept its place. Loads in about 11 s in the test browser, no errors.
- **The map** (`map/aethermoor-map.html`) has the ten-sided valley written into the south-west island at true scale
  (atlas 420, 2732; 1 atlas pixel = 10 m).
- **The map is this game's own:** no mist, Coven's names and zone lines hidden; the ten regions drawn as ten-sided
  outlines with numbered names, the airship's dashed route, an "Io & Kore" pin, and a Regions list that flies to
  each (`tools/mapedit/map_ui.js`, `map_ui.css`; pictures in `docs/map/`).
- **Ten regions approved by Chris** (Nov 27) in `docs/regions.md` (pictures in `docs/ten-regions.png` and `docs/regions/`). Waiting for
  Chris to approve or move them.
- The build plan doc (claude.ai): https://claude.ai/artifact/KidagZyHQpmrQ2fmCLpXpE. Parts of it are now out of
  date (it proposed four more areas and four witches); `docs/decisions.md` wins where they differ.
- Chris is answering the 12 open questions (story timing, whose home the valley is, the entities' name, companions,
  altars in every region, the Witching Hour, the rite/gear split, elements, blades, freed beasts, which M7
  creatures, the airship).

## Next
1. Decide what the edge of each region is, on foot and in the air (proposal sent to Chris).
2. The hub writes one slip per session (`docs/slips/`) for the Sunday push.

## Running
- Nothing yet.

## Done
- Home valley, rites, landmarks, Altar Workshop (before this repo existed; history in the old local repo).
- The valley on the Aethermoor map.
