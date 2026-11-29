# rules: the growth rules (logic and tests only)

Branch: `slip/rules` (from `main`)      Written: November 27, 2026 by the hub

**Status: done (November 28, 2026). The report for the hub is at the bottom of this page.**

## The job
Build the game's growth rules as plain JavaScript with no 3D and no page code, checked by automatic tests that print
plain pass or fail. Everything the player grows by lives here, so the altar, blade and fight sessions can use it.

Read first: `docs/design.md` (the "Growing" and "Fighting" parts), `docs/decisions.md`, and Chris's original spec
`docs/reference/gear-spec-from-chris.md` (it was written for a turn-based game; this game is real time).

## You own
- `game/src/rules/` (new): the rules, as small modules.
- `game/src/rules/data/` (new): the tables (gear, abilities, altar pieces, recipes). Data, not code: adding a new hat
  must never mean changing code.
- `tools/tests/rules/` (new): the tests, runnable with `node tools/tests/rules/run.mjs`.

## What the rules must do
1. **XP and levels.** XP comes from calming beasts, cutting entities loose, solving altar rites, lighting altars and
   finding places. One total, no second currency. Each level is reached by **building an altar**: the rules say when
   a level is ready and what the new altar may hold (more and finer pieces each level).
2. **Altar pieces are the growth.** A level's altar is a list of placed pieces; the rules turn that list into the
   level's stat growth (proposal in `docs/design.md`: candles hold passives, jars and vessels add light, blades and
   thorns strengthen blade attacks, crystals strengthen magic, skulls and bones add Resolve, moon and star charms
   speed the Witching Hour, herbs and flowers strengthen healing). Where a piece sits is free; what kinds were chosen
   is what counts. Keep the numbers small and readable.
3. **Gear teaches abilities.** Five slots per witch (blade, hat, robe, bangle, charm). Each piece teaches up to 3
   abilities, each saying which witch can learn it. Worn: usable now. XP earned while worn fills each ability's
   progress; full means learned for good. Taking gear off removes only unlearned abilities.
4. **Passives and candles.** Passives must be switched on. Each costs points by strength (small 2 to 4, big 4 to 7,
   always-on 9 to 15). The budget is the candles on her altars; never allow going over. Some gear carries a sleeping
   effect that only a passive wakes.
5. **Laying gear on an altar.** A fully learned piece can be laid on an altar for a small lasting bonus; two laid
   together weave into a new piece. Before using pieces up, return a warning list of abilities not yet learned.
6. **Damage and elements.** The spec's two-step damage math under the hood, tuned to plain targets: in the home valley
   a corrupted beast calms in 3 to 6 small spells. Six elements (Ember, Tide, Root, Gale, Moon, Hollow): weak,
   resist, immune, absorb, and a gear boost. Blade attacks use the same math with a strength stat.
7. **Resolve** sets how long effects last, how fast curses wear off, and how fast the Witching Hour fills and drains.
8. **Witching Hour.** A gauge 0 to 100 that fills slowly: about two or three ordinary fights, or one very rough one,
   from hits taken, beasts calmed and threads cut. The player starts it. While it runs each witch's own change
   applies (Io: heals also calm, Lunara becomes a full prayer; Kore: Sealed Fate becomes Curtain Call). Kore's Fate
   rules stay: very high light, draws foes, never misses.
9. **The two witches together.** While Io stands and is not silenced, Kore's blade can carry an element Io knows;
   it stops the moment Io faints or is silenced.
10. **Saving.** Everything above saves to and loads from one plain object (the game stores it in the browser).

Real time, not turns: anything the spec says "per turn" becomes "per second".

## Sample data
At least 8 gear pieces, 12 abilities across both witches, the altar piece kinds, 3 weaving recipes. Names in this
game's own voice (no Final Fantasy names).

## Done means
- `node tools/tests/rules/run.mjs` prints each test and PASS or FAIL, all passing. At least: gear gives abilities at
  once and keeps learned ones after removal; XP fills per witch and a doubling passive works; the candle budget
  refuses going over; a sleeping effect stays asleep until its passive is on; element boost and absorb both work;
  the two-witch combo appears and disappears as Io is silenced or faints; weaving warns about unlearned abilities;
  the Witching Hour fills at the target pace; an altar's pieces give the expected growth; save and load round-trip.
- A one-page plain-words summary for Chris in your report, with a small table of what each altar piece kind gives.
- A "hooks for the hub" list: the few lines `main.js` needs to use the rules.

---

## Report for the hub (November 28, 2026)

