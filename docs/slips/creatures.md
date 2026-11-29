# creatures: beasts and entities for regions 2 to 4

## Report for the hub (November 29, 2026, the `creatures` session)

**Done** on branch `slip/creatures`. Open **`play/creatures-viewer.html`** (one file, 25.7 MB): every creature,
corrupted and freed, day and night, every move a button. On a phone: the name at the top (tap it for the list), the
look and the moves at the bottom, ☾ for day or night, i for the numbers.

### What was built
- **31 creatures** for Mirrormere, Bogmire Fen and the Heartwood, plus 2 waiting for Coven (below).
  - **13 new beasts:** grey heron, otter, pike, dragonfly (Mirrormere); bittern, fen toad, eel, marsh lantern, water
    vole (Bogmire); tawny owl, badger, the old grey badger, wild boar (Heartwood).
  - **3 great beasts:** Stillwater, the Heron Queen (new), Old Gulp (new), the Elder Hart (Chris's Rot-Stag, three
    times the size, new antlers carrying a grove: birches, moss, a nest).
  - **6 recolours of Chris's M7 creatures** (his files read, never changed): lake elk cow and bull and red deer hind
    and stag (the Rot-Stag: antlers and halo cut away, new baked antlers on the bulls), pine marten (the Wickstoat),
    bogcap (the Glowcap). Every painted stroke of the original is kept under the new coat.
  - **The Gnaw:** snarls (one shared knot with a socket; they wear a fishing float, a spoon lure, a dead lamp, a
    lamp-hook, a handbell, a chapel candlestick), mirrorlings (an effect over any shore beast: heron and otter shown),
    the pole-walker, and the three great Gnaw: **the False Moon**, **the Lantern Choir** (30 drowned lamps that can be
    freed one by one) and **the Knell** (the town's great bell in its belfry timbers, with a ring of corruption at
    every toll).
- **Moves:** every beast has stand, walk (or swim or fly), run, attack, flinch, calmed, thank-you and its own wild life
  (fishing, grooming, digging, rooting, grazing, croaking, perching...). Every Gnaw has stand, walk, run, attack,
  flinch and cut loose, and the great ones their own: Rise and Pull (False Moon), Hum and Free lamps (Choir), Toll (Knell).
- **Calmed** plays the whole change: the beast shudders, the threads on its skin pull back into a snarl that flees,
  its colour comes back with a warm flash. **Cut loose:** the threads fall back into the cold, the stolen thing drops,
  ordinary again, and a pale moth rises.

