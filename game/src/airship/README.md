# The airship: Noi, his ship, and travelling between the eleven places

Made by the `airship` slip (`docs/slips/airship.md`, report at its top).

| File | What it is |
| --- | --- |
| `index.js` | `Airship`: the landing spot, the ship coming down, talking to Noi, boarding, lifting away, and arriving by airship |
| `ship.js` | Noi's ship (Coven's Skiff, much-mended: bow lamp always lit, sunstone glow, sway, flag, gangplank) |
| `noi.js` | Noi, the Grey Hat (Coven's model) in his grey coat: face always in his brim's shadow; stands, fidgets, greets, beckons, talks, walks |
| `landing.js` | The landing post and lamp (one per place) |
| `places.js` | The eleven places in story order, each one's page and landing spot, which can be chosen, and Noi's lines |
| `travel.js` | The ticket: carries every save from one page to the next (in the link and in the browser's storage) |
| `noi-data.js`, `skiff-data.js` | Baked data (do not edit): `tools/bake_noi.py`, `tools/make_ship_data.mjs`, from Coven (read only) |
| `coat-data.js` | Noi's grey coat (do not edit): `tools/make_coat.py`, fitted to him, detail baked from a 2-million-triangle coat |
| `test-valley.js`, `standin.js`, `viewer.js` | The three pages: the valley with the airship, the stand-in region, the model viewer |
| `build.mjs` | `node src/airship/build.mjs` (from `game/`) writes `play/airship-test.html`, `airship-standin.html`, `airship-viewer.html` |

Tests: `tools/tests/airship/` (`valley_board.py`, then `journey.py`; `roundtrip.py` for a phone and flying home;
`noi_close.py` for close pictures of Noi in the valley).
