# creatures: beasts and entities for regions 2 to 4

Branch: `slip/creatures` (from `main`)      Written: November 27, 2026 by the hub

## The job
Each region needs its own wildlife to calm and its own entities to fight. Start with regions 2 to 4: Mirrormere
(lake in a pine crater), Bogmire Fen (reed fen and rivers), the Heartwood (mixed old forest, small lakes, ruined
towns with strange light). See `docs/regions.md`, `docs/design.md` and `docs/decisions.md`. No people: this game has
no townsfolk.

- **Beasts** are real animals of that land with the entities' corruption in them. Each has a corrupted look and a
  freed look (same model; the corruption is threads, colour and glow). When freed it makes a thank-you gesture, then
  goes back to normal wild life (grazing, wading, roosting...).
- **Entities** are beings from another dimension consuming this one: not animals, and nothing like them. Each region
  has small ones and one great one. Make them strange and frightening in a beautiful way, built of knotted glowing
  threads around something that shouldn't be here.
- Chris wants the best-looking creatures. The game already has his Aethermoor M7 creatures (`game/src/m7.js`,
  `m7data.js`); reuse or recolour where they fit, and say which. Chris will choose which more come over from M7.

Proposal to start from (Chris may change it): Mirrormere: herons, otters, a lake elk; Bogmire: giant frogs, eels,
marsh lanterns (glowing moths); Heartwood: deer, owls, badgers, a great antlered stag. One great beast per region becomes a
spirit Io can call once freed.

## Models
`CLAUDE.md`'s model rules apply to every one: Opus 5.5 at high or extra-high effort, a very detailed model (a
million triangles or more) baked onto a game model, painted from images that already exist, a viewer page and
screenshots before anything goes into the game. Each needs: stand, walk or swim, run, attack, flinch, calmed,
thank-you, and its normal wild life loop.

## Lore first
If `slip/lore` has been pushed (or merged), read `docs/lore/` and `docs/assets.md` on it before you start: it names
the creatures, entities, altar pieces, gear and ruins, and says which models to reuse. Where it disagrees with this
slip, the lore wins, unless `docs/decisions.md` says otherwise.

## You own
- `game/src/creatures2/<region>/` (new), and `play/creatures-viewer.html` (new).

## Done means
- The viewer with every creature, corrupted and freed, each move playable.
- A table per creature: height, triangles, MB, moves, how it is calmed or cut loose.
- Screenshots from the viewer: each creature close up, corrupted and freed, day and night.
- A list for Chris of choices only he can make.
- Hooks for the hub.
