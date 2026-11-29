# lore: the game's lore and the master list of everything to model

Branch: `slip/lore` (from `main`)      Written: November 28, 2026 by the hub

**Status: done (November 28, 2026), with a second pass the same night after Chris's first answers and a third on
November 29 with the rest. The report for the
hub is at the bottom of this page.**

## The job
Write the lore this game needs, in one place, before the model and region sessions start, so they build the right
things and nothing has to be changed later. Two outputs: the **lore bible** and the **asset list** (every model the
game needs).

Read first: `docs/decisions.md` (Chris's word wins), `docs/design.md`, `docs/regions.md`, `docs/reference/art/`.
Reuse freely (Chris and Claude are the design team remaking the game with artistic licence): the lore in
`chriskizer91-ops/coven-of-the-moon-faire` (`docs/lore/`, read only) and anything in this game already
(`game/src/rites.js`, `altars.js`, `landmarks.js`, `ui.js`'s Grimoire). The game is **Io & Kore: Eleven Altars**;
**Chapter I is "Curse of the Moonwood"** (the home valley). No character's face is ever shown (Io's under her hat,
Kore's veil always down): quiet lore for players who notice, never stated in the game.

## You own
- `docs/lore/` (new): the bible, one file per part.
- `docs/assets.md` (new): the master asset list.

## The lore bible (in this order; each part short and usable, not a novel)
1. **The spine.** What the entities are (beings from another dimension consuming this one, "stealing the fire"), their
   name (offer Chris 3 to 5 choices), what "the fire" is, what the deeper thing is that Io and Kore find on their
   walkabout, why the eleven altars matter, and how it ends at the Heartisle.
2. **The chapters.** One chapter per place (Chapter I: Curse of the Moonwood, then one for each region and the
   Heartisle), each with a title, two or three sentences of story, and its opening clip's idea in one line.
3. **Each place** (all eleven, `docs/regions.md`): its history and why it is ruins; its great altar's own touch; its
   great beast (the one Io can later call as a spirit); its beasts; its small entities and its great entity; the
   travel rite it teaches and the one needed to get in; its landmarks; the gear hidden there.
4. **Things to find.** Gear for both witches (five slots: blade, hat, robe, bangle, charm), with what each teaches;
   altar pieces by kind (candles, jars and vessels, blades and thorns, crystals and galaxy jars, skulls and bones,
   moon and star charms, herbs and flowers); lore pages, books and crystals that tell the story; rite tools.
   Names in this game's own voice, never Final Fantasy's.
5. **Encounters.** The kinds of thing that happen: calming beasts, cutting entities loose, rites, great beasts,
   ruins with strange light, Grey Hat's moments, short cut-away scenes (no faces). For each place, which ones.
6. **Grey Hat.** Who he is to the witches, how he speaks, what he knows (he is the one friendly face).

## The asset list (`docs/assets.md`)
One table per group, every row a model to build or reuse: creatures (each region's beasts, great beasts, small and
great entities), altar pieces (the kit for building altars, by kind), the lesser and great altars, gear that shows on
the witches, the blades, ruins (which Coven town models can be reused as ruins), environment kits per region (plants,
trees, rocks, water edges, ruins, wall pieces), props, and the airship. For each row: what it is, which place(s),
reuse or new, where an existing model is (path), and a size class (small, medium, hero). Mark which rows the Sunday
sessions need first (`creatures`, `altars`, `blades`, `airship`).

## Done means
- The bible's six parts and the asset list are written and pushed on your branch.
- A one-page summary for Chris in plain words, with the choices only he can make (the entities' name, chapter titles,
  anything else), each as a short list of options.
- No contradiction with `docs/decisions.md`. Where you suggest changing something Chris decided, say so plainly and
  leave it as a suggestion.

---

## Report for the hub (November 28, 2026)

**Built** (only in the files this slip owns): the lore bible in `docs/lore/` (eight files: a README, a one-page
summary for Chris, and the six parts in the slip's order) and the master asset list `docs/assets.md`. About 18,000
words in all. No game code, no other docs touched.

### What's in it, in numbers
| Part | File | What it holds |
| --- | --- | --- |
| For Chris | `docs/lore/for-chris.md` | the story in six lines; 12 choices only he can make, each with options; 3 suggestions |
| 1. The spine | `1-spine.md` | the fire, the eleven altars, the entities, the deeper thing, the ending, the no-faces rule (team only), words to use |
| 2. The chapters | `2-chapters.md` | 11 chapters: title, 2 to 3 lines of story, the opening clip's idea, a level band |
| 3. The places | `3-places.md` | 11 places, each with history, great altar touch and rite, great beast, beasts, entities, rites needed and taught, landmarks, gear |
| 4. Things to find | `4-things-to-find.md` | 70 gear pieces (18 home, 52 in the regions) and 5 more weaving recipes; 46 new abilities for the rules tables; altar pieces by the rules' 7 kinds with region looks; lore leaves, books and memory crystals for every place; rite tools |
| 5. Encounters | `5-encounters.md` | 12 kinds of encounter, and which happen in each place |
| 6. Grey Hat | `6-grey-hat.md` | who he is, why he helps, how he speaks (sample lines), where he lands, his ship |
| Asset list | `docs/assets.md` | 166 rows in 8 groups, each reuse / recolour / new, with path, size and the Sunday session that needs it first |

### The calls I made (proposals; Chris's word wins)
- **The fire** is the Heartfire under the land; every living light is lent from it. The **eleven great altars** sit
  where it comes closest to the surface (ten round the heart and one in the middle: the ten-pointed star). The first
  witches (the Kindlers) built them; untended for centuries, they went dark (the Long Cooling), which is why every town
  is a ruin and why ruins have strange light (stray Heartfire, "straylight").
- **The entities** (pick: the Unbidden) live below the aether, have no fire, and drink it. **Every entity is a knot of
  violet and magenta threads round something stolen from this world**, which drops when it is cut loose. This gives
  each region its own look cheaply: one shared **snarl** model carries every small stolen thing.
- **Chapter I's deeper thing:** the Moonwood is the Kindlers' practice ground (its eleven little altars copy the great
  pattern); breaking the Hollow Star lights the observatory's star floor, which shows the chart of the eleven dark
  great altars; Grey Hat sees the lit valley and lands. **The Home Isle's great altar** is that star floor.
- **The ending:** at Hearthstone Keep (the map already builds it with ten towers) Io holds on and Kore lets go; Kore
  steps through after the greatest entity and walks back out laughing (Coven's and the Grimoire's "been below" line).
- **No faces:** the team-only reason is that a face is where a person's light shows most and the entities hunt by
  light. Never said in the game. **Grey Hat's face stays in his hat's shadow** (the `airship` slip must keep this).
- **Gear on the witches:** to keep the models few and the look theirs, hat-slot gear changes only Io's hat band and
  trim and Kore's hood (veil always down), robes change solid colour and hem only.
- **Great beasts:** the creatures slip's "great antlered stag" became the Home Isle's Elder Hart (a big Rot-Stag);
  the Heartwood got the Old Brock. Chris's M7 creatures placed: Sapwight and Rotwarden (Heartwood), Forge-Spark (Red
  Mesas), Hoarmantle (Frostcrown's great beast). All listed for Chris to confirm.
- **Travel rites:** each region needs one learned earlier and teaches one new (Reedbreath, Featherfoot, Rootway,
  Owl's Eye, Thistledown, Ivyhold, Ember-in-Hand, Stonesong, Sandglass; Hearthcall after the end).

### Checked against `docs/decisions.md`
Nature and ruins only, no townsfolk, Grey Hat the one friendly face, no faces ever, only two witches, no sword
fighter, Io's crescent knife and Kore's sickle that grows into a scythe, beasts calmed and never killed, freed beasts'
thank-you, entities from another dimension stealing the fire, not light against dark, levels are altars built
together, lesser and great altars, ten places plus the Heartisle in Chris's order, regions fit the land, the six
elements, real time only, nothing copied from Final Fantasy. No contradiction found. One thing in the game disagrees
with Chris's decisions: the Grimoire's "Four witches" page (`game/src/ui.js`) still describes a coven of four.

### Hooks for the hub
1. `game/src/ui.js`, the Grimoire's "The Coven" chapter: rewrite "Four witches" so it speaks only of Io and Kore
   (Chris decided only two witches are in this game). Once Chris picks the names, a "The Fire" chapter and a
   "Kindler Leaves" chapter can be added from `docs/lore/1-spine.md` and `4-things-to-find.md`.
2. `docs/decisions.md`: add Chris's answers to `docs/lore/for-chris.md` when he gives them, then drop "(pick)" from
   the lore files.
3. The rules tables (`game/src/rules/data/`) can take the new gear, abilities and recipes from `4-things-to-find.md`
   region by region; the rules slip's own names are all kept.

### Screenshots
None: this slip is words only. Nothing to screenshot.

### Left for Chris
The 12 choices in `docs/lore/for-chris.md` (the entities' name, the fire's name, the first witches' name, the
greatest entity's name, the ten chapter titles, a name for the east coast range, Grey Hat's and his ship's names, the M7
creatures' places, the Heartwood's great beast, the ending, the no-faces reason).

### Second pass, the same night: Chris's answers, and the full map and star map

**Chris's words (21:51, for the hub to copy into `docs/decisions.md`):** "I think the entities should be called the
gnaw. The Heartfire. The first coven. The gnawings cold heart. The alters went dark when the gnaw started coming after
the long quiet where the world slowly forgot the stars needed to be watched. The long quiet and the dimming." Chapter
titles: II Moonlight in the Mere, III Lamps of the Black Fen, IV The Tolling, V Midnight, VI The Reaping, VII Cliffs
of the Wrecklight, VIII Crown of Frost, IX The Third Sun, X The Hourglass, XI The Eleventh Altar. The east coast range
is the Stormwall. The Grey Hat is called Noi; his ship's name is never said. He asked for the full map and Coven's star
map to be looked at: "this is the same fantasy world I have been building in for a while though the circumstances of
this game is a different time or alternate timeline" (this replaces "same time as Coven", November 27).

**What was done:** every lore file and the asset list now use his names. "The Gnaw's Cold Heart" is how I read "the
gnawings cold heart" (asked in `for-chris.md`). Read from Coven, read only: the star map (drawn and screenshotted),
its names and cards, the world map's places, the lore pages and story. Drawn: a flat overview of the whole map with
the eleven places and Coven's towns marked.

| Picture | What it shows |
| --- | --- |
| `docs/lore/map-overview.jpg` | The whole of Aethermoor: a ring of land round the inland sea, the Heartisle in the middle, the eleven places (gold) and Coven's towns (blue) |
| `docs/lore/star-map.jpg` | Coven's star map: the Cresset and the Taper, Brasa, Saffren, Thareia, Pavane, Glaswen, the Amberwake |

**What changed in the lore because of them (proposals, in `1-spine.md` and `3-places.md`):**
- The Heartfire is starlight charged into the land (Coven's star map says crystal charges from the three stars'
  light). The First Coven kept a **watch** on the sky from each great altar; nothing can take a light that someone is
  watching. That is why forgetting the stars let the Gnaw in.
- **Each great altar watches one light in the sky** (11 in all: the far stars, Auros, Brasa, Saffren, the Vigil,
  Pavane, the Taper, Glaswen, the Cresset, the Amberwake, and the whole sky at the Heartisle). Each arch carries that
  light's sign (3 new rows in `docs/assets.md`, now 169 rows).
- The inland sea is called the Hearthsea (asked). The Gnaw come from the cold past the Vigil.
- Coven's places placed as ruins: the Ember Line (the First Coven's road of hearth-stones), Eldergrove (Northwood's
  altar grove), Misthollow, the dead Moonwell and Frostmere (Frostcrown), Dawnroost and Wickhollow (round the
  Heartwood), Bogmire (the fen).
- Noi is the last person who still keeps a watch: his father taught him to look up every night, and neither knew why.
- A new kind of encounter: keeping the watch on the first night after a great altar is lit.

**Still left for Chris** (`for-chris.md`, "Still open"): when this game is (long after Coven or a branch), the
Hearthsea, the sky light for each altar, the M7 creatures' places, the Heartwood's great beast, the ending, the
no-faces reason.

### Third pass, November 29: Chris's remaining answers

**Chris's words (08:37, for the hub to copy into `docs/decisions.md`), in short:**
- This game is only two witches; the Grimoire should speak only of the two.
- Lore-wise it is an alternate timeline, "multiverse type situation": the same world and universe, with artistic
  freedom.
- The Hearthsea is the inland sea.
- All the altars watch the sky, the stars and the ground lit by them.
- The M7 creatures are in the right places; newer creatures are coming in the next few days.
- The big antlered stag goes back to the Heartwood; the home island already has its beasts.
- Not "Io holds on, Kore lets go": more like yin and yang. Io and Kore do far more damage to the entities that get
  fought, and Kore's power should be seriously, extremely strong.
- Yes to Kore cutting the last thread, stepping through the door after the Cold Heart, shutting it from the far side,
  and walking back out laughing.
- No faces: out of the game, for mystery and easier rendering (no close-ups). In the story he isn't sure. A reason
  would have to be a cultural given, kept by the island's witches, who were still looking up.
- The island's witch keepers are getting elderly. Io and Kore, already established and skilled adult witches, are on a
  walkabout: a coming-of-age, maturity task in their witch community, tending the altars of their first home valley.
  The Starfall happens while they are there, which is why the opening valley is the least corrupted, and why each
  region is more challenging (it has been happening there longer). Their homeland is the last place still keeping
  watch, at the edge of the problem, and they realise they have to fix the rest of the world.

**What changed:**
- `1-spine.md` is rewritten around the island that kept watching, the walkabout, the two witches as yin and yang, and
  the new ending.
- The Dimming now starts at the Heartisle (the Cold Heart went there first) and spreads round the ring. Each place
  says how long it has been dark: Mirrormere about 50 years, up to the Heartisle at about 500 (proposed years).
- The Glass Desert's first war now explains the watch, and why the Long Quiet happened.
- The one-light-per-altar table is gone; every altar watches the whole sky.
- The Elder Hart moves to the Heartwood. The Home Isle has no great beast, and Io's first spirit is Mirrormere's
  heron. The giant badger becomes an ordinary old badger.
- The asset list now has 168 rows: the Old Brock is gone, and the sky rows now describe one sky carving for every
  arch.

**Hooks for the hub:**
1. Rewrite the Grimoire's "Four witches" page in `game/src/ui.js` (Chris's word).
2. Copy the answers into `docs/decisions.md`.
3. Tell the rules session that the witches hit the Gnaw very hard and that Kore's power is extremely strong.

**Still open for Chris:** the in-story reason for no faces (a working idea is in `1-spine.md`).
