# Io & Kore: Eleven Altars: source

The game is a set of JavaScript files in `src/`, bundled into one HTML file.

## Play it
Open `dist/index.html` (sent as `Io-Kore-Eleven-Altars.html`) in Edge or Chrome. Everything is inside that one file and it works offline,
apart from the Google fonts.

## Build it again after changing the code
1. Install Node.js (version 18 or newer).
2. In this folder run `npm install` (this fetches three.js and esbuild).
3. Run `node build.mjs`. It writes a fresh `dist/index.html`.

## What each file does
- `src/main.js`: the game itself: controls, camera, spells, flight, menus, the main loop
- `src/world.js`: the 1.6 km valley: land, grass, flowers, trees, sky, water and curse shaders
- `src/geo.js`: the trees, rocks, ferns, mushrooms and crystals
- `src/chars.js` + `src/wkit.js` + `src/witchbake.js`: Io and Kore. The bake data comes from `src/bake.js` (re-bake with `python3 bake.py 85`)
- `src/creatures.js` + `src/m7.js` + `src/m7data.js`: the creatures and their AI. The models are Chris's Aethermoor M7 creatures from Coven of the Moon Faire
- `src/entity.js`: the Blight Wraiths
- `src/boss.js`: the Spires and the Hollow Star
- `src/ults.js`: the great rituals (Sealed Fate, Lunara's Answer)
- `src/magic.js`: particles and spell bolts
- `src/altars.js` + `src/skull.js` + `src/skullbake.js` + `src/skullsrc.js`: the eleven altars and the baked skull (re-bake with `python3 skullbake.py`). The first five are the Moonwood altars; the six after them (Borrowed Flame, Briar Bell, Glasswater, Weaver's, Star Orrery, Alderroot) are built in the style of the Hollow Weir sites
- `src/paintings.js`: the painted roundels and boards on the six newer altars, all drawn in code
- `src/ui.js`: the mini map, full map and Grimoire lore
- `src/index.html`: the page, menus and styling
- `src/kit.js`, `src/noise.js`: shared modelling and noise helpers
- `*.py`: the screenshot and test tools used while building (they need Python with Playwright)

## The Altar Workshop
A separate tool for building altars piece by piece. Open `dist/workshop.html` (sent as `Altar-Workshop.html`).
Build it again with `node build_workshop.mjs`.
- `src/workshop/pieces.js`: every piece in the tray. Many are lifted straight out of the eleven altars by section
  (each altar in `src/altars.js` names its parts with `A.sec('...')` as it builds them; the game still builds whole altars)
- `src/workshop/bench.js`: the workshop itself (the clearing, free placement on any surface, the piece panel, undo, the three altar slots, saving, glow). The same code runs on its own page and inside the game
- `src/workshop/main.js` + `index.html`: the stand-alone page
- In the game (`src/main.js`, "the witches' own altars"): B or Build opens the workshop at a spot a few steps ahead; the valley stops drawing while it is open; built altars stand in the world, clear the grass around them (`uSites` in `world.js`) and show on the map

## The new land and landmarks
- `src/layout.js`: where everything goes (the gorge, falls, cave, mesas, hills, islet, tower, needle, wells, islands)
- `src/world.js`: the terrain shapes them (`landforms()`): the gorge fills from the lake's water, the cave is a pit under the plateau
- `src/landmarks.js`: Moonstair, Windneedle, updraft wells, the Drift and Sky Garden, the Veilfall, the Hidden Library, the islet stones, the Lantern Mesa beacon
- `src/solids.js`: the collision for structures (floors, walls, ceilings, camera), using a bounding-volume tree
- In `src/main.js`: witches stand on structures, swim slowly in deep water, ride updrafts (and can Moonleap again at the top); Kore catches up when you climb; the camera pulls in rather than passing through rock
