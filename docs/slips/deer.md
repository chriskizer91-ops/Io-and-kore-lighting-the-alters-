# Slip: deer

## Report for the hub (November 29, 2026, the `deer` session)

**Done** on branch `slip/deer`. Open **`play/creatures-viewer.html`** and pick any of the five from the list (name at
the top). Built by Opus 5.5 at high effort.

### What was built
- **One new deer body** (`game/src/creatures2/common/deer.src.js`) on the four-legged kit's bones: a long neck held up,
  a wedge-shaped head with a narrow muzzle and a soft black nose, big cupped ears, large dark eyes with a gland in
  front, a deep chest and a tucked waist, long slim legs with a real knee, a high hock with its point behind, thin
  cannons, fetlocks, dewclaws and pointed cloven hooves, and a short tail over a pale rump patch.
- **A very detailed source model, 1.51 million triangles, baked onto a 24,522-triangle game model**: sleek short hair
  as a normal map, shadowing worked out by firing rays, the painting, the curse veins.
- **Painted from the Rot-Stag's own texture**: its short stiff strokes (as before) and one more cut of its long
  hanging strokes for the manes (`tools/swatches.py`, `fur4`), in the colours the creatures session chose with Chris.
- **Five animals on it, one file for all five** (`common/deer.data.js`): three coats (red deer, lake elk, the Hart),
  a mane that thickens the neck and hangs a fringe from the throat (none on the hind, a little on the cow, full on the
  stag, bull and Hart), and a darker neck where the mane grows (the stag, the bull).
- **The antlers as they were**, moved onto the new skull: the lyre (stag), the swept-back beam with the dagger tine
  (bull), the grove with its birches, moss and nest (the Elder Hart, unchanged as Chris asked).
- **Moves**, same names as before: stand, walk, run, attack (the stag, bull and Hart charge antlers down; the hind and
  cow now rear up and strike down with their forefeet, as real hinds fight), flinch, calmed, thank-you (now a real
  kneel: forefeet folded under, head and antlers lowered) and wild life (grazing, the nose down in the grass).

### Pictures (`docs/slips/deer/`)
- `lineup.jpg`: all five, side on.
- `<key>_before_after.jpg` for `deerhind`, `deerstag`, `elkcow`, `elkbull`, `elderhart`: the old Rot-Stag version
  above, the new body below, side on and three-quarter, the same camera.
- `<key>_moves.jpg`: stand, run, attack, calmed (corrupted, at night), thank-you and grazing (freed, by day).
- `clay_body.jpg`, `clay_head.jpg`: the source model, the plain game model, and the game model wearing the bake.
- `phone.jpg`: the stag in the viewer on a phone screen.

### The numbers
| Animal | Game model now (today) | Change | Baked from | Height now (today) | Its own data |
| --- | --- | --- | --- | --- | --- |
| Red deer (hind) | 24,522 (26,196) | -6.4% | 1.5 million | 1.6 m (1.5 m) | the shared body |
| Red deer (stag) | 32,098 (33,772) | -5.0% | 1.5 + 1.2 million | 2.6 m (2.7 m) | the shared body + antlers 0.36 MB |
| Lake elk (cow) | 24,522 (26,196) | -6.4% | 1.5 million | 2.0 m (1.9 m) | the shared body |
| Lake elk (bull) | 34,774 (36,448) | -4.6% | 1.5 + 1.2 million | 3.6 m (3.7 m) | the shared body + antlers 0.40 MB |
| The Elder Hart | 43,782 (45,456) | -3.7% | 1.5 + 3.0 million | 10.1 m (10.4 m) | the shared body + antlers 2.03 MB |

