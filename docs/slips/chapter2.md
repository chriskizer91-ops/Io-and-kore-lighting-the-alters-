# Slip: chapter2

## Report for the hub (November 29, 2026, the chapter2 session) — done
**Play it:** `play/chapter-mirrormere.html` (opened straight, the witches start at the lodge landing and Noi is waiting
there, so they can always fly home). Or the whole way: `play/eleven-altars.html`, free the valley (Noi lands after the
great altar is lit) or fly out against the rim's wind and say Yes to "Call the airship?", **Climb aboard**, pick
Mirrormere on the map, **Fly**. The old stand-in (`play/airship-standin.html`) now just forwards to the chapter page.
How the chapter page works and how to make the next one: `game/src/chapter/README.md`. Pictures: `docs/slips/chapter2/`.

**What was built**
1. **The chapter page** (`game/src/chapter/`). One game, many places: `main.js` starts either in the home valley or in a
   region, and `node build.mjs` makes one page per place, each carrying only its own place's data. Where Mirrormere
   differs, `main.js` asks the chapter (`ch`); the valley's own code is unchanged. The home valley's page grew by 3 KB
   (13,577 KB → 13,580 KB), all of it code, none of Mirrormere's data.
2. **Everything the valley has, in Mirrormere:** both witches, spells, blades, the Witching Hour, the HUD, pause, the map
   (Mirrormere's own, with its altars, the rite, Noi and places found), the benchmark (ten Mirrormere stops, "Run all
   three settings" works), the edges (wind in the air, the rim wall, the far land of the island and the sea, the airship
   call), save altars (seven lesser altars and the great one). The same saves as at home: level, XP, gear, the valley's
   rites, the rest altars, the witches' own altars (their sites now remember which place they are in).
3. **Mirrormere's chapter** (`game/src/chapter/mirrormere/`):
   - **Beasts:** 61 on Laptop (lake elk bulls with their cows, herons, otters, pike, dragonflies, a few already calm near
     the landing), 52 on Phone (smaller herds and swarms). Cursed beasts see, chase and lunge; spells calm them; they
     thank you and go back to their wild life. The lake's **Pull** drags cursed beasts toward the water now and then.
   - **Stillwater, the Heron Queen,** in her bay on the far shore: she spears at shadows and cannot be hurt; calm her.
     Her nest then gives up the Heron-Bill Knife.
   - **The Gnaw:** Snarls along the old fishing shore; **mirrorlings** rise where the Pull drags a beast into the water;
     **the False Moon** rises over the drowned island. Its rim threads only part to blades, its spokes unweave to
     spells, and its heart is reached only by a great ritual. Cut loose, it falls back into the lake as a reflection.
   - **The great altar** on the drowned island lights when the False Moon is cut loose: it rests and saves by itself,
     the airship's sunstone takes a charge, every beast round the lake is freed (53), and Noi comes if he is away.
   - **Lesser altars:** seven sites round the crater, raised with T; rest, save and build a level there.
   - **The rite** (the Rite of the Still Mere): three turning standing stones on the north shore. "The Mirror tells the
     truth backwards": turn the stones until their *reflections* spell the star carved on the drowned dais. It teaches
     **Reedbreath**: 40 seconds of breathing under water; over deep water the witches sink and walk the lake bed (the
     view turns deep green-blue), jump to rise.
   - **The stones' model** follows `CLAUDE.md`: 2,873,664 triangles baked onto 5,398 (three stones), the drums they turn
     on 1,021,824 onto 1,498, painted from the Coven texture-pack stone images, carved signs inlaid with silver that
     glows when the rite is answered. Viewer: `game/src/chapter/mirrormere/viewer/stones-viewer.html` (pictures 50–53).
   - **Things to find:** the Heron-Bill Knife (the nest), the Reed Hat trim (the lodge), the Mist-Silk Robe (the drowned
     village, under water), the Pearl-Shell Bangle (the Pearl Spring), the Drowned Moon Coin (under the great altar's
     water), a Coven leaf, the fisher's tally, the Moon-Watchers' Log, and a memory crystal after the False Moon.
     Places: the moon-watchers' lodge and its jetties, the drowned village, three lookout cairns, the spring, the nest.
   - **Story beats** as short lines, the valley's way: the title card "Chapter II · Moonlight in the Mere" on arriving,
     Noi's line, the Pull, Stillwater, the False Moon, the altar lit, and the HUD's goal line from "Calm Stillwater"
     to "Mirrormere is free · Noi waits by the jetty".
4. **The airship both ways:** home → Noi → the map → Mirrormere (the ship flies in, the witches step off at the lodge
   landing, the title card). Leaving: Noi → the map (Home Isle, Mirrormere, Bogmire Fen "Not yet") → home again.
5. **Phone:** every benchmark stop is under 1.8 million drawn (highest 1.60 million, picture 41). On an upright phone the
   story lines sit high, clear of the thumb buttons (picture 37).

