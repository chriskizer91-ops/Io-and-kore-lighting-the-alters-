# Slip: gear

## Report for the hub (November 29, 2026, `slip/gear`)

**Done.** The Gear screen (pause menu), the altar sheet (lay a piece down, weave two into one), the rules' fighting
numbers to Chris's word with Kindred wired, and the bangles and charms built, baked and fitted to both witches. Checked
in the test page and in the real merged game (a scratch build with the hooks below applied to a copy of `main.js`):
no errors, the swap shows the new blade in her hand at once. No face in any picture.

**Try it:** `play/gear-test.html` (the Gear screen and the altar sheet over the two witches; buttons at the top left),
`#viewer` (all 24 models, painted, with their numbers), `#fit` (the witches wearing them).

### 1. The Gear screen (pause menu → Gear)
One column, big rows, nothing added to the play screen. Io and Kore tabs; her six numbers at the top; her five slots
(blade, hat or veil, robe, bangle, charm); what she is learning from what she wears (bars with XP); her passives as
switches with their flames ("2 of 8 flames lit"); and the shared bag. Tapping a slot shows what fits her; tapping a
piece shows **before and after** in plain words and numbers, and only "Wear it" changes anything. Example (Io, the
Moonsilver Knife for the herb knife): *A blade strike on a Rot-Stag 8 → 14; on a Blight Wraith 24 → 42; she can use at
once Waken the Blade and Tidewhisper (hers for good after 50 XP)*. A blade change calls the blades kit at once
(`bladeForGear`). Io carries knives and Kore sickles and scythes; Io's hats and Kore's veils stay hers (the lore's
"For" column); bangles and charms fit both. A witch always keeps a blade.
Pictures: `game/src/gear/shots/01-gear-screen-phone.jpg`, `02-swap-phone.jpg`, `03-gear-screen-laptop.jpg`.

