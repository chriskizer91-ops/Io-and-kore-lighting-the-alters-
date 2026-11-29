# airship: Grey Hat, the airship, and travelling between regions

Branch: `slip/airship` (from `main`)      Written: November 27, 2026 by the hub

**Status: done (November 29, 2026). The report for the hub is just below.**

## Report for the hub (November 29, 2026, `slip/airship`; Noi's grey coat added the same day)

**Done.** Noi flies in and lands, greets the witches, they walk up the plank, the ship lifts away, the map opens with
the places they may choose, a little ship crosses the map, and the next page opens with the witches flying in, stepping
off, and every save intact. It works both ways (Mirrormere and back home) and even with nothing shared between the two
pages but the link. No errors in any test.

**Try it:** `play/airship-test.html?auto=laptop&noi=1` (the home valley; Noi arrives after 2.5 s; walk to him, press C
or tap "Talk to Noi"). `play/airship-standin.html` (the stand-in Mirrormere page; Noi is waiting by the jetty).
`play/airship-viewer.html` (Noi, the airship and the landing post on their own; `?night=1` for the night light).

Pictures (`tools/tests/airship/shots/`): `00-sheet-the-journey.jpg` is the whole trip on one page. In order: 01 the
ship coming in over the rim, 02 landed with the plank down, 03-04 Noi greeting the witches, 05-07 boarding and lifting
away, 08-10 the map with its choices and the flight, 11-13 flying in, stepping off and the progress at Mirrormere,
14-16 on a phone, 17-18 arriving back home, 19 the models in the viewer at night, 20-21 Noi in his grey coat in the
valley, 22 the coat front, back, walking, waving, and his face in shadow close up (day and night light).

### The numbers
| | In the valley before leaving | At Mirrormere (stand-in) after | Back home after |
| --- | --- | --- | --- |
| Level, XP | 2, 185 | 2, 185 | 3, 260 (seeded on the stand-in for that test) |
| Learned rites | Lantern Sight, Windcall, Moonstep | the same 3 | 4 (+ Threadbridge) |
| Kindled altars | 3 | 3 | 4 |
| Places reached | 1 | 2 (Home Isle, Mirrormere) | 2, home visited again |
| How the saves came | | the link alone (a fresh browser) | the link alone (a fresh browser) |

XP and level are read from the rules' save, `eleven-altars.rules` (the `rules` slip's plain object; it chose no storage
name, so this is a proposal). The test seeds it, since the rules aren't in the game yet. Rites and kindled altars are
the game's own save, from the real valley.

**What the airship adds to a page: 2.44 MB** (the ship 0.91 MB, Noi 0.81 MB, his coat 0.68 MB, all the code 0.04 MB).
Triangles: ship 29,718, Noi in his coat 21,295, landing post 3,844 (54,857 together, only near the landing spot). The ticket is tiny: 555 bytes of
saves, 417 characters in the link.

### What was built (all in `game/src/airship/`, see its `README.md`)
- **The ship: Coven's Skiff.** The lore asks for a small, old, much-mended ship that needs only her captain and has room
  for two. The Skiff is the smallest of Coven's six (8 m, crew of four at most), the captain's first ship, and the best
  climber: right for a man who has been flying lower every year and hates it. Added: odd new planks, tar patches and
  nail rows painted into her hull; four lanterns, the bow lamp always lit (he will not fly dark); the sunstone glows
  dim now and brighter with every great altar lit (`litAltar()`); a gentle sway and bob; her flag stirs; a gangplank.
- **Noi, Coven's Grey Hat**, baked out of Coven's own person kit into this game's three.js (`tools/bake_noi.py`), with
  his moves: stand, fidget, greet with a bow, beckon, nod, wave, laugh, point, talk, walk. **His face is always in the
  brim's shadow:** from the jaw up his face takes no light at all (flat dark from every side, even close up in bright
  light), the brim is half again as wide as Coven's, and his glasses are left off so nothing glints where his eyes are.
- **His grey coat** (Chris, November 29: "a grey coat over his current outfit"): a long captain's coat, open down the
  front over his shirt and corset, to mid-calf, full sleeves with turned-back cuffs, a high collar that turns down, five
  brass buttons, and three mended patches. It is measured off his own clothes so it sits just over them, and it is
  skinned to his bones, so it moves with him (walking, waving, bowing: pictures 22). Made the models' way: a detailed
  coat of 2,088,368 triangles (seams, stitching, hems, creases, patches) baked onto the game coat of 11,628 triangles,
  painted from Chris's "Tent canvas" (Coven's texture pack) turned grey (`tools/make_coat.py`). His puffed shirt
  sleeves, their lace, and the pouch and scroll at his belt are left off under it, so nothing pokes through.
- **The landing spot:** a weathered mooring post with iron bands, a ten-pointed star on its cap, rope, and a lamp that
  stays lit. The home valley's is beside the Moon Circle, on the flattest clear ground near it (found by a search:
  `tools/tests/airship/find_spot.py`).
- **Arriving and leaving:** he comes in high from beyond the rim and lets her down over the last stretch, lowers the
  plank and walks down. Walk up to him: "Talk to Noi" (C on a keyboard). His words come from the lore, never more than
  two lines; "Climb aboard" or "Not yet". Boarding plays as a short scene with film bars: the witches walk up the
  plank, he follows to the wheel, the plank comes up, she lifts away and the screen fades.
- **The map's "go here" choice** (`tools/mapedit/map_ui.js`, the map rebuilt with `patch_island.py`): opened from the
  game, a "Where to?" card lists the eleven places in story order. Places reached and the next one in the story can
  be chosen; the rest say "Not yet". Choosing one flies the view there; "Fly" sends a little lit ship along the route,
  then opens that place's page. "Stay here" goes back.
