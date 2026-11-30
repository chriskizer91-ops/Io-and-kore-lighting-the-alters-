# Slip: lands5

Branch `slip/lands5`. Opus 5.5 at high effort (extra-high for the model work if usage allows).

## The job
Cut **Northwood (5), Harvest Downs (6) and the Stormwall (7)** out of the map with the region builder, the way the `lands` session made Bogmire Fen and the
Heartwood: land only, a walkable test page for each (`play/region-<place>.html`), with their walls, wind and far land.
Their creatures are built already (`creatures5` and `creatures8`); their chapters come in a later round.

1. **Cut each** with `tools/regionkit/` (its README; the lands report at the top of `docs/slips/lands.md` shows the
   newer steps: place files, `farland.sh`, `edge_test.py`). Shapes (`docs/regions.md`, `docs/lore/3-places.md`):
   Northwood, deep pine, dense, about 1.5 km, trees too thick and ridges for its wall; Harvest Downs, ruined farms
   and patchwork fields, about 2.5 km, high downs and a wide river round the vale; the Stormwall, a slim band of high
   ground on the east coast (about 1 by 4 km) with the sea on one side, likely a new cut method for a coast or a ridge
   line (the region kit's README says how to add one). Each lands on the valley's triangle budget (the builder's bench step).
2. **Their edges** from the edges' wall kit and the region kit's wind and far land; "Call the airship?" at each.
3. **The ground cover and kits they need** (`docs/assets.md` 5 and 6), by `CLAUDE.md`'s model rules (a very detailed
   source of a million triangles or more baked onto the game model, painted from images that already exist; a viewer
   page and screenshots): wheat and corn fields, hedgerows, the ruined farms and a windmill (Harvest Downs); sea cliffs, sea stacks and
   shingle (the Stormwall); Northwood's pines from the home valley's kit, with fallen trunks and ridges. New pieces go in `game/src/kits/` beside the lands session's.
4. **Phone budget:** every benchmark stop on Phone under 1.8 million triangles drawn (Chris's Pixel 7a).

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/design.md`, `docs/regions.md`, `docs/lore/3-places.md`, the
reports at the top of `docs/slips/lands.md`, `regionkit.md` and `edges.md`, `tools/regionkit/README.md`,
`game/src/kits/README.md`.

## You own
- Your places' entries in `tools/regionkit/regions.json` (add them at the end), their data and place files in
  `game/src/regions/`, their far land, their entries in `game/src/edges/places.js`, and new kit pieces in
  `game/src/kits/`. Another lands session works in the same folders this round: add, don't rewrite. A new cut method
  goes in as a new function; a change to how existing places are cut is a hook for the hub.
- `play/region-<place>.html` for your three.

## Done means
- For each place: the cut on the map (its border in gold), pictures from the air, on foot, at the wall and looking
  back, the same view on the map; load time and benchmark on all three settings, Phone under 1.8 million everywhere.
- Viewer screenshots of each new kit piece with its triangles (source and game) and MB.
- The borders' points for the map (`tools/regionkit/out/<id>.border.json`).
- Mirrormere, Bogmire and the Heartwood still the same (their pages load, same numbers).
- Report for the hub at the top of this slip; hooks for the hub; anything for Chris.
