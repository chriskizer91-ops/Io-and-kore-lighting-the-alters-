# Slip: creatures5

## Report for the hub (November 29, 2026, the `creatures5` session)

**Done** on branch `slip/creatures5`. Open **`play/creatures-creatures5.html`** (one file, 37 MB): every creature of
Northwood, Harvest Downs and the Stormwall, corrupted and freed (the Gnaw: cut loose), day and night, every move a
button. On a phone: the name at the top (tap it for the list), the look and the moves at the bottom, ☾ for day or
night, i for the numbers. Built by Opus 5.5 at high effort.

### What was built
- **30 creatures** (and 13 stolen things for the Gnaw to wear), all from the master list (`docs/assets.md` 1a to 1c)
  and the lore (`docs/lore/3-places.md`, `5-encounters.md`).
  - **Northwood:** lynx (new), pine wolf (Chris's Thornhound recoloured grey, its thorns cut away), raven (new),
    **Nightwing, the great owl** (new: a great grey owl, her wings about 10 m across at game size, wider than the arch),
    wild boar and pine marten (the Heartwood's, reused), snarls wearing a shed antler and an old bone, and **the Bare
    Crown** (an ancient elk's antlers, far too wide for any living elk, carried on an elk drawn in threads).
  - **Harvest Downs:** feral goat, wild horse, brown hare, harvest mouse (all new), crow and rook (the raven
    recoloured), a swarm of harvest mice (seven at once), **the Chalk Mare** (the wild horse made great: chalk-white,
    dappled flint-grey, a long silver mane), wild boar (reused), snarls wearing a rusted sickle and a weathervane, the
    **scarecrow** husk (no face on its sack head), and **the Gleaner** (nine scarecrows lashed into a giant, the
    windmill's sails on its back, a blade of six sickles, dragging the millstone).
  - **The Stormwall:** gull, puffin, sea eagle, grey seal, shore crab (all new), cliff goat (the feral goat
    recoloured), **Horncliff, the great ram** (from the goat body: old, grizzled, lichen on him, horns that curl three
    times), snarls wearing a bundle of net and a cork float, the **anchor husk** (a rusted anchor and its chain on four
    legs of thread), and **the Wrecklight** (the lighthouse's great lens on a tower of threads, a violet beam turning,
    twelve seabirds wheeling into it).
- **Moves:** every beast has stand, walk (or hop), run (or fly), attack, flinch, calmed, thank-you and its own wild life
  (washing, browsing, grazing, pecking, calling, basking, feeding...). The attacks fit the animal: the lynx pounces,
  the hare boxes, the goats and Horncliff rear and butt, the wild horse bucks, the Chalk Mare rears and strikes, the
  birds peck, swoop or dive. Every Gnaw has stand, walk, run, attack, flinch and cut loose, and its own: **Fade into
  the dark** (the Bare Crown, glimpsed between the trunks), **Stand still** (the scarecrow, when watched), **Reap**
  (the Gleaner: a full turn of its blade and a ring of corruption), **Drag** (the anchor husk), **Sweep the beam**
  (the Wrecklight: the birds fly into it).
- **Calmed and cut loose** work as in the other places: the beast shudders, the threads pull out into a snarl that
  flees, its colour comes back; a Gnaw's threads fall back into the cold, its stolen thing drops, ordinary, and a
  pale moth rises. Freed great beasts are ready to be Io's spirits (that glow is a later job, as before).

### How they are made (the model rules)
- **Every new model is a very detailed source model, 1.0 to 6.5 million triangles, baked onto the game model**
  (the beasts 20,000 to 45,000 triangles, as the slip asks; only the reused ones differ: the Heartwood's boar has
  5,600 and Chris's Thornhound, without its thorns, 13,300): fur, feathers, horn, bark, rust and cloth carried over as
  a normal map, shadowing worked out by firing rays, the painting and the curse's veins baked alongside.
- **Painted from images that already exist:** the brush strokes are cut from Chris's M7 textures (the Wickstoat's,
  Rot-Stag's, Thornhound's and Glowcap's colour maps) and from Kore's own textures in `game/tex/` (her horn for the
  horns and antlers, her cloak for the scarecrows' coats); the Glowcap's chevron patches give the straw and wicker, the
  Thornhound's stone plates the millstone and flint.
- **Two new kits, so the new bodies look right:** a four-legged body in the deer session's manner, every proportion
  as data (lynx, goats, Horncliff, horses, hare, mouse), and a perching-bird body (raven, crow, rook, gull, puffin,
  sea eagle, Nightwing), its wings built open for flight and folded along the body by the bones.
- Proof pictures (source model, game model plain, game model wearing the bake): `docs/slips/creatures5/clay_*.jpg`
  (Chalk Mare, Horncliff, Nightwing, lynx, puffin, feral goat).

### Pictures (`docs/slips/creatures5/`)
- **One sheet per creature, `<key>.jpg`:** corrupted (or the Gnaw) side on and three-quarter at night, freed (or cut
  loose) side on and three-quarter by day, then a strip of every move.
- **One picture per place:** `place_northwood.jpg`, `place_harvest.jpg`, `place_stormwall.jpg` (every creature,
  corrupted above, freed below).
- `phone.jpg`: the viewer on a phone screen (the Chalk Mare, the Wrecklight, the list).
- No character's face is ever shown: the only figures are animals, threads and things (the scarecrow's sack head has
  no face on it).

### The numbers
Size is the tallest point at game size (or the length, where marked). MB is the creature's own data.
**Northwood**

| Creature | Size | Game model (triangles) | Baked from (triangles) | MB | Moves | How it is calmed or cut loose |
| --- | --- | --- | --- | --- | --- | --- |
| Lynx | 85 cm | 25,214 | 1.6 million | 1.40 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | It pounces out of the dark between the trunks: dodge the leap, then calm it while it turns. The snarl comes out of its ruff. |
| Pine wolf | 1.1 m | 13,293 | Chris's M7 bake | 0 (Chris's M7 file) | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | The pack comes all at once, out of the dark: keep the light up, calm them one by one. The snarl comes out of the scruff. |
| Raven | 29 cm | 25,622 | 1.4 million | 1.18 | Stand, Walk, Fly, Attack, Flinch, Calmed, Thank-you, Wild life | They come out of the dark in a tumbling pair: dodge the swoop, calm each as it turns. The snarl comes out from under a wing. |
| Nightwing, the great owl (great beast) | 2.4 m | 38,319 | 5.3 million | 3.15 | Stand, Hop, Fly, Attack, Flinch, Calmed, Thank-you, Wild life | The great beast: she sweeps silently out of the dark and is never hurt. Dodge the swoop, hold her, calm her. Freed, she is Io's spirit: she sweeps through the Gnaw without a sound and blinds them for a moment. |
| Wild boar | 93 cm | 5,567 | 1.6 million | 0 (the Heartwood's file) | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | It charges with its head low: sidestep, then spells. The snarl comes out of its mane. |
| Pine marten | 37 cm | 20,583 | Chris's M7 bake | 0 (Chris's M7 file) | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | Quick and hard to hit: slow it, then calm it. The snarl jumps out of its back. |
| Snarls (shed antler, old bone) | 58 cm | 27,930 | 2.1 million | 0.31 | Stand, Walk, Run, Attack, Flinch, Cut loose | They wait in the dark between the trunks: Owl's Eye shows them. One cut each; the bone or the antler drops, ordinary, and a pale moth rises. |
| The Bare Crown (great Gnaw) | 5.9 m | 67,558 | 3.2 million | 1.67 | Stand, Walk, Run, Sweep the crown, Fade into the dark, Flinch, Cut loose | The great Gnaw of Northwood. First it is glimpsed between the trunks (it fades into the dark), then it hunts the witches. Cut its legs of thread, unweave the knot where its heart would be, banish it in the ring of the oldest pines. Cut loose, the antlers fall and lie in the needles, only bone. |

**Harvest Downs**

| Creature | Size | Game model (triangles) | Baked from (triangles) | MB | Moves | How it is calmed or cut loose |
| --- | --- | --- | --- | --- | --- | --- |
| Feral goat | 1.0 m | 26,338 | 1.6 million | 1.43 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | It rears and butts: step aside as it comes down, then calm it. The snarl comes out of its beard. |
| Crow | 23 cm | 23,585 | 1.4 million | 1.16 | Stand, Walk, Fly, Attack, Flinch, Calmed, Thank-you, Wild life | They mob the witches from the stubble: one or two small spells each. |
| Rook | 21 cm | 23,725 | 1.4 million | 1.16 | Stand, Walk, Fly, Attack, Flinch, Calmed, Thank-you, Wild life | They come in a noisy flock: one or two small spells each. |
| Brown hare | 33 cm at the hips, 60 cm long | 35,686 | 1.4 million | 1.52 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | It stands up and boxes: step back from the paws, calm it with small spells. The snarl comes out from between its ears. |
| Harvest mouse | 6 cm, 14 cm with its tail | 23,868 | 1.0 million | 0.80 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | One small spell each; a swarm swirls round the witches' feet. The snarl is a speck. |
| Wild horse | 2.0 m | 29,792 | 1.8 million | 1.29 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | The herd runs at the witches together: dodge the kicks, calm them one by one. The snarl comes out of the mane. |
| The Chalk Mare (great beast) | 4.9 m | 36,482 | 5.1 million | 2.56 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | The great beast: first she is a white shape on the skyline, then the chase. She rears and strikes and is never hurt: dodge, hold her, calm her. Freed, she is Io's spirit: she gallops through the Gnaw in a straight line, faster than anything. |
| Harvest mice (a swarm) | seven mice | 21,056 | 1.0 million | 0.16 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | A swarm swirls round the witches' feet: one small spell each, or one wide one for them all. |
| Wild boar | 93 cm | 5,567 | 1.6 million | 0 (the Heartwood's file) | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | It charges with its head low: sidestep, then spells. The snarl comes out of its mane. |
| Snarls (rusted sickle, weathervane) | 58 cm | 28,820 | 2.1 million | 0.29 | Stand, Walk, Run, Attack, Flinch, Cut loose | One cut each; the sickle drops in the stubble, the vane turns once and stops. |
| Scarecrow (husk) | 2.5 m | 28,420 | 1.8 million | 0.65 | Stand, Walk, Run, Lash, Stand still, Flinch, Cut loose | It moves only when not watched; look at it and it stands still on its pole. Cut the legs of thread, unweave the knot in its chest: it topples, and it is only a scarecrow. |
| The Gleaner (great Gnaw) | 6.8 m | 153,669 | 6.0 million | 2.02 | Stand, Walk, Run, Swing, Reap, Flinch, Cut loose | The great Gnaw of Harvest Downs, in the uncut field. It reaps (a full turn of its blade, a ring of corruption); Kore answers in kind. Cut the threads that hold the scarecrows, the arm, the tether; unweave the heart; banish it. Cut loose, the scarecrows tumble into the stubble and the sails stop. |

**The Stormwall**

| Creature | Size | Game model (triangles) | Baked from (triangles) | MB | Moves | How it is calmed or cut loose |
| --- | --- | --- | --- | --- | --- | --- |
| Gull | 31 cm | 22,270 | 1.4 million | 1.13 | Stand, Walk, Fly, Attack, Flinch, Calmed, Thank-you, Wild life | They fly into the Wrecklight's beam: calm them in the air with small spells as they dive. |
| Puffin | 19 cm | 27,055 | 1.4 million | 1.21 | Stand, Walk, Fly, Attack, Flinch, Calmed, Thank-you, Wild life | They whirr past in lines: one small spell each. |
| Sea eagle | 45 cm | 27,405 | 1.6 million | 1.42 | Stand, Walk, Fly, Attack, Flinch, Calmed, Thank-you, Wild life | It stoops from high over the cliffs talons first: dodge the stoop, calm it as it climbs again. |
| Grey seal | 1.9 m long | 21,357 | 1.6 million | 0.94 | Stand, Galumph, Hurry, Attack, Flinch, Calmed, Thank-you, Wild life | It rears and snaps on the wet rocks: keep out of reach, calm it with steady spells. The snarl comes out of its neck. |
| Shore crab | 10 cm across the shell, 20 cm across the legs | 21,710 | 1.6 million | 1.07 | Stand, Scuttle, Dash, Attack, Flinch, Calmed, Thank-you, Wild life | They come sideways in dozens across the shingle: one small spell each; mind the claws. |
| Cliff goat | 1.1 m | 26,338 | 1.6 million | 1.45 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | It butts from above on the cliff road: keep off the edge, then calm it. |
| Horncliff, the great ram (great beast) | 3.4 m | 44,023 | 4.6 million | 2.84 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | The great beast: he rears and butts, and the cliff shakes. Never hurt: dodge, hold him, calm him. Freed, he is Io's spirit: he charges and knocks the Gnaw off their feet. |
| Snarls (fishing net, cork float) | 58 cm | 26,374 | 2.2 million | 0.34 | Stand, Walk, Run, Attack, Flinch, Cut loose | One cut each; the net slumps on the rock, the cork rolls into a pool. |
| Anchor husk | 2.3 m | 29,190 | 2.6 million | 0.71 | Stand, Walk, Run, Swing, Drag, Flinch, Cut loose | It swings its anchor like a hammer and drags itself at the witches. Cut the four legs of thread, unweave the knot round the shank: it falls on its side, only an anchor. |
| The Wrecklight (great Gnaw) | 5.2 m | 57,944 | 2.2 million | 0.54 | Stand, Turn, Turn fast, Lash the beam, Sweep the beam, Flinch, Cut loose | The great Gnaw of the Stormwall, at the top of the lighthouse. The beam sweeps; every seabird flies into it (calm them in the air). Cut the tower's threads, unweave the knot round the light, banish it. Cut loose, the light turns gold and goes out, the lens settles in its frame, and the birds scatter. |

**Each place's total** (its own folder, plus what it borrows):
- **Northwood: 7.7 MB** of its own (`northwood/`), plus the Heartwood's wild boar (0.96 MB) and Chris's M7 file for the
  pine wolf and pine marten (3.5 MB, already carried by the home valley): **12.2 MB** in a one-file-per-place build.
- **Harvest Downs: 12.3 MB** of its own (`harvest/`), plus the Heartwood's wild boar (0.96 MB): **13.2 MB**.
- **The Stormwall: 11.9 MB**, all its own (`stormwall/`).
- The great ones are the heaviest (each with a 2048 texture, like the Heron Queen and Old Gulp): Nightwing 3.15 MB,
  Horncliff 2.84 MB, the Chalk Mare 2.56 MB, the Bare Crown's antlers 1.67 MB. The game file itself is unchanged
  (13.6 MB): nothing here is wired into the game yet.

### Choices only Chris can make
1. **The pine wolf.** As the list says, it is Chris's Thornhound, recoloured grey with its thorns, leaves and vines cut
   away (on a copy: the valley's own Thornhound keeps them). It reads as a grey wolf at a distance, but up close it
   still has the Thornhound's stony, plated body. Keep it, or have a session build a proper wolf body on this slip's
   four-legged kit (as the deer were rebuilt)?
2. **Horncliff's horns.** The lore says they curl three times; three full turns stack into coils beside his head
   (`horncliff.jpg`). Keep three, or two?
3. **The swarms and flocks.** The harvest mice come seven at a time, the Wrecklight has twelve seabirds and the Gleaner
   nine scarecrows. More looks better; fewer is lighter on a phone.

### Hooks for the hub
1. **Merging.** My rows are one block at the very end of `game/src/creatures2/catalog.js` and one at the very end of
   `defs.js`, each self-contained (its own imports; it adds to `CATALOG`, `byKey`, `REGIONS`, `MOVE_NAMES` and `DEFS`).
   Nothing above them changed. The `creatures8` block can sit beside mine: keep both.
2. **Two rows are built, not preloaded:** the pine wolf (`kind: 'm7cut'`) and the swarm of harvest mice
   (`kind: 'swarm'`). `index.js`'s `build()` already calls their `build`, so in the game use `await make('pinewolf')`
   and `await make('harvestmice')` for those two (`preload`/`makeNow` only handle `kind: 'beast'`). Every other beast
   works with `preload([...])` and `makeNow(key)` as before; every Gnaw with `make(key)`.
3. **Reused rows:** `boar_north`, `boar_harvest` and `marten_north` are the Heartwood's boar and marten under each
   place's own key (the same files), so each place's list is complete.
4. **New files in `common/`** (nothing existing there was changed): `plans5.js` (the new moves; `catalog.js` imports
   it), `gnaw5.js` (this slip's Gnaw and the swarm), `m7wolf5.js` (the thornless Thornhound), and for the bake only
   `body5.src.js`, `bird5.src.js`, `props5.src.js`. `common/viewer5/` holds my viewer page's build and picture scripts.
5. **To remake any of these models:** run `tools/swatches.py`, then `common/viewer5/swatches5.py` (five more brush
   swatches), then `node tools/bake.mjs <key>` and `python3 tools/pack.py <key>` as usual, then
   `node src/creatures2/common/viewer5/build.mjs` from `game/`. `sh common/viewer5/rebake.sh <key>` does all of it.
6. **`gnaw5.js` copies gnaw.js's small private helpers** (the shell, knots, thread legs, the moth, the ring). If the
   hub exports them from `gnaw.js`, `gnaw5.js` can import them instead.
7. **A small thing found in `anim.js` (not changed):** each frame `apply()` copies the bones' rest rotation, order and
   all, so a bone order set by `P.orders` (the tawny owl's `'ZYX'` wings) never takes effect. My birds are worked out
   for the default order, so they are not affected; the owl looks as it did. Copying only the angles would fix it,
   but would change how the owl's wings fold.
8. **Phones:** the heaviest are the Gnaw with many parts: the Gleaner about 154,000 triangles (use `scarecrows: 6`),
   the Bare Crown 68,000, the Wrecklight 58,000 (`birds: 8`); the mice and birds in swarms and flocks use light copies
   of the mouse (3,000 triangles) and the gull (1,900).
9. **The creatures viewer:** if `play/creatures-viewer.html` is rebuilt, its list now takes in these three places too
   (it lists every place in `REGIONS`), about 33 MB more. My page leaves the other places out instead.
10. **Night brightness** as in the creatures report: `{ bright: 1.6 }` if they look darker beside Chris's M7 creatures.

### What is left
- The freed great beasts as Io's glowing spirits (a later job, as for the others).
- The seal has its moves on the rocks only; swimming moves would come with the Stormwall's water.
- Bird wings fold as rigid feathered panels (they read right at game distance; up close the fold is simple).
- The Gnaw's own fights (the Bare Crown in the ring of pines, the Gleaner in the uncut field, the Wrecklight in the
  lamp room) are the hub's to wire; the models and moves are ready for them.

### Files
- New: `game/src/creatures2/northwood/`, `harvest/`, `stormwall/` (sources `*.src.js` and baked `*.data.js`),
  `common/plans5.js`, `gnaw5.js`, `m7wolf5.js`, `body5.src.js`, `bird5.src.js`, `props5.src.js`, `common/viewer5/`,
  `play/creatures-creatures5.html`, pictures in `docs/slips/creatures5/`.
- Changed: one block at the end of `catalog.js` and `defs.js`.

---

## The slip (as written by the hub)

Branch `slip/creatures5`. Opus 5.5 at extra-high effort if usage allows, otherwise high.

## The job
Build every creature for **Northwood (5), Harvest Downs (6) and the Stormwall (7)**: Chapter V Midnight, VI The Reaping and VII Cliffs of the Wrecklight. The same way the `creatures` session built regions 2 to 4
(its report at the top of `docs/slips/creatures.md`, and `game/src/creatures2/README.md`), and the `deer` session
built the deer.

1. **From the master list** (`docs/assets.md` 1a, 1b, 1c; the lore wins where they differ: `docs/lore/3-places.md`,
   `5-encounters.md`): for each of these places, its **beasts** (each with a cursed look and a freed look on the same
   model), its **great beast** (cursed and freed; freed, it is also Io's glowing spirit), and its **Gnaw** (the husks
   and the place's great Gnaw: threads of violet and magenta knotted round a stolen thing; cut loose, the thing drops,
   ordinary). Reuse and recolour where the list says so (Chris's M7 creatures are read only: copy, never change them).
2. **By `CLAUDE.md`'s model rules:** a very detailed source (a million triangles or more) baked onto the game model,
   painted from images that already exist (Chris's art, his texture packs, the Coven and Aethermoor M7 assets).
3. **Their moves**, with the same names as the other creatures (stand, walk, run, attack, flinch, calmed, thank-you,
   wild life; the Gnaw's own), and how each is calmed or cut loose, in the catalog like the others.
4. **Sizes:** each place's creatures go in that place's own file; keep each beast in the range of the existing ones
   (20,000 to 45,000 triangles in the game), and say each place's total MB.

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/assets.md`, `docs/lore/`, the reports at the top of
`docs/slips/creatures.md` and `docs/slips/deer.md`, `game/src/creatures2/README.md`.

## You own
- `game/src/creatures2/` folders northwood, harvest, stormwall (new).
- Your rows in `game/src/creatures2/catalog.js` and `defs.js`: add them as one block at the end, with a comment naming
  this slip (another creatures session is adding its own block at the same time).
- `game/src/creatures2/common/`: you may add new files; a change to an existing file there is a hook for the hub.
- Your own viewer page `play/creatures-creatures5.html` (do not rebuild `play/creatures-viewer.html`: it is 27 MB already).

## Done means
- Viewer screenshots of every creature, cursed and freed, side on and three-quarter; a strip of each one's moves.
- Triangles (source and game) and MB for each, and each place's total.
- No character's face is ever shown (animals are fine).
- Report for the hub at the top of this slip; hooks for the hub; anything Chris must decide.
