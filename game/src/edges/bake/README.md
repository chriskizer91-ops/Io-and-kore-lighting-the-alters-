# The bake kit (`game/src/edges/bake/`)

How a wall-kit piece gets its proper model (CLAUDE.md, Models): a very detailed source model built in code (millions
of triangles), baked onto a light in-game model (a near and a far version sharing one texture layout), painted from
Chris's own texture photos. The rock face (`rockface`) is the first piece made this way.

## Making the next piece: one source file, one command
1. Write `pieces/<name>.mjs` (copy `pieces/rockface.mjs`). It exports:
   - `parts`: the shapes it is made of, each `radialPart({...})` from `lib.mjs` (a closed shape round an upright
     axis: slab, boulder, stump, stack, block; size, taper, slant, lean, turn, warp, how far it reaches below the
     ground, flat fracture `cuts`). Parts may overlap; what is shut inside another part is found and left flat.
     Deep changes of shape belong in the part (`cuts`, `warp`), not in `displace` (pushing more than about half a
     metre along the surface's direction folds it over itself).
   - `displace(p, n, level, part)`: how far (metres) to push the surface out at point `p` along its direction `n`.
     `level` is `'mid'` (the large shape: the in-game model follows it) or `'hi'` (everything, down to grain: only the
     maps carry it). Noise, cellular noise and the part's own upright frame (`part.local(p)`) are in `lib.mjs`.
   - `paint(s, photos)`: the colour at a point, from `s.p` (where), `s.n` (facing), `s.ao` (open to the sky),
     `s.cav` / `s.crev` (in a crack / a crevice), `s.conv` (on an edge), `s.part`. Use `triplanar(photo, p, n, metres)`
     for the photos; return `{ col, moss, over }` (`over`, if given, is laid over the colour by the `moss` share at
     its own set brightness; the rest is brought to `rockLuminance`, the valley's level).
   - `photos` (names in `tex/`), `budget` `{ near, far }` triangles, `maps` sizes, `atlas`, `spacing` (source detail),
     `detail` (the close-up grain, optional), `rockLuminance`, `maxEdge`, `uvTol`.
   - A new photo from Chris's packs (read only): `python3 src/edges/bake/bake.py --photo /home/claude/coven <name>`
     (copies it into `tex/` at 512 px).
2. From `game/`: `python3 src/edges/bake/bake.py <name>` (a minute or so; add `--quick` for a rough try in seconds).
   It writes `<name>.baked.js` here, and pictures of the maps into `.cache/<name>/` (`map_*.png`, `report.json`).
3. Hook it into `wallkit.js` PIECES (three lines, as `rockface` does): `baked: DATA, useBake: true`,
   `build(lod, kind, seed, more) { return bakedBuild(this, lod, kind, seed, more); }`,
   `material(kind) { return bakedPieceMaterial(this, kind); }`, and keep the old builder as `firstPass(...)`.
   `buildWall` then uses the bake and its material by itself. Rebuild: `node src/edges/build-test.mjs`.
4. Prove it: `kit-viewer.html#piece-<name>` (near and far), `-close`, `-clay` (normal map and occlusion only),
   `-maps`; `?game` for the game's own exposure. Pictures: `python3 src/edges/bake/tests/shots.py out=hash ...`;
   the source model itself: `python3 src/edges/bake/tests/source_shots.py out=<name>?clay` (or `?colour&near`).

## What the bake does (`bake.mjs`)
1. **Source model**: each part on a fine grid (`spacing`), pushed out by `displace(…, 'hi')` (1.5 cm for the rock:
   7 million triangles). Every grid point has a fixed (u, v) address on its part, and that address is the link
   between everything below.
2. **In-game models**: a quarter-detail copy (`displace(…, 'mid')`) collapsed edge by edge (quadric error, the altar
   skull's simplifier in `simplify.mjs`) to the near and the far budgets. Vertices keep their (u, v), so near and far
   share one texture layout. A collapse is refused if the texture would slide more than `uvTol` over the surface
   (rock: 15 to 25 cm near, 40 cm far), so bands and cracks stay where the source has them.
3. **Maps**, per texel, 2 × 2 samples each: the source's direction as a **tangent-space normal map** in the frame the
   game's shader builds from the near model (screen-space slopes of position and texture, as three.js does);
   **ambient occlusion** from rays through the source model as 8 cm voxels and against the ground; the **colour**
   from `paint()`; a **moss** mask (the red tint turns it to dust). Texels shut inside other parts are left flat.
4. **Packing** (`bake.py`): WebP data URLs (the normal map as two grey planes, x and y, which WebP keeps sharp),
   meshes quantised to 16 bits, all in `<name>.baked.js`.

## In the game (`baked.js`)
`bakedGeometry(data, lod)` (0 near, 1 far), `bakedMaterial(data, { kind })`. The material is lit as the valley's
props are (world.js `propMaterial`: the same moon and sky light from `GLSL`, the curse's colouring, `fogIt`), with
the baked normal map, occlusion on the sky light (and a little on the moon), the colour map, and close up (under
30 m) a fine tiling grain from the photo as a bump. Works on InstancedMesh. `kind: 'red'` is the Red Mesas' tint of
the same bake. On a phone the maps are drawn at half size. A game that never uses the wall kit does not carry the
bake's data (the bundler drops it).

## The rock face, in numbers
| | |
| --- | --- |
| Source model | 7,022,880 triangles: four slabs and two fallen blocks, with fracture faces, beds of uneven thickness (ledges, worn-back soft beds, partings), upright joints, a broken crag top, chipped facets at two sizes, hairline cracks, grain |
| Near model | 3,914 triangles (2,132 points); the texture slides at most 15 to 25 cm against the source |
| Far model | 592 triangles (380 points); at most 40 cm |
| Maps | colour 1024², normal 1024² (two planes), occlusion 512², moss 512², grain 256² (tiling); 29.6 texels a metre |
| Bytes | 834 KB in `rockface.baked.js` (maps 565 KB and meshes 60 KB before base64) |
| Bake time | about a minute on this machine (source 9 s, occlusion 5 s, maps 9 s, the rest simplifying) |
| Photos | `shared_rock_cliff`, `thorn_rock_mossy`, `wilds_boulder_stone`, `thorn_moss_ground` (Chris's texture packs) |

## Wood pieces (`lib_wood.mjs`)
Thin, long, bent and branching shapes, each a closed surface with a pole at each end, baked exactly as a radialPart:
`tubePart` (a limb round a bent centreline through control points: canes, roots, branches, moss strands, a lying log;
radius along it, a cross-section that may be flattened into a plank or a leaf, round or snapped ragged ends),
`columnPart` (an upright column: trunks, stumps; radius by angle and height, a ragged broken top round a hollow),
`discPart` (a thick disc on end: a root plate), and `surfacePart` under them all. `part.at(u, v)` says where on the
part a grid address is (metres along, angle round, radius), so grain, thorns and bark follow the wood; `alongPhoto`
lays a photo along a part by its own (u, v). Options the wood pieces use (small additions to `bake.mjs` and `lib.mjs`):
`displace` and `paint` are also handed u and v; `gain: 1` (paint gives its colours outright, no brightness matching);
per-part `minTris: { near, far }`; `far: false` leaves a small part out of the far model.

| Piece (source file) | Source | Near | Far | Texels a metre | Bytes | Bake |
| --- | --- | --- | --- | --- | --- | --- |
| Briar thicket (`thicket_briar`) | 3,714,336 | 5,094 | 812 | 65 (dome 39) | 840 KB | 32 s |
| Drowned thicket (`thicket_drowned`) | 3,494,592 | 4,574 | 888 | 95 (brash 57) | 643 KB | 21 s |
| Drowned stumps (`stumps`) | 3,369,312 | 1,584 | 294 | 74 | 505 KB | 24 s |
| Ancient trunk (`trunk`) | 3,078,432 | 5,726 | 946 | 21 (above 14 m 9, crown 7) | 579 KB | 22 s |
| Deadfall (`deadfall`) | 2,833,920 | 2,602 | 406 | 60 | 437 KB | 16 s |
