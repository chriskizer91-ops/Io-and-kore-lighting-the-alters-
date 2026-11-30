# Slip: props

**Status: done for items 1 to 3, item 4 begun (November 29, 2026, branch `slip/props`). The report for the hub is just
below; the work order follows it.**

## Report for the hub (November 29, 2026)

**Built:** all nine rite props for places 3 to 11, two statues of the First Coven (hooded and veiled), and the altar
pieces' looks for places 2 to 4 (nine looks). Every model by `CLAUDE.md`'s rules: a source model of 1.6 to 2.6 million
triangles, baked onto the game model, painted from Chris's texture photos and the lore art's colours, shown on a viewer
page first. Everything is in `game/src/props/` and `play/props-viewer.html`; nothing outside them was changed (`main.js`,
the workshop, the board and the decisions untouched; the game still builds, 13.6 MB, unchanged, as nothing imports the
props yet). Read first: `docs/lore/` and `docs/assets.md`; the altars' and blades' reports.

### For Chris, in plain words
- **Open `play/props-viewer.html`** (one file, 6.9 MB, works offline, fine on the phone). The name at the top: tap it for
  the list. The buttons at the bottom work the moving parts. Drag to turn it.
- **Bogmire Fen: the ring of seven rush-light poles.** Crooked posts of black bog oak in mounds of peat and moss, a band
  of woven reed, copper bands gone green, and a green copper roundel with the ten-pointed star on each. At the top an
  iron rushlight nip holds a peeled rush dipped in tallow. Lit, the nip stands up and the flame stands; dark, it tips
  over and hangs, its tip a dull ember. "Light 3" flips pole 3 and its two neighbours; the rite is done when all seven stand.
- **The Heartwood: the cut trunk with five turning rings.** A great oak stump cut flat at waist height, its end grain cut
  into a heart (a gilded ten-pointed star in it) and five rings round it, each turning in tenths. Turned right, the long
  drying crack runs straight from the heart to the bark, the saw marks run straight across, the notches count one to
  five from the heart out, and the crack and the star light up gold. Scrambled, the crack is broken in five places.
- **Northwood: the carved owl perch.** A post of black pine with three owl-eye runes of glowing amber resin, a crossbar
  with antler tips, owl feathers tied with red thread, and two antler tines on cords: the long call and the short call.
  On top a carved owl with resin eyes. Its head turns, its eyes flare when it calls, and a sounded tine swings and settles.
- **Harvest Downs: the brass scales.** A drum of chalk and flint, a turned brass column, a beam with a pointer and the
  ten-pointed star. The last sheaf (tied with a straw plait and a poppy) lies in the left pan; three bell weights of 1,
  3 and 9 (each half again as big, punched with their pips) move between the drum and either pan. The beam tips and
  settles toward the heavier side; balanced, the star at its middle shines. (Here the sheaf weighs 7: 7 + 3 = 9 + 1.)
- **The statues of the First Coven.** Larger than life, worn and mossy, the hands hidden in wide sleeves, on a plinth
  carved with the ten-pointed star in its ten-sided frame. **No face anywhere:** the hooded one's face is a hollow of
  shadow; the veiled one's veil falls to its breast, under a circlet with a moon.
- **The Stormwall: the lighthouse lens with four prisms.** A granite floor with shells, barnacles and sea glass set in,
  the star in tarnished silver; the great glass beehive lens in its brass cage with the lamp inside on a brass stand; four glass prisms on
  brass pedestals, each turning in eighths. The beam can be drawn along any path (lens, prism, prism, window).
- **Frostcrown: the three ice-sheathed orrery rings.** A ten-sided plinth under snow and rime, a frosted silver column,
  three nested rings and a silver moon with the star on it, every ring cased in blue ice with icicles. A ring won't turn
  while it is frozen (it shudders); thawed, its ice fades away and it turns, carrying the rings inside it.
- **Red Mesas: the three singing stones.** Low, middle and high standing stones of layered red sandstone on a slab, each
  with its note carved as one, two or three rings of turquoise and a bronze collar; the song's signs and a copper star on
  the slab. Sung, a stone shivers and its turquoise lights; the echo answers fainter after a pause.
- **The Glass Desert: the seven-minute and four-minute hourglasses.** A palm-wood table on a step of fused glass of every
  colour, a brass astrolabe set in it, two hourglasses in brass yokes. Turn one over and its sand runs (a minute here is
  two seconds); measured: the seven empties in 6.9 and the four in 4.1 of those minutes.
