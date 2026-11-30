# Slip: lands

Branch `slip/lands`. Opus 5.5 at high effort (extra-high for the model work if usage allows).

## The job
Cut the next two places out of the map with the region builder, the way Mirrormere was made:
**Bogmire Fen** (Chapter III, Lamps of the Black Fen) and **the Heartwood** (Chapter IV, The Tolling). Land only:
walkable test pages like `play/region-mirrormere.html`. Their creatures are already built; the `chapter2` session is
making the page that will bring creatures and altars into every place.

1. **Cut each** with `tools/regionkit/` (its README: about six commands a region). Bogmire: `kind-patch` on fen and
   river, about 3 km, open and almost flat. The Heartwood: mixed old forest with small lakes, about 1.5 km, dense, with
   Coven's towns as ruins (`docs/regions.md`, `docs/lore/3-places.md` 3 and 4). Each lands on the valley's triangle
   budget (the builder's bench step).
2. **Their edges:** the wind, the walls on foot from the edges' wall kit (Bogmire: deep black water, drowned thicket
   and drowned stumps; the Heartwood: ancient trunks, briar, ruin walls), and the far land (`make_farland.py`).
3. **The ground cover they need**, as new kits built by `CLAUDE.md`'s model rules (a very detailed source of a million
   triangles or more baked onto the game model, painted from images that already exist; a viewer page and screenshots):
   Bogmire's reed beds, bulrushes and peat banks, lily pads and black water (`docs/assets.md` 6); for the Heartwood,
   the home valley's oak, birch, pine and fern kits, plus broken ruin walls and roofs of Coven's towns with the
   strange light in their windows (`docs/assets.md` 5).
4. **Phone budget:** Chris's Pixel 7a is smooth up to about 1.8 million triangles drawn (`docs/design.md`, Budget).
   Every benchmark stop on Phone stays under that.

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/design.md`, `docs/regions.md`, the reports at the top of
`docs/slips/regionkit.md` and `docs/slips/edges.md`, `tools/regionkit/README.md`.

## You own
- `tools/regionkit/`, `game/src/regions/` (the builder, its data files, its test page), new `game/src/kits/`.
- In `game/src/edges/`: `places.js` entries and far-land data for Bogmire and the Heartwood only.
- `play/region-bogmire.html`, `play/region-heartwood.html`.

## Done means
- For each place: the cut on the map (its border in gold), pictures from the air, on foot, at the wall and looking
  back, the same view on the map; load time and benchmark on all three settings, Phone under 1.8 million everywhere.
- Viewer screenshots of each new kit piece with its triangles (source and game) and MB.
- The borders' points for the map (the hub redraws the map's outlines).
- Report for the hub at the top of this slip; hooks for the hub.
