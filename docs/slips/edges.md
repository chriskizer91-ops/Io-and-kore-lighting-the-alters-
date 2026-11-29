# edges: where a region ends

## Report for the hub (November 29, 2026, the edges session) — done
**Play it:** `play/edges-test.html` (the home valley with the edge in it). Fly to the rim (Moonleap, hold jump to
glide) and keep going. The wall kit's viewer: `game/src/edges/kit-viewer.html` (`#pieces`, `#piece-trunk`,
`#wall-heartwood`, `#wall-<place>` for any of the eleven). How it all works and how each place uses the kit:
`game/src/edges/README.md`. Pictures: `game/src/edges/shots/`.

**What was built** (all in `game/src/edges/`; nothing outside it changed except this report and the test page)
1. **The wind in the air** (`wind.js`): nothing until the rim's upper slope, then a push that grows the further out
   you go, with slow gusts so you gain a few metres and lose them again. A hard limit sits 581 m past the crest.
   Out past the crest the wind also holds you up at the crest's height, so you never land outside the valley.
2. **The wind seen** (`wind.js`, `styles.js`): streaming leaves and lilac petals with mist round the camera at the
   edge, thicker and faster the harder it blows; a band of streaming mist over the rim, seen from the valley floor.
   Eight looks for the eleven places (leaves, needles, mist, chaff, spray, snow, dust, sand).
3. **The far land** (`farland.js`, data cut from the map by `make_farland.py`): the sea, the rest of the island, the
   islands and the mainland coast to the north-east, from the map's own heights and ground, out to 22 km, fading
   into the haze. The rim's outer side now falls to the sea as it does on the map. The seam does not show.
4. **The airship call** (`prompt.js`): pushing outward against the wind for a second brings up one small line,
   "Call the airship?" with Yes / Not now. It reports the choice (`edges.onAirship`, and an `edges:airship` event).
5. **The wall kit on foot** (`wallkit.js`, `places.js`): ground shapes (ridge, cliff, canyon, crevasse, deep water,
   river, downs, shore), pieces (briar and drowned thickets, ancient trunks, ruin walls, rock faces, deadfall,
   drowned stumps, ice blocks, sea stacks, the valley's pine planted too thick) and on-foot pushes (current,
   sandstorm, whiteout). All placed by the distance to the border (0 middle, 1 wall), so they follow any shape.
   `places.js` gives each of the eleven places its wall; every one is shown on a sample region in the viewer.

**Numbers** (push in metres a second; her flight is 15, a dash 26)
| Where | Push |
| --- | --- |
| At the rim's crest | 1.4 |
| 10% further out (97 m past the crest) | 4.3 |
| 25% further out (243 m) | 10.6 |
| 50% further out (485 m) | 25.0 |
| Hard limit (581 m) | 32, cannot be passed |
- A hard glide straight out stops **323 m past the crest** (after about 80 s of trying); gliding and dashing every
  chance stops at **402 m**. Neither reaches the hard limit. (Test: `tests/push_test.py`, counted in game time.)
- The prompt came up 14 s into a hard glide (10 s with dashes), 110 to 130 m past the crest. On a phone (412 × 915)
  it is 276 × 44, under the little map; "Yes" and "Not now" were both tapped and reported.
- **Frame rate** at the rim, looking out (test browser, software drawing, so only the comparison means anything):
  main build without the edge 4.1 a second; with the edge and far land 3.4; with the edge, far land hidden 3.2.
  The far land costs no measurable time: 33 thousand triangles (2.58 against 2.54 million drawn). The wind adds
  5 thousand. Chris's laptop and phone benchmark will give the real numbers.

**Pictures** (`game/src/edges/shots/`): 01 the push chart · 02 the wind from the valley floor · 03 on foot at the
crest · 04 in the air · 05 the far land from the rim and 06 the same view on the map · 07 looking back at the rim ·
08 the call on a phone · 09 pushing against the wind with the call up · 10 every place's wall · 11 the ancient trunk ·
12 the Heartwood's wall.

