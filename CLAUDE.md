# Io & Kore: Eleven Altars — rules for every session

This repo (named "Io and Kore: Lighting the Altars") holds **Io & Kore: Eleven Altars**, the game Chris is building
with Claude. Chapter I, the home valley, is "Curse of the Moonwood". No character's face is ever shown.
Chris can't code. He builds by talking. Every session follows these rules.

## Start here
1. Read `docs/BOARD.md` ("Hub handoff" first): what is done, what is running, what is next.
2. Read `docs/decisions.md`: Chris's own decisions. His newest word wins.
3. If you were given a work order (`docs/slips/<name>.md`), do only that. Stay inside the files it says you own.

## Who does what
- **The hub** is the one conversation that merges work into the game and keeps the board. Only the hub writes
  `docs/BOARD.md`, `docs/decisions.md` and the files under `game/src/` that the slips don't give away.
- **Other sessions** work on their own branch (`slip/<name>`), only in the folders their slip names, and finish by
  writing a short report at the bottom of their slip: what was built, screenshots, numbers, anything left.

## How to talk to Chris
- Plain words. No code talk unless he asks.
- Prove every step with screenshots and simple numbers.
- Keep phone screens uncluttered.
- Real-time combat only. Final Fantasy 9 is a reference for feel and mechanics; never copy its names, lore or look.

## Models
- Built by Opus 5.5 at high or extra-high effort.
- A very detailed model first (a million triangles or more), baked onto a simpler game model.
- Painted from images that already exist (Chris's art, his texture packs, the Coven and Aethermoor M7 assets).
- Io and Kore: solid colours, the cloth's folds give the texture; Io's face barely shows under her hat; Kore is veiled.
- Every model gets a viewer page and screenshots before it goes into the game.

## Other repos
- `chriskizer91-ops/coven-of-the-moon-faire` and Chris's other repos are read only. Never write to them from here.
- The 3D map in `map/` started as Coven's map of Aethermoor. Changes to it are made by scripts in `tools/mapedit/`,
  so they can be redone on a newer copy of Coven's map.
- Io & Kore: The Unbinding (the first version of this game) is never changed.

## The layout
- `game/` — the game's source (`game/src/`), its build scripts and test helpers. `cd game && npm install && node build.mjs`
  writes `game/dist/index.html`.
- `play/` — the latest playable builds: `eleven-altars.html` (the game) and `altar-workshop.html`.
- `map/aethermoor-map.html` — the Aethermoor 3D map with the home valley (ten-sided, 2 km) on the south-west island.
- `docs/regions.md` — the ten regions and where each sits on the map.
- `tools/mapedit/` — how the valley was put on the map (`patch_island.py`, the valley's heights in `valley_h.json`).
- `tools/tests/` — Playwright screenshot and test scripts (headless Chrome with SwiftShader: slow frames, so watch
  game time, not real time).
- `docs/` — the board, decisions, the design (`docs/design.md`), the regions, and the slips (`docs/slips/`).
- `tools/mapedit/source/` — the original Coven map the edits start from.
