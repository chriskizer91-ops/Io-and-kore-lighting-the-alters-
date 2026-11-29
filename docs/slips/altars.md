# altars: lesser altars, great altars, and levelling up by building an altar

Branch: `slip/altars` (from `main`; read `slip/rules` if it has been pushed)      Written: November 27, 2026 by the hub

**Status: done (November 29, 2026). The report for the hub is just below; the work order follows it.**

## Report for the hub (November 29, 2026)

**Built:** both altar kinds as baked hero models, the level-up flow inside the Altar Workshop, rest-and-save at lesser
altars, and a test page. Everything is in `game/src/altars2/`, additions in `game/src/workshop/`, `play/altars-test.html`,
test scripts in `tools/tests/altars/`, pictures in `docs/altars/`. **This branch has `slip/rules` merged in** (its
commit 7359fe6, unchanged, 23 tests still pass), because the level-up uses the rules; merge `rules` first or together.
`main.js`, `world.js`, the board and the decisions were not touched. The game still builds (`node build.mjs`).

### For Chris, in plain words
- **The lesser altar** (the save and rest point) is a little ten-sided stone table with the star carved in its top and,
  on its front, the star inside a ten-sided outline; Io's crimson runner lies along it (its cloth is the fabric from
  your character sheet); behind it a standing stone with a candle niche, lilac drip candles and a small galaxy jar; an
  iron arm with a pendulum and Kore's little bell, a spool of red thread running off to the ground, a black basin of
  water, dark roots and white flowers. It sleeps in the ground (only its star stone shows) until the witches raise it,
  which takes about a second and a half. Resting there makes the star run gold, brings their light back, and saves.
