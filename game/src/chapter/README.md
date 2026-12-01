# The chapter page (`game/src/chapter/`)

One game, many places. `game/src/main.js` is the whole game; a **chapter page** is that same game built with one
place's own module in it, so each page carries only its own place's data (the home valley's page does not grow).

```
cd game && node build.mjs            # the home valley (dist/index.html) and every chapter (dist/chapter-<place>.html)
node build.mjs mirrormere --play     # one chapter, also copied to play/chapter-mirrormere.html
```

## How it works
- `current.js` exports `CHAPTER = null`: the home valley's page. `build.mjs` swaps it, for a chapter's page, for
  `chapter/<place>/index.js`, and leaves out what that page never uses (the valley's M7 creatures and far land, other
  places' creature data). `main.js` keeps its valley code exactly as it was; where a place differs it asks `ch`.
- A chapter module exports `CHAPTER = { id, n, numeral, title, name, makeWorld(scene, Q), start(G) }`. `start` builds
  the place and returns `ch`, which hands `main.js` the same things the valley has, in the same shapes:
  `beasts` (like `Creatures`), `gnaw` (like `Wraiths`), `altars` and `marks` (rite places and places to find, for
  Lantern Sight and the map), `edges` (like `Edges`), `sites` (the lesser altars and the great one, for
  `createRestPoints`), `spawn`, `landing` (Noi's spot), `map(get)`, `stops()` and `bench()`, `objective(player)` (the
  HUD's line and compass), `grimoire()`, and the chapter's own rite (`nearRite`, `openRite`, `learned`, `spell`,
  `castRite`) and water (`swimFloor`, `camFloor`). Quiet stand-ins replace the valley's Spires and Hollow Star.
- The saves: the chapter keeps its own (`eleven-altars.chapters`: its rite, its finds, what has been said, the stones'
  faces). The rules, the rest altars (`eleven-altars.rests`, ids per place), the valley's rites and the witches' own
  altars (now with `place` on their sites) are the same saves as at home, and travel by airship with the rest.

## The shared parts
| File | What it is |
| --- | --- |
| `beasts.js` | A place's beasts from `creatures2`, with the valley's ways (see, chase, lunge; calmed, thank-you, wild life). Models are made the first time a beast comes near. `pull()` / `pullAt` and `onWater` for a land that drags. |
| `gnaw.js` | Small Gnaw (snarls, mirrorlings) hunting the witches, and the slot for a place's great Gnaw. |
| `edges.js` | The edges slip's wind in the air, far land and airship call, fitted to a regionkit region; on foot the regionkit's own wind off the rim. |
| `map.js` | The regionkit's map with the chapter's marks (altars, the great altar, the rite, Noi, places found). |
| `bench.js` | The valley's benchmark over a place's own stops ("Run all three settings" works here too). |
| `story.js` | The title card, the story's lines (one after another), the chapter's save. |
| `rite.js` | The rite panel, in the valley's look. |
| `finds.js` | Things to find: gear, Coven leaves, books, memory crystals. |
| `land.js` | Clearing trees and rocks from where the chapter puts things. |
| `placeedge.js` | For a region with a place file (Bogmire, the Heartwood): the region builder's own edge (its wall kit on foot, the wind, the far land, the call) with the chapter's under-water fog and the wall's near/far switching. |
| `tests/` | Playwright scripts: `journey.py` (the whole chapter, home and back), `tour.py`, `load.py`, `home_same.py` (the home valley before and after), `viewer_shots.py`. |

## Water at several levels, and the travelling rites (Chapter III)
- A fen's channels lie at several levels (`world.wlAt(x, z)`). `beasts.js`, `gnaw.js`, `finds.js` and `bench.js` use the
  water's own level there (one level, as in Mirrormere, gives the same numbers as before). A place may bring its own beast
  kinds (`new Beasts({ kinds })`), its own small Gnaw (`new Gnaw({ small })`) and ground they may not enter (`keepOut`).
- **Reedbreath and Featherfoot travel** (`game/src/rites.js` `TRAVELLING`, `game/src/fieldspells.js`): a chapter's rite
  writes what it taught into its own save (`learned`); on every page `loadProgress()` gathers them into the witches' rites,
  and the field rites cast them anywhere (`TRAVEL`: the breath, how far under the water they are, Featherfoot's time). A
  chapter whose `spell()` returns nothing for them lets the field rites cast them (Bogmire); Mirrormere still casts its
  own copy of Reedbreath (chapter3's report lists the lines the hub may remove). A place's soft ground reads
  `TRAVEL.feather` (Bogmire's mire; later snow crust and soft sand).

## Making the next chapter (Bogmire Fen, the Heartwood, ...)
1. The land: the regionkit's page for it (`lands` slip) and its far land (`edges/make_farland.py <atlas x> <y>` into
   `chapter/<place>/farland_data.js`). A region with a place file (Bogmire) brings its own far land and wall: make the
   world with the place (`new RegionWorld(scene, Q, DATA, PLACE)`) and the edge with `PlaceEdges` (`bogmire/index.js`).
2. `chapter/<place>/index.js`: copy Mirrormere's and change what the place does (its beasts' keys, its great Gnaw, its
   rite and finds, its lines). `sites.js` finds its places from the land.
3. `build.mjs`: add the place to `CHAPTERS` (which creature folders it carries; `m7: ['glowcap']` carries only the M7
   creatures it uses, `deer: false` leaves the deer body out). `airship/places.js`: its `page` (`chapter-<place>.html`)
   and `built: true`.
4. `node build.mjs <place> --play`, then `tests/journey.py`-style pictures (`tests/journey3.py` for Bogmire) and the
   benchmark (`#bench-phone`).

## What the Heartwood added to the shared parts (chapter4)
- **Water at several levels.** A chapter may hand `main.js` `ch.wlAt(x, z)` (the Heartwood's four green lakes stand at
  four heights): swimming, the ground a witch stands on, the camera and the rest altars' "under water" check use it.
  `Beasts`, `Gnaw` and `Finds` take `wlAt` too, and the benchmark parks each stop at its own lake's surface. Without
  it, everything is one level (`WL`), as before.
- **A place's own tables.** `new Beasts({ kinds })` and `new Gnaw({ kinds })` take a place's own beasts and small Gnaw
  (same shape as `KINDS` and `SMALL`), so each place keeps its numbers in its own folder (`heartwood/kinds.js`).
  Small Gnaw may have `spellK` / `bladeK` (how much a small spell or a blade bites) and `armour` (a Rotwarden: it hides
  behind its bark when hurt, and sends grasping roots up under a witch at range).
- **Fences.** `fence(c, x, z)` on `Beasts` and `fence(g, x, z)` on `Gnaw` keep them on their side of a wall the place
  draws (the ring of the oldest trees round the Heartwood's belfry).
- `G.field()` (main.js) hands a chapter the valley's field rites, so it can see one being cast (Vinecall at the high
  root arch).
