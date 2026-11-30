# creatures2: beasts and Gnaw for Mirrormere, Bogmire Fen and the Heartwood

Made by the `creatures` session (November 29, 2026). See `docs/slips/creatures.md` for the report.

## Use it
- `index.js` is the one door: `make(key)` (async) or `preload(keys)` then `makeNow(key)`; every creature answers
  `root`, `play(move)`, `update(dt)`, `setLook(cursed)`, `info`. Advance `CLOCK.value` by `dt` each frame.
- `catalog.js` lists every creature: region, body plan, moves, how it is calmed or cut loose, what it was made from.
- `play/creatures-viewer.html` shows them all. Rebuild it from `game/`: `node src/creatures2/viewer/build.mjs`.

## How a creature is made
1. `<region>/<key>.src.js` describes it (bake time only): a skeleton and smooth parts (lofts) with sculpted detail
   and a painting. The brush detail is cut from Chris's M7 creature textures (`tools/swatches.py`).
2. `tools/bake.mjs` builds the source model (a million triangles or more) and the light game model from the same
   surfaces, then bakes the normal map, shadowing (rays), painting, curse veins and glow into one texture layout.
3. `tools/pack.py` writes `<region>/<key>.data.js` (WebP planes + the mesh).
4. At run time `common/runtime.js` decodes it; `common/anim.js` moves the bones (one function per body plan);
   `common/beast.js` adds the curse's threads and the calming; `common/gnaw.js` builds the Gnaw round baked props;
   `common/m7re.js` recolours Chris's M7 creatures (from `game/src/m7.js`, unchanged).

To remake one: `cd tools && python3 swatches.py && node bake.mjs <key> && python3 pack.py <key>`, then rebuild the viewer.
Proof pictures: `node bake.mjs <key> --hi && python3 clay.py <key>`; viewer pictures: `python3 shots.py <key>`.

## The deer body (slip `deer`, November 29, 2026)
The red deer hind and stag, the lake elk cow and bull and the Elder Hart share one new body (they were Chris's Rot-Stag
before). `common/deer.src.js` is the source (1.5 million triangles, built on the kit's quad bones), painted three ways
(red deer, lake elk, the Hart) and packed by `tools/deerpack.py` into one file, `common/deer.data.js`: one game model,
one normal map and shadowing, three coats, the mane mask and the maned neck as a morph. `common/deer.js` builds an
animal from its catalog row (`deer: { coat, mane, maneCol, maneK }`, plus its `antlers`, which sit on the new skull as
they are). To remake it: `cd tools && python3 swatches.py && node bake.mjs deer_red deer_elk deer_hart && python3 deerpack.py`,
then rebuild the viewer. Proof pictures: `node bake.mjs deer_red --hi && python3 clay.py deer_red`.
