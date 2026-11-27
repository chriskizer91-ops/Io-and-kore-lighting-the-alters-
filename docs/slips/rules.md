# rules: the growth rules (logic and tests only)

Branch: `slip/rules` (from `main`)      Written: November 27, 2026 by the hub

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