### 2. At an altar
Resting at a lit altar (the context button's "Rest", unchanged) saves as before, then, if the bag holds anything, a
small sheet opens: **Lay a piece on the altar** or **Weave two pieces into one**, or Done. Laying down: ready pieces
first ("Gives +1 resolve for good"), the rest greyed with what is still to learn ("Hearthheart (both)"); then "Who takes
it?" with each witch's number before and after, For Io / For Kore. Weaving: every recipe, ready or not, and why not
("Io is wearing the Ember Bangle: swap it off first"); the recipe shows what it makes (Io only, Bite 12, Ember edge,
teaches Emberleaf and Hearthheart); if gifts are unlearned it says which and the button reads "Weave anyway".
Tested in the real game: the Bone Bangle laid down for Io (Resolve 6 → 7), the herb knife and the Ember Bangle woven
into the Cinder Crescent. Pictures: `04-offering-phone.jpg`, `05-weaving-phone.jpg`, `06-weaving-laptop.jpg`.

### 3. The fighting numbers, to Chris's word
Each witch now has a **Gnaw bonus** in `witches.json` (`vsGnaw`): Io 1.5× with spells, 3× with blades; Kore 3.5× with
spells, 2.5× with blades. It applies only to entities, so **every beast number is unchanged** (Starbolt 20, beasts calm
in 3 to 5 small spells). The Blight Wraith in the rules now matches the game (700, it was 400), loses the small-spell
rule, and loses its Hollow resistance and Moon weakness (they undid the point: Kore's sparks are Hollow). Great rituals'
powers are raised so one whole ritual beats what the game deals today.

| On a Blight Wraith (700) | The game today | Rules before | Rules now |
| --- | --- | --- | --- |
| Io's Starbolt (a bolt, one every 0.32 s) | 20 | 1 | **30** |
| Kore's Jest Sparks (a spark, 3 a cast every 0.42 s) | 8 | 0 | **21** (63 a cast) |
| Lunara's Answer (the whole ritual) | about 450 | 204 | **462** |
| Sealed Fate (the whole ritual) | about 270 | 58 | **651** |
| Witching Hour: full prayer / Curtain Call | — | 421 / 124 | **912 / 1,324** (Curtain Call cuts a Wraith loose by itself) |
| Io's blade: quick / heavy | 16 / 52 | 4 / 8 | **24 / 52** |
| Kore's blade: quick / heavy | 22 / 84 | 16 / 35 | **60 / 132** |
| Small spells alone, to free it | Io 11.2 s, Kore 12.3 s | — | **Io 7.5 s, Kore 4.7 s** |

| On a Rot-Stag (a beast) | Before | Now |
| --- | --- | --- |
| Starbolt / a Jest Spark | 20 / 6 (the game keeps 8) | 20 / 6 (the game keeps 8) |
| Io quick / Kore quick / Kore heavy | 8 / 24 / 52 | 8 / 24 / 52 |

Kore is clearly the stronger: twice Io's damage a cast, 1.6 times a second of casting, 1.4 times in her great ritual,
2.5 times with her blade, and the tests say so. **Kindred** works: when one witch faints, the other's Witching Hour fills
by half (50 points), if she has lit it.
**Rules tests: 32 passed, 0 failed** (`node tools/tests/rules/run.mjs`: the 23 before, 3 new for the Gnaw and
Kindred, and 6 for the gear screens in `tools/tests/rules/gear.test.mjs`). The blades' weaving check: 13 passed.

**One thing the hub (or Chris) should know:** the game's `entity.js` still divides every small spell on the Gnaw by about
8 (`power * 0.12`), so in play a Starbolt takes 3.6 off a Wraith (2.4 today), not 30. Blades and great rituals land in
full. If small spells should really bite the Gnaw, `onHit` passes `true` for entities
(`wraiths.hit(t, b.power, true)`), and then a Wraith falls to small spells alone in the times in the table. That changes
how Wraith fights feel (today the game hints to use blades and great rituals), so I left it as a choice.

### 4. The bangles and charms
Built like the blades: one piece of code makes each game model and a detail model of over a million triangles, baked
onto it (normal map and per-vertex shadowing); painted from Chris's lore art (`game/src/gear/palette.md`, ten new
colours measured from the star-stone and thread-table pictures) and the blades' palette.
- **Bangles: one wrist model** (a band with a domed setting on the back of the wrist), **12 looks**: ember (a glowing
  coal, ember cracks), bone, pearl-shell, eel-skin cord, root, antler, wheat-plait, barnacle, rime, turquoise,
  astrolabe, ten-root. On her **left forearm** (the casting hand; her right holds the blade): Io's just above her beaded
  bracelets, Kore's just below her sleeve.
- **Charms: 12**, each on a short red thread from a small brass belt ring: moon locket, rabbit's tooth, drowned moon
  coin, lamp-hook (its glass bead glows), belfry clapper, owl-eye, hagstone, lens shard, hoarfrost bell, clay whistle
  (a little glazed bird), hourglass, heart ember (glowing, in a gold cage). Hung at the **front of the belt** beside the
  buckle, a quarter larger than life so they read in play, swaying a little as she moves.

| | Game model | Detail model | |
| --- | --- | --- | --- |
| Each bangle look | 3,840 triangles | 1.11 million | same geometry for all 12 |
| Charms | 1,636 (clapper) to 4,212 (heart ember) | 1.05 to 1.12 million each | |
| Worn by one witch | at most about 8,000 | | under 4% of Kore's 229,000 |

**Size:** the game file grows by **0.43 MB** (13.58 to 14.01 MB in the scratch build): 0.37 MB of baked detail, the rest
code. **Graphics memory:** one shared painted sheet and normal map at 1,024, about 11 MB together (the same as one blades
sheet); built the first time a bangle or charm is shown. The bake took 9 minutes (`python3 src/gear/bake.py` from `game/`).
Pictures: `07-bangles-viewer.jpg`, `08-charms-viewer.jpg` (every model with its numbers), `09-on-the-witches.jpg`
(eight bangles on the two wrists, eight charms at the two belts, both from behind), `10-game-model-vs-detail-model.jpg`.

### 5. Hooks for the hub (`main.js`; also as a script: `cd game && python3 src/gear/hooks.py src/main.js`)
1. Imports: `import { Blades, STANDIN } from './blades/attacks.js';` (add `STANDIN`), and
   `import { createGear } from './gear/screens.js'; import { WitchTrinkets } from './gear/fit.js'; import { bladeForGear } from './blades/catalog.js';`
   and `let gear;` beside `let blades, hour, curtain;`.
2. Right after `growthSetup(W);`: each witch wears what the rules say, and the Gear screen (it adds its own pause-menu
   button):
   `for (const w of [W.io, W.kore]) { const worn = RS.witches[w.kind].worn; w.trinkets = new WitchTrinkets(w.m, w.kind); w.trinkets.setBangle(worn.bangle); w.trinkets.setCharm(worn.charm); const bl = bladeForGear(worn.blade); if (bl) blades.setBlade(w, bl); }`
   `gear = createGear(R, () => RS, { who: () => player.kind, onChange: saveRules, onWear: (k, slot, id, blade) => { const w = W[k]; if (slot === 'blade' && blade) blades.setBlade(w, blade); if (slot === 'bangle') w.trinkets.setBangle(id); if (slot === 'charm') w.trinkets.setCharm(id); }, pause: () => { S.paused = true; input.keys = {}; input.x = input.y = 0; }, resume: () => { S.paused = false; } });`
3. `altarAct()`: `else rests.rest(o);` becomes `else { rests.rest(o); gear.atAltar({ id: o.id, kind: o.kind, rested: true }); }`
4. `spellPower()`: `if (!t) return fallback * witching (as now); return R.boltPower(RS, w.kind, id, t.entity ? 'wraith' : foeKey(t), fallback);`
5. Great rituals (`great.update`'s `great:`): `(t, p, c) => ... wraiths.hit(t, p * (c ? R.greatScale(RS, c.kind, 'wraith', c.kind === 'io' ? 450 : 270) : 1), true)`.
6. `bladeHit()`, entity branch first: `amount *= R.bladeScale(RS, w.kind, 'wraith', STANDIN[w.kind].light[0] * ((blades.get(w) && blades.get(w).b.info.power) || 1));`
7. `growthTick()` after `R.tick(RS, dt);`: `for (const w of [player, ally]) if (w.trinkets) w.trinkets.update(dt, w.speed || 0);`
8. Rebuild `play/eleven-altars.html`.
The branch starts from `main` at ddce202. It touches only `game/src/rules/` (fight.js, index.js, three tables),
`tools/tests/rules/`, the new `game/src/gear/`, and `play/gear-test.html`.

### 6. Calls I made, and one for Chris
- The Wraith in the rules: 700 (as in the game), no small-spell rule, no element quirks. Gnaw bonus per witch, as above.
- Kindred fills the other witch's Hour by 50 points outright (not slowed or sped by Resolve).
- The rules still let anyone wear anything; the screen keeps knives Io's, sickles and scythes Kore's, the wide-brim hat
  Io's and the mourning veil Kore's (the lore's "For").
- The Gear screen also holds the passives' switches (the rules' candles), since they belong with the gear that teaches them.
- The altar sheet opens after resting only when the bag holds something, so resting stays one tap otherwise.
- Bangles on the left wrist, charms a quarter larger than life. Twelve gear ids are already mapped for the region
  bangles and charms (`GEAR_TRINKET` in `trinkets.js`: `rimeBangle`, `hagstone`, ...): adding them to `gear.json` shows them.
- **For Chris:** should small spells hit the Gnaw in full (point 3 above), or stay weak so blades and great rituals
  matter most against them?

---

Branch `slip/gear`. Opus 5.5 at high effort (extra-high for the two models if usage allows).

## The job
The rules can already equip, offer and weave (`game/src/rules/`), but there are no screens for them. Make the
screens, fix the rules' fighting numbers to Chris's word, and build the two pieces of gear that show on the witches.

1. **The Gear screen** (from the pause menu): each witch's five slots (blade, hat, robe, bangle, charm), what she
   carries, and swapping. Every change shows its numbers before and after, in plain words. A blade change shows on
   her at once (`blades.setBlade(w, bladeForGear(id))`, the `blades2` report's hook 2).
2. **At an altar** (the context button already says Raise, Build or Rest there): offer a piece or learned gear
   (`offer`), and weave two fully learned pieces into a new one (`weave`), showing the recipe and what it makes.
3. **Phone first and uncluttered:** no new buttons on the play screen; the Gear screen lives in the pause menu, the
   altar actions behind the context button. Big targets, one column.
4. **The rules' fighting numbers, to Chris's word** (`docs/decisions.md`, Nov 29: "Both do far more damage to the
   entities that are fought, and Kore's power is seriously, extremely strong"). Today the rules' small-spell rule makes
   the entities nearly immune: Io's Starbolt does 1 to a Blight Wraith where the game does 20, and Kore's Jest Sparks
   do 0 where the game does 8, so the game keeps its own numbers against entities (`spellPower()` in `main.js`).
   Retune the tables so the rules give at least the game's numbers against entities, with Kore clearly the stronger,
   and add tests that say so. Wire up Kindred's effect (`kindredHour`, the `blades2` report). Keep all tests passing.
5. **Two gear models** (`docs/assets.md` 3) by `CLAUDE.md`'s model rules: the bangles (one wrist model, its look
   swapped) and the charms at the belt (moon locket, rabbit's tooth and the rest), fitted to the witches like the
   blades were (`game/src/blades/` shows how), with a viewer page and screenshots.

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/design.md` (Growing), the reports at the top of
`docs/slips/rules.md`, `altars.md`, `blades.md`, `blades2.md`; `docs/lore/4-things-to-find.md`.

## You own
- `game/src/rules/` (code and data) and `tools/tests/rules/`.
- New `game/src/gear/` (the screens and the two models) and `play/gear-test.html`.
- `main.js` belongs to the `chapter2` session this round: the lines the game needs go in your report as hooks.

## Done means
- Phone and laptop screenshots of the Gear screen, a swap with its numbers, an offering, and a weave at an altar.
- The rules tests passing, with the new ones; a table of the old and new damage numbers against a beast and an entity.
- Viewer screenshots of the bangles and charms on both witches, with triangles and MB. No faces in any picture.
- Report for the hub at the top of this slip; hooks for the hub.