**Numbers** (test browser: software drawing, so frames a second mean nothing; triangles and load times compare)
| | Before | After |
| --- | --- | --- |
| Home valley page | 13,577 KB | 13,580 KB |
| Home valley load (Laptop, two loads) | 14.3 s, 15.2 s | 14.3 s, 13.0 s |
| Home valley drawn at the start | 3.41 million | 3.39 million |
| Home valley errors | 0 | 0 |

The same three home views before and after: picture 40 (left before, right after; the lake view's camera was still
settling, the place and look are the same).

Mirrormere's page: 18,043 KB; loads in 16.8 s and 17.3 s on Laptop, 18 to 19 s on Phone; no errors.

| Benchmark stop (millions drawn) | Phone | Laptop | 10M View |
| --- | --- | --- | --- |
| Spawn on the shore | 1.12 | 1.69 | 2.45 |
| The landing, the lodge and the jetties | 1.25 | 2.75 | 4.94 |
| Swimming in the lake | 0.88 | 1.30 | 1.42 |
| Deep forest | 1.48 | 3.61 | 8.42 |
| Far shore, looking back | 0.88 | 1.50 | 2.45 |
| Ridge top, looking in | 1.47 | 3.43 | 7.61 |
| The wall, up close | 1.18 | 2.61 | 5.34 |
| In the air over the crater | 0.81 | 1.09 | 1.24 |
| The drowned altar | 1.06 | 1.49 | 1.58 |
| A herd on the shore | **1.60** | 3.37 | 7.04 |
| Loaded / whole place | 1.80 / 448 | 2.05 / 1,050 | 2.36 / 1,820 |

The lodge's jetties were hundreds of separate boards; they are now merged, which cut the landing stop from 550 draw
calls to 347 (the triangles did not change).

**The whole trip, played in the test browser** (`game/src/chapter/tests/journey.py`, no errors; the test hands out XP
to reach the level quickly):
| Moment | Level | XP | Rites | Places reached | Altars lit |
| --- | --- | --- | --- | --- | --- |
| Home, before boarding | 1 | 480 | Lantern, Windcall, Moonstep | — | — |
| Mirrormere, stepped off | 1 | 480 | the same | home, Mirrormere | — |
| False Moon cut loose | 1 | 840 | the same | home, Mirrormere | Mirrormere (53 beasts freed) |
| Rite answered | 1 | 885 | + Reedbreath | home, Mirrormere | Mirrormere |
| Level built at a lesser altar | 2 | 925 | the same | home, Mirrormere | Mirrormere |
| Home again | 2 | 925 | the same | home, Mirrormere | Mirrormere |

**Pictures** (`docs/slips/chapter2/`): 01–04 home, Noi and the map · 05–07 arriving by airship, the title card ·
08–10 a heron cursed, calming, calmed · 11–13 Stillwater · 14–18 the False Moon: risen, rim cut with blades, spokes
unwoven with spells, the great ritual, cut loose · 19–20 the great altar lighting and lit · 21–23 the standing stones,
the rite, solved · 24–25 Reedbreath: the drowned village, under the Mirror · 26–30 a lesser altar asleep, raised, the
pieces set, level 2 built, the altar standing · 31–35 leaving with Noi, the map from Mirrormere, home again ·
36–37 the phone screen and a story line on the phone · 40 the home valley before and after · 41 the benchmark ·
50–53 the standing stones' viewer (whole, close up, clay, the baked maps).

**Files:** `game/src/main.js`, `game/build.mjs`, `game/src/airship/places.js` (Mirrormere built), new
`game/src/chapter/` (with `mirrormere/` and `tests/`), `play/chapter-mirrormere.html`, `play/eleven-altars.html`
(rebuilt), `play/airship-standin.html` (now a forward). Nothing in `regions/`, `creatures2/`, `rules/`, `altars2/`,
`edges/`, `blades/` changed.

**Hooks for the hub**
1. **A fix in `main.js` that the home valley needs too:** the game loop stood still while the airship held the witches,
   so Climb aboard never left the valley. Fixed; `play/eleven-altars.html` is rebuilt with it.
2. `creatures2`: a creature's data is unpacked again every time a model is made; the Snarls take about 40 s the first
   time in the test browser. A small cache there would make first meetings quicker.
3. Reedbreath lives in the chapter (`chapter/mirrormere/index.js`, kept in the chapter's save `eleven-altars.chapters`),
   so it works in Mirrormere only. Move it into `rites.js` / `fieldspells.js` when chapter spells should travel.
4. `rules`: the gear `reedHat`, `mistSilkRobe` and `drownedMoonCoin` is not in `rules/data/gear.json` yet (the gear
   slip). Found pieces wait in the chapter's save and go into the bag once the rules know them. `heronBillKnife` and
   `pearlShellBangle` already work. `foes.json` has no rows for Mirrormere's beasts or the Gnaw; XP uses the general
   deeds for now (a calmed beast, and four cut entities for the False Moon).
5. `edges`: if `Edges` took a region's own border distance, far land and height, `chapter/edges.js` could go.
   The same for the valley's benchmark taking a list of stops (`chapter/bench.js`) and the regionkit taking a raised
   island and the seam width (`chapter/mirrormere/island.js`, seam 1.08).
6. `index.html`: on an upright phone the valley's lines sit over the thumb buttons. The chapter page lifts them (one CSS
   line in `chapter/mirrormere/page.mjs`); the hub may want the same at home.

