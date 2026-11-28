# The eleven places (approved by Chris, November 27, 2026)

Ten regions, each with one great altar, and an eleventh place for the greatest altar of all. Order is the story's
and the airship's. Names are working names.

**Shapes fit the land.** A region is not a fixed shape: its border follows the land (a coast, a ridge, a river, a
crater rim). **Every region gets the same triangle budget** (`docs/design.md`, Budget), so a dense region (ruins,
thick forest, many creatures) is smaller and a sparse one (desert, snow, open water) is larger. Only the home valley
keeps its ten-sided rim; the ten-pointed star lives on the altars.

**Nature and ruins only.** No living towns and no townsfolk. Towns are ruins with strange light (Coven's town models
may come back as these ruins). Grey Hat is the one friendly face.

Spots are atlas pixels on `map/aethermoor-map.html` (1 pixel = 10 m). The land mix was measured from the map's own
ground data around each spot. "Size" is a first guess for the budget; the `regionkit` session sets the real border.

| # | Place | Spot | What the map has there | First guess at size | Its wall on foot |
| --- | --- | --- | --- | --- | --- |
| 1 | Home Isle (Io and Kore's valley) | 420, 2732 | Island off the south-west coast; the valley is written in | 2 km, ten-sided (built) | The mountain rim, sea cliffs past it |
| 2 | Mirrormere | 1396, 2452 | A lake among pines: pine 47%, lake 41% | about 2 km | Steep wooded crater ridges around the lake |
| 3 | Bogmire Fen | 1900, 2332 | Fen 81%, rivers 18%, almost flat | about 3 km (open) | Deep black water and drowned thickets |
| 4 | The Heartwood | 1500, 1500 | Mixed old forest with small lakes: pine 40%, leafy 33%, lake 14%; Coven's towns, here as ruins | about 1.5 km (dense) | Ancient trunks, briar and ruin walls too thick to pass |
| 5 | Northwood | 1180, 676 | Deep pine forest: pine 97% | about 1.5 km (dense) | Trees too thick, and ridges |
| 6 | Harvest Downs | 1900, 244 | Farmland 77%: ruined farms | about 2.5 km | High downs and a wide river around the vale |
| 7 | The east coast range | 4300, 1750 | A slim band of high ground on the sea, over 400 m high within half a kilometre of the water, about 6 km long north to south | long and slim, about 1 by 4 km | The sea on one side, sheer cliffs and peaks on the other |
| 8 | Frostcrown Peaks | 3532, 796 | Snow 93%, 1.8 to 2.6 km high | about 3 km (open) | Crevasses and a whiteout |
| 9 | Red Mesas | 3916, 1492 | Mesa 98% | about 2.5 km | Canyon walls |
| 10 | Glass Desert | 3436, 2020 | Open desert 99% | about 4 km (open) | A wall of sandstorm |
| 11 | The Heartisle | 2356, 1252 | The central island in the inland sea, open grass, a castle (here a ruin) | about 2 km | The sea, with currents too strong to swim |

The Heartisle is the eleventh place and holds the greatest altar; every route leads there.

Every region has one great altar (a dais you step up onto under a big arch) and lesser altars (small tables) that are
the save and rest points.

Above all of them, in the air: the diffused wind edge, the far land at low detail, and the airship call
(`docs/design.md`, World).

Pictures: `docs/ten-regions.png` and `docs/regions/` show the first proposal (ten-sided cuts, now replaced by shapes
that fit the land). The map's outlines will be redrawn by the hub once `regionkit` sets the real borders.