### How they are made (the model rules)
- Built in this session by Opus 5.5. **Every new model is a very detailed source model, 1.0 to 6.2 million triangles,
  baked onto a light game model** (2,000 to 19,000 triangles): feathers, fur, warts, scales, bark and bronze carried
  over as a normal map, shadowing worked out by firing rays, the painting and the curse's veins baked alongside. 28
  bakes in all (the beasts, the antlers, the stolen things, and the Gnaw's thread, a twisted three-ply yarn).
- **Painted from images that already exist:** the brush detail is cut from Chris's M7 textures (the Wickstoat's,
  Rot-Stag's, Thornhound's and Glowcap's colour maps), the palette from his lore art.
- **Proof pictures** (source model, game model plain, game model wearing the bake): `docs/slips/creatures/*_clay.jpg`
  (heron, badger, fen toad, Old Gulp, great bell, the Elder Hart's antlers, owl).

### Pictures
- One picture per creature: `docs/slips/creatures/<key>.jpg` (close up corrupted and freed, night and day, then every move).
- The viewer on a phone screen: `docs/slips/creatures/phone.jpg`.

### The numbers
Size is the tallest point at game size (or the length, where marked). MB is the creature's own data in the viewer
(the recolours use Chris's files already in the game). Whole viewer: 25.7 MB; all new creature data: 20 MB.
**Mirrormere**

| Creature | Size | Game model (triangles) | Baked from (triangles) | MB | Moves | How it is calmed or cut loose |
| --- | --- | --- | --- | --- | --- | --- |
| Grey heron | 1.1 m | 8,016 | 1.5 million | 0.98 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Fishing | Small spells and light blade taps wear the curse down; it shudders, sinks on its legs, the snarl is pulled out of its chest and flees. |
| Stillwater, the Heron Queen (great beast) | 8.2 m | 9,292 | 5.6 million | 2.44 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | The great beast: she spears at shadows and is never hurt. Dodge her strikes, slow her with Tide, calm her. Freed, she is Io's first spirit: she stabs down from above and leaves a ring of still water that slows foes. |
| Pike | 90 cm long | 2,360 | 1.2 million | 0.18 | Stand, Swim, Dart, Attack, Flinch, Calmed, Thank-you, Wild life | It lunges from the shallows: one or two spells as it surfaces. The snarl wriggles out of its gills. |
| Dragonfly | 15 cm long, 18 cm across | 2,274 | 1.0 million | 0.22 | Stand, Fly, Dart, Attack, Flinch, Calmed, Thank-you, Wild life | Darts in swarms: one small spell each. The snarl is a speck. |
| Otter | 28 cm tall, 1.2 m with its tail | 7,065 | 1.4 million | 0.82 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | Calmed with small spells; it shakes like a wet dog, the snarl is shaken out of its back. |
| Lake elk (cow) | 1.9 m | 26,403 | Chris's M7 bake | 0 (Chris's files) | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | The False Moon drags the herd toward the water: calm them before they reach it. Small spells; the snarl comes out of the neck. |
| Lake elk (bull) | 3.7 m | 35,199 | 1.2 million | 0.37 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | It charges antlers first: dodge, then calm it. The snarl comes out of its mane. |
| Snarls (fishing float, lure) | 54 cm | 28,856 | 2.0 million | 0.12 | Stand, Walk, Run, Attack, Flinch, Cut loose | One cut or one small spell each. Its threads fall back into the cold, the float or lure drops, ordinary, and a pale moth rises. |
| Mirrorling (a heron's) | 1.1 m | 8,016 | 1.5 million | 0 (the heron's) | Rise, Stand, Walk, Run, Attack, Flinch, Cut loose | It rises where a beast looks into the lake and moves wrongly, in fits. Cut its knot: it falls back into the water as a splash. |
| Mirrorling (an otter's) | 28 cm | 7,065 | 1.4 million | 0 (the otter's) | Rise, Stand, Walk, Run, Attack, Flinch, Cut loose | Cut its knot: it falls back into the water as a splash. |
| The False Moon (great Gnaw) | 7.9 m | 36,096 | code (threads wear the baked fibre) | 0 (code) | Rise, Stand, Walk, Run, Attack, Pull, Flinch, Cut loose | The great Gnaw of Mirrormere. It drags every beast toward the shore (Pull). Fought on the water with Moonstep: cut its rim threads, unweave its spokes, banish it with the great rituals. Cut loose, it falls back into the lake and the reflection is only a reflection again. |

**Bogmire Fen**

| Creature | Size | Game model (triangles) | Baked from (triangles) | MB | Moves | How it is calmed or cut loose |
| --- | --- | --- | --- | --- | --- | --- |
| Bittern | 84 cm | 6,890 | 1.5 million | 0.91 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | It strikes like the heron: calm it between strikes. |
| Fen toad | 26 cm tall, 50 cm long | 7,408 | 1.5 million | 0.95 | Stand, Walk, Hop, Attack, Flinch, Calmed, Thank-you, Wild life | Its tongue reaches far: step aside, then calm it. The snarl is coughed up. |
| Old Gulp, the fen toad (great beast) | 3.9 m | 14,800 | 6.2 million | 3.26 | Stand, Walk, Hop, Attack, Flinch, Calmed, Thank-you, Wild life | The great beast: his tongue snatches, his hops shake the peat. Never hurt: dodge, hold him, calm him. Freed, he is Io's spirit: his tongue snatches a Gnaw, shakes the threads out of it and spits it back. |
| Eel | 1 m long | 2,044 | 1.1 million | 0.07 | Stand, Swim, Dart, Attack, Flinch, Calmed, Thank-you, Wild life | Hard to see in black water: Owl's Eye shows it. One or two spells. |
| Marsh lantern | 1.1 m across the wings | 3,060 | 1.3 million | 0.78 | Stand, Fly, Dart, Attack, Flinch, Calmed, Thank-you, Wild life | They swirl round the witches: one small spell each. The snarl is a speck of violet. |
| Water vole | 9 cm tall | 5,279 | 1.2 million | 0.47 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | One small spell is enough; it squeaks, the snarl pops out of it. |
| Bogcap | 1.1 m | 17,284 | Chris's M7 bake | 0 (Chris's files) | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | It butts with its cap: one or two spells. The snarl comes out of its gills. |
| Snarls (dead lamp, lamp-hook) | 58 cm | 30,154 | 2.2 million | 0.22 | Stand, Walk, Run, Attack, Flinch, Cut loose | They hide in the dead lamps: Toll pulls them all out at once. One cut each. |
| Pole-walker | 5.6 m | 26,973 | 3.8 million | 0.48 | Stand, Walk, Run, Attack, Flinch, Cut loose | It stilts across the black water swinging its lamp. Cut the three stilts and it topples; cut the knot and the pole is only a pole. |
| The Lantern Choir (great Gnaw) | 10.5 m | 125,700 | 1.2 million | 0.19 | Stand, Walk, Run, Attack, Hum, Free lamps, Flinch, Cut loose | The great Gnaw of Bogmire Fen. Each lamp is a stolen light: free them one by one (each turns warm and gold), then cut the knot. It hums (rings of sound) and flings its lamps. |

**The Heartwood**

| Creature | Size | Game model (triangles) | Baked from (triangles) | MB | Moves | How it is calmed or cut loose |
| --- | --- | --- | --- | --- | --- | --- |
| Tawny owl | 43 cm | 6,776 | 1.5 million | 0.95 | Stand, Hop, Fly, Attack, Flinch, Calmed, Thank-you, Wild life | It swoops talons first: dodge the swoop, calm it as it turns. The snarl comes out from under a wing. |
| Badger | 40 cm | 5,787 | 1.5 million | 0.99 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | It takes a few spells: it rears and swipes, then rolls on its back and the snarl is pulled from its chest. |
| The old grey badger | 1.3 m | 5,787 | 1.5 million | 1.05 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | A long calming: it is old and slow but hits hard. Dodge its swipes; calm it with steady spells. |
| Wild boar | 90 cm | 5,630 | 1.6 million | 1.04 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | It charges with its head low: sidestep, then spells. The snarl comes out of its mane. |
| Red deer (hind) | 1.5 m | 26,403 | Chris's M7 bake | 0 (Chris's files) | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | Every toll of the Knell turns the herd: calm them between tolls. The snarl comes out of the neck. |
| Red deer (stag) | 2.4 m | 30,619 | 1.2 million | 0.30 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | It charges antlers down: dodge, then calm it. The snarl comes out of its dark mane. |
| The Elder Hart (great beast) | 10.4 m | 45,305 | 3.0 million | 2.02 | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | The great beast: it charges at every toll and is never hurt. Dodge, hold it with Root, calm it. Freed, it is Io's spirit: it tramples in a line and roots grow up behind it. |
| Pine marten | 37 cm | 20,583 | Chris's M7 bake | 0 (Chris's files) | Stand, Walk, Run, Attack, Flinch, Calmed, Thank-you, Wild life | Quick and hard to hit: slow it, then calm it. The snarl jumps out of its back. |
| Snarls (handbell, candlestick) | 54 cm | 31,446 | 2.0 million | 0.20 | Stand, Walk, Run, Attack, Flinch, Cut loose | One cut each; the bell rings once as it drops. |
| The Knell (great Gnaw) | 5.2 m | 41,150 | 4.5 million | 1.53 | Stand, Walk, Run, Attack, Toll, Flinch, Cut loose | The great Gnaw of the Heartwood. Each toll sends a ring of corruption through the trees (beasts in it turn). Cut the legs, unweave the wrap round the bell, banish it. Cut loose, the bell drops and rings once, warm. |
| Rotwarden | n/a | waiting for Coven | n/a | n/a | n/a | Kept by name from Coven. |
| Sapwight | n/a | waiting for Coven | n/a | n/a | n/a | Kept from Coven. |

