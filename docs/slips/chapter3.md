# Slip: chapter3

## Report for the hub (November 30, 2026, the chapter3 session) — done
**Play it:** `play/chapter-bogmire.html` (opened straight, the witches start on the peat island by the landing, Noi is
waiting there, and they carry Reedbreath, as if they had come the story's road). Or the whole way: from Mirrormere,
talk to Noi, **Climb aboard**, pick Bogmire Fen ("Next in the story") on the map, **Fly**. Pictures: `docs/slips/chapter3/`.

**What was built** (`game/src/chapter/bogmire/`, the way `chapter2` made Mirrormere)
1. **The land:** the lands session's cut, unchanged, with its wall of drowned thickets and black water, its wind and far
   land (`PlaceEdges`, a new shared part: the region's own edge with the chapter's under-water fog).
   **The drowned stilt town** could not come inside: a re-cut at 2.3 km (was 1.74 km) grew the fen from 6.9 to 10.8 km²
   (+57%, and Bogmire is already at 101% of the phone budget) and the town's spot was still just outside
   (`cut_reach_2300.png`). So, as the slip says, its rooftops stand in a pool inside the border, the nearest wide one to
   the lore's spot (760 m from it): seven of the lands session's ruined houses (baked models) slid into the water to the
   upper floor, five with roofs, the strange light in their windows, broken stilts and walkways. `regions.json` is
   unchanged.
2. **The dark heart:** the peat island (the cut's kept site) with the great altar in its middle; round it a moat of
   black water 6.5 m deep and a ring of drowned thickets (the wall kit's baked drowned thicket, 155 of them, 50 to 67 m
   out). At the surface nobody passes them (swimming, wading, Moonstep); their tangles hang only a little way down, so
   **with Reedbreath the witches sink and walk in under them**. Over the whole heart the Choir has strung **a web of
   threads**: in the air it turns them back (from inside it is a ceiling). It falls when the Choir is cut loose.
3. **The chapter:**
   - **Beasts** (87 on Laptop, 65 on Phone): bitterns, fen toads, eels, marsh lanterns, water voles and bogcaps,
     cursed and calmed the Mere's way (see, chase, lunge; calmed, thank-you, wild life); three cursed ones a short walk
     from the landing, a few calm ones by it. Their numbers are a step up from Mirrormere's (levels 9 to 13).
   - **Old Gulp, the fen toad**, on the island: he cannot be hurt; calm him. Freed, his lure glows gold.
   - **The Gnaw:** snarls waiting in the dead lamps by the poles; **pole-walkers** stilting across the black water;
     **the Lantern Choir** over the moat, which wakes when Old Gulp is freed and is fought like the False Moon (Chris's
     decision): blades for its lamp-strings, spells for its spokes, a great ritual for its heart. It hums (a ring of
     sound across the water: jump it), flings its lamps, and drifts round the island. Its lamps come free six at a time
     as it is worn down. Cut loose, it drops its lamps into the water still burning; the web falls; the great altar
     lights (rests and saves by itself), the curse lets go of the fen (69 beasts freed), the lamps all over the fen stand
     up straight and burn warm, and Noi comes if he is away.
   - **The dead lamp-poles** (46 across the fen): every cold flame leans toward the dark heart: they point the way.
   - **Lesser altars:** seven sites on dry peat, raised with T; rest, save and build a level there (Bogmire's own
     pieces: the rush-light, the toad skull, the bog myrtle).
   - **The Rite of the Rush-Lights** on the island: the props session's ring of seven poles (baked); lighting one flips
     it and its two neighbours; make every flame stand. It teaches **Featherfoot**.
   - **Things to find:** Bog Oak Knife (the peat cutters' huts, across the mire), Rush Hat trim (the bell buoy),
     Peat-Dyed Robe (the drowned town, under water), Eel-Skin Cord (the eel weirs), Lamp-Hook Charm (where the Choir
     falls), the Coven leaf "The lamps were left lit for whoever came back", a ferry ticket (the sunk ferry), and a
     memory crystal (boats leaving at dawn). Places: the dark heart, the drowned stilt town, the ferry chain, the eel
     weirs, the bell buoy, the peat cutters' huts, the black mire.
   - **The story** as short lines, the valley's way: the title card "Chapter III · Lamps of the Black Fen", the lamps,
     the thickets, the web, the dive, Old Gulp, the Choir waking and cut loose, the altar lit, the rite, the mire; the
     goal line from "Follow the lamps to the dark heart" to "Bogmire Fen is free · Noi waits on the peat island".
4. **Reedbreath travels, and so does Featherfoot** (`game/src/rites.js`, `game/src/fieldspells.js`): a rite a chapter
   teaches is kept in that chapter's save; every page gathers them into the witches' rites, and the field rites cast
   them anywhere. Tested: both cast in the home valley (she walks the valley lake's bed, picture 66) and in Bogmire;
   Mirrormere still casts its own copy, unchanged (picture 67), and lists no rite twice.
5. **The black mire** (by the peat cutters' huts): soft black mud that sucks at your feet; on it a witch sinks to the
   knees and walks at about a third of her speed. Featherfoot bears her: full speed, no sinking.
6. **The airship:** Mirrormere's map now offers Bogmire Fen ("Next in the story"); Bogmire's map offers Home Isle and
   Mirrormere ("Been here"), the Heartwood "Not yet" until its chapter page exists.

**Numbers** (test browser: software drawing, so frames a second mean nothing; triangles and load times compare)
| | Before | After |
| --- | --- | --- |
| Home valley page | 14,024 KB | 14,026 KB |
| Home valley load (Laptop, two loads) | 17.2 s, 15.0 s | 16.1 s, 16.5 s |
| Home valley drawn at the start / whole valley | 3.41 million / 1.04 billion | 3.39 million / 1.04 billion |
| Mirrormere page | 18,623 KB | 18,626 KB |
| Mirrormere load (Laptop) / its places, beasts, Gnaw, triangles | 19.2 s | 20.9 s / all the same (61 beasts, 9 Gnaw) |
| Errors (home, Mirrormere) | 0 | 0 |

The same home views before and after: picture 60; Mirrormere's start: picture 61.

Bogmire's page: 23,979 KB (Old Gulp alone is 3.1 MB, the ruined house 2.0 MB; only the Glowcap is carried from the M7
data and no deer body). Loads in 22.9 s on Phone, 22.3 s on Laptop, 19.4 s on 10M View; no errors.

| Benchmark stop (millions drawn) | Phone | Laptop | 10M View |
| --- | --- | --- | --- |
| Start, on the peat | 1.59 | 3.47 | 7.90 |
| The landing and the lamps | **1.67** | 3.92 | 8.24 |
| Wading the channels | 1.35 | 3.32 | 7.88 |
| Reed beds | 1.27 | 2.58 | 4.66 |
| Across the channels, looking back | 1.36 | 2.81 | 6.22 |
| A peat hummock, looking in | 1.39 | 2.04 | 3.40 |
| The wall, up close | 1.15 | 1.19 | 1.18 |
| In the air over the fen | 1.09 | 1.67 | 3.40 |
| The dark heart: altar, rush-lights, the Choir | 1.34 | 2.85 | 4.22 |
| At the drowned thickets | 1.49 | 2.82 | 4.69 |
| The drowned stilt town | 1.34 | 1.68 | 2.61 |
| Beasts on the banks | 1.62 | 2.70 | 4.17 |
| Loaded / whole place | 2.04 / 438 | 2.42 / 840 | 2.94 / 1,315 |

**Phone stays under 1.8 million at every stop** (highest 1.67, the landing). The first try had the landing at 1.89:
the thicket ring was drawn whole from across the fen and the great altar and the rush-lights from 600 m away; now far
thickets are thinned to every third and far altars are left out (Phone: the great altar past 420 m, lesser past 320 m).

**The whole trip, played in the test browser** (`game/src/chapter/tests/journey3.py`, no errors; the test hands out
XP to reach the level quickly, and starts from a Mirrormere already freed):
| Moment | Level | XP | Rites | Places reached | Altars lit |
| --- | --- | --- | --- | --- | --- |
| Mirrormere, before boarding | 1 | 1200 | Lantern, Windcall, Moonstep, Reedbreath | home, Mirrormere | home, Mirrormere |
| Bogmire, stepped off | 1 | 1200 | the same | + Bogmire | the same |
| Under the thickets, into the dark heart | 1 | 1230 | the same | | |
| The Lantern Choir cut loose | 1 | 1490 | the same | | + Bogmire (69 beasts freed) |
| Rite of the Rush-Lights answered | 1 | 1535 | + Featherfoot | | |
| Level built at a lesser altar | 2 | 1555 | the same | | |
| Back in Mirrormere | 2 | 1555 | all five | home, Mirrormere, Bogmire | home, Mirrormere, Bogmire |

Measured on the way: swimming straight at the thickets for 12 s she is held at 67.1 m from the island's middle (the
ring's outside edge is 67 m); flying at the web from 110 m out, 22 m up, she is turned back at 77.7 m; with Reedbreath
she walks in under the ring to 45 m from the middle, her feet 5.7 m under the water. In the mire she went 5 m in 5 s
(sunk 0.6 m) and 4.1 m in the next 5 s; with Featherfoot 11.2 m in 5 s, not sunk.

**Pictures** (`docs/slips/chapter3/`): 01–04 Mirrormere, Noi and the map with Bogmire next · 07–10 arriving by
airship, the title card · 12–15 a fen toad cursed, calming, its thank-you, wild again · 16–18 the dark heart from
outside, the thickets holding, the web turning them back · 19–22 Reedbreath: cast, under the thickets, under the black
water · 24–26 Old Gulp cursed, calming, his lure gold · 27–35 the Lantern Choir: waking, the fight, strings cut with
blades, spokes unwoven with spells, its heart, the great ritual, cut loose · 36–38 the great altar lighting and lit,
the web gone · 39–43 the rush-lights, the rite, solved, every flame standing · 44–47 the mire, Featherfoot cast, on the
mire, the peat cutters' huts · 48–55 a lesser altar asleep, raised, the pieces set, level 2 built, the altar standing ·
56–59, 62 leaving with Noi, the map from Bogmire, back in Mirrormere · 60–61 home and Mirrormere before and after ·
66–67 Reedbreath in the home valley and in Mirrormere · 68–69 the phone screen · 70 the benchmark ·
71–78 the places: the landing, a lamp-pole, the heart from the air, the stilt town, the ferry chain, the eel weirs,
the bell buoy, the mire · `cut_reach_2300.png` the longer cut tried.

**Files:** new `game/src/chapter/bogmire/` (`index.js`, `sites.js`, `kinds.js`, `heart.js`, `choir.js`,
`rushlights.js`, `landmarks.js`, `page.mjs`), new `game/src/chapter/placeedge.js`, `game/src/chapter/tests/journey3.py`;
changed `game/src/chapter/beasts.js`, `gnaw.js`, `finds.js`, `bench.js` (a place's own kinds, small Gnaw, ground they
keep out of, and water at several levels; Mirrormere's numbers unchanged), `game/src/chapter/README.md`,
`game/src/rites.js`, `game/src/fieldspells.js`, `game/build.mjs` (Bogmire in `CHAPTERS`, with `m7: ['glowcap']` and
`deer: false`), `game/src/airship/places.js` (Bogmire built), `game/src/main.js` (six lines, below);
`play/chapter-bogmire.html` new, `play/eleven-altars.html` and `play/chapter-mirrormere.html` rebuilt.
Nothing in `regions/`, `creatures2/`, `rules/`, `altars2/`, `edges/`, `props/`, `kits/` changed.

**Hooks for the hub**
1. **`main.js`, six lines** (they could not go through `ch`): `riteList` drops repeats (a travelling rite is both in
   the witches' rites and a chapter's list); `wlAt()` added and used in the two swimming lines of `stepWitch` (the fen's
   channels lie at several levels; one level elsewhere, so home and Mirrormere are unchanged); the home valley's swim
   floor and camera floor go through `field.swimFloor` / `field.camFloor` (Reedbreath at home); `field.onSay = toast`.
2. **Mirrormere's own Reedbreath** can go now (`chapter/mirrormere/index.js`): line 41 (`REED`), 125 (`dive`), 166–173
   (`spell`, `riteReady`, `castRite`: make it `spell: () => null`), 184–186 (`swimFloor: (w, def) => def - TRAVEL.sink`,
   `camFloor: def => (TRAVEL.sink > 0.4 ? -1e9 : def)`, `diving: () => TRAVEL.sink > 1`), 253–260 (the dive in
   `update`), 265 (`finds.update(..., TRAVEL.sink > 1.2)`), 219 (`SPELLS.reedbreath.text`), and set `TRAVEL.veil = false`
   at its start to keep its camera veil (`import { TRAVEL } from '../../fieldspells.js'`). Keep the line that writes
   `reedbreath` into its save on solving: that is what makes it travel.
3. `rules`: Bogmire's gear (`bogOakKnife`, `rushHat`, `peatDyedRobe`, `eelSkinCord`, `lampHookCharm`) is not in
   `gear.json`; found pieces wait in the chapter's save and go into the bag once the rules know them (as Mirrormere's).
   `foes.json` has no rows for Bogmire's beasts or Gnaw; XP uses the general deeds (four cut entities for the Choir).
4. `altars2`: a great or lesser altar is drawn at full detail from anywhere (the great altar is 66,000 triangles);
   Bogmire hides them by distance from the chapter. The valley and Mirrormere may want the same.
5. **Merging beside `chapter4`:** we both add to `build.mjs` `CHAPTERS`, `airship/places.js` and the shared chapter
   parts; mine only add options (`kinds`, `small`, `keepOut`, `wlAt`), Mirrormere's paths are unchanged.
6. Not built yet: Toll (pulls every snarl out of its lamp at once), Io calling Old Gulp as a spirit (as with Stillwater).

**For Chris to decide**
1. The order the goal line leads: follow the lamps → dive under the drowned thickets (Reedbreath) → calm Old Gulp → cut
   the Lantern Choir loose → the Rite of the Rush-Lights → "Bogmire Fen is free". The finds and lesser altars any time.
2. The Lantern Choir wakes when Old Gulp is freed (his lure glows gold, and every stolen lamp turns to look).
3. The web over the dark heart: you cannot fly in until the Choir is cut loose; the only way in is under the thickets.
4. The stilt town's rooftops in a pool inside the fen (the lore's spot is past the wall even with a much bigger cut).
5. Opening the page straight: the witches carry Reedbreath (without it nobody gets into the dark heart). Coming by
   airship without it, the goal line says to learn it at Mirrormere.
6. Noi lands on a peat island near the start (the lore's "peat island"), not in the dark heart.
7. The black mire: knee-deep and about a third of walking speed without Featherfoot.
8. The dead lamp-poles, the ferry chain, the eel weirs, the bell buoy and the huts are simple first-pass shapes; they go
   on the list for a model pass by the `CLAUDE.md` rules (the stilt town's houses and the rush-lights are baked already).

---

Branch `slip/chapter3`. Opus 5.5 at extra-high effort if usage allows, otherwise high.

## The job
Make **Chapter III, Lamps of the Black Fen**, fully playable at Bogmire Fen, the way `chapter2` made Mirrormere:
`play/chapter-bogmire.html`, reached by airship from Mirrormere. Read `game/src/chapter/README.md` ("Making the next
chapter") and the chapter2 report first: the chapter page, the shared parts and the tests are all there.

1. **The land** is the `lands` session's cut (`play/region-bogmire.html`, `game/src/regions/places/bogmire.js`; its
   report at the top of `docs/slips/lands.md`). The lore's drowned stilt town lies just outside that cut, near
   (1752, 2512): bring it inside if a re-cut with a longer reach stays on the triangle budget (you own Bogmire's entry
   in `tools/regionkit/regions.json` this round), otherwise set the town's rooftops in the fen's water inside the border.
2. **Its chapter** (`docs/lore/2-chapters.md` III, `3-places.md` 3, `4-things-to-find.md`, `5-encounters.md`; the lore
   wins): its beasts (fen toads, eels, marsh lanterns, bitterns, water voles, Bogcaps: built in `game/src/creatures2/`),
   cursed and calmed; Old Gulp, the fen toad; the Gnaw (snarls with dead lamps and lamp-hooks, the pole-walkers, and the
   Lantern Choir); lesser altar sites and the great altar on the peat island in the dark heart; the Rite of the
   Rush-Lights with the `props` session's ring of seven rush-light poles (`game/src/props/rush_ring.js`, its hooks in
   `docs/slips/props.md`), teaching **Featherfoot**; its things to find and landmarks; the title card and story lines.
3. **Reedbreath must travel:** the way to the dark heart goes under the drowned thickets, so Mirrormere's Reedbreath
   (today in `chapter/mirrormere/index.js`, Mirrormere only: chapter2's hook 3) moves into the shared rites so it works
   in every place once learned. Leave Mirrormere's own copy in place and say in your report which lines the hub removes.
4. **The airship:** Mirrormere's map offers Bogmire once its page exists; leaving Bogmire goes back or on.
5. **Phone budget:** every benchmark stop on Phone under 1.8 million triangles drawn (Chris's Pixel 7a).
Where Chris has not answered a question yet (`docs/decisions.md` is his word), follow what Mirrormere does.

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/design.md`, `game/src/chapter/README.md`, the reports at the
top of `docs/slips/chapter2.md`, `lands.md`, `creatures.md`, `props.md`, `gear.md`.

## You own
- New `game/src/chapter/bogmire/`, `play/chapter-bogmire.html`, Bogmire's entries in `game/build.mjs` (`CHAPTERS`) and
  `game/src/airship/places.js`, Bogmire's entry in `tools/regionkit/regions.json` and its data files.
- `game/src/rites.js` and `game/src/fieldspells.js` (for Reedbreath and Featherfoot travelling).
- The shared chapter parts (`game/src/chapter/*.js`): add what Bogmire needs without changing what Mirrormere does
  (the `chapter4` session works beside you there). `main.js`: only if a thing cannot go through `ch`; keep it to a few
  lines and list them. Everything else is read only; changes there are hooks for the hub.

## Done means
- The chapter2 pictures again, for Bogmire: arriving, a beast cursed and calmed, Old Gulp, the Lantern Choir fought and
  cut loose, the great altar lit, the rite solved, Featherfoot and Reedbreath in use, a level built, leaving.
- Mirrormere and the home valley still the same (load, no errors, the same pictures).
- Load time and benchmark on all three settings; Phone under 1.8 million at every stop.
- Report for the hub at the top of this slip; hooks; anything for Chris.
