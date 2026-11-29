# The master asset list: every model the game needs

**Status: written by the lore session (Claude), November 28, 2026,** from the lore bible (`docs/lore/`). Every row is a
model to build or to reuse. `CLAUDE.md`'s model rules apply to every **new** row (Opus 5.5 at high or extra-high
effort; a very detailed model of a million triangles or more baked onto a simpler game model; painted from images that
already exist; a viewer page and screenshots before it goes into the game).

**Columns.** *Place*: 1 Home Isle, 2 Mirrormere, 3 Bogmire Fen, 4 Heartwood, 5 Northwood, 6 Harvest Downs, 7 the
Stormwall, 8 Frostcrown, 9 Red Mesas, 10 Glass Desert, 11 Heartisle. *Make*: **reuse** (as it is), **recolour**
(same model, new colours or small changes), **new**. *Path*: where an existing model is; "Coven" means
`chriskizer91-ops/coven-of-the-moon-faire` (read only: copy into this repo, never write there). *Size*: **small**
(hand-sized to knee-high, seen in numbers), **medium** (person- to horse-sized), **hero** (big, seen close, the most
detail). *First*: the Sunday session that needs it first (`creatures`, `altars`, `blades`, `airship`, `edges`), or
"later".

**Counts:** 169 rows (several rows hold a family of small looks). The big new models: 9 great beasts (the Elder Hart
is a recolour and the Hoarmantle is reused), 10 great Gnaw, the shared great altar and the greatest altar. The biggest
savings: **one snarl model** carries every small stolen thing; **beasts reuse** M7 bodies with new colours where they
fit; **altar pieces** keep the rules' seven kinds and only change looks per region.

## 1. Creatures

