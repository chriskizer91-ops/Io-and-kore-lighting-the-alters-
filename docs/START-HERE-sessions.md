# Io & Kore: Eleven Altars — how to start a work session

(This is the page to put in the claude.ai project's knowledge for this game. It is kept here too, so nothing lives
only in a project.)

The game lives in the GitHub repo **chriskizer91-ops/Io-and-kore-lighting-the-alters-**. The repo is the source of
truth: `CLAUDE.md` holds the rules, `docs/decisions.md` Chris's decisions, `docs/design.md` the design in order,
`docs/regions.md` the eleven places, `docs/lore/` the story, `docs/assets.md` every model to build, and `docs/slips/`
one work order per session.

The prompts, each with a Copy button: https://claude.ai/artifact/FsLLT3YtPwXdCu4bvDPUkK

## Who is who
- **The hub** is Chris's main conversation for this game. Only the hub merges work into the game, keeps the board
  and records decisions.
- **Work sessions** each do one slip, on their own branch, and never touch `main`.

## Starting a work session
Open a new conversation in the project (Opus 5.5, high effort; extra-high for model building if usage allows) and
paste the line for its slip:

"You're a work session for Io & Kore: Eleven Altars. Attach the GitHub repo chriskizer91-ops/Io-and-kore-lighting-the-alters- with push access and clone it. Read CLAUDE.md, docs/BOARD.md, docs/decisions.md, docs/design.md and docs/regions.md, then do docs/slips/<name>.md on the branch slip/<name>. Tell me in plain words when it's done."

| Slip | State (November 29) |
| --- | --- |
| `rules` | running |
| `regionkit` | running |
| `lore` | done, merged into `main` |
| `edges`, `altars`, `blades`, `airship`, `creatures` | start Sunday, together; they read `docs/lore/` first |

## When a session finishes
1. It writes its report in its slip, pushes its branch, and tells Chris what to look at.
2. Chris tells the hub, for example: "rules is done."
3. The hub merges it, tests it in the game, and shows Chris screenshots and numbers.

## The plan in short
- **The game:** Io & Kore: Eleven Altars, in eleven chapters (I Curse of the Moonwood ... XI The Eleventh Altar).
  An alternate timeline of Chris's world. No character's face is ever shown.
- **The story:** the Home Isle is the last place still keeping watch on the sky. On their walkabout, Io and Kore are
  in the Moonwood when the Starfall comes. The Gnaw are stealing the world's Heartfire; the eleven great altars have
  gone dark; the two witches set out to light them again.
- **Eleven places:** ten regions with one great altar each, and the Heartisle with the greatest. Shapes fit the land
  on one triangle budget. Nature and ruins only: Grey Hat (Noi), the airship's captain, is the one friendly face.
- **Levels are altars**, built by both witches together; little table altars are the save points.
- **Two witches only**, yin and yang, skilled with ritual blades as well as magic. Real-time combat only.