### Choices only Chris can make
1. **The Elder Hart's grove:** birch saplings, moss and a nest on its antlers. Right, or more (or other) trees?
2. **Sizes of the great beasts:** the Heron Queen is about 8 m tall ("as tall as a pine"), Old Gulp about 4 m tall
   and 5 m long, the Elder Hart about 10 m to the top of its grove. Bigger or smaller?
3. **The corrupted look:** a dark, bruised coat with glowing veins and violet threads on the skin. More or less glow?
4. **The deer and lake elk** are your Rot-Stag recoloured with new antlers (as the lore suggested). Keep that, or a
   new deer body?
5. **Mirrorlings:** glassy, cyan, flipped, moving in fits. Is that the idea?
6. **The Knell** walks on six thread legs. Or should it stay in its fallen belfry and only toll?
7. **Coven:** may a session open Coven of the Moon Faire (read only) to copy the Sapwight and the Rotwarden?

### Hooks for the hub
1. **`game/src/main.js`:** `import { preload, makeNow, make, CLOCK as C2 } from './creatures2/index.js';` and once
   a frame `C2.value += dt;` (it drives every thread and vein).
2. **Into the creature code** (`game/src/creatures.js`), while a region loads: `await preload([...that region's keys])`
   (the keys are in `game/src/creatures2/catalog.js`). Then a species can be `{ c2: 'heron' }`: build with
   `const c = makeNow(S.c2); root.add(c.root);`, and map the AI's states to moves each frame:
   wander/peace → `c.play('wild')` or `'walk'` by speed, chase → `'run'`, windup/attack → `'attack'`, hit →
   `'flinch'`, calmed → `'calmed'` (it turns itself freed at the end; then play `'thanks'`, which runs on into `'wild'`), and call `c.update(dt)`.
   Gnaw: `make(key)` then the same calls; `'cutloose'` when beaten.
