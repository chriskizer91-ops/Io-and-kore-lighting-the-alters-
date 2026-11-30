// The region kits' baked pieces, for the viewer (each region imports only its own: places/<id>.js).
import SIZES from './sizes.js';
import REEDBED from './bake/reedbed.baked.js';
import BULRUSH from './bake/bulrush.baked.js';
import PEATBANK from './bake/peatbank.baked.js';
import LILYPADS from './bake/lilypads.baked.js';
import RUINHOUSE from './bake/ruinhouse.baked.js';
import RUINROOF from './bake/ruinroof.baked.js';
import WHEAT from './bake/wheat.baked.js';
import CORN from './bake/corn.baked.js';
import HEDGEROW from './bake/hedgerow.baked.js';
import BARN from './bake/barn.baked.js';
import WINDMILL from './bake/windmill.baked.js';
import SEACLIFF from './bake/seacliff.baked.js';
import SHINGLE from './bake/shingle.baked.js';
import FALLENPINE from './bake/fallenpine.baked.js';
export const KIT = {
  reedbed: { title: 'Reed bed', data: REEDBED, width: 2.8, water: 0.3 },
  bulrush: { title: 'Bulrushes', data: BULRUSH, width: 1.6, water: 0.35 },
  peatbank: { title: 'Peat bank', data: PEATBANK, width: 4.6, water: 0.25 },
  lilypads: { title: 'Lily pads', data: LILYPADS, width: 2.4, water: -0.004 },
  ruinhouse: { title: 'Ruined house', data: RUINHOUSE, width: 10 },
  ruinroof: { title: 'Ruined roof', data: RUINROOF, width: 6 },
  // lands5: Northwood, Harvest Downs, the Stormwall
  wheat: { title: 'Wild wheat', data: WHEAT, width: 3.6 },
  corn: { title: 'Old corn', data: CORN, width: 3 },
  hedgerow: { title: 'Hedgerow', data: HEDGEROW, width: 10.5 },
  barn: { title: 'Great barn', data: BARN, width: 15 },
  windmill: { title: 'Windmill', data: WINDMILL, width: 13 },
  seacliff: { title: 'Sea cliff', data: SEACLIFF, width: 26 },
  shingle: { title: 'Shingle bank', data: SHINGLE, width: 7.5, water: 0.05 },
  fallenpine: { title: 'Fallen pine', data: FALLENPINE, width: 14.5 },
};
for (const [k, v] of Object.entries(KIT)) v.bytes = SIZES[k] || 0;