- **The Heartisle: the ten tower braziers.** A bronze bowl on three legs with paw feet, its rim pierced with
  ten-pointed stars that glow with the fire, coals that glow, and a bronze mirror behind the fire that turns to throw a
  beam. Ten small stones round its feet in the ten regions' colours. In the viewer, ten in a ring: light them and turn
  the mirrors in, and the ten beams meet in the middle.
- **Altar looks for places 2 to 4:** Mirrormere's lily-pad jar, pearls in a mussel shell, heron skull and water lilies;
  Bogmire's rush-light, toad skull and bog myrtle; the Heartwood's beeswax taper and acorns with oak leaves. They are
  looks only: the rules count the kind, so no numbers change.

### Pictures (all in `game/src/props/shots/`)
- `00_all_props.jpg` every prop together; `00_moving_parts.jpg` nine moving parts caught in motion.
- Each prop: `<nn>_<prop>_whole.jpg` (the game model, with its far model beside it), `_close*.jpg`, and its parts in
  motion: `01_trunk_rings_ring3_turning`, `01_..._close_scrambled` / `_close_solved`; `02_rush_ring_head_tipping`,
  `02_..._close_lit` / `_close_dark`; `03_owl_perch_tines_swinging`, `03_..._close_calling`; `04_scales_weight_moving`,
  `04_..._close_balanced`; `05_statue_hooded_*`, `05_statue_veiled_*`; `06_lens_prism1_turning`; `07_orrery_outer_thawing`,
  `07_orrery_inner_turning`, `07_..._whole_frozen` / `_whole_thawed`; `08_stones_close_singing`; `09_hourglasses_four_turning`;
  `10_braziers_whole` (beams meeting), `10_braziers_one`; `11_altar_looks*`.
- **The bake, proved** (`proof/<prop>_clay.jpg`, all eleven baked models): left, the source model as plain clay (its
  millions of triangles); right, the game model wearing its bake as clay (normal map and occlusion only), same camera.
- **Phone** (390 × 844): `phone_trunk_rings.jpg`, `phone_scales.jpg`: the name, the numbers, the buttons; nothing else.

### Numbers
| Prop | Source model | In the game (near) | Far | Moving groups | In the game file |
| --- | --- | --- | --- | --- | --- |
| Rush-light pole (×7 in the ring) | 1,587,456 | 2,392 (16,744 for seven) | 628 | 1 (the nip) | 0.42 MB (once for all seven) |
| Cut trunk with five rings | 2,602,368 | 7,836 | 1,256 | 5 | 0.55 MB |
| Carved owl perch | 2,214,432 | 7,418 | 1,178 | 3 | 0.48 MB |
| Brass scales | 2,388,960 | 9,768 | 1,522 | 6 | 0.56 MB |
| Statue, hooded | 1,807,776 | 7,372 | 1,242 | 0 | 0.35 MB |
| Statue, veiled | 1,784,448 | 6,998 | 1,196 | 0 | 0.35 MB |
| Lighthouse lens, four prisms | 2,381,760 | 11,926 | 2,028 | 9 | 0.46 MB |
| Orrery rings | 2,439,072 | 10,930 | 1,644 | 6 | 0.50 MB |
| Singing stones | 2,027,808 | 7,526 | 1,238 | 3 | 0.36 MB |
| Hourglasses | 1,983,456 | 9,378 | 1,514 | 4 | 0.44 MB |
| Tower brazier (×10) | 1,628,928 | 4,386 (43,860 for ten) | 652 | 1 (the mirror) | 0.28 MB (once for all ten) |
| Altar looks, places 2 to 4 (nine pieces) | (Workshop kit pieces) | 11,899 in all | | | (code, a few KB) |

Maps per prop: colour and normal map 1024², occlusion 512², metal and glow 256² (phones load them at half size). 98 to
372 texels a metre (the trunk's rings get twice its bark's share). Each bake takes 10 to 17 seconds on this machine.
A region carries only its own props: each one is its own file, and the game only takes in what a region imports.
The viewer page is 6.9 MB. Checked in the test browser: every page and every button, no errors; the rite logic (trunk
solved only at 0; a press flips three; 7 + 3 = 9 + 1 balances and 7 + 1 = 9 does not; a frozen ring won't turn, a
thawed one does; the glasses run 7 and 4 minutes; the ten beams count as met only when all are lit and turned in).

