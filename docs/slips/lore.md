# lore: the game's lore and the master list of everything to model

Branch: `slip/lore` (from `main`)      Written: November 28, 2026 by the hub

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
