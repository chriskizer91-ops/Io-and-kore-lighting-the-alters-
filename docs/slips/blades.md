# blades: the ritual blades, blade attacks, and the Witching Hour's look

## Report for the hub (November 29, 2026, `slip/blades`)

**Done.** Both witches carry their ritual blades, fight with them in real time (tap for a combo, hold for a heavy
swing), cut the Gnaw's threads, and glow in the Witching Hour; Kore's Sealed Fate becomes Curtain Call while it runs.
Lore read first (`docs/lore/`, `docs/assets.md` section 4); where it differed from this slip the lore won: Kore's
blades hang on a **back hook**, Io's knife sits in a **belt sheath**, and the Ossuary Scythe is her first scythe.
Everything was checked twice: in the test clearing (`play/blades-test.html`) and **in the real game**, by applying the
hooks below to a scratch copy of `main.js` and playing it headless (blades free a Thornhound and cut a Blight Wraith,
Curtain Call lands, no errors). Every picture is taken from behind or above: no face shows anywhere.

**Try it:** `play/blades-test.html` (works offline). C = blade (tap / hold), H = Witching Hour, G = wake a Blight
Wraith, R = great ritual (Curtain Call when Kore's Hour runs), Q = swap, 2 / 3 = Kore's Moon Sickle / Ossuary
Scythe, + / − = Kore's level (her sickle grows). On a phone: Blade button, Hour, Swap. `#viewer` = the blade viewer,
`#fit` = the blades on the witches.

### 1. The blades (models)
Built the witches' way (`wkit.js` surfaces): one piece of code makes the light game model and a detail model of
**over a million triangles** with hammer marks, grind lines, bone grain, thread wraps and stitching sculpted in; the
detail is baked onto the game model (normal map + shading in the creases), like the witches' own bake.
All blades share one painted sheet; colours are measured from Chris's lore art (`game/src/blades/palette.md`).

| Model | In the game | Detail model (baked from) |
| --- | --- | --- |
| Crescent Herb Knife (Io): moon-crescent steel, bone grip bound in red thread, brass star bolster, crescent pommel | 3,536 | 1.15 million |
| Belt sheath (Io): tooled leather, brass throat and tip, stitched | 1,576 | 1.07 million |
| Moon Sickle (Kore), level 1: blackened hook blade, silver edge, gold spine line, the new moon of Sealed Fate, red-and-gold wrapped grip, two bells | 4,984 | 2.14 million (head + grip) |
| … it grows a haft segment each level from 2 to 7 (head grows 6% a segment): level 4 | 7,504 | + 1.03 million (the segment) |
| … level 7 (six segments, a long reach) | 10,024 | |
| Ossuary Scythe (Kore's first scythe, woven): black blade, bone-bound snath, horned bone collar, bone grip peg, red lashings, a bell | 12,208 | 2.06 million |
| Back hook (Kore): brass ten-pointed star on a leather strap | 1,584 | 1.07 million |

For scale: Io is 182,000 triangles and Kore 229,000; the blades add about 3% (6% with the scythe).
**Size:** the game file grows by **0.29 MB** (0.22 MB of baked detail, 0.07 MB of code); graphics memory about
**11 MB** (one 1024 sheet and one 1024 normal map, shared by every blade). Re-bake after changing a blade:
`cd game && python3 src/blades/bake.py` (2 minutes).

Pictures: `game/src/blades/shots/01-blades-viewer.jpg` (every blade, with its numbers),
`02-kore-blade-grows.jpg` (level 1, 4, 7, then the scythe), `03-blades-on-the-witches.jpg` (held and at rest).

### 2. Blade attacks
Real time. **Tap** = a quick strike (three in a row make the combo; a tap during a strike queues the next one, so
mashing works); **hold** a moment (0.3 s) = a heavy swing that starts by itself. The witch turns to the nearest foe,
steps in, and against a Gnaw she **rushes in** first (up to 12 m), because a Blight Wraith keeps its distance.
Every strike draws a bright slash arc so it reads from far away; hits throw sparks; on a Gnaw each cut **snaps
glowing threads** that part and whip back; on a beast the blade only catches the snarl (one pale thread).
The blade is drawn with a glint and goes back to its sheath or hook after 3 s of calm.
- **Io, quick and precise:** crescent slash, backhand, a lunging thrust; heavy **moon cut** throws a crescent of
  moonlight forward (8 m).
- **Kore, wide and sweeping:** wide sweep, return sweep, a reaping spin all the way round; heavy **harvest arc**
  spins and sends a violet ring out all round her. The grown sickle reaches further; the scythe further still.
- **Laptop:** the **C** key. **Phone:** one **Blade** button on the bottom row, left of Spell (a little crescent on it).

**Stand-in numbers** (`STANDIN` in `game/src/blades/attacks.js`, for the `rules` slip to replace): Io 16, 16, 24,
heavy 52, crescent 34; Kore 22, 22, 34, heavy 84, ring 50. Beasts take 30% of that (gentle), the Gnaw the full amount.
Witching Hour ×1.5 Io, ×1.8 Kore; the scythe ×1.35; each sickle segment +5%. For scale: a Blight Wraith has 700,
one of Io's bolts does 20 (only 12% of it to a Wraith). Measured in the test: Io's combo on a Wraith 16 + 16 + 24,
heavy 52 + 34; Kore's 22 + 22 + 34, heavy 84 + 50; on a Rot-Stag 5, 5, 7 (Io) and 7, 7, 10 (Kore).

Pictures: `04-io-blade-vs-beast.jpg`, `04-io-blade-vs-wraith.jpg`, `04-kore-blade-vs-beast.jpg`,
`04-kore-blade-vs-wraith.jpg` (combo strikes 1 to 3, heavy held, heavy swing, heavy wave), `05-threads-snapping.jpg`,
`08-phone-idle.jpg`, `08-phone-strike.jpg` (the Blade button; the pad stays tidy), `09-in-the-real-valley.jpg`.

### 3. The Witching Hour's look and Curtain Call
- **Io:** a cool silver moonlit edge on her whole figure, her lamp turns moonlight, pale moths flutter round her,
  fine moon dust rises, her knife's steel shines.
- **Kore:** a violet edge, her lamp turns purple, purple mist curls at her feet, square pixel motes spiral up round
  her (like Sealed Fate's dust), her blade burns violet.
- Their colours stay theirs (the first try washed them white; toned down). No new lights are added (every light would
  cost every surface in the valley): each witch's own lamp is tinted. Starting the Hour never recompiles a shader.
- **Curtain Call** = Sealed Fate exactly as it is (`ults.js` untouched), dressed: a spotlight falls on Kore, her
  circle turns violet and gold, the black hole opens half again as large, two velvet curtains of violet light and
  pixel dust close over the foe under a gold arch while it drinks, then swing open for **the bow** (a burst of gold
  and violet). In the real game it took a Wraith from 676 to 528.

Pictures: `06-witching-hour.jpg`, `07-curtain-call.jpg` (Sealed Fate first, for comparison).

### Hooks for the hub (all in `main.js`; `python3 src/blades/hooks.py src/main.js` makes every one of them)
1. Imports: `import { Blades } from './blades/attacks.js'; import { bindBladeInput } from './blades/ui.js';
   import { WitchingHour } from './trance/trance.js'; import { CurtainCall } from './trance/curtain.js';` and
   `let blades, hour, curtain;` with the other globals.
2. `start()`, after `player = W.io; ally = W.kore;`:
   `blades = new Blades(scene, parts); hour = new WitchingHour(scene); curtain = new CurtainCall(scene, parts, great);
   for (const w of [W.io, W.kore]) { blades.add(w, { level: 1 }); hour.add(w); }`
3. End of `bindInput()`: `bindBladeInput({ press: () => { if (!S.paused && !S.building) blades.press(player); },
   release: () => blades.release(player) });` (the C key, and the phone's Blade button: `ui.js` adds the button to
   `.pad` with its style if `index.html` doesn't have one; move it into `index.html` whenever you like).
4. `swap()`: `blades.release(player);` first.
5. `loop()`, right after `allyAI(dt);` (the blades pose the arms after the walk animation):
   `blades.update(dt, { targets: bladeTargets, hit: bladeHit, trance: w => hour.active(w), camera });
   hour.update(dt, camera, innerHeight);` and after `great.update(...)`: `curtain.update(dt, camera);`
6. New functions: `bladeTargets()` = `spellTargets()` without altars, Spires and the Hollow Star (careful: Spires are
   told apart by `spires.list.includes(t)`; Wraiths also have a `max`). `bladeHit(t, amount, w, kind)`: `'entity'` →
   `wraiths.hit(t, amount, true)`; `'beast'` → `onFree(creatures.hit(t, amount, w.target), t)`; `'mote'` → the mote
   is cut out of the air.
7. `ultimate()`: `if (w.kind === 'kore' && hour.active(w)) curtain.cast(w, tgt); else great.ritual(w, w.kind, tgt);`
   and the toast "Kore takes the stage… Curtain Call."
8. (optional) `allyAI()`: the ally uses her blade on a foe within 2.6 m (5 m for a Wraith).
9. The controls lines on the start screen mention the blade.

**For the other slips:** `rules` replaces `STANDIN`, decides how the Hour fills and calls `hour.start(w)` /
`hour.stop(w)` (the test fills it a little per hit). `altars`: when Kore levels, `blades.get(W.kore).b.setLevel(level)`
(her sickle grows); weaving the Ossuary Scythe: `blades.get(W.kore).b.setBlade('scythe')`. `creatures`: any new Gnaw
works with the blades if it has `entity: true`, `pos`, `radius`, `alive()` and `point()`.

### Left, and for Chris to decide
- **How the Witching Hour is started** in the game (a key and a button): not in this slip. The test uses H and an
  "Hour" button; a suggestion: H on a laptop, and on a phone tap the Hour meter itself (no new button).
- Is the **Blade button's place** right (bottom row, left of Spell)? And the **C** key?
- Not built yet: the other home blades (Briar Sickle, Moonsilver Knife, Cinder Crescent) and the later ones; the blade
  arts (Crescent Cut, Reaping Arc, Final Bow…) wait for the rules tables. The witches' fingers don't close round the
  grip (their hands are fixed shapes); it reads fine at play distance.
- Files: `game/src/blades/` (models, bake, fit, attacks, threads, ui, test clearing, viewer, pictures),
  `game/src/trance/` (the Hour, Curtain Call), `play/blades-test.html`. Nothing else was changed.

---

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