- **The great altar** is a ten-sided dais of three steps with the ten-pointed star inlaid in gold in its dark wet
  floor, faint star-lit rings, a ten-sided centre stone (where a level's pieces go), lanterns in the ten corners, a tall
  pointed arch carved with stars and moon phases, and the brass sky in the arch (the three suns, the worlds on their
  paths, ten stars and the Amberwake). Your observatory painting is its feel. One design: each region changes its
  stone, its metal and its flowers and adds its own things (Mirrormere: celadon stone, silver, lily basins and pearls;
  Frostcrown: ice and icicles; Red Mesas: red sandstone and turquoise; and so on for all ten).
- **A great altar stands dark until it is lit** (its rite done: the region's milestone). Lighting it is a moment of
  its own: the star floor, the lanterns, the candles and the brass sky kindle over a few seconds, the gold runs bright,
  and it **rests the witches and saves the game by itself** (your call, Nov 29). From then on it is a rest and save
  point like the lesser altars.
- **The greatest altar** (the Heartisle) is the grandest version: a dais 1.6 times bigger and ten arches rising from
  its corners to meet in a gold crown, each arch in its own region's stone, each with that region's touch at its foot.
- **Levelling up:** when a level is ready you hear a chime and see one line, "An altar wants to rise." It waits if a
  fight is on. At the next lesser or great altar the button says "Build the altar": the workshop opens on that altar
  with only the pieces this level allows, each labelled with what it gives ("Jar, +6 light"), a count ("3 of 4 pieces,
  1 of 2 candles") and what the whole altar will give, before anything is built. "Raise the altar" kindles it and a
  card shows what grew, Io and Kore side by side (Light 100 → 106, 140 → 146). The pieces stay on that altar for good.
- Eight new pieces for the tray: a tall drip candle, Io's little crescent knife, a thorn crown, a bundle of bones, a
  brass crescent, a ten-pointed star charm, a lilac herb bundle and a flower crown. They show in the free workshop too.

### Pictures (all in `docs/altars/`)
- **Viewer** (`look/`): lesser and great altar, night and day, close and far, each with its numbers on screen:
  `lesser_night_close.jpg`, `lesser_night_far.jpg`, `lesser_day_close.jpg`, `lesser_day_far.jpg`, `great_night_close.jpg`,
  `great_night_far.jpg`, `great_day_close.jpg`, `great_day_far.jpg`; regions: `mirrormere_night_far.jpg`,
  `mirrormere_lesser_night.jpg`, `frostcrown_day_far.jpg`, `redmesas_night_far.jpg`; `greatest_night_far.jpg`, `greatest_day_far.jpg`.
- **The bake, proved** (`proof/`): `clay_lesser.jpg` and `clay_great.jpg`, each left to right: the detailed model as
  plain clay, the game model wearing the bake (also clay), the game model bare. `*_bake_atlas.jpg`: the baked planes.
- **The walk-through, recorded** (`walk/walkthrough.mp4`, a minute and a quarter, and its 21 stills; the great altar
  going from dark to lit is in `walk/great_altar_lit_sheet.jpg`): a new game, raise the
  altar, earn a level mid-fight (no line), the fight ends (chime and line), build the altar, set four pieces, raise
  it, the growth numbers, back in the clearing with the pieces on it, take a hit, rest and save, **reload: still level
  2, the altar standing with its 4 pieces, waking at it**; then the great altar, dark, is lit (the milestone: light
  restored and saved by itself), level 3 is built on its centre stone, and **a second reload keeps it lit, with its 5
  pieces, waking there**.
- **Phone** (`phone/`, 390 × 844, touch): the same walk-through (`walkthrough_phone.mp4`) and stills of every
  level-up step and the lit great altar; `phone_level_up_sheet.jpg` puts six side by side. One tray row, one panel, one button.
- `workshop_free_mode.jpg`: the free workshop still works, with the new pieces in it.

### Numbers
| | Lesser altar | Great altar | Greatest altar |
| --- | --- | --- | --- |
| Triangles drawn, all of it | 15,148 | 91,114 (Home Isle; 67,000 to 70,000 for other regions) | 64,970 |
| of which the baked stone | 1,564 | 8,912 | 14,032 |
| The detailed model it was baked from | 2.8 million (2.5 mm) | 19.4 million (4 mm) | 38.8 million |
| Its data in the game file | 0.40 MB | 1.42 MB, shared by every great altar and the greatest | (shared) |
| Its textures | 1024 × 1024, 3.0 mm a texel | 2048 × 2048, 3.1 mm a texel | (shared) |

Phones get half-size textures (as the skull does). Merged into the game, the altars add about 1.9 MB to the file.
The test page is 4.1 MB. A ten-sided side is one piece of texture used ten times, so every surface is crisp.
Walk-through checks (`walk/result.json`, `phone/result.json`): rules saved at level 2; after the first reload level 2,
1 altar, raised, 4 pieces, light 106; the great altar lit, saved, light back to full (106 and 146); after the second
reload level 3, the great altar still lit with its 5 pieces, waking there; no page errors, desktop or phone.

### How it is made (so it can be redone)
The stone is described once, chart by chart (`bake/great.js`, `bake/lesser.js`, carving in `bake/stonefx.js`). From it
`bake/run.mjs` builds the very detailed model, the light game model and the baked planes (surface direction, small
shadows, stone tone, metal, moss, glow); `bake/pack.py` packs them into `baked/*.js`:
`cd game/src/altars2/bake && node run.mjs great && python3 pack.py great` (same for `lesser`; about 20 s each).
Colours come from Chris's art (stone, gold, lilac), the runner from his character-sheet fabric (`tex.js`, `io_robe`).

### Hooks for the hub (`main.js`)
1. Imports: `import { createRestPoints } from './altars2/rest.js'; import { createLevelUp } from './altars2/levelup.js';
   import { HOME_SITES, HOME_GREAT } from './altars2/sites.js';` (and the rules, as the rules slip's hooks say).
2. After the world is made: `const rests = createRestPoints({ scene, sites: HOME_SITES, region: 'home', groundAt: (x, z) => world.h(x, z) });`
   `HOME_SITES` are eight lesser altar spots found from the valley's own land (flat, dry, clear of the little altars,
   the Spires and the observatory, 450 to 550 m apart). The Home Isle's great altar belongs on the Starfall
   Observatory (`HOME_GREAT`): fit it to the observatory's floor in `landmarks.js`, then add it to the sites.
3. The level-up uses the same workshop as B: create `bench` once up front (today it is made inside `launchBuild`) and
   `const levelUp = createLevelUp(R, () => RS, bench, { inFight: () => /* any foe hunting the witches */, say: t => toast(t, 4200),
   onBuilt: ({ where, items }) => { S.building = S.paused = false; const o = rests.byId(where.id); rests.dress(o, items); rests.rest(o, 'built'); },
   onCancel: () => { S.building = S.paused = false; } });` In level-up mode the workshop calls these instead of its `onExit`.
   Give `createRestPoints` an `onRest: (o, why) => { /* both witches' light to full */ remember(); /* rules save */ }`:
   it runs on every rest, when a great altar is lit (`why === 'lit'`) and when an altar is built (`'built'`).
4. Each frame (when not building): `rests.update(dt, t); levelUp.tick();`
5. Near an altar (`const o = rests.near(player.pos.x, player.pos.z)`), the interact key and a phone button say
   `!rests.isRaised(o) ? 'Raise the altar' : !rests.isLit(o) ? '' : levelUp.ready() ? 'Build the altar' : 'Rest'` and do
   `rests.raise(o)` / `S.building = S.paused = true; levelUp.open({ id: o.id, kind: o.kind, region: 'home' })` /
   `rests.rest(o)` (its `onRest` restores the light and saves). (The test page does exactly this.)
   When the region's great rite is done: `rests.light(rests.byId('great-home'))`: the milestone, which rests and saves by itself.
6. Waking after being overwhelmed (`overwhelm`): add the raised lesser altars and the lit great altar to `safe`, `rests.last()` first.
7. Not done here: walking up the great altar's steps needs its stone in `solids.js`; the grass clearing (`uSites`)
   has three slots, so lesser altar sites keep their grass unless it grows; map pins for raised altars.
   `rests` saves itself under `eleven-altars.rests`.

### Calls I made (no need to ask Chris unless he disagrees)
- A level can be built at a lesser or a great altar (the slip's words), once it stands: a lesser altar raised, a great
  altar lit. Building an altar also counts as a rest there, and saves.
- One tap places one piece in a level-up, and the tray stays up for the next (fewer taps on a phone).
- The finer jar is three bottles, the finer crystal the galaxy jar, the bone a tied bundle of small bones (never from a
  freed beast), the skull the small horned skull.
- The greatest altar is a first version (`docs/assets.md` marks it "later"); its ten arches meet in a crown, one per region.

### Left over
- Region looks for the altar pieces (lily-pad jars, pearls and so on, `docs/assets.md` 2b): the tray shows the home
  looks everywhere for now; the rules count kinds, so swapping looks later changes no numbers.
- Laying learned gear on an altar and weaving (the rules have `offer` and `weave`) have no screen yet.

### Chris decided (Nov 29), for `docs/decisions.md`
- "Yes the great altars are auto save resting spots when they get lit as milestone moments." Built that way: lighting
  a great altar rests and saves by itself, and from then on it is a rest point.

## The job
Altars are this game's levels and its save points. Build the two new altar kinds and the level-up flow.
Read first: `docs/design.md` (the Growing part), `docs/decisions.md`, then the existing altar code: `game/src/altars.js`
(the altar kit), `game/src/workshop/` (the Altar Workshop), `game/src/rites.js` (the puzzle panel).

1. **The lesser altar** (save and rest point): "like you set up a little table, a tiny altar". A small cloth-covered
   table with a few candles and offerings, raised in a moment, with a soft glow. Resting there saves the game and
   restores light. More than one exists for every level's worth of play.
2. **The great altar**, one per region: a dais you step up onto with a big arch over it. It must be the most striking
   built thing in its region and match the existing altars' detail. One shared design with a slot for each region's
   own touch (stone, flowers, ice, glass...). The **eleventh and greatest** altar stands on the Heartisle, at the
   ruined castle: the grandest version of the same design.
   **Look:** Chris's lore art in `docs/reference/art/` (ten-sided stones and floors with ten-pointed stars inset in
   gold, drip candles, the horned skull, galaxy jars, threads and bells, lilac blossom, wet stone at night). The
   ruined observatory's star floor is the great altar's feel; the rainy crossroads stone with its candle niche,
   pendulum and spool is the lesser altar's.
3. **Levelling up = building an altar.** When the rules say a level is ready: a chime, a small "an altar wants to rise"
   line (never mid-fight), and at the next lesser or great altar the Workshop opens in its focused view with the new
   pieces this level allows. What the player places decides the growth (from the `rules` slip's data; if it isn't
   ready, use a stand-in table and say so). A short ritual moment at the end shows what grew, in numbers.
4. **Phone first.** The level-up flow must stay uncluttered on a phone.

## Lore first
If `slip/lore` has been pushed (or merged), read `docs/lore/` and `docs/assets.md` on it before you start: it names
the creatures, entities, altar pieces, gear and ruins, and says which models to reuse. Where it disagrees with this
slip, the lore wins, unless `docs/decisions.md` says otherwise.

## You own
- `game/src/altars2/` (new): the lesser and great altar models and their behaviour.
- Additions inside `game/src/workshop/` for the level-up mode (keep the existing free-build mode working).
- `play/altars-test.html` (new).

## Models
Follow `CLAUDE.md`'s model rules (very detailed model baked onto a game model, painted from existing images, viewer
page and screenshots first). The existing altar skull and kit are the quality bar.

## Done means
- Viewer screenshots of both altar kinds (day and night, close and far), with triangle counts and size in MB.
- A recorded walk-through on the test page: earn a level (a test button is fine), get the line, build the altar,
  see the growth numbers, rest and save at a lesser altar, reload and still have it.
- Phone screenshots of the level-up flow.
- Hooks for the hub.
