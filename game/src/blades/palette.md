# Where the blades' colours come from

The blades are painted from Chris's lore art (`docs/reference/art/`, used for colour only, never pasted into the game) and
the witches' own colours in `game/src/chars.js`. Each colour below was measured from a small patch of the art
(mean, and the darkest and lightest tenth), then used as the base, shadow and highlight of a painted surface.

| Surface | Measured from | Mean | Dark | Light | Used for |
| --- | --- | --- | --- | --- | --- |
| Brass | the bell Kore holds (star-stone art) | #795c4e | #2c201c | #cda696 | bolsters, ferrules, collars, bells, the hook plate |
| Brass | Io's hat crescents | #62413f | #1e0b13 | #c69a8b | the crescent pommel |
| Gold inlay | the ten-pointed star inlay on the stone | #64514e | #32292e | #c49c7e | engraved stars and moons (with the witches' gold #d8a64c) |
| Bone | the horned skull, lit side | #a78b8f | #6a555d | #ddbcb8 | Io's grip, the scythe's vertebra rings, grip peg and collar |
| Bone | the horned skull, shadow | #6c5250 | #18161a | #d4a497 | bone cracks and grain |
| Horn | the skull's horns | #39333d | #1c181f | #5e4b55 | Kore's blackened steel, the scythe's horned collar |
| Red thread | the thread spool | #481d28 | #1c0810 | #914353 | every thread wrap and lashing |
| Leather | Kore's belt (thread-table art) | #422321 | #241112 | #743530 | Io's sheath, Kore's grip and strap |
| Leather | Kore's pouch | #3e2420 | #1e1110 | #59362e | darker leather, tooling |
| Moon | the moon (star-stone art) | #363e52 | #1f2637 | #5b6176 | the cool shadow in Io's moon-silver steel |

## The woven blades (`woven.js`)
Each woven blade takes its colours from the two pieces it is woven from, so it reads as the child of both:
- **Tide Crescent:** the Heron-Bill Knife's grey-blue steel (#7a8ea6, from #8a98a8) and its pearl dots, the moon-silver
  of Io's first knife on the bolster and ferrule; the Pearl-Shell Bangle as mother-of-pearl (cream #e4dde6 with pink
  #efd2de, blue #b8c6de and green sheen) on the guard and the grip's scales, bound in sea-blue thread (#24466e).
- **Antler Scythe:** the Wolf's-Tooth Scythe's smoke-dark steel (#34303a, a shade lighter than its #222024) with its
  teeth and chevrons; the Antler Bangle as shed elk antler (grey-brown #a8927a, grooves #4e3c2c, polished tips
  #f4ecdc); Northwood's black pine (#171214) with amber resin (#e08a26), from the Northwood altar's own touch; Kore's
  red thread (`PAL.thread`) on the lashings.
- **Noon Crescent:** the Sun-Bronze Knife's bronze (#c08a40), turquoise (#3ab0a8) and red leather (#7a3024); the
  Glass Knife's clear glass (#dbe7f2 to white) as the cutting edge and its sand cord (#b8986a) round the grip.
