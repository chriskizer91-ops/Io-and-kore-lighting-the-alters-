# creatures8: Frostcrown Peaks, the Red Mesas, the Glass Desert

Made by the `creatures8` session (November 29, 2026). The report is at the top of `docs/slips/creatures8.md`.
Everything here works the creatures session's way (`../README.md`): a source (`*.src.js`) baked by `tools/bake.mjs`,
packed by `tools/pack.py` into `<place>/<key>.data.js`, built and moved at run time by the shared runtime.

## What this slip added (new files only; the shared files only gained one block at their end)
- `frostcrown/`, `mesas/`, `desert/`: the sources and the baked creatures and stolen things of each place.
- `catalog.js`, `defs.js`: one block at the end each (its imports sit in the block: imports are hoisted).
- `common/plans8.js`: the new body plans (fowl, raptor, snake, lizard, scorpion, tortoise, whale, and Chris's own
  moves for the Hoarmantle, the Wickstoat and the Forge-Spark) and new one-shot moves, added to `anim.js`'s tables when
  imported (new names only; nothing there is changed).
- `common/gnaw8.js`: this slip's Gnaw (snarls, rime wraith, Rime Orrery, mirror husk, Third Sun, hourglass husk, the
  Hourglass) and Io's spirits of the three great beasts.
- `common/m7moves8.js`: Chris's ox, stoat and spark moves, copied from Coven.
- `common/reshape8.src.js`: makes a new animal from another source's body (the deer body under the mountain goat, the
  bighorn and the oryx; the marsh lantern under the desert moth) without editing that source.
- `common/props8kit.src.js`: copies of `props.src.js`'s helpers and the looks these places need.
- `common/tools8/`: `swatches8.py` (more brush cuts from Chris's Hoarmantle and Forge-Spark and Coven's textures),
  `m7tex8.py` + `m7conv8.mjs` (Chris's M7 creatures into this baked format, unchanged), `count8.mjs`, the viewer
  (`viewer8/`), `shots8.py`, `sheets8.py`, `table8.mjs`.

## Remake
From `game/src/creatures2/tools`:
```
python3 swatches.py && python3 ../common/tools8/swatches8.py
node bake.mjs <keys> && python3 pack.py <keys>                       # the new creatures and stolen things
(cd ../common/tools8 && python3 m7tex8.py snowstoat hoarmantle forgespark && node m7conv8.mjs snowstoat hoarmantle forgespark)
python3 pack.py snowstoat hoarmantle forgespark                      # Chris's three, copied
cd ../../.. && node src/creatures2/common/tools8/viewer8/build8.mjs   # play/creatures-creatures8.html
```
Pictures: `cd src/creatures2/common/tools8 && python3 shots8.py <keys> && python3 sheets8.py <out>`.
Coven is read from `/home/claude/chriskizer91-ops/coven-of-the-moon-faire` (commit 7bd10af); it is never written to.
