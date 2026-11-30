# Chapter IV, The Tolling: the Heartwood (`game/src/chapter/heartwood/`)

The Heartwood's chapter page: `cd game && node build.mjs heartwood --play` writes `play/chapter-heartwood.html`.
How a chapter page works: `../README.md`. The work order and the report: `docs/slips/chapter4.md`.

| File | What it is |
| --- | --- |
| `index.js` | The chapter: what main.js asks of it (`ch`), the story's lines, the objective line, the strokes of the bell and the beasts they turn, Vinecall at the arch, the things to find, the benchmark's stops. |
| `sites.js` | Where everything stands, found from the land (the regionkit's four ruin sites, the lakes, the slopes). |
| `kinds.js` | The Heartwood's beasts and small Gnaw for the shared `Beasts` and `Gnaw` (their numbers). |
| `knell.js` | The Knell, the great Gnaw: its tolls (rings of corruption), its three-part fight, cut loose. |
| `ring.js` | The ring of the oldest trees round the belfry's clearing, the high root arch and its vines, the barrier that holds a witch on her side of it, and what it hides from the camera. |
| `landmarks.js` | The oldest oak and its roots through the dais, the fallen belfry's stump, the town gate, the hollow giant (an updraft inside), the root bridge, the Rootway trees, the chapel's straylight. |
| `rings.js` | The Rite of the Rings at the props session's cut trunk (`props/trunk_rings.js`): the panel's puzzle. |
| `rootway.js` | Rootway: step into an old tree's roots, come up out of another (the chooser and the trip). |
| `edge.js` | The region's edge (`regions/edge.js`) with the calls main.js makes, and its wall's culling (lighter on a phone, hidden behind the ring). |
| `mats.js` | The look of the chapter's own places: Chris's photos projected on them, lit like the valley's props; a tube maker. |
| `tex.js` | Three of Chris's texture photos at 256 px (`tools/tex.py` makes it from `game/src/edges/bake/tex/`). |
| `page.mjs` | The page's own words (title, start plate, map panel). |
| `tests/` | `journey.py` (the whole chapter, from Mirrormere and home again), `mech.py` (the ring, a Rotwarden, the hollow giant, the root bridge, the four lakes), `tour.py` (pictures of the places), `load.py`. |

The shared benchmark (`../tests/bench.py`) runs here too: `python3 ../tests/bench.py <play/chapter-heartwood.html> <out>`.