**Hooks for the hub** (main.js only; the same lines `build-test.mjs` puts in while bundling, `HOOKS` there):
1. `import { Edges } from './edges/index.js';` with the other imports.
2. `let edges = null;` beside `let landmarks = null;`.
3. After the landmarks line in `start()`: `edges = new Edges({ scene, world, U, quality: preset }); await edges.build(prog); world.stats.world += edges.tris;`
   then `edges.onAirship = yes => { … }` (the airship slip's start; the test page shows a toast).
4. In `stepWitch`, the line ending `// the rim's crest is the edge of the world` becomes
   `if (edges) edges.step(w, dt, w === player ? want : null); else { …the old line… }`.
5. In `loop()`, after `world.sky.position.copy(camera.position);`: `if (edges) edges.update(dt, player, camera.position);`.
world.js needs no change. At start `Edges` lowers the valley's own ground past the crest under the far land and clears
its grass there, and while it runs it thins the haze when you are up on the rim or high in the air so you can see
out (README, "Hooks"). If the hub would rather have those inside world.js, they are two short functions to move.

**Left to do, and for Chris**
- **Every wall piece is now a proper model** (Nov 29, afternoon): a very detailed source (2.8 to 7 million
  triangles) baked onto a near and a far game model, painted from Chris's texture photos (`game/src/edges/bake/`,
  how to make another: its README). Source / near / far triangles: rock face 7.0M / 3,914 / 592 (and a red tint for
  the Mesas) · ruin wall 2.85M / 3,058 / 562 · sea stack 3.80M / 4,020 / 630 · ice blocks 2.91M / 2,502 / 422 ·
  briar 3.71M / 5,094 / 812 · drowned thicket 3.49M / 4,574 / 888 · drowned stumps 3.37M / 1,584 / 294 · ancient
  trunk 3.08M / 5,726 / 946 · deadfall 2.83M / 2,602 / 406. About 0.4 to 0.8 MB each, carried only by a region that
  uses it. Pictures: `game/src/edges/shots/models/` (each piece near and far, close, clay, maps, source; each place's
  sample wall). Sample walls: Bogmire 1.38M triangles, Heartwood 2.46M, Northwood 3.07M (mostly the valley's pines),
  Stormwall 0.48M, Frostcrown 0.20M, at near detail with no near/far switching yet.
- For the hub / regionkit, from the samples: the Red Mesas' canyon ledges are only 2–3 m wide, so its rocks perch on
  sheer edges; the Stormwall's sea stacks stand on the clifftop, not in the sea (their band in `places.js` sits past
  the land-side cliff); the drowned thicket reads like a reed bed from 90 m or more; `buildWall` uses one version
  for every piece (near/far switching by distance is still to do); no wet shine on wood or ice beyond a faint glint.
- Other regions: `make_farland.py` cuts each region's far land from its spot on the map (one command), and
  `places.js` already holds each wall; regionkit's border plugs straight in (`makeRegion({ border })`).
- Chris tried the wind (Nov 29, afternoon): "The wind feels good." Its three numbers stay as they are (`places.js`
  `wind`: starts on the rim's upper slope, 32 m/s at the hard limit, hard limit 581 m past the crest).

---

Branch: `slip/edges` (from `main`)      Written: November 27, 2026 by the hub

## The job
Make the edge of a region feel natural, on foot and in the air, first in the home valley. Chris approved all four
parts (see `docs/design.md`, World):
1. **On foot:** a real wall that fits the land. The home valley's is its ten-sided mountain rim (already there).
   Make the kit that the other regions' walls will use (thickets, deep water, ancient trunks and ruin walls, cliffs,
   crevasses, sandstorm, sea currents and so on) as reusable pieces, and describe how each place in
   `docs/regions.md` uses them. Regions have shapes that fit the land, so work from a distance-to-border measure
   (0 in the middle, 1 at the wall), not from a fixed shape.
2. **In the air: a diffused edge of wind.** It pushes lightly at first, then harder, then harder still the further in
   you go: it should feel as if you might get through but it's just too hard. A last hard limit sits far inside it,
   reachable only in odd circumstances. The wind must be seen: streaming leaves, mist, snow or sand by region.
   Chris's words: "a diffused edge that lightly pushes you back at a certain area and then pushes back harder and then
   harder the further into it you go."
3. **The far land:** past the edge, the real Aethermoor shows at low detail, built from the map's height and ground
   data (`map/aethermoor-map.html`; reading it: `tools/mapedit/patch_island.py`), so the land looks whole. Very few
   triangles; it fades into the sky's haze. Use the home valley's real place on the map (atlas 420, 2732): the sea,
   the rest of the island, the mainland coast to the north-east.
4. **The airship call:** pushing hard against the wind brings up one small prompt, "Call the airship?" For now it
   only shows the prompt and reports the choice (the `airship` slip does the flight).

## Lore first
If `slip/lore` has been pushed (or merged), read `docs/lore/` and `docs/assets.md` on it before you start: it names
the creatures, entities, altar pieces, gear and ruins, and says which models to reuse. Where it disagrees with this
slip, the lore wins, unless `docs/decisions.md` says otherwise.

## You own
- `game/src/edges/` (new): the wind, the far land, the prompt, the wall kit.
- `play/edges-test.html` (new): the home valley with your edge in it, built from your branch.

## Read, don't change
`game/src/world.js` (`edgeD()`: 0 in the middle, 1 at the rim's crest), `game/src/main.js` (how the witch moves:
`stepWitch`, gliding, updrafts). If you need the witch's movement to take a push, write the hook for the hub.

## Done means
- On the test page: gliding toward the edge, the push is felt (numbers: the push in metres per second at the crest,
  10%, 25% and 50% further out; and how far a hard glide gets before it stops).
- Screenshots: the wind seen from the ground and in the air; the far land from the rim (sea and mainland) beside the
  same view on the map; the prompt on a phone screen (it must stay small).
- Frame rate with and without the far land.
- Hooks for the hub: the lines `main.js` and `world.js` need.
