// Hearthstone Keep's baked pieces (bake/pieces/*.mjs, baked by bake/bake.py), for the viewer and the region.
import SIZES from './sizes.js';
import CURTAIN from './bake/curtain.baked.js';
import CURTAIN_B from './bake/curtain_b.baked.js';
import CURTAIN_GATE from './bake/curtain_gate.baked.js';
import TOWER from './bake/tower.baked.js';
import TOWER_BROKEN from './bake/tower_broken.baked.js';
import HALLWALL from './bake/hallwall.baked.js';
import HALLWALL_RUIN from './bake/hallwall_ruin.baked.js';
import HALLDOOR from './bake/halldoor.baked.js';
import KEEPTOWER from './bake/keeptower.baked.js';
import STATUEHALL from './bake/statuehall.baked.js';
import CAUSEWAY from './bake/causeway.baked.js';
export const PIECES = {
  curtain: { title: 'Curtain wall (one stretch of the ring)', data: CURTAIN },
  curtain_b: { title: 'Curtain wall (its walk whole)', data: CURTAIN_B },
  curtain_gate: { title: 'The gate (the north stretch of the ring)', data: CURTAIN_GATE },
  tower: { title: 'Tower (whole)', data: TOWER },
  tower_broken: { title: 'Tower (broken)', data: TOWER_BROKEN },
  hallwall: { title: 'Great hall, a wall and its window', data: HALLWALL },
  hallwall_ruin: { title: 'Great hall, a broken wall', data: HALLWALL_RUIN },
  halldoor: { title: 'Great hall, the north wall and its door', data: HALLDOOR },
  keeptower: { title: 'The keep tower', data: KEEPTOWER },
  statuehall: { title: 'Hall of hats and veils (one bay)', data: STATUEHALL },
  causeway: { title: 'The drowned causeway (one length)', data: CAUSEWAY },
};
for (const [k, v] of Object.entries(PIECES)) v.bytes = SIZES[k] || 0;
