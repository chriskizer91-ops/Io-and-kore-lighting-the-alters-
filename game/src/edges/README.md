# Region edges (`game/src/edges/`)

Where a region ends, on foot and in the air (`docs/slips/edges.md`). Everything works from one number, **d**: the
distance to the region's border, 0 in the middle and 1 at the wall (the home valley's rim crest is `edgeD()` in
`world.js`; a regionkit border is any outline, `region.js` `borderDist`). No piece of it assumes a fixed shape.

## The files
| File | What it does |
| --- | --- |
| `index.js` | `Edges`: puts it all in the game (wind, far land, prompt), and the two calls the game makes each frame |
| `region.js` | A region's d, its outward direction, and where d reaches a level on every side |
| `wind.js` | The push (`pushAt`), and what makes the wind seen: streaming particles round the camera and a band of streaming mist over the edge |
| `styles.js` | How the wind looks in each place: leaves, needles, mist, chaff, spray, snow, dust, sand |
| `farland.js` | The far land: the real Aethermoor past the edge, at low detail, fading into the haze |
| `farland_data.js` | Its data, cut from `map/aethermoor-map.html` by `make_farland.py` (153 KB) |
| `prompt.js` | "Call the airship?" — one small line with two buttons; reports the choice |
| `wallkit.js` | The wall kit on foot: ground shapes, pieces, pushes, and how they are placed along a band of d |
| `places.js` | The eleven places: each one's wind style and the wall it is made of |
| `viewer.js`, `kit-viewer.html` | The kit's viewer page (`#pieces`, `#piece-trunk`, `#wall-heartwood`, …; baked pieces also `#piece-rockface-close`, `-clay`, `-maps`; options `?game` for the game's exposure, `?rocks` on a wall to look at a rock face) |
| `bake/` | The bake kit: very detailed source models baked onto the pieces (`bake/README.md`); `bake/rockface.baked.js` is the rock face |
| `build-test.mjs` | Builds `play/edges-test.html` (the game with the hook lines put in while bundling) and the viewer |
| `tests/` | The Playwright tests and picture scripts used for the report |

Build: `cd game && node src/edges/build-test.mjs`. The far land's data again (another region, or a newer map):
`python3 game/src/edges/make_farland.py map/aethermoor-map.html <atlas x> <atlas y> <name> game/src/edges/farland_data.js`.

## Hooks for the hub (main.js; world.js needs nothing)
The same five lines `build-test.mjs` puts in (`HOOKS`):
1. `import { Edges } from './edges/index.js';` (with the other imports)
2. `let edges = null;` (beside `let landmarks = null;`)
3. After `landmarks = new Landmarks(...); ... world.stats.world += landmarks.tris;`:
   `edges = new Edges({ scene, world, U, quality: preset }); await edges.build(prog); world.stats.world += edges.tris;`
   and what to do with the choice: `edges.onAirship = yes => { … }` (the airship slip hooks in here; the test page
   shows a toast). The choice is also sent as a `edges:airship` window event with `{ yes }`.
4. In `stepWitch`, the line `{ const ed = edgeD(...); if (ed > 0.985) {...} } // the rim's crest is the edge of the world`
   becomes `if (edges) edges.step(w, dt, w === player ? want : null); else { …the old line… }`
5. In the loop, after `world.sky.position.copy(camera.position);`: `if (edges) edges.update(dt, player, camera.position);`