**Built:** the growth rules in `game/src/rules/` (7 small files, plain JavaScript, no 3D), their tables in
`game/src/rules/data/` (9 JSON files), and 23 tests in `tools/tests/rules/`. Nothing outside those folders was
changed. `node tools/tests/rules/run.mjs` prints **23 passed, 0 failed**. The rules also bundle with the game's
esbuild (about 18 KB minified) with no changes to `build.mjs`.

### For Chris, in plain words
- **One XP total for the pair.** Calming a beast gives 10, cutting a thread 4, cutting an entity loose 40, solving a
  rite 30, lighting an altar 15, finding a place 20. The two witches share one level. Level 2 at 60 XP,
  3 at 180, 4 at 360, 5 at 600, 10 at 2,700. The home valley holds about 800, so they leave it around level 5.
- **A level is an altar, built together.** When the XP is there, the player builds the next altar, and every piece
  on it grows both witches (Chris's call, Nov 28). The altar for level L holds L + 2 pieces
  (level 2: 4 pieces, level 10: 12), with more candle holders as she grows. Finer pieces come at level 4. Only the
  kinds of piece count, not where they sit: try any layout you like.
- **Gear teaches.** Five slots each (blade, hat, robe, bangle, charm). A piece's abilities work the moment she puts
  it on. XP earned while wearing it fills each one; once full it is hers for good. Take it off early and only the
  unfinished ones go.
- **Passives cost candles.** She switches them on herself. Small ones cost 2 to 4 flames, big ones 4 to 7, always-on
  ones 9 to 15. Each witch has her own flames: 4 to start, plus +2 for every candle and +3 for every tall candle on
  the altars. Each chooses her own passives, and neither can ever go over.
- **Old gear isn't wasted.** A fully learned piece laid on an altar gives a small bonus for good. Two laid together
  weave into a new piece (the herb knife and ember bangle make the Cinder Crescent; the sickle and bone bangle
  grow into the Ossuary Scythe). If anything on them isn't learned yet, she's warned first.
- **Fights stay as they feel now.** Starbolt still does 20 a cast. Every beast in the valley calms in 3 to 5 small
  spells. Kore has more light (140 to Io's 100), draws the foes, and never misses.
- **The Witching Hour** fills about a third in an ordinary fight (full during the third), or all at once in a very
  rough one. She starts it. It runs 20 seconds: spells are 30% stronger, Io's heals also calm and Lunara becomes a
  full prayer, and Kore's Sealed Fate becomes Curtain Call.
- **Together:** while Io is up and not silenced, Kore's blade can carry Io's elements (Moon from Starbolt, Ember from
  Emberleaf). It stops the moment Io faints or is silenced.

### What each altar piece kind gives
| Piece | Gives | Finer piece (from level 4) | Gives |
| --- | --- | --- | --- |
| Candle | +2 flames (for passives) | Tall candle | +3 flames |
| Jar | +6 light (health) | Vessel | +10 light |
| Little blade | +1 strength (blade attacks) | Thorn crown | +2 strength |
| Crystal | +1 magic (spells) | Galaxy jar | +2 magic |
| Bone | +1 Resolve | Skull | +2 Resolve |
| Moon charm | Witching Hour fills 4% faster | Star charm | 7% faster |
| Herb bundle | Heals 4% stronger | Flower crown | 7% stronger |

### Numbers from the test run
```
Rot-Stag (curse 90) by Starbolt: 20 a cast, calms in 5
Rot-Stag (curse 90) by Jest Sparks: 18 a cast, calms in 5
Thornhound (curse 55) by Starbolt: 20 a cast, calms in 3
Thornhound (curse 55) by Jest Sparks: 18 a cast, calms in 4
Wickstoat (curse 60) by Starbolt: 20 a cast, calms in 3
Wickstoat (curse 60) by Jest Sparks: 18 a cast, calms in 4
Glowcap (curse 50) by Starbolt: 20 a cast, calms in 3
Glowcap (curse 50) by Jest Sparks: 18 a cast, calms in 3
Gloam Moth (curse 45) by Starbolt: 20 a cast, calms in 3
Gloam Moth (curse 45) by Jest Sparks: 18 a cast, calms in 3
Blight Wraith (curse 400): Starbolt 1 a cast, Lunara's Answer 204
Blades at level 1 on a Rot-Stag: Io quick 8, Kore quick 24, Kore heavy 52
Witching Hour, Io: one ordinary fight fills 36%, so it is full during fight 3
Witching Hour, Kore: one ordinary fight fills 37%, so it is full during fight 3
Witching Hour: runs 20 s at the starting Resolve
Resolve 5 -> 8: silence on Io 8.0 s -> 7.1 s; her snare 3.0 s -> 3.4 s
Levels: 2 at 60 XP, 3 at 180, 4 at 360, 5 at 600, 10 at 2700
A saved game is 800 characters
```
All 23 tests, by name: the tables check out; a new hat added only to the tables works; gear gives abilities at
once and only to the witch who can learn them; learned abilities stay after removal and unlearned ones go; XP fills
each witch on her own; Eager Hands doubles learning (not level XP); the candle budget refuses going over; an
unlearned passive switches off when its gear comes off; a sleeping effect stays asleep until Waken the Blade (or
Thorn Waltz); element boost and absorb both work; Hearthheart boosts Ember; beasts calm in 3 to 6 small spells;
blades use the same math, Io can miss, Kore never does and draws foes; the combo comes and goes as Io is silenced
or faints; weaving warns first; laying a learned piece gives its bonus; the Witching Hour fills at the target pace
and changes each witch; Resolve sets durations and the gauge's pace; altar pieces give the expected growth
wherever they sit, and one altar grows both witches; worn gear leaves a small mark on growth; the XP table; save
and load round-trip; a save from the first version of the rules still loads.

### Sample data
16 gear pieces (13 to find, 3 woven), 22 abilities (6 spells the witches already have, 2 Witching Hour versions,
5 gear-taught actions, 9 passives), 14 altar piece kinds, 3 weaving recipes, the home valley's 5 beasts and the
Blight Wraith. All names are this game's own.

### Calls I made (no need to ask Chris unless he disagrees)
- Kore's very high light: 140 to Io's 100. Today the game gives both 100.
- Worn gear's mark on growth is 1/8 of its bonus per level (the spec said 1/32; our numbers are small, so 1/32 would
  take 32 levels to show). It lives in `levels.json` as `gearGrowth`.
- Being hurt: guard softens hits a little (guard 3 takes about 91%). Foes' elements and guard live in `foes.json`.
- Calming a beast or cutting a thread fills **both** witches' Witching Hour; a hit fills only the one hit.
- Every number Chris might want to change is in the JSON tables (`tuning.json` holds the knobs), never in the code.

### Hooks for the hub (`main.js`)
1. Load and save next to the rite progress:
   `import * as R from './rules/index.js';`
   `const RS = R.load(JSON.parse(localStorage.getItem('eleven-altars.rules') || 'null')).st;`
   and in `remember()`: `localStorage.setItem('eleven-altars.rules', JSON.stringify(R.save(RS)));`
2. Deeds: when a beast calms (`onFree`) `R.award(RS, 'calmBeast'); R.witchingFrom(RS, 'calm');` — a rite solved
   `R.award(RS, 'solveRite')` — an altar kindled `R.award(RS, 'lightAltar')` — a place found `R.award(RS, 'findPlace')`
   — a Wraith thread `R.award(RS, 'cutThread'); R.witchingFrom(RS, 'thread');` — a Wraith freed `R.award(RS, 'cutEntity')`.
3. Spell power: in `cast()`, set each bolt's `power` from `R.spellHit(RS, w.kind, 'starbolt', speciesId).damage`
   (Kore: `'jestSparks'`, one bolt per entry in `.hits`). Same number as today at level 1.
4. Light: in `taint()` call `R.hurt(RS, w.kind, dmg)` and show `RS.witches[k].light` out of `R.stats(RS, k).light`.
5. Each frame: `R.tick(RS, dt)`.
6. The Witching Hour button: `R.startWitching(RS, player.kind)`; in `ultimate()` cast `R.castAs(RS, w.kind, 'lunara')`
   (or `'sealedFate'`).
The level-up screen (altars slip) uses `R.nextLevel(RS)`, `R.checkAltar(RS, pieces)` and `R.buildAltar(RS, pieces)`
(one altar for both witches); the gear screen uses
`R.equip`, `R.learning`, `R.candles`, `R.setPassive`, `R.offer` and `R.weave`. Every call returns `{ ok, problems }`
in plain words, ready to show.

### Left over / for the hub
- Not wired into the game yet (that's the hub's merge). No screen was built: the altars slip and the hub own those.
- Housekeeping: git tracks `game/node_modules` as a link to `/home/claude/moonwood/node_modules` (a folder on the
  hub's machine). `npm install` anywhere else replaces it. I left it out of this branch untouched.
- **Chris decided (Nov 28), for `docs/decisions.md`:** "Two of them build the altar together because it's the player
  controlling the two witches, and it's the player building an altar." The rules now work this way: one XP total,
  one level, one altar per level, and its pieces grow both witches.
