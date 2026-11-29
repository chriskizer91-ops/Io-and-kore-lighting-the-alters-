# Slip: deer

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