### 1a. Beasts (calmed, never killed: each needs a corrupted look and a freed look on the same model)
| What | Place | Make | Path | Size | First |
| --- | --- | --- | --- | --- | --- |
| Rot-Stag | 1 | reuse | `game/src/m7data.js` (key `rotstag`), from Coven `game/battle/models/m7/rotstag/` | medium | in game |
| Thornhound | 1, 4 | reuse | `game/src/m7data.js` (`thornhound`) | medium | in game |
| Wickstoat | 1 | reuse | `game/src/m7data.js` (`wickstoat`) | small | in game |
| Glowcap | 1, 4 | reuse | `game/src/m7data.js` (`glowcap`) | small | in game |
| Gloam Moth | 1 | reuse | code-built in `game/src/creatures.js` (`moth`) | small | in game |
| Grey heron | 2 | new | | medium | creatures |
| Otter | 2 | new | | small | creatures |
| Lake elk (bull, cow) | 2 | new (could start from the Rot-Stag's body) | `rotstag` | medium | creatures |
| Pike | 2 | new | | small | creatures |
| Dragonfly | 2 | new | | small | creatures |
| Fen toad | 3 | new | | small | creatures |
| Eel | 3 | new | | small | creatures |
| Marsh lantern (glowing moth) | 3 | recolour of the Gloam Moth | `game/src/creatures.js` | small | creatures |
| Bittern | 3 | new (or the heron, recoloured and shorter) | | small | creatures |
| Water vole | 3 | new | | small | creatures |
| Bogcap | 3 | recolour of the Glowcap | `glowcap` | small | creatures |
| Red deer (hind, stag) | 4 | recolour of the Rot-Stag (plain antlers) | `rotstag` | medium | creatures |
| Tawny owl | 4 | new | | small | creatures |
| Badger | 4 | new | | small | creatures |
| Wild boar | 4, 5, 6 | new | | medium | creatures |
| Pine marten | 4, 5 | new (or the Wickstoat, recoloured) | `wickstoat` | small | creatures |
| Sapwight | 4 | reuse (Chris's M7) | Coven `game/battle/models/m7/sapwight/` | medium | creatures |
| Pine wolf | 5 | recolour of the Thornhound (grey, no thorns) | `thornhound` | medium | later |
| Lynx (and snow lynx) | 5, 8 | new | | medium | later |
| Raven, crow, rook | 5, 6 | new (one bird, recoloured) | | small | later |
| Brown hare (and snow hare) | 6, 8, 11 | new | | small | later |
| Feral goat (and cliff goat) | 6, 7, 8 | new | | medium | later |
| Wild horse (and wild pony) | 6, 11 | new | | medium | later |
| Harvest mouse (swarm) | 6 | new | | small | later |
| Gull, puffin | 7 | new | | small | later |
| Seal | 7 | new | | medium | later |
| Sea eagle | 7 | new | | medium | later |
| Crab | 7 | new | | small | later |
| Snow Wickstoat | 8 | reuse (Coven's Wickstoat is the white high-snow stoat) | `wickstoat` | small | later |
| Ptarmigan | 8 | new | | small | later |
| Collared lizard | 9 | new | | small | later |
| Jackrabbit | 9 | recolour of the hare | | small | later |
| Vulture | 9 | new | | medium | later |
| Bighorn sheep | 9 | recolour of the goat (curled horns) | | medium | later |
| Rattlesnake, sand viper | 9, 10 | new (one snake, recoloured) | | small | later |
| Forge-Spark | 9 | reuse (Chris's M7) | Coven `game/battle/models/m7/forge-spark/` | small | later |
| Fennec fox | 10 | new | | small | later |
| Glass scorpion | 10 | new | | small | later |
| Oryx | 10 | new | | medium | later |
| Desert moth | 10 | recolour of the Gloam Moth | | small | later |
| Swan | 11 | new | | medium | later |

### 1b. Great beasts (one per place; a cursed look and a freed look; freed, each is also Io's spirit, which glows)
| What | Place | Make | Path | Size | First |
| --- | --- | --- | --- | --- | --- |
| The Elder Hart (antlers carrying a grove) | 1 | recolour of the Rot-Stag, twice the size, new antlers | `rotstag` | hero | creatures |
| Stillwater, the Heron Queen | 2 | new (from the heron, much bigger, pearl crest) | | hero | creatures |
| Old Gulp, the fen toad | 3 | new | | hero | creatures |
| The Old Brock | 4 | new (from the badger) | | hero | creatures |
| Nightwing, the great owl | 5 | new | | hero | later |
| The Chalk Mare | 6 | new (from the wild horse) | | hero | later |
| Horncliff, the great ram | 7 | new (from the goat) | | hero | later |
| The Hoarmantle | 8 | reuse | Coven `game/battle/models/m7/hoarmantle/` | hero | later |
| Old Shellback, the mesa tortoise | 9 | new | | hero | later |
| Old Sounding, the sand whale | 10 | new | | hero | later |
| The Hearth Swan | 11 | new (from the swan) | | hero | later |

### 1c. The Gnaw (threads of violet and magenta knotted round a stolen thing; when cut loose, the thing drops, ordinary)
| What | Place | Make | Path | Size | First |
| --- | --- | --- | --- | --- | --- |
| **Snarl** (one model: a small knot of threads with a socket for any small stolen thing) | all | new | | small | creatures |
| Snarl things: candle stub, thimble, spoon, star shard | 1 | new (props) | | small | creatures |
| Snarl things: fishing float, lure | 2 | new (props) | | small | creatures |
| Snarl things: dead lamp, lamp-hook | 3 | new (props) | | small | creatures |
| Snarl things: handbell, candlestick | 4 | reuse the Workshop's handbells; new candlestick | `game/src/workshop/pieces.js` | small | creatures |
| Snarl things: shed antler, bone; sickle, weathervane; net, cork; icicle, frozen bell; clay pot; glass shard | 5 to 10 | new (props) | | small | later |
| Blight Wraith | 1, 11 | reuse | `game/src/entity.js` | hero | in game |
| Rime wraith (white Blight Wraith) | 8 | recolour | `game/src/entity.js` | hero | later |
| Mirrorling (a flipped, wrong-coloured reflection of a shore beast) | 2 | new (an effect over any beast model) | | medium | creatures |
| Pole-walker (husk on a lamp-pole) | 3 | new | | medium | creatures |
| Rotwarden (armour with nobody in it) | 4 | reuse (Chris's M7, kept by name) | Coven `game/battle/models/m7/rotwarden/` | medium | creatures |
| Scarecrow (husk) | 6 | new | | medium | later |
| Anchor husk | 7 | new | | medium | later |
| Mirror husk (bronze mirrors) | 9 | new | | medium | later |
| Hourglass husk | 10 | new | | medium | later |
| The Hollow Star (and the three Spires) | 1 | reuse | `game/src/boss.js` | hero | in game |
| The False Moon (a disc of threads and water) | 2 | new | | hero | creatures |
| The Lantern Choir (a chandelier of drowned lamps) | 3 | new (Coven's wraith and its lamps can inspire, not be copied) | Coven `game/battle/models/wraith.js` (look only) | hero | creatures |
| The Knell (a great bell and belfry timbers) | 4 | new | | hero | creatures |
| The Bare Crown (giant antlers, nothing under them) | 5 | new | | hero | later |
| The Gleaner (all the scarecrows, windmill sails, a millstone) | 6 | new | | hero | later |
| The Wrecklight (a lighthouse lens) | 7 | new | | hero | later |
| The Rime Orrery (ice-sheathed orrery rings) | 8 | new (the Star Orrery altar's rings as a start) | `game/src/altars.js` (Star Orrery) | hero | later |
| The Third Sun (a bronze sun disc hung beside the real suns) | 9 | new | | hero | later |
| The Hourglass (tower-tall) | 10 | new | | hero | later |
| The Gnaw's Cold Heart (threads round the Heartfire's root) | 11 | new | | hero | later |

### 1d. Io's summons
| What | Place | Make | Path | Size | First |
| --- | --- | --- | --- | --- | --- |
| Lunara (Lunara's Answer) | all | reuse (in the game, code-built); Coven's finer Lunara could replace it | `game/src/ults.js`; Coven `game/battle/models/lunara.js` | hero | in game |
| The ten great beasts as spirits | 2 to 11 | the great beast models with a spirit glow | (above) | hero | later |

## 2. Altars

### 2a. The lesser and great altars
| What | Place | Make | Path | Size | First |
| --- | --- | --- | --- | --- | --- |
| Lesser altar: a cloth-covered little table, candles, offerings (Chris's wayside art: ten-sided stone, candle niche, pendulum, spool) | all | new | `docs/reference/art/wayside-altar-star-stone.png` (look) | medium | altars |
| Lesser altar: one cloth and trim per region | 2 to 11 | recolour | | medium | later |
| Great altar: the shared design (ten-sided dais you step onto, ten-pointed star in gold, a big arch) | 2 to 10 | new | `docs/reference/art/observatory-great-star-floor.png` (look) | hero | altars |
| Great altar, region touch: celadon, lilies, pearl (2); bog oak, rush-lights, moss (3); roots, acorns, stained glass (4); black pine, owl feathers, amber resin (5); chalk, flint, sheaves, poppies (6); granite, shells, sea glass (7); ice, frosted silver, white heather (8); red sandstone, turquoise, bronze (9); fused glass, brass astrolabes (10) | 2 to 10 | new (swappable parts on the shared design) | | hero | altars (Mirrormere first) |
| The Home Isle's great altar: the Starfall Observatory's star floor rising as a dais with an arch | 1 | new (on the existing observatory) | `game/src/landmarks.js` (`observatory`) | hero | altars |
| **The greatest altar**: ten arches meeting in one crown, a piece of each region's touch on each arch | 11 | new | | hero | later |
| Sky signs on the arches: one sign for each watched light (the far stars, Auros, Brasa, Saffren, the Vigil, Pavane, the Taper, Glaswen, the Cresset, the Amberwake), and all ten on the greatest altar | 1 to 11 | new (ten small carvings) | the star map's looks: Coven `game/maps/sky/thareia-system-star-map.html` | small | altars |
| The valley's eleven little altars | 1 | reuse | `game/src/altars.js` | medium | in game |
| The horned skull | all | reuse | `game/src/skull.js`, `skullbake.js`, `skullsrc.js` | small | in game |

### 2b. Altar pieces (the Workshop's tray: the rules count the kind; the look changes by region)
| What | Place | Make | Path | Size | First |
| --- | --- | --- | --- | --- | --- |
| Candle, candles, candle group, oath lamp, three oath lamps | 1 | reuse | `game/src/workshop/pieces.js` | small | in game |
| Tall candle (the finer candle), lilac drip candles (Chris's art) | 1 | new | | small | altars |
| Candle looks: rush-light (3), beeswax taper (4), pine-resin candle (5), sea-glass lantern (7), ice candle (8), clay lamp (9), glass lamp (10), ten-wick candle (11) | 3 to 11 | new | | small | altars (2 to 4 first) |
| Jar, vessel: potion bottle, three bottles, shell ewer, star cauldron, dye cups | 1 | reuse | `pieces.js` | small | in game |
| Jar looks: lily-pad jar (2), stoneware crock (6), conch (7), painted pot (9), glass flask (10) | 2 to 10 | new | | small | altars (2 first) |
| Little blade (crescent knife), thorn crown (briar) | 1 | new | | small | altars |
| Blade looks: flint blades (6), icicle ring (8), obsidian (9), glass thorns (10) | 6 to 10 | new | | small | later |
| Crystal, galaxy jar, galaxy pot, crystal cluster, moonstones | 1 | reuse | `pieces.js` | small | in game |
| Crystal looks: pearls (2), amber with a spark (5), rime crystals (8), turquoise (9), sun-glass (10) | 2 to 10 | new | | small | altars (2 first) |
| Bone, skull: horned skull, skull pedestal | 1 | reuse | `pieces.js`, `skull.js` | small | in game |
| Bone looks: heron skull (2), toad skull (3), antler (5), ram skull (7), frosted ox skull (8), cattle skull (9) | 2 to 9 | new | | small | altars (2, 3 first) |
| Moon and star charms: standing crescent, enamel roundel, star chart, armillary orrery | 1 | reuse | `pieces.js` | small | in game |
| Charm looks: brass crescent, straw star (6), sea-glass star (7), astrolabe (10), ten-pointed gold star (11) | 1 to 11 | new | | small | altars |
| Herbs and flowers: pale flowers, plants, fern, reed bed | 1 | reuse | `pieces.js` | small | in game |
| Herb looks: lilac blossom (1), water lilies (2), bog myrtle (3), acorns and oak leaves (4), poppies and cornflowers (6), sea thrift (7), white heather (8), desert flowers (9, 10) | 1 to 10 | new | | small | altars (1 to 4 first) |
| Looks only: thread spool and pendulum, red and gold threads with bells (Chris's art) | all | new | | small | altars |

## 3. The witches' gear (what shows on them)
| What | Place | Make | Path | Size | First |
| --- | --- | --- | --- | --- | --- |
| Io and Kore themselves | all | reuse | `game/src/chars.js`, `wkit.js`, `witchbake.js`, `game/tex/` | hero | in game |
| Io's hat trims (band and trim only, on the same crimson horned hat): owl feathers, reeds, rushes, raven feathers, poppies, gull wing, sun band, watcher's band | 1 to 11 | new (small add-ons) | `chars.js` (Io's hat) | small | later |
| Kore's veils and hoods (the veil always down): mourning veil, chapel hood, fur-trim hood, veil of sand, watcher's veil | 1 to 11 | new (variants of her hood and veil) | `chars.js` (Kore's veil) | medium | later |
| Robes: solid colour and hem changes only (no patterns) | 1 to 11 | recolour | `chars.js` | (colour only) | later |
| Bangles (one wrist model, swapped looks): ember, bone, pearl-shell, eel-skin cord, root, antler, wheat-plait, barnacle, rime, turquoise, astrolabe, ten-root | 1 to 11 | new | | small | later |
| Charms at the belt: moon locket, rabbit's tooth, drowned moon coin, lamp-hook, belfry clapper, owl-eye, hagstone, lens shard, hoarfrost bell, clay whistle, hourglass, heart ember | 1 to 11 | new | | small | later |

## 4. The blades
| What | Place | Make | Path | Size | First |
| --- | --- | --- | --- | --- | --- |
| Crescent Herb Knife (Io) | 1 | new | | small | **blades** |
| Moon Sickle (Kore), and how it grows | 1 | new | | small | **blades** |
| Ossuary Scythe (Kore's first scythe, bone-bound) | 1 | new | | medium | **blades** |
| Briar Sickle, Moonsilver Knife, Cinder Crescent | 1 | new | | small | blades |
| Heron-Bill Knife, Bog Oak Knife, Acorn Knife | 2 to 4 | new | | small | later |
| Wolf's-Tooth Scythe, Reaper's Scythe, Frost Scythe | 5, 6, 8 | new | | medium | later |
| Sea-Glass Knife, Sun-Bronze Knife, Glass Knife | 7, 9, 10 | new | | small | later |
| First Crescent (Io's last), Hollow Scythe (Kore's last) | 11 | new | | medium | later |
| A belt sheath for Io's knives, a back hook for Kore's sickle and scythe | all | new | | small | **blades** |

## 5. Ruins (Coven's towns come back as ruins with straylight: broken roofs, ivy, moss, the strange light in windows)
| What | Place | Make | Path | Size | First |
| --- | --- | --- | --- | --- | --- |
| Thimble Cottage, the Starfall Observatory | 1 | reuse | `game/src/landmarks.js` | hero | in game |
| Moon-watchers' lodge and jetties; drowned fishing village | 2 | recolour from Coven's jetty and Wickhollow houses | Coven `game/places/jetty.js`, `wickhollow.js` | hero | later (regionkit leaves room) |
| Drowned stilt town | 3 | ruin of Coven's Bogmire | Coven `game/places/bogmire.js`, `bogmire-heart.js` | hero | later |
| Walled town, chapel, fallen belfry | 4 | ruin of Coven's Dawnroost | Coven `game/places/dawnroost.js`, `dawnroost-node.js` | hero | later |
| Logging town, sawmill, hunting lodge; Eldergrove (the great altar's grove) | 5 | ruin from Coven's Wickhollow houses; new sawmill; Eldergrove from Coven's grove | Coven `game/places/wickhollow.js`, `eldergrove-edge.js` | hero | later |
| Ruined farms, barn, windmill | 6 | new (Coven's cottage as a farmhouse) | Coven `game/places/cottage.js` | hero | later |
| Lighthouse and causeway, cove hamlets, twin towers | 7 | new lighthouse; hamlets from Coven's shipyard and jetty | Coven `game/places/shipyard.js`; map towers in `map/aethermoor-map.html` | hero | later |
| Ice town and its well, mountain observatory, Frostmere's frozen shore | 8 | ruins of Coven's Misthollow and dead Moonwell; observatory from ours; Frostmere from Coven's shore | Coven `game/places/misthollow.js`, `moonwell.js`, `frostmere-shore.js` | hero | later |
| Cliff dwellings, sun temple, ten-sided tower | 9 | new | | hero | later |
| Caravan town, dry oasis | 10 | new (sand-coloured stone, from Coven's houses) | Coven texture packs | hero | later |
| Hearthstone Keep: ring wall with ten towers, the keep, the hall of hats and veils | 11 | new at full detail (the map already builds its shape) | `map/aethermoor-map.html` (Hearthstone Keep) | hero | later |
| Statues of the First Coven (hooded, veiled or turned away: never a face) | 2 to 11 | new | | medium | later |
| Ruin wall and textures | all | reuse | Coven `game/texture-packs/` (e.g. `made-web/eldergrove_ruin_stone.webp`, `shared_wall_castle.webp`) | (textures) | later |
| Ember Line hearth-stones (the First Coven's road stones between the altars; dark, then lit) | 4, and along the roads | recolour of Coven's Ember Line road stones | Coven `game/places/ember-line-road.js` | medium | later |

## 6. Environment kits by region (the home valley's kits first: `game/src/geo.js` has oak, birch, willow, pine, thorn tree, giant mushroom, rock, bush, crystal, standing stone, fern, mushroom cluster, lily)
| What | Place | Make | Path | Size | First |
| --- | --- | --- | --- | --- | --- |
| Home valley kit (trees, rocks, plants, grass, flowers, curse looks) | 1 | reuse | `game/src/geo.js`, `world.js` | all | in game |
| Pines, reeds, lily pads, crater-ridge rocks, shore pebbles, jetty posts | 2 | reuse pines and lilies; new reeds and shore | `geo.js` | small to medium | regionkit / later |
| Reed beds, bulrushes, peat banks, drowned thicket (wall), black pools, dead stilts | 3 | new | | small to medium | edges (thicket wall) |
| Giant oaks, mixed broadleaf, briar (wall), ancient trunks (wall), green lake edge | 4 | new giant oak; reuse oak and birch | `geo.js` | hero to small | edges (trunks and briar) |
| Dense pines (wall), deadfall, ferns, moss, charcoal clearings | 5 | reuse pines and ferns; new deadfall | `geo.js` | medium | edges (thick trees) |
| Wheat and corn fields, hedgerows, chalk downs, flint walls, river (wall) | 6 | new | | small to medium | later |
| Sea cliffs, sea stacks, shingle, sea thrift, surf (wall) | 7 | new | | hero to small | edges (sea and cliffs) |
| Snow, ice walls, crevasses (wall), whiteout, snow pines | 8 | new | | medium | edges (crevasses, whiteout) |
| Red rock mesas, canyon walls (wall), cactus and desert scrub | 9 | new | | hero to small | edges (canyon walls) |
| Glass dunes, sand, sandstorm (wall), dry palms | 10 | new | | medium | edges (sandstorm) |
| Open grass, ruined causeway, sea currents (wall) | 11 | new | | medium | edges (sea currents) |
| Straylight pools (warm amber; violet) for any ruin | 2 to 11 | new (effect) | | small | later |
| The watched light brightening in the sky (one per great altar, on the night it is lit) | 1 to 11 | new (effect on the sky dome) | the star map's looks | (effect) | altars |

## 7. Props (rite tools, lore finds, small things)
| What | Place | Make | Path | Size | First |
| --- | --- | --- | --- | --- | --- |
| The six rites' tools (triptych and oath-lamps, bells, ewer and basin, loom, orrery, grafts) | 1 | reuse | `game/src/altars.js`, `rites.js` | medium | in game |
| Three turning standing stones (Still Mere) | 2 | new | | medium | altars |
| Ring of seven rush-light poles | 3 | new | | medium | altars |
| Cut trunk with five turning rings | 4 | new | | medium | altars |
| Carved owl perch | 5 | new | | small | later |
| Brass scales, weights of one, three and nine, a sheaf | 6 | new | | small | later |
| Lighthouse lens with four prisms | 7 | new | | medium | later |
| Three ice-sheathed orrery rings | 8 | new | | medium | later |
| Three singing stones | 9 | new | | medium | later |
| A seven-minute and a four-minute hourglass | 10 | new | | small | later |
| Ten tower braziers | 11 | new | | medium | later |
| coven leaf (a loose page), book, memory crystal (amber) | all | new (three props, reused everywhere) | | small | later |
| The First Coven's chart (the star floor lit, as a map) | 1 | new (an effect on the observatory floor) | | hero | later |

## 8. The airship
| What | Place | Make | Path | Size | First |
| --- | --- | --- | --- | --- | --- |
| Noi, the Grey Hat (face always in his hat brim's shadow) | all | reuse | Coven `game/people/folk/greyhat_npc.js` | medium | **airship** |
| The airship: small, old, much-mended, one captain and two passengers, bow lamp, sunstone hold | all | reuse one of Coven's ships | Coven `game/flight/src/ships/` (skiff, cutter, brig, frigate, galleon, man-o'-war), `game/flight/src/ship/`, `game/flight/moored/moored-ship.js`, `game/flight/assets/ships/` | hero | **airship** |
| Landing spot: a mooring post and lamp, one per place | 1 to 11 | new | | medium | **airship** |
| The sunstone glow (dim at the start, brighter with every great altar lit) | all | new (effect) | | small | airship |