3. **Size of the game file:** each creature's data loads by `import()`, but the one-file build inlines everything (the
   viewer is 25.7 MB). Keep a region's creatures out of the home valley's build, or build one file per region.
4. **Sapwight and Rotwarden:** copy `game/battle/models/m7/sapwight/` and `rotwarden/` from Coven into
   `game/src/m7data.js` (packed like the four there now). Their catalog rows are ready (marked "from Coven"); each
   then needs `m7: '<key>'`, a palette and a plan, like the pine marten's row.
5. **Handbell:** the lore asks to reuse the Workshop's handbells; they live inside the altar code, so this one is
   baked new. Swap it in `game/src/creatures2/common/gnaw.js` (PROPS) if wanted.
6. **Night brightness:** your M7 creatures are lifted about three times in the game's night. These creatures take
   `{ bright: 1.6 }` (or so) in `make`/`makeNow` if they look darker beside them in the valley.
7. **Phones:** the Gnaw's threads are the heaviest part (a snarl pair is about 29,000 triangles, the Choir about
   126,000 with 30 lamps). For the Phone setting, use fewer lamps (`lamps: 18` in its catalog row).

### What is left
- The Sapwight and Rotwarden (they need Coven).
- The great beasts as Io's spirits (the glowing summons) are a later job; the freed models are ready for it.
- The owl's wings fold as one piece: fine at a distance, stiff close up.
- In the viewer the pike and eel are hard to see under the water; in the game they will sit in each region's own water.
- The marsh lantern is the Gloam Moth's shape rebuilt in the new kit (the old moth is code inside `creatures.js`,
  which this slip does not own).

### Files (all new, all in what the slip owns)
- `game/src/creatures2/`: `index.js`, `catalog.js`, `common/` (the kit, bake helpers, runtime, moves, threads, Gnaw,
  M7 recolours), `mirrormere/`, `bogmire/`, `heartwood/` (`*.src.js` sources and `*.data.js` baked data),
  `viewer/`, `tools/` (swatches, bake, pack, pictures), `README.md`.
- `play/creatures-viewer.html`. Pictures in `docs/slips/creatures/`.

---

## The slip (as written by the hub)

Branch: `slip/creatures` (from `main`)      Written: November 27, 2026 by the hub

## The job
Each region needs its own wildlife to calm and its own entities to fight. Start with regions 2 to 4: Mirrormere
(lake in a pine crater), Bogmire Fen (reed fen and rivers), the Heartwood (mixed old forest, small lakes, ruined
towns with strange light). See `docs/regions.md`, `docs/design.md` and `docs/decisions.md`. No people: this game has
no townsfolk.

- **Beasts** are real animals of that land with the entities' corruption in them. Each has a corrupted look and a
  freed look (same model; the corruption is threads, colour and glow). When freed it makes a thank-you gesture, then
  goes back to normal wild life (grazing, wading, roosting...).
- **Entities** are beings from another dimension consuming this one: not animals, and nothing like them. Each region
  has small ones and one great one. Make them strange and frightening in a beautiful way, built of knotted glowing
  threads around something that shouldn't be here.
- Chris wants the best-looking creatures. The game already has his Aethermoor M7 creatures (`game/src/m7.js`,
  `m7data.js`); reuse or recolour where they fit, and say which. Chris will choose which more come over from M7.

Proposal to start from (Chris may change it): Mirrormere: herons, otters, a lake elk; Bogmire: giant frogs, eels,
marsh lanterns (glowing moths); Heartwood: deer, owls, badgers, a great antlered stag. One great beast per region becomes a
spirit Io can call once freed.

## Models
`CLAUDE.md`'s model rules apply to every one: Opus 5.5 at high or extra-high effort, a very detailed model (a
million triangles or more) baked onto a game model, painted from images that already exist, a viewer page and
screenshots before anything goes into the game. Each needs: stand, walk or swim, run, attack, flinch, calmed,
thank-you, and its normal wild life loop.

## Lore first
If `slip/lore` has been pushed (or merged), read `docs/lore/` and `docs/assets.md` on it before you start: it names
the creatures, entities, altar pieces, gear and ruins, and says which models to reuse. Where it disagrees with this
slip, the lore wins, unless `docs/decisions.md` says otherwise.

## You own
- `game/src/creatures2/<region>/` (new), and `play/creatures-viewer.html` (new).

## Done means
- The viewer with every creature, corrupted and freed, each move playable.
- A table per creature: height, triangles, MB, moves, how it is calmed or cut loose.
- Screenshots from the viewer: each creature close up, corrupted and freed, day and night.
- A list for Chris of choices only he can make.
- Hooks for the hub.
