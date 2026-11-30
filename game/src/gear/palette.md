# Where the bangles' and charms' colours come from

Like the blades (`../blades/palette.md`), the bangles and charms are painted from Chris's lore art
(`docs/reference/art/`, used for colour only, never pasted into the game), the blades' own palette (brass, bone, red
thread, leather, steel, gold inlay: `PAL` in `../blades/bladekit.js`) and the colours the woven blades already took from
the pieces they are woven from (pearl-shell, antler, turquoise, amber).

New colours measured for this kit (a small patch of the art: mean, the darkest tenth, the lightest tenth):

| Surface | Measured from | Mean | Dark | Light | Used for |
| --- | --- | --- | --- | --- | --- |
| Candle flame | the tall candle (star-stone art) | #c89e8f | #855d65 | #fdfcf7 | the ember bangle's coal, the lamp bead, the heart ember's glow |
| Candle wax | the purple candles (star-stone art) | #50364a | #24161c | #9f6d90 | (kept for the later altar looks) |
| Star stone | the stone table (star-stone art) | #272020 | #0c0b0e | #634d44 | the hagstone's dark flecks |
| Scrying water | the bowl (star-stone art) | #88a4a0 | #405455 | #e2f2ee | the lens shard's sea-green glass |
| Black glass | the starry jar (star-stone art) | #5f5765 | #15151e | #b2a0a1 | (kept for the later altar looks) |
| Wisteria | the blossoms (star-stone art) | #745476 | #1b1422 | #ca9ebe | (kept for the later altar looks) |
| Moon | the moon (star-stone art) | #4c5369 | #2c364b | #7b7d8e | the rime bangle's cold shadow |
| Io's beads | her bracelet beads (star-stone art) | #382625 | #150d0f | #895d4c | the bead on every charm's thread (so it matches her bracelets) |
| Bell bronze | the bell Kore rings (thread-table art) | #91583e | #613529 | #d59c72 | the drowned coin's bronze, the belfry clapper's rust |
| Root wood | the roots under the stone (star-stone art) | #211a1f | #09080c | #513c45 | the root bangle, the ten-root bangle's dark wood |

The rest are chosen to match what the lore says each piece is (`docs/lore/4-things-to-find.md`): straw gold for the
wheat plait, eel-green for the cord, grey-blue for the barnacled band, frost white for the rime, red clay with a
turquoise glaze for the Red Mesas' whistle, amber glass for the owl's eye. The values are `GPAL` in `trinkets.js`.
