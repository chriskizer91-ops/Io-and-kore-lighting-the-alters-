# Slip: lands8

Branch `slip/lands8`. Opus 5.5 at high effort (extra-high for the model work if usage allows).

## The job
Cut **Frostcrown Peaks (8), the Red Mesas (9) and the Glass Desert (10)** out of the map with the region builder, the way the `lands` session made Bogmire Fen and the
Heartwood: land only, a walkable test page for each (`play/region-<place>.html`), with their walls, wind and far land.
Their creatures are built already (`creatures5` and `creatures8`); their chapters come in a later round.

1. **Cut each** with `tools/regionkit/` (its README; the lands report at the top of `docs/slips/lands.md` shows the
   newer steps: place files, `farland.sh`, `edge_test.py`). Shapes (`docs/regions.md`, `docs/lore/3-places.md`):
   Frostcrown, snowfields 1.8 to 2.6 km high, about 3 km, crevasses and a whiteout for its wall; the Red Mesas, mesa
   ground, about 2.5 km, canyon walls; the Glass Desert, open desert, about 4 km, a wall of sandstorm. The open places
   will want the region kit's `kind-patch`. Each lands on the valley's triangle budget (the builder's bench step).
2. **Their edges** from the edges' wall kit and the region kit's wind and far land; "Call the airship?" at each.
3. **The ground cover and kits they need** (`docs/assets.md` 5 and 6), by `CLAUDE.md`'s model rules (a very detailed
   source of a million triangles or more baked onto the game model, painted from images that already exist; a viewer
   page and screenshots): snow, ice walls and crevasses (Frostcrown); red rock mesas and canyon walls, and the cliff dwellings and sun
   temple ruins (the Red Mesas); glass dunes, sand and the sandstorm (the Glass Desert). New pieces go in `game/src/kits/` beside the lands session's.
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
