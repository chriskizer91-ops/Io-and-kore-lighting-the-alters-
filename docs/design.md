# The game's design, by system (hub's summary)

`docs/decisions.md` is Chris's word and wins over this page. This page puts those decisions in order, with the hub's
proposals marked **(proposal)**. The old plan doc on claude.ai is out of date; this page replaces it.

## The story
- An alternate timeline of Chris's world (Thareia, Aethermoor), the same world and universe as Coven. Only two witches: **Io** (the Herbal Witch: healing, prayers, Lunara) and
  **Kore** (the Jester: Fate rules, very high light, draws foes onto herself, never misses; Sealed Fate).
- The home valley is theirs. On a walkabout to learn spells they find a deeper thing that needs investigating, and
  that opens the game.
- **The Gnaw:** beings from another dimension consuming and corrupting this one, stealing **the Heartfire**. Their
  greatest is the Gnaw's Cold Heart. The whole story, the chapters and the eleven places: `docs/lore/` (start with
  `docs/lore/README.md`), and every model to build: `docs/assets.md`.
- Freed beasts make a thank-you gesture, then go back to being wild animals.
- Any lore from any earlier version or from Coven may be reused or changed (artistic licence).

## The world
- **Ten regions and an eleventh place** (`docs/regions.md`): ten regions with one great altar each, and the Heartisle
  with the greatest altar. Each region is as detailed as the home valley. Shapes fit the land, not a fixed shape:
  every region has the same triangle budget, so dense regions are smaller and sparse ones larger.
- **Nature and ruins only.** No living towns, no townsfolk; towns are ruins with strange light. The **airship**,
  captained by **Grey Hat** (Coven's model), carries the witches between places, and Grey Hat is the one friendly face.
- **The map** (`map/aethermoor-map.html`) is Coven's Aethermoor map made this game's own: no mist, region outlines,
  the route, the witches' pin, a Regions list. (Its outlines are still the first ten-sided proposal; the hub redraws
  them once the real borders are set.)
