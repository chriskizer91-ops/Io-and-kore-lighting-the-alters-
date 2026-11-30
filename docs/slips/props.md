# Slip: props

Branch `slip/props`. Opus 5.5 at extra-high effort if usage allows, otherwise high.

## The job
Build the things each place's story and rites need, by `CLAUDE.md`'s model rules (a very detailed source of a million
triangles or more baked onto the game model, painted from images that already exist; a viewer page and screenshots
before anything goes into the game). In this order, as far as the session gets; say what is left:

1. **The rite props for places 3 to 6** (`docs/assets.md` 7): the ring of seven rush-light poles (Bogmire), the cut trunk
   with five turning rings (the Heartwood), the carved owl perch (Northwood), the brass scales and their weights
   (Harvest Downs). Their moving parts move (rings turn, scales tip), so a rite can use them later. What each rite
   does is in `docs/lore/` (`3-places.md`, `5-encounters.md`).
2. **The statues of the First Coven** (`docs/assets.md` 5): hooded, worn, with moss; no face ever shows.
3. **The rite props for places 7 to 11:** the lighthouse lens with four prisms, the three ice-sheathed orrery rings, the
   three singing stones, the seven-minute and four-minute hourglasses, the ten tower braziers.
4. **The altar pieces' looks by place** (`docs/assets.md` 2b: lily-pad jar, pearls, heron skull, rush-lights and the
   rest), as looks on the Workshop's existing pieces (the rules count the kind, so no numbers change).
5. **Ruins:** the Red Mesas' cliff dwellings and sun temple (`docs/assets.md` 5).
(Mirrormere's three turning standing stones are being built by the `chapter2` session.)

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/assets.md`, `docs/lore/`, the reports at the top of
`docs/slips/altars.md` and `docs/slips/blades.md` (how the models there were built and baked).

## You own
- New `game/src/props/` and `play/props-viewer.html`.
- For the altar looks: new files under `game/src/props/altar-looks/`; the lines the Workshop needs to use them are hooks
  for the hub (`game/src/workshop/` and `altars2/` stay as they are).

## Done means
- Viewer screenshots of each piece (whole, close, and its moving parts in motion), triangles (source and game) and MB.
- No character's face is ever shown.
- Report for the hub at the top of this slip: what was built, what is left; hooks for the hub.
