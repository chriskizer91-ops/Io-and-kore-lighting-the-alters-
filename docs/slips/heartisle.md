# Slip: heartisle

Branch `slip/heartisle`. Opus 5.5 at extra-high effort if usage allows, otherwise high.

## The job
Build what the last place needs, **the Heartisle** (Chapter XI, The Eleventh Altar; `docs/lore/3-places.md` 11,
`2-chapters.md` XI, `5-encounters.md`, `docs/assets.md`), so its chapter can be made in the next round:

1. **Its land:** cut it with the region builder (`tools/regionkit/`, the lands report shows the steps): the island in
   the Hearthsea, open grass, the sea with currents too strong to swim for its wall, about 2 km. The map already builds
   Hearthstone Keep's ring wall with ten towers at (2340, 1240). A walkable test page: `play/region-heartisle.html`.
2. **Hearthstone Keep, in ruin:** the ring wall, the ten towers (each facing one of the ten great altars), the keep and
   its great hall, the drowned causeway, the First Coven's hall of hats and veils (the `props` session's statues: no
   face ever shows), by `CLAUDE.md`'s model rules.
3. **The greatest altar:** the grandest version of the great altars' shared design (`game/src/altars2/`): a ten-sided
   dais in the keep's great hall, ten arches, one toward each region, meeting in one crown overhead, a piece of each
   region's touch on each arch. Its lit and dark looks.
4. **Its creatures** (the creatures sessions' way: `game/src/creatures2/README.md`): wild ponies, swans, hares; the
   great beast **the Hearth Swan** (a great black swan whose wings carry embers; freed, a spirit that carries both
   witches and heals them as it flies); the Gnaw's **Cold Heart** (Chris), coiled round the Heartfire's root under the
   keep and gnawing at it, wearing no stolen thing.
5. **Phone budget:** every benchmark stop on Phone under 1.8 million triangles drawn.

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/design.md`, `docs/lore/`, `docs/assets.md`, the reports at the
top of `docs/slips/lands.md`, `altars.md`, `creatures.md`, `creatures5.md`, `props.md`.

## You own
- The Heartisle's entry in `tools/regionkit/regions.json` (at the end), its data and place files in `game/src/regions/`,
  its far land and its entry in `game/src/edges/places.js` (two lands sessions work in the same folders: add, don't
  rewrite).
- New `game/src/creatures2/heartisle/` and your block at the end of `creatures2/catalog.js` and `defs.js`, marked with
  this slip's name; your own viewer page `play/creatures-heartisle.html`.
- New `game/src/heartisle/` for the keep, the towers and the greatest altar (the altars kit in `altars2/` is read only:
  the lines it would need are hooks), and `play/region-heartisle.html`.

## Done means
- Pictures of the island from the air and on foot, the keep and towers, the greatest altar dark and lit, every creature
  cursed and freed with its moves, and the Cold Heart; source and game triangles and MB for each model.
- Load time and benchmark on all three settings for the land; Phone under 1.8 million everywhere.
- Report for the hub at the top of this slip; hooks; anything for Chris.