- **Region edges** (Chris approved all four parts):
  1. On foot, a real wall that fits the land (see `docs/regions.md`): rim, crater ridges, deep water and thickets,
     ancient trunks and ruin walls, trees too thick, downs and river, sea and cliffs, crevasses and whiteout, canyon
     walls, sandstorm, sea currents.
  2. In the air, a **diffused edge of wind**: it pushes lightly at first, then harder, then harder still the further in
     you go, so it feels like you might get through but it is just too hard. A last hard limit exists far inside it,
     reachable only in odd circumstances.
  3. Past the edge the real Aethermoor shows at low detail (from the map's own data), so the land looks whole.
  4. Pushing against the wind brings the airship: "Call the airship?" The edge is a door, not a dead end.

## Budget (triangles)
Measured by the in-game benchmark (pause menu, Benchmark) in the home valley (2 km), November 28, 2026, in the test
browser (software graphics, so its frame rates mean nothing; the triangle counts are real). An earlier hand count
was about three times too low and is replaced by this one.

| Setting | Drawn each frame (range over 7 spots) | Loaded at once | The whole valley at full detail |
| --- | --- | --- | --- |
| Phone | 1.2 to 2.4 million | 6.9 million | 432 million |
| Laptop | 3.2 to 6.7 million | 8.6 million | 1.04 billion |
| 10M View (ultra) | 5.4 to 13.0 million | 8.8 million | 1.78 billion |

The game only ever builds full detail near the witch, so the "whole valley" number never exists all at once (it is
mostly grass: about 880 million of the laptop's billion).

Every region gets the same budget: **the home valley's own numbers above are the budget** until the benchmark has
been run on Chris's MSI laptop and Pixel 7a (`Run all three settings`, then `Copy results`). If his laptop holds a
smooth frame rate on 10M View, the budget can grow; if the phone struggles at 2 million, Phone gets trimmed.

**Chris's Pixel 7a, Phone setting** (Nov 29, 18:22, the merged game; Mali-G710, 411×768 drawn at 1.5×; the screen
tops out at 60 frames a second):

| Spot | Frames a second (slowest moments) | Drawn | Draws |
| --- | --- | --- | --- |
| Spawn meadow | 60 (51) | 1.7 million | 156 |
| Valley middle | 52 (50) | 1.6 million | 165 |
| Old forest | 59 (41) | 1.8 million | 170 |
| Lake shore | 52 (28) | 2.0 million | 157 |
| Waterfall | 60 (51) | 1.3 million | 148 |
| Moonstair top | 34 (20) | 2.2 million | 153 |
| Rim, looking in | 60 (49) | 1.1 million | 97 |

Loaded 7.2 million; whole valley 432 million. Reading: the phone is smooth up to about 1.8 million drawn and starts to
dip at 2 million; the one weak spot is the high lookout. So Phone keeps its budget on the ground, and gets trimmed
where the view opens up from high places. The laptop's numbers come Nov 30 afternoon.

**Done (Nov 29):** on Phone the Moonstair is cut with fewer, larger facets (same stones, same look): the tower went from
0.50 to 0.10 million triangles, and the view from its top from 2.17 to 1.76 million drawn (test browser, same view as
the benchmark). Before and after: `docs/merge/43_moonstair_top_phone_before_after.jpg`.

## Fighting and calming (real time only)
- **Beasts** are calmed (their spirit soothed), never killed. **Entities** are fought and cut loose.
- **Blades:** no sword fighter. The witches are exceptionally skilled with ritual blades: Io a moon-crescent herb
  knife, Kore a sickle that grows into a scythe. They give physical attacks alongside bigger, more epic magic.
  (proposal: on a phone, one Blade button: tap for quick strikes, hold for a heavy swing.)
- **Six elements** (Chris liked them): Ember, Tide, Root, Gale, Moon, Hollow (the dark the witches use).
- **Witching Hour** is the trance gauge. All spells stay as they are; the trance makes them stronger. It fills slowly,
  over a couple of fights or one very rough fight. Kore's Fate rules and Sealed Fate are kept. (proposal: it fills from
  hits taken, beasts calmed and threads cut; saved up and started by the player; Io's heals also calm and Lunara
  becomes a full prayer; Kore's Sealed Fate becomes Curtain Call, glowing purple with mist and pixel motes.)

## Growing: altars are the levels
- **One altar per level.** Earning enough XP lets the witches build a new altar; how it is built decides the level-up's
  effect. Each level's altar is more complex. Altars can still be built and customised freely (the Altar Workshop).
- **Lesser altars** (a little table set up like a tiny altar) are the save and rest points; more than one exists for
  every level's worth of play.
- **Great altars**: one in each of the ten regions, a dais you step up onto under a big arch; the **eleventh and
  greatest** is on the Heartisle. Look: Chris's lore art (`docs/reference/art/`), especially the ten-sided star floor
  in the ruined observatory.
- **Gear** works the Final Fantasy 9 way, in real time and in this game's words (Chris's spec:
  `docs/reference/gear-spec-from-chris.md`): gear teaches abilities while worn, and they are kept once learned; a
  budget for passive skills; gear shapes growth; the two witches combine; a trance; old gear is fused into new.
  The altar is a big part of it.
- (proposal, how the altar carries it) The pieces placed at a level-up are the growth: candles hold switched-on
  passives (more candle holders each level), jars and vessels add light (health), blades and thorns strengthen blade
  attacks, crystals and galaxy jars strengthen magic, skulls and bones add Resolve, moon and star charms fill the
  Witching Hour faster, herbs and flowers strengthen healing. A fully learned piece of gear can be laid on an altar
  for a small lasting bonus; two laid together weave into a new piece.
- The altar puzzles that already exist keep teaching travel spells (Lantern Sight, Windcall, Moonstep, Threadbridge,
  Starfold, Vinecall).
