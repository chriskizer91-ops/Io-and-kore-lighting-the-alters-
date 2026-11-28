# blades: the ritual blades, blade attacks, and the Witching Hour's look

Branch: `slip/blades` (from `main`)      Written: November 27, 2026 by the hub

## The job
Chris: no sword fighter; the two witches are exceptionally skilled with ritual blades, so they have physical attacks
as well as bigger magic. Read `docs/design.md` (Fighting and calming) and `docs/decisions.md`.

1. **The blades.** Io: a moon-crescent herb knife. Kore: a sickle that grows into a scythe as she levels (two models,
   or one that grows). They cut bindings, not flesh: a hit on an entity snaps glowing threads. Model them by
   `CLAUDE.md`'s model rules and fit them to the existing witch models (`game/src/chars.js`, `wkit.js`, `witchbake.js`):
   held, sheathed or hung at the belt when not in use.
2. **Blade attacks.** Real time. Proposal: on a phone, one new Blade button (tap: quick strikes in a short combo;
   hold: a heavy swing). On a laptop, a key or mouse button. Io is quick and precise, Kore wide and sweeping. Hits
   land on creatures and entities through the game's existing hit code (`game/src/creatures.js`, `entity.js`). The
   damage numbers will come from the `rules` slip; use simple stand-ins and list them.
3. **The Witching Hour's look.** When the trance runs: Io glows (proposal: moonlight and moth motes), Kore glows purple
   with mist or pixel motes (Coven's decision for Curtain Call). Kore's Sealed Fate (in `game/src/ults.js`) becomes
   Curtain Call while it runs: make Curtain Call's look, built from Sealed Fate's. Don't change what Sealed Fate is.

## Lore first
If `slip/lore` has been pushed (or merged), read `docs/lore/` and `docs/assets.md` on it before you start: it names
the creatures, entities, altar pieces, gear and ruins, and says which models to reuse. Where it disagrees with this
slip, the lore wins, unless `docs/decisions.md` says otherwise.

## You own
- `game/src/blades/` and `game/src/trance/` (new).
- `play/blades-test.html` (new).

## Done means
- Model viewer screenshots of each blade (and Kore's blade before and after it grows), triangles and MB.
- A short recording or screenshot strip of each witch's blade combo and heavy swing hitting a creature and an entity.
- Screenshots of both witches in the Witching Hour, and Curtain Call.
- Phone screenshot with the Blade button (the screen must still feel uncluttered).
- Hooks for the hub.
