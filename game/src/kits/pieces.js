// The region kits' baked pieces, for the viewer (each region imports only its own: places/<id>.js).
import SIZES from './sizes.js';
import REEDBED from './bake/reedbed.baked.js';
import BULRUSH from './bake/bulrush.baked.js';
import PEATBANK from './bake/peatbank.baked.js';
import LILYPADS from './bake/lilypads.baked.js';
import RUINHOUSE from './bake/ruinhouse.baked.js';
import RUINROOF from './bake/ruinroof.baked.js';
export const KIT = {
  reedbed: { title: 'Reed bed', data: REEDBED, width: 2.8, water: 0.3 },
  bulrush: { title: 'Bulrushes', data: BULRUSH, width: 1.6, water: 0.35 },
  peatbank: { title: 'Peat bank', data: PEATBANK, width: 4.6, water: 0.25 },
  lilypads: { title: 'Lily pads', data: LILYPADS, width: 2.4, water: -0.004 },
  ruinhouse: { title: 'Ruined house', data: RUINHOUSE, width: 10 },
  ruinroof: { title: 'Ruined roof', data: RUINROOF, width: 6 },
};
for (const [k, v] of Object.entries(KIT)) v.bytes = SIZES[k] || 0;