**For Chris to decide**
1. The order the goal line leads: calm Stillwater → find the drowned altar → cut the False Moon loose → the rite →
   "Mirrormere is free". The rite, the finds and the lesser altars can be done any time.
2. The False Moon in three parts: blades for its rim, spells for its spokes, a great ritual for its heart.
3. Mirrorlings rising where the Pull drags a beast into the water.
4. Opening the chapter page straight: Noi is already waiting by the landing.
5. Going on from Mirrormere to Bogmire only once Bogmire's chapter page exists (until then the map says "Not yet").
6. The lodge, jetties, drowned village, cairns, spring and nest are simple first-pass shapes; they are on the list for
   a model pass by the `CLAUDE.md` rules.

---

Branch `slip/chapter2`. Opus 5.5 at extra-high effort if usage allows, otherwise high.

## The job
Make **Chapter II, Moonlight in the Mere**, fully playable at Mirrormere, and in doing it make the **chapter page**
that every later chapter reuses. Today Mirrormere is only land (`play/region-mirrormere.html`: walk, glide, no
creatures, no altars). When this slip is done, Chris can fly there with Noi and play the whole chapter.

1. **Load a place in the real game.** One game, many places: `main.js` learns to start in a region (the region
   builder's hooks 1 to 6, `docs/slips/regionkit.md`, "Hooks for the hub": `RegionWorld`, the start spot,
   `holdInside`, altar sites by `wallDist`, skipping the valley-only parts). Each place is built as **its own page with
   only its own data** (the creatures report's hook 3, `docs/slips/creatures.md`), so the home valley's file does not
   grow: `play/chapter-mirrormere.html`. The home valley (`play/eleven-altars.html`) must look and play exactly as now:
   prove it with before and after screenshots and its load time.
2. **Everything the home valley has, here:** both witches, spells, blades, the Witching Hour, the HUD, the pause
   menu, the map, the benchmark (the region's own stops), the rules' level and gear carried over (the same saves:
   `eleven-altars.rules` and the rest), the edges (wind, walls, far land) and the save altars.
3. **Mirrormere's chapter** (read `docs/lore/2-chapters.md` II and `docs/lore/3-places.md` 2 first; the lore wins):
   its beasts (heron, pike, dragonfly, otter, lake elk cow and bull: already built in `game/src/creatures2/`, loaded with
   `preload`, `makeNow`, `CLOCK`), cursed and calmed; the great beast (Stillwater, the Heron Queen); the Gnaw (the
   Snarls and the False Moon, cut loose with blades and great rituals); lesser altar sites on this land and the great
   altar (lit when the False Moon is cut loose: it rests and saves by itself, the sunstone takes a charge, Noi comes);
   the rite of this place (its prop, the three turning standing stones, built by `CLAUDE.md`'s model rules; the puzzle
   teaches its spell as the home valley's rites do); its things to find (`docs/lore/4-things-to-find.md`, Mirrormere).
   Story beats as short lines, the way the home valley tells them (no new story scenes yet).
4. **The airship both ways:** "Climb aboard" in the home valley takes the map's route and lands at Mirrormere's jetty
   (`Airship.fromTicket`); leaving Mirrormere goes home or on. The stand-in page (`play/airship-standin.html`) retires.
5. **Phone budget:** Chris's Pixel 7a is smooth up to about 1.8 million triangles drawn (`docs/design.md`, Budget).
   Every benchmark stop on Phone stays under that, creatures included.

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/design.md`, the reports at the top of `docs/slips/regionkit.md`,
`creatures.md`, `deer.md`, `altars.md`, `airship.md`, `edges.md`, `blades.md`, and `game/src/creatures2/README.md`.

## You own
- `game/src/main.js` and `game/build.mjs` (the hub will not touch them until this slip is merged).
- New `game/src/chapter/` (the chapter page's own parts, and `chapter/mirrormere/` for its rite, sites and lines).
- `game/src/airship/places.js` (the pages), `play/chapter-mirrormere.html`, `play/airship-standin.html` (to retire).
- Everything else (`regions/`, `creatures2/`, `rules/`, `altars2/`, `edges/`, `blades/`) is read only here: other
  sessions own them this round. If you need a change there, write it as a hook for the hub.

## Done means
- Screenshots: arriving by airship; a beast cursed, then calmed; Stillwater; the False Moon fight and it cut loose;
  a lesser altar raised and a level built; the great altar lit; the rite solved; leaving with Noi; the phone screen.
- The home valley before and after (same picture, same load time, no errors).
- Load times and benchmark numbers on all three settings; Phone under 1.8 million drawn at every stop.
- Report for the hub at the top of this slip; hooks for the hub; anything Chris must decide.