- **File size.** The shared deer body is **1.17 MB** (1,202 KB) for all five. Today they borrow Chris's Rot-Stag
  model from `game/src/m7data.js`, which is **1.21 MB** (1,243 KB) on its own, so the new body is a little smaller than
  the model it replaces. The viewer grows from 25.93 MB to 27.11 MB (+1.18 MB) only because the Rot-Stag stays in
  Chris's M7 file: the home valley's own Rot-Stag still uses it. In a one-file-per-region build (the creatures
  report's hook 3), **Mirrormere no longer needs Chris's M7 file at all** (the elk were its only M7 creatures), which
  saves its 3.5 MB there; the Heartwood still needs it for the pine marten, Bogmire for the bogcap.
- Every animal is within 10% of today's triangles (3.7% to 6.4% fewer) and within 6% of today's height (the hind and cow 6% taller with their ears up, the three antlered ones 3% shorter).

### Hooks for the hub
- **None needed.** The keys, names, moves and calls are the same as before: `preload([...keys])`, `makeNow(key)`,
  `play(move)`, `update(dt)`, `setLook(cursed)`. `game/src/main.js` and `world.js` were not touched.
- The creatures report's other hooks still apply (night brightness `{ bright: 1.6 }`, one file per region).

### Anything Chris must decide
- The **hind's and cow's attack** is new: they rear up and strike with their forefeet (real hinds fight that way)
  instead of lunging. Keep it, or go back to the lunge?

### What is left
- The creatures slip's own pictures (`docs/slips/creatures/deerhind.jpg` and the rest) still show the Rot-Stag
  bodies; this slip's pictures replace them.

### Files (all in `game/src/creatures2/`)
- New: `common/deer.src.js` (the source), `common/deer.data.js` (the baked body), `common/deer.js` (builds an animal
  from its row), `tools/deerpack.py`.
- Changed: the five deer rows of `catalog.js`; `defs.js` (three bake entries); `index.js` (builds deer);
  `common/anim.js` (the hinds' strike, the kneel, the deer's grazing; nothing changed for the other beasts);
  `tools/bake.mjs` (can bake a morph), `tools/swatches.py` (the long-stroke cut), `tools/clay.js` (proof pictures of
  the deer); `README.md`. Rebuilt: `play/creatures-viewer.html`.

---

Branch `slip/deer`. Model build: Opus 5.5 at high or extra-high effort.

## The job
Chris (Nov 29): build a proper deer body. The red deer, the lake elk and the Elder Hart are still Chris's Rot-Stag
underneath: a short neck and a beak-like face, so up close they read a little like sheep. Give them a real deer body.

1. **One new deer body** from the four-legged kit in `game/src/creatures2/common/`: a long neck, a narrow muzzle with
   a soft nose, big ears, a deep chest, slim legs with proper hocks and small hooves, a short tail. By `CLAUDE.md`'s
   model rules: a very detailed source (a million triangles or more, about 1.5 million is the creatures slip's
   suggestion) baked onto the game model, painted from the Rot-Stag's own texture and the colours the creatures
   session already chose (elk dark in the neck and head, tan body, cream rump; red deer coats as they are).
2. **Five animals on it:** red deer hind and stag, lake elk cow and bull, and the Elder Hart (keep its grove of leaves:
   Chris likes it). The antlers the creatures session made go on the new skulls as they are.
3. **Their moves** on the new body: stand, walk, run, attack (antlers down for the males), flinch, calmed, thank-you,
   wild life. Same names as now, so nothing else has to change.
4. Keep each animal about the size it is now in the game (triangles within 10% of today's numbers in
   `docs/slips/creatures.md`), and no bigger file than today's.

Chris's M7 files are read only (`chriskizer91-ops/coven-of-the-moon-faire` and his other repos are never written).

## Read first
`docs/slips/creatures.md` (its report, the table of every creature, and "What is left"), `docs/decisions.md`,
`game/src/creatures2/README.md`, `docs/lore/` for where each animal lives.

## You own
- `game/src/creatures2/` (the deer, elk and Elder Hart files, and the kit if the body needs a new part).
- `play/creatures-viewer.html` (rebuilt with the new animals).
- Pictures in `docs/slips/deer/`.

## Done means
- Viewer screenshots of all five, side on and three-quarter, beside the old Rot-Stag version (before and after).
- A strip of each animal's moves (stand, run, attack, calmed, thank-you).
- Source and game triangles, and file size, for each.
- No faces: animals are fine, but no character's face is ever shown.
- Report for the hub at the top of this slip; hooks for the hub if anything outside your folder must change.
