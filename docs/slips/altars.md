# altars: lesser altars, great altars, and levelling up by building an altar

Branch: `slip/altars` (from `main`; read `slip/rules` if it has been pushed)      Written: November 27, 2026 by the hub

## The job
Altars are this game's levels and its save points. Build the two new altar kinds and the level-up flow.
Read first: `docs/design.md` (the Growing part), `docs/decisions.md`, then the existing altar code: `game/src/altars.js`
(the altar kit), `game/src/workshop/` (the Altar Workshop), `game/src/rites.js` (the puzzle panel).

1. **The lesser altar** (save and rest point): "like you set up a little table, a tiny altar". A small cloth-covered
   table with a few candles and offerings, raised in a moment, with a soft glow. Resting there saves the game and
   restores light. More than one exists for every level's worth of play.
2. **The great altar**, one per region: a dais you step up onto with a big arch over it. It must be the most striking
   built thing in its region and match the existing altars' detail. One shared design with a slot for each region's
   own touch (stone, flowers, ice, glass...). The **eleventh and greatest** altar stands on the Heartisle, at the
   ruined castle: the grandest version of the same design.
   **Look:** Chris's lore art in `docs/reference/art/` (ten-sided stones and floors with ten-pointed stars inset in
   gold, drip candles, the horned skull, galaxy jars, threads and bells, lilac blossom, wet stone at night). The
   ruined observatory's star floor is the great altar's feel; the rainy crossroads stone with its candle niche,
   pendulum and spool is the lesser altar's.
3. **Levelling up = building an altar.** When the rules say a level is ready: a chime, a small "an altar wants to rise"
   line (never mid-fight), and at the next lesser or great altar the Workshop opens in its focused view with the new
   pieces this level allows. What the player places decides the growth (from the `rules` slip's data; if it isn't
   ready, use a stand-in table and say so). A short ritual moment at the end shows what grew, in numbers.
4. **Phone first.** The level-up flow must stay uncluttered on a phone.

## Lore first
If `slip/lore` has been pushed (or merged), read `docs/lore/` and `docs/assets.md` on it before you start: it names
the creatures, entities, altar pieces, gear and ruins, and says which models to reuse. Where it disagrees with this
slip, the lore wins, unless `docs/decisions.md` says otherwise.

## You own
- `game/src/altars2/` (new): the lesser and great altar models and their behaviour.
- Additions inside `game/src/workshop/` for the level-up mode (keep the existing free-build mode working).
- `play/altars-test.html` (new).

## Models
Follow `CLAUDE.md`'s model rules (very detailed model baked onto a game model, painted from existing images, viewer
page and screenshots first). The existing altar skull and kit are the quality bar.

## Done means
- Viewer screenshots of both altar kinds (day and night, close and far), with triangle counts and size in MB.
- A recorded walk-through on the test page: earn a level (a test button is fine), get the line, build the altar,
  see the growth numbers, rest and save at a lesser altar, reload and still have it.
- Phone screenshots of the level-up flow.
- Hooks for the hub.