- **One page per place, and the hand-over:** see the next part.

### How the progress moves from page to page (`travel.js`)
When they board, everything the game keeps in the browser under `eleven-altars.` and `altar-workshop.` (the rules'
XP, rites, kindled altars, the witches' own altars, settings, and the airship's own travel record) is packed into one
ticket. The ticket goes two ways at once: into the browser's storage, and squeezed into the link after the `#`. The
next page reads the link first, then the storage, checks it is whole and not used before, writes the saves back, and
takes it out of the link (a reload doesn't apply it twice). The link copy is what makes it work when pages don't share
storage (two artifacts, two hosts, a fresh browser: all tested). Any save added later travels too, if its name starts
with `eleven-altars.`.

### Hooks for the hub (main.js; the test page does exactly this from outside, `game/src/airship/test-valley.js`)
1. `import { Airship } from './airship/index.js';`
2. First line of `start()`, before anything reads a save: `const got = await Airship.takeTicket();`
3. After the witches are made: `airship = new Airship({ scene, camera, place: 'home', witches: W, lead: () => player,
   ground: (x, z) => world.h(x, z), animate: animateWitch, paused: () => S.paused, toast, draw: () => composer.render(),
   hold: on => { S.building = on; /* hide #hud and #touch */ }, beforeDraw: cam => { /* the loop's camera tail: sky,
   uCam, uPlayer, uAlly, updateTiles, updateKinds */ } });`
4. Top of `loop()`, after `clock.update()`: `if (airship && airship.update(rawDt)) return;` (true while a scene plays).
5. Arriving by airship: `if (got && new URLSearchParams(location.search).get('arrive') === 'home') airship.fromTicket(got);`
6. The story: Noi's first landing is "the night the valley is lit": call `airship.arrive()` then (`win()` is the
   obvious place). The `edges` slip's "Call the airship?": `airship.call(x, z)`. A great altar lit: `airship.litAltar()`.
7. Region pages: do 2 to 5 with their own `place` and `ground`, and set their landing spot in `places.js` (`spot`). The
   page names are there too (`region-mirrormere.html` and so on, as the regionkit names them).
8. The map: its old region list (the first proposal: Saltcliff, no Heartwood or Stormwall) still draws the outlines and
   the place chip; the travel card uses the approved eleven. When the hub redraws the outlines, use `places.js`' list.
9. Only places reached and the next one can be chosen. To make the next one wait for the great altar, pass
   `travelRules: { needLit: true }` to the Airship (off for now, as there are no great altars yet).

### What's left, and what Chris might decide
- **Noi's look: decided** (Chris, November 29): a grey coat over his outfit, the wide brim, his face hidden in its
  shadow. Done, above. For the hub's `docs/decisions.md`.
- **The landing post** is made in code at modest detail (3,844 triangles), not baked from a million-triangle model:
  it is small and only seen up close at the landing. It can go through the bake pass with the other new props.
- The stand-in Mirrormere page is only a stand-in (a lake, pines, a jetty): when the regionkit's Mirrormere page
  takes the airship (hook 7), the stand-in can go.
- The ship doesn't yet fly over the map at its true scale between regions; the flight is the map's little ship plus
  the fly-in at the far end, about 10 seconds together. Longer or shorter is easy.


## The job
The witches travel between the eleven places (ten regions and the Heartisle) by airship, with Grey Hat (Coven's
model) as captain. Grey Hat is the one friendly face in the game: there are no townsfolk. Read
`docs/design.md` (World), `docs/regions.md`, `docs/decisions.md`.

Coven's pieces to start from (read only, from `chriskizer91-ops/coven-of-the-moon-faire`; copy into this repo, never
write there): Grey Hat `game/people/folk/greyhat_npc.js`; the ships `game/flight/src/ships/` (skiff, cutter, brig,
frigate, galleon, man-o'-war) with `game/flight/src/ship/`; the moored ship `game/flight/moored/moored-ship.js`.
Pick the ship that suits a captain who ferries two witches; say why.

1. **Arriving and leaving.** The airship comes down to a region's landing spot (each region gets one, near its edge),
   Grey Hat greets them, they board, and it lifts away. When it is called from the wind at the edge (the `edges` slip
   shows the prompt), it comes to the nearest landing spot.
2. **The journey.** Choosing where to go uses this game's map (`map/aethermoor-map.html`, its Regions list): only
   regions already reached or next in the story can be chosen. A short flight scene, then arrival.
3. **One page per region.** Each region will be its own page (to keep phones fast). Plan how the game hands over the
   saved progress when it moves from one page to the next, and build it for the home valley and one stand-in page.

## Lore first
If `slip/lore` has been pushed (or merged), read `docs/lore/` and `docs/assets.md` on it before you start: it names
the creatures, entities, altar pieces, gear and ruins, and says which models to reuse. Where it disagrees with this
slip, the lore wins, unless `docs/decisions.md` says otherwise.

## You own
- `game/src/airship/` (new), `play/airship-test.html` (new), and a small addition to the map's controls in
  `tools/mapedit/map_ui.js` (the "go here" choice), redone with `tools/mapedit/patch_island.py`.

## Done means
- Screenshots: the airship landing in the home valley, Grey Hat greeting the witches, the map with travel choices,
  the flight, arriving at the stand-in page with progress intact (numbers: XP and learned rites before and after).
- Size in MB the airship and Grey Hat add to a page.
- Hooks for the hub.
