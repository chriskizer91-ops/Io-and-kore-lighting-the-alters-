# airship: Grey Hat, the airship, and travelling between regions

Branch: `slip/airship` (from `main`)      Written: November 27, 2026 by the hub

## The job
The witches travel between the eleven places (ten regions and the Heartisle) by airship, with Grey Hat (Coven's
model) as captain. Grey Hat is the one friendly face in the game: there are no townsfolk. Read
`docs/design.md` (World), `docs/regions.md`, `docs/decisions.md`.

Coven's pieces to start from (read only, from `chriskizer91-ops/coven-of-the-moon-faire`; copy into this repo, never
write there): Grey Hat `game/people/folk/greyhat_npc.js`; the ships `game/flight/src/ships/` (skiff, cutter, brig,
frigate, galleon, man-o'-war) with `game/flight/src/ship/`; the moored ship `game/flight/moored/moored-ship.js`.
Pick the ship that suits a captain who ferries two witches; say why.

1. **Arriving and leaving.** The airship comes down to a region's landing spot (each region gets one, near its edge),
   Grey Hat greets them, they board, and it lifts away. When it is called from the wind at the edge (the `edges` slip
   shows the prompt), it comes to the nearest landing spot.
2. **The journey.** Choosing where to go uses this game's map (`map/aethermoor-map.html`, its Regions list): only
   regions already reached or next in the story can be chosen. A short flight scene, then arrival.
3. **One page per region.** Each region will be its own page (to keep phones fast). Plan how the game hands over the
   saved progress when it moves from one page to the next, and build it for the home valley and one stand-in page.

## Lore first
If `slip/lore` has been pushed (or merged), read `docs/lore/` and `docs/assets.md` on it before you start: it names
the creatures, entities, altar pieces, gear and ruins, and says which models to reuse. Where it disagrees with this
slip, the lore wins, unless `docs/decisions.md` says otherwise.

## You own
- `game/src/airship/` (new), `play/airship-test.html` (new), and a small addition to the map's controls in
  `tools/mapedit/map_ui.js` (the "go here" choice), redone with `tools/mapedit/patch_island.py`.

## Done means
- Screenshots: the airship landing in the home valley, Grey Hat greeting the witches, the map with travel choices,
  the flight, arriving at the stand-in page with progress intact (numbers: XP and learned rites before and after).
- Size in MB the airship and Grey Hat add to a page.
- Hooks for the hub.
