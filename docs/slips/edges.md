# edges: where a region ends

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