What `Edges` changes at start, so world.js stays as it is: past the crest (d > 1.03) the valley's built height map,
its height picture and its ground sheet are lowered under the far land (so the rim's outside falls to the sea as on
the map, and the lake's water sheet stays away), and the grass there is cleared. While it runs, it thins the haze
(`U.uFogDensity`, `scene.fog`) when the camera is up on the rim or high in the air, so you can see out to sea. If the
hub would rather have either of these inside world.js, `Edges.adaptValley()` and the first lines of
`Edges.update()` are the whole of it.

## How the wind works
- **The push** grows with d: nothing until d = 0.9 (the rim's upper slope), then `32 × x^1.6` metres a second, where
  x runs 0 → 1 from d = 0.9 to the hard limit at d = 1.6, with slow gusts of ±16% (so you gain a few metres, then lose
  them). It moves her straight back toward the middle while she is in the air.
- **The hard limit** at d = 1.6 (580 m past the crest) can't be passed. Flying (15 m/s) stops well short of it, and
  dashing too; only odd circumstances get there.
- **Held up:** out past the wall the wind holds her at least 3 m above the crest's height on that side (or the land
  under her, if higher), so she never lands outside and is never trapped low against the rim's outer side.
- **On foot** she stops just short of the wall (`foot`, 0.985 at home), as before. Places with weather or water walls
  (sandstorm, whiteout, currents) push her back on foot too (`wallkit.js` FORCES).
- **Seen:** streaming leaves, petals and mist (or needles, chaff, spray, snow, dust, sand) race toward the middle round
  the camera wherever d is over 0.9, thicker and faster the harder it blows; a band of streaming mist rises over the
  wall, seen from the valley floor and from afar (it fades out once you are up on the rim, where the particles take over).
- **The call:** pushing outward against the wind (d over 1.12, steering mostly outward) for a second brings up "Call
  the airship?". It goes away if she comes back in or lands; after "Not now" it waits 25 s before asking again.

## The far land
A ring-shaped sheet from just past the crest out to 22 km: 256 × 64 squares on a laptop (33 thousand triangles;
phone 15 thousand, 10M View 51 thousand), fine at the wall (12 m rings) and coarse far off (about 2 km). Heights and
ground kinds come from the map (40 m pixels for 12 km round the region, 160 m beyond), coloured with the map's own
ground colours under the game's night, with sea, lakes and rivers as moonlit water. Close to the valley it wears the
valley's own rock, so the seam does not show. It uses the valley's fog close by and a much thinner haze far off.
The camera only sees 4 km, so beyond 3 km each point is slid toward the camera along its own line of sight: it looks
the same from where you are, and nothing about the camera has to change.

## The wall kit, and how each place uses it
Every piece is now a proper bake (`bake/`, its README): a very detailed source model of 2.8 to 7 million triangles,
baked onto a near and a far game model, its maps painted from Chris's texture photos. The first-pass builders are kept
as `firstPass` on each piece. Numbers (source / near / far triangles): rock face 7.0M / 3,914 / 592 · ruin wall
2.85M / 3,058 / 562 · sea stack 3.80M / 4,020 / 630 · ice blocks 2.91M / 2,502 / 422 · briar 3.71M / 5,094 / 812 ·
drowned thicket 3.49M / 4,574 / 888 · drowned stumps 3.37M / 1,584 / 294 · ancient trunk 3.08M / 5,726 / 946 ·
deadfall 2.83M / 2,602 / 406. Pictures: `shots/models/`.

| Kit part | Kind | What it is |
| --- | --- | --- |
| rim | shape | the home valley's ten-sided rim (already in world.js) |
| ridge | shape | steep wooded ridges rising along the band |
| cliff | shape | a sheer step up, ragged along its foot |
| canyon | shape | stepped canyon walls (terraces) |
| crevasse | shape | deep cracks cut across the band |
| deepwater, river, shore | shape | the ground drops below the water: too deep to wade |
| downs | shape | high rolling ground beyond a river |
| thicket (briar / drowned) | piece | a tangle of canes 6 to 10 m across: briar with thorns and dark berries, or grey drowned wood with hanging moss |
| trunk | piece | an ancient trunk 46 m tall and 7 m across, flared into buttress roots, its crown high above |
| ruinwall | piece | 10 m of old town wall, broken along the top, with ivy |
| rockface (grey / red) | piece | three craggy slabs leaning together, banded in layers |
| deadfall | piece | a fallen trunk with its root plate up on end |
| stumps | piece | drowned stumps standing out of black water |
| iceblock | piece | leaning seracs of blue ice |
| seastack | piece | a column of sea rock in the surf |
| pinewall | piece | the valley's own pine (geo.js), planted far too thick to pass |
| current | force | in water: pushes you back (or along a river, back to your bank) |
| sandstorm, whiteout | force | on foot: the storm walks you back out, harder the deeper you go |

| # | Place | Its wall on foot (by d) | Wind |
| --- | --- | --- | --- |
| 1 | Home Isle | the rim (built); the sea cliffs show in the far land | leaves, lilac petals, mist |
| 2 | Mirrormere | ridge 0.84–1.0 (120 m), pinewall 0.86–1.0 every 3.2 m, rockface near the top, deadfall | needles, cold mist |
| 3 | Bogmire Fen | deepwater from 0.9, drowned thickets (1.8×) and stumps 0.88–1.0, current 3 m/s | mist, drifting seeds |
| 4 | The Heartwood | trunks every 9 m 0.9–1.0, briar (1.3×) every 4.5 m, ruin walls 0.93–0.99 | mist, drifting seeds |
| 5 | Northwood | low ridge, pinewall every 2.6 m 0.86–1.0, deadfall every 6 m | needles, cold mist |
| 6 | Harvest Downs | river 0.9–0.97 with a 4 m/s current, downs 0.95–1.0 (90 m) | straw and chaff |
| 7 | The Stormwall | cliff 0.93–1.0 (260 m) with rock faces; sea stacks and surf (5 m/s) on the sea side | sea spray |
| 8 | Frostcrown Peaks | crevasses 0.9–1.0, ice blocks, whiteout pushing 6 m/s | driving snow |
| 9 | Red Mesas | canyon walls 0.92–1.0 (180 m), red rock faces | red dust |
| 10 | Glass Desert | a wall of sandstorm 0.9–1.0, pushing 7 m/s | sand and glass grit |
| 11 | The Heartisle | the shore, then currents too strong to swim (6 m/s) | sea spray |

The viewer shows each place's wall on a sample region about 320 m across with a wobbling border
(`kit-viewer.html#wall-<id>`), built by `wallkit.js` `shapeGround` + `buildWall` exactly as a region would use them.
For a regionkit region: `makeRegion({ id, border, ...PLACES[id] })`, `shapeGround(region, landHeight, WL)` for the
ground, `buildWall(region, ground, world.propMaterial(), { waterLine: WL })` for the pieces, and the same `Edges`
for the wind, the far land (`make_farland.py` at that region's spot) and the call.