### How it is made (so it can be redone)
A copy of the edges session's bake (their `bake.mjs`, `lib.mjs`, `lib_wood.mjs` and simplifier, imported read only),
grown for props: **moving groups** (each its own near and far model round its pivot, sharing one texture), **metal and
glow** in the mask map, the source model's fineness set by a **triangle count** (a million or more), **loose** groups
(weights) that cast no baked shadow, and **glass** groups drawn see-through. New shapes in `bake/lib_props.mjs`: turned
(lathe), rounded box, closed ring, and any closed shape round a centre. One file per prop in `pieces/`; one command:
`cd game && python3 src/props/bake/bake.py <piece>`. More in `game/src/props/README.md`.

### Hooks for the hub
None of this is in `main.js`: these props belong to regions 3 to 11, which the region sessions build. When a region is
built, its file imports only its own props. Every rig has `.root` (add it to the scene, place and turn it), `.update(dt)`
(each frame), and its moves; the material uses world.js's `U` (the game already sets `uTime` and `uCam` each frame).
```js
import { RushRing } from './props/rush_ring.js';           // Bogmire: r.scramble(seed); r.press(k); r.solved(); r.onSolved
import { TrunkRings } from './props/trunk_rings.js';       // Heartwood: t.scramble(seed); t.turn(i, ±1); t.solved(); t.onSolved
import { OwlPerch } from './props/owl_perch.js';           // Northwood: o.play(['long','short']); o.sound(kind); o.onSound; o.look(a)
import { Scales } from './props/scales.js';                // Harvest Downs: new Scales({ harvest: 7 }); s.put('w9', 'R'); s.balanced(); s.onBalanced
import { Statue } from './props/statues.js';               // new Statue('hooded' | 'veiled'): place, turn, scale 0.9 to 1.15
import { LensPrisms } from './props/lens_prisms.js';       // Stormwall: l.turn(i, ±1); l.steps; l.lamp(on); l.beam([[x,y,z], ...])
import { OrreryRings } from './props/orrery_rings.js';     // Frostcrown: o.thaw(i); o.turn(i, ±1); o.steps; o.thawed
import { SingingStones } from './props/singing_stones.js'; // Red Mesas: s.sing(i); s.echo([0, 2, 1], delay); s.onSing
import { Hourglasses } from './props/hourglasses.js';      // Glass Desert: h.turn('g7' | 'g4'); h.left(key); h.onEmpty
import { Brazier, TenBraziers } from './props/braziers.js'; // Heartisle: one per tower: b.light(on); b.aimAt([x, y, z])
import { addPropToSolids } from './props/baked.js';        // addPropToSolids(rig.P, solids) before solids.build(): stand on it, bump into it
```
For example (a region's file): `const t = new TrunkRings(); t.root.position.set(x, groundAt(x, z), z); scene.add(t.root);
t.scramble(seed); t.onSolved = () => rests.light(rests.byId('great-heartwood'));` and `t.update(dt)` each frame. The rite
panels (the puzzles' screens) are not built here: the props give their moves and their "solved" checks for them.
**Altar looks:** `import { LOOK_PIECES, lookFor } from '../props/altar-looks/looks.js'` in `workshop/levelpieces.js`; add
`...LOOK_PIECES` to `PIECES` in `workshop/pieces.js` (so `BY_ID` knows them), and where a level-up lays a kind, use
`lookFor(kind, region) || KIND_PIECE[kind].id` (regions 'mirrormere', 'bogmire', 'heartwood'; the rest keep the home looks).

### Calls I made (no need to ask Chris unless he disagrees)
- The rush-lights "flip" by their nip tipping over (dark) or standing up (lit): "make every flame stand" in the lore.
- The trunk's rings turn in tenths; the crack, saw marks and notches show the right order; solved, the crack glows gold.
- The owl's long and short calls are two antler tines (antler is Northwood's touch); the owl's head turns.
- The scales' sheaf weighs 7 in the viewer (the rig takes any number); the weights sit on the drum when not in a pan.
- The lens rite's beam routing is left to the rite: the prisms turn in eighths and the beam can be drawn on any path.
- The braziers each have a turning bronze mirror to aim their beam (so "the beams meet on the star" is something done).
- The altar looks are built with the Workshop's own kit, like the level pieces in `workshop/levelpieces.js` (hand-sized
  tray pieces); the baked models are the props and statues.

### Left over
- **Altar looks for places 5 to 11** (amber with a spark, antler, stoneware crock, conch, sea-glass star, rime crystals,
  ice candle, clay lamp, turquoise, painted pot, glass flask, sun-glass, astrolabe and the rest of `docs/assets.md` 2b).
- **Ruins:** the Red Mesas' cliff dwellings and sun temple (item 5) are not started.
- The rite panels themselves, and placing the props in their regions (the region sessions).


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
