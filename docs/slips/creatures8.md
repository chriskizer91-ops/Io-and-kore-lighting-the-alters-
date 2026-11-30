# creatures8: beasts, great beasts and Gnaw for regions 8 to 10

## Report for the hub (November 29, 2026, the `creatures8` session)

**Done** on branch `slip/creatures8`. Open **`play/creatures-creatures8.html`** (one file, 27.9 MB): every creature of
Frostcrown Peaks, the Red Mesas and the Glass Desert, cursed and freed, day and night, every move a button. On a
phone: the same controls as the creatures viewer (the name at the top, tap it for the list; the look and the moves at
the bottom; ☾ for day or night; i for the numbers). Picture: `docs/slips/creatures8/phone.jpg`.

### What was built
- **31 creatures**, every one the master list and the lore ask for in these three places.
  - **Frostcrown Peaks:** snow hare, snow lynx, mountain goat, ptarmigan, the snow Wickstoat (Chris's); the great beast
    **the Hoarmantle** (Chris's, from Coven) and Io's spirit of it; the Gnaw: snarls (a hand of icicles, a little
    house-bell sheathed in ice), the rime wraith, and the great Gnaw **the Rime Orrery**.
  - **The Red Mesas:** jackrabbit, bighorn sheep, vulture, rattlesnake, collared lizard, the Forge-Spark (Chris's,
    from Coven); the great beast **Old Shellback**, the mesa tortoise (new), and Io's spirit of it; the Gnaw: snarls (a
    painted pot, a tall water jar), the mirror husk, and the great Gnaw **the Third Sun**.
  - **The Glass Desert:** fennec fox, oryx, sand viper, glass scorpion, desert moth; the great beast **Old Sounding**,
    the sand whale (new), and Io's spirit of it; the Gnaw: snarls (a shard of desert glass, a blue caravan bottle),
    the hourglass husk, and the great Gnaw **the Hourglass**.
- **Moves:** every beast has stand, walk (or slither, fly, swim the sand), run, attack, flinch, calmed, thank-you and
  its own wild life, with its own names (Box, Pounce, Hook, Butt, Strike, Sting...). Their own extra moves: the snow
  Wickstoat's Glint, the Hoarmantle's Winter Breath and Shake the Mantle, the Forge-Spark's Flare, the rattlesnake's
  Rattle, Old Sounding's Sound. Every Gnaw has stand, attack, flinch and cut loose (and rise, walk and run where it
  moves), and its own: Freeze (the Rime Orrery), Flash (the mirror husk), Flare and Gnaw the light (the Third Sun),
  Turn (the hourglass husk and the Hourglass).
- **Io's spirits:** each great beast, freed, glowing and lit from within, with its own call: the Hoarmantle stamps and
  an avalanche comes down on her foes; Old Shellback sets its shell over both witches as a shield; Old Sounding
  rises out of the ground under her foes and swallows their threads.

### How they are made (the model rules)
- Built in this session by Opus 5.5. **27 of the models are new bakes: a very detailed source model, 1.2 to 2.8
  million triangles, baked onto the game model** (fur, horn, scales, shell, rime, glass and bronze carried over as a
  normal map, shadowing worked out by firing rays, the painting and the curse's veins baked alongside), with the
  creatures session's kit and tools.
- **Painted from images that already exist:** the brush detail is cut from Chris's textures (the Hoarmantle's hair,
  the Forge-Spark's embers, the Wickstoat's coat) and Coven's (ice, icefall, rock, snow, stone, horn), on top of the
  creatures session's cuts; the palette from his lore art.
- **Chris's three, copied, never changed:** the snow Wickstoat is this game's Wickstoat with Coven's nine clear ice
  spines and its spark cores; the Hoarmantle and the Forge-Spark are copied from Coven (commit 7bd10af, read only),
  turned into this baked format with their paint unchanged. Their moves are his own: copies of Coven's ox, stoat and
  spark moves (`common/m7moves8.js`).
- **Built on other bodies, without changing them:** the mountain goat, the bighorn and the oryx are the deer session's
  deer body reshaped (shorter or longer legs, a hump, a deep barrel, their own horns and coats); the desert moth is
  the marsh lantern reshaped and recoloured (the master list asks for a recolour of the moth).
- **Proof pictures** (source model, game model plain, game model wearing the bake): `docs/slips/creatures8/*_clay.jpg`
  (snow hare, bighorn, vulture, Old Shellback, glass scorpion, Old Sounding).

### Pictures
- One picture per creature: `docs/slips/creatures8/<key>.jpg` (close up cursed at night and freed by day, side on and
  three-quarter, then a strip of every move).
- The viewer on a phone screen: `docs/slips/creatures8/phone.jpg`.
- No character's face anywhere: these are animals, things and threads (the rime wraith's head is a crown of icicles).

### The numbers
Size is the tallest point at game size (or the length, where marked). MB is the creature's own data. Each place is
its own set of files (`game/src/creatures2/frostcrown/`, `mesas/`, `desert/`). Whole viewer: 27.9 MB.
Every new beast is 20,429 to 34,708 triangles in the game; the exceptions are Chris's own (the Hoarmantle 40,642,
the Forge-Spark 13,659, as he made them) and the desert moth (3,060, the marsh lantern's own model).

**Frostcrown Peaks** (its file: 10.6 MB, 9 baked models)

| Creature | Size | Game model (triangles) | Source (triangles) | MB | Moves | How it is calmed or cut loose |
| --- | --- | --- | --- | --- | --- | --- |
| Snow hare | 36 cm | 21,001 | 1.5 million | 1.23 | Stand, Walk, Run, Box, Flinch, Calmed, Thank-you, Wild life | It boxes, up on its hind legs: step back, one or two small spells. The snarl hops out of its back. |
| Snow lynx | 80 cm | 22,499 | 1.5 million | 1.33 | Stand, Walk, Run, Pounce, Flinch, Calmed, Thank-you, Wild life | It stalks in the whiteout and pounces: dodge the pounce, then calm it with steady spells. The snarl comes out of its ruff. |
| Mountain goat | 1.5 m | 27,598 | 1.5 million | 1.57 | Stand, Walk, Run, Hook, Flinch, Calmed, Thank-you, Wild life | They come down the ledges in a line, horns low: sidestep the hook, then calm them one by one. The snarl comes out of its beard. |
| Ptarmigan | 29 cm tall, 0.7 m across the wings | 22,685 | 1.4 million | 1.21 | Stand, Walk, Fly, Peck, Flinch, Calmed, Thank-you, Wild life | They burst up whirring from under the snow: one small spell each as they land. The snarl is a speck under a wing. |
| Snow Wickstoat | 1.0 m | 20,763 | Chris's M7 bake | 1.15 | Stand, Bound, Bound fast, Pinch, Flinch, Calmed, Thank-you, Stealing lights, Glint | It pinches and skitters in a darting S, hard to hit; up on its hind legs it flashes every lit spine (Glint): look away, then calm it. Freed, its stolen sparks drift home. |
| The Hoarmantle (great beast) | 6.2 m tall | 40,642 | Chris's M7 bake | 2.54 | Stand, Walk, Run, Trample, Flinch, Calmed, Thank-you, Wild life, Winter Breath, Shake the Mantle | The great beast: it stands in the road and tramples, breathes the cold over everything, and shakes icicles down, never hurt. Hold off the cold with Ember-in-Hand, dodge the charge, calm it. Freed, it is Io's spirit: it stamps and drops an avalanche of snow on foes (Tide). |
| Snarls (icicles, a frozen bell) | 54 cm | 34,801 | 2.2 million | 0.60 | Stand, Walk, Run, Attack, Flinch, Cut loose | One cut or one small spell each. Its threads fall back into the cold, the icicles or the bell drop, ordinary, and a pale moth rises. |
| Rime wraith | 6.6 m | 22,532 | code | 0.00 | Rise, Stand, Walk, Run, Slam, Flinch, Cut loose | It guards the crevasse bridges in the whiteout. Small spells barely touch it: hold off the cold with Ember-in-Hand, cut the threads that root it, banish it with the great rituals. Cut loose, it fades into the snow and its crown lies there, only icicles. |
| The Rime Orrery (great Gnaw) | 9.4 m | 52,738 | 2.4 million | 0.99 | Rise, Stand, Walk, Run, Ring lash, Freeze, Flinch, Cut loose | The great Gnaw of Frostcrown. It turns in the whiteout over the ice town: its rings lash and fling icicles; when it Freezes, the rings stop and a ring of frost runs out over the snow. Thaw its rings in the right order with Ember-in-Hand (the Rite of the Frozen Rings, in a fight), cut the threads that bind them, banish it. Cut loose, it falls into the snow, the rime melts, and it is only an orrery. |
| The Hoarmantle, Io's spirit | 6.2 m | 40,642 | the great beast's | 0 (the great beast's) | Stand, Called: the avalanche | Io calls it: it stamps, and an avalanche of snow comes down on her foes (Tide). |

**The Red Mesas** (its file: 8.7 MB, 11 baked models)

| Creature | Size | Game model (triangles) | Source (triangles) | MB | Moves | How it is calmed or cut loose |
| --- | --- | --- | --- | --- | --- | --- |
| Jackrabbit | 42 cm | 21,001 | 1.4 million | 1.15 | Stand, Walk, Run, Box, Flinch, Calmed, Thank-you, Wild life | It zigzags and boxes: wait for it to stop, then a small spell. The snarl hops out of its back. |
| Bighorn sheep | 1.5 m | 29,972 | 1.5 million | 1.30 | Stand, Walk, Run, Butt, Flinch, Calmed, Thank-you, Wild life | It backs off, then charges and butts: dodge, and calm it before it turns. The snarl comes out between its horns. |
| Vulture | 64 cm tall, 2.1 m across the wings | 22,385 | 1.4 million | 1.18 | Stand, Hop, Soar, Lunge, Flinch, Calmed, Thank-you, Wild life | They circle where the mirror husks flash, then drop on the witches: dodge the lunge, calm it as it lands. The snarl comes out of its ruff. |
| Rattlesnake | 1.15 m long | 20,429 | 1.2 million | 0.53 | Stand, Slither, Slither fast, Strike, Flinch, Calmed, Thank-you, Wild life, Rattle | It rattles first: step back, then calm it before it strikes. The snarl slides out of its jaws. |
| Collared lizard | 39 cm long | 20,612 | 1.2 million | 0.66 | Stand, Walk, Sprint, Bite, Flinch, Calmed, Thank-you, Wild life | It sprints on its hind legs and bites: one small spell as it stops. The snarl wriggles out from its collar. |
| Old Shellback, the mesa tortoise (great beast) | 6 m tall, 7.6 m long | 33,111 | 2.6 million | 1.68 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | The great beast: it rears and stamps (the ground shakes), and draws into its shell when hit, so it is never hurt. Dodge the stamp, hold it with Root, calm it when it comes out. Freed, it is Io's spirit: it sets its shell over both witches as a shield for a while. |
| Forge-Spark | 73 cm | 13,659 | Chris's M7 bake | 0.98 | Stand, Drift, Lure, Singe, Flinch, Calmed, Thank-you, Drifting, Flare | A living spark of heat: it darts in to singe and flares white-hot. Tide cools it; then small spells. Calmed, it gutters low and lights again, warm and gold. |
| Snarls (painted clay pots) | 54 cm | 41,888 | 2.2 million | 0.73 | Stand, Walk, Run, Attack, Flinch, Cut loose | They hide in the dwellings' pots: Toll pulls them out. One cut each; the pot drops and rolls, ordinary, and a pale moth rises. |
| Mirror husk | 3.4 m | 22,728 | 1.2 million | 0.08 | Stand, Walk, Run, Flash, Flinch, Cut loose | They stand on the cliffs and flash the suns into the witches' eyes (and the vultures circle where they flash). Turn from the flash, cut the three legs and it topples; cut the knot and the mirrors fall, only bronze. |
| The Third Sun (great Gnaw) | 12.0 m | 37,360 | 2.2 million | 0.37 | Rise, Stand, Walk, Run, Flare, Gnaw the light, Flinch, Cut loose | The great Gnaw of the Red Mesas. It hangs beside the Cresset and the Taper and gnaws their light before it reaches the ground; it flares and lashes the temple mesa. Climb to it on Stonesong steps, cut the threads it hangs by, unweave the wrap round its rim, banish it. Cut loose, it falls on the mesa, tarnished, and the day is warm again. |
| Old Shellback, Io's spirit | 6.0 m | 33,111 | the great beast's | 0 (the great beast's) | Stand, Called: the shield | Io calls it: it sets its shell over both witches as a shield for a while (Root). |

**The Glass Desert** (its file: 7.7 MB, 10 baked models)

| Creature | Size | Game model (triangles) | Source (triangles) | MB | Moves | How it is calmed or cut loose |
| --- | --- | --- | --- | --- | --- | --- |
| Fennec fox | 39 cm | 23,474 | 1.3 million | 1.26 | Stand, Walk, Run, Nip, Flinch, Calmed, Thank-you, Wild life | Quick, and it hears every step: stand still, let it come, then one small spell. The snarl jumps out of its back. |
| Oryx | 2.0 m | 27,660 | 1.5 million | 1.26 | Stand, Walk, Run, Horn, Flinch, Calmed, Thank-you, Wild life | A herd runs together; one lowers its long horns and stabs: dodge, then calm it. The snarl comes out of the dark band on its throat. |
| Sand viper | 62 cm long | 22,171 | 1.2 million | 0.56 | Stand, Sidewind, Sidewind fast, Strike, Flinch, Calmed, Thank-you, Wild life | It waits under the sand: Owl's Eye shows it. Step round its strike, then one or two spells. The snarl slides out of its jaws. |
| Glass scorpion | 45 cm long, 24 cm tall | 24,820 | 1.2 million | 0.72 | Stand, Walk, Run, Sting, Flinch, Calmed, Thank-you, Wild life | It grabs with its pincers and stings over its head: keep out of reach, one or two spells. The snarl shows through its glass before it is pulled out. |
| Desert moth | 0.9 m across the wings | 3,060 | 1.3 million | 0.79 | Stand, Fly, Dart, Attack, Flinch, Calmed, Thank-you, Wild life | They swarm the witches' light: one small spell each. The snarl is a speck of violet. |
| Old Sounding, the sand whale (great beast) | 19 m long | 34,708 | 2.8 million | 1.20 | Stand, Swim the sand, Run the dunes, Breach, Flinch, Calmed, Thank-you, Sounding, Sound | The great beast: it swims under the sand and breaches under the witches, never hurt. Owl's Eye shows where it will rise; dodge the breach, slow it with Sandglass, calm it while it lies on the sand. Freed, it is Io's spirit: it rises out of the ground under foes and swallows their threads. |
| Snarls (desert glass, a caravan bottle) | 54 cm | 25,262 | 2.0 million | 0.14 | Stand, Walk, Run, Attack, Flinch, Cut loose | They ring like the glass fields when they move: one cut each. The glass drops into the sand, ordinary, and a pale moth rises. |
| Hourglass husk | 2.3 m | 33,300 | 1.2 million | 0.51 | Stand, Walk, Run, Attack, Turn, Flinch, Cut loose | It turns itself over, and for a moment everything near it runs slow. Cut its five legs, then the knot: the hourglass drops on its side and the sand runs down, the right way. |
| The Hourglass (great Gnaw) | 12.0 m | 54,704 | 2.5 million | 1.22 | Rise, Stand, Sand lash, Turn, Flinch, Cut loose | The great Gnaw of the Glass Desert. Round it the sand falls up and time runs wrong; when it Turns over, everything slows and the witches must use Sandglass to keep pace. Cut its roots and the wrap, banish it. Cut loose, it stands still and the sand falls down again. |
| Old Sounding, Io's spirit | 5.2 m | 34,708 | the great beast's | 0 (the great beast's) | Stand, Called: up from the sand | Io calls it: it rises out of the ground under her foes and swallows their threads (Gale and Root). |

### Choices only Chris can make
1. **Sizes of the great beasts.** The Hoarmantle stands 6.2 m (your model at three times its size), Old Shellback
   6 m tall and 7.6 m long, Old Sounding 19 m long. Right, or bigger or smaller?
2. **The snow Wickstoat.** Your Wickstoat, white, wearing Coven's nine clear ice spines, 1.0 m long. Keep the spines?
   And keep it at 1.0 m, or smaller (0.8 m)?
3. **The Hoarmantle's moves** are your own ox moves from Coven; here they are called Trample, Winter Breath and Shake
   the Mantle. Keep those names? (As in your model, its legs stay hidden in its hair, so its walk and run are slow
   and quiet.)
4. **The desert moth** is the marsh lantern recoloured (3,060 triangles), as the master list says. Keep it, or have a
   session build a bigger, richer moth (20,000 triangles or more)?

### Hooks for the hub
1. **Merging:** my rows are one block at the end of `game/src/creatures2/catalog.js` and one at the end of `defs.js`,
   each marked `slip creatures8` (their imports sit in the block). The `creatures5` session adds its own block at the
   same spot: keep both, one after the other. Nothing above my blocks changed. My Frostcrown hare, lynx and goat are
   called `snowhare`, `snowlynx` and `snowgoat`, so they cannot clash with Northwood's or Harvest Downs' `hare`,
   `lynx` or `goat`; none of my 31 names is used above my blocks.
2. **New moves without touching `anim.js`:** `common/plans8.js` adds its body plans (fowl, raptor, snake, lizard,
   scorpion, tortoise, whale, and Chris's ox, stoat and spark) and its one-shot moves to `anim.js`'s tables when
   `catalog.js` loads it. It only adds new names; nothing that is there changes. Fold it into `anim.js` later if you
   like.
3. **Into the game:** the same calls as the creatures report. `await preload([...that place's keys])`, then
   `makeNow(key)` for every beast, the snow Wickstoat, the Hoarmantle and the Forge-Spark included (they are in the
   baked format now and need neither `m7data.js` nor Coven). The Gnaw and the spirits: `await make(key)`. Map the AI
   to moves as before. The extra moves each play once and go back to stand: `snowstoat` 'glint'; `hoarmantle`
   'breath' and 'shake'; `forgespark` 'flare'; `rattlesnake` 'rattle'; `sounding` 'sound'; `rimeorrery` 'freeze';
   `mirrorhusk` 'flash'; `thirdsun` 'gnaw'; `hourglasshusk` and `hourglass` 'turn'.
4. **Io's spirits:** `hoarmantle_spirit`, `shellback_spirit`, `sounding_spirit`. `await make(key)`, set it where Io
   calls it, `c.play('spirit')` (3.6 seconds, with its own avalanche, shield or rising from the sand), then it goes
   back to 'idle': remove it or let it fade.
5. **Size of the game file:** each place is 7.7 to 10.6 MB. Load a place's creatures by `import()` when the witches
   travel there, and keep them out of the home valley's build. Do not add them to `play/creatures-viewer.html` (it
   would pass 50 MB); this slip's viewer is separate and builds with
   `node src/creatures2/common/tools8/viewer8/build8.mjs` (from `game/`).
6. **The shared viewer** does not know rows of kind 'spirit' nor these grounds (snow, red rock, glass sand), if it is
   ever asked to show them; `common/tools8/viewer8/main8.js` has both.
7. **The rime wraith** is a recoloured copy of the wraith's shape (`buildWraith` in `common/entity.js`) inside
   `common/gnaw8.js`: if the original wraith changes, this copy does not follow.
8. **Overlap with `creatures5`:** the master list has a lynx (5 and 8), a goat (6, 7 and 8) and a hare (6 and 8). Mine
   wear the snow coats; my goat, bighorn and oryx are the deer body reshaped, not the four-legged kit. If one session's
   lynx or goat comes out better, the other's can become its recolour. Horncliff, the great ram (7), could start from
   my bighorn.
9. **Night brightness:** as before, `{ bright: 1.6 }` (or so) in `make`/`makeNow` if they look darker than Chris's
   M7 creatures at night.

### What is left
- **The snow lynx** is the weakest model: the cat's head on the four-legged kit can read a little like a dog's.
- The four-legged kit's fur is a little clumpy up close (hares, lynx, fennec).
- The glass scorpion's legs read thin from far off.
- The spirits are a little see-through, so in the viewer the horizon shows through them.
- Old Sounding's tail flukes dip under the sand in some poses (it swims in the sand, so mostly right).
- The Forge-Spark (13,659 triangles) and the desert moth (3,060) sit under the 20,000 to 45,000 range: the first is
  Chris's model as he made it, the second a recolour as the list asks (choice 4).

### Files (all in what the slip owns)
- `game/src/creatures2/frostcrown/`, `mesas/`, `desert/`: the sources (`*.src.js`) and baked data (`*.data.js`).
- `game/src/creatures2/catalog.js` and `defs.js`: one block at the end of each.
- `game/src/creatures2/common/` (new files only): `plans8.js`, `gnaw8.js`, `m7moves8.js`, `reshape8.src.js`,
  `props8kit.src.js`, `README8.md` (how to remake everything), `tools8/` (swatches, Chris's models' copy, the
  viewer, pictures, the numbers).
- `play/creatures-creatures8.html`. Pictures in `docs/slips/creatures8/`.

---

## The slip (as written by the hub)

Branch `slip/creatures8`. Opus 5.5 at extra-high effort if usage allows, otherwise high.

## The job
Build every creature for **Frostcrown Peaks (8), the Red Mesas (9) and the Glass Desert (10)**: Chapter VIII Crown of Frost, IX The Third Sun and X The Hourglass. The same way the `creatures` session built regions 2 to 4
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
- `game/src/creatures2/` folders frostcrown, mesas, desert (new).
- Your rows in `game/src/creatures2/catalog.js` and `defs.js`: add them as one block at the end, with a comment naming
  this slip (another creatures session is adding its own block at the same time).
- `game/src/creatures2/common/`: you may add new files; a change to an existing file there is a hook for the hub.
- Your own viewer page `play/creatures-creatures8.html` (do not rebuild `play/creatures-viewer.html`: it is 27 MB already).

## Done means
- Viewer screenshots of every creature, cursed and freed, side on and three-quarter; a strip of each one's moves.
- Triangles (source and game) and MB for each, and each place's total.
- No character's face is ever shown (animals are fine).
- Report for the hub at the top of this slip; hooks for the hub; anything Chris must decide.
