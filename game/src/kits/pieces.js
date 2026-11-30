// The region kits' baked pieces, for the viewer (each region imports only its own: places/<id>.js).
import SIZES from './sizes.js';
import REEDBED from './bake/reedbed.baked.js';
import BULRUSH from './bake/bulrush.baked.js';
import PEATBANK from './bake/peatbank.baked.js';
import LILYPADS from './bake/lilypads.baked.js';
import RUINHOUSE from './bake/ruinhouse.baked.js';
import RUINROOF from './bake/ruinroof.baked.js';
// (lands8) Frostcrown Peaks, the Red Mesas, the Glass Desert
import SNOWDRIFT from './bake/snowdrift.baked.js';
import ICEWALL from './bake/icewall.baked.js';
import CREVASSE from './bake/crevasse.baked.js';
import CANYONWALL from './bake/canyonwall.baked.js';
import BUTTE from './bake/butte.baked.js';
import CLIFFDWELLING from './bake/cliffdwelling.baked.js';
import SUNTEMPLE from './bake/suntemple.baked.js';
import GLASSDUNE from './bake/glassdune.baked.js';
import GLASSSHARDS from './bake/glassshards.baked.js';
import SCRUB from './bake/scrub.baked.js';
export const KIT = {
  reedbed: { title: 'Reed bed', data: REEDBED, width: 2.8, water: 0.3 },
  bulrush: { title: 'Bulrushes', data: BULRUSH, width: 1.6, water: 0.35 },
  peatbank: { title: 'Peat bank', data: PEATBANK, width: 4.6, water: 0.25 },
  lilypads: { title: 'Lily pads', data: LILYPADS, width: 2.4, water: -0.004 },
  ruinhouse: { title: 'Ruined house', data: RUINHOUSE, width: 10 },
  ruinroof: { title: 'Ruined roof', data: RUINROOF, width: 6 },
  snowdrift: { title: 'Snow drift', data: SNOWDRIFT, width: 8, ground: '#4a5068' },
  icewall: { title: 'Ice wall', data: ICEWALL, width: 15, ground: '#4a5068', shine: true },
  crevasse: { title: 'Crevasse', data: CREVASSE, width: 17, ground: '#4a5068', shine: true },
  canyonwall: { title: 'Canyon wall', data: CANYONWALL, width: 16, ground: '#3a2018' },
  butte: { title: 'Butte', data: BUTTE, width: 11, ground: '#3a2018' },
  cliffdwelling: { title: 'Cliff dwelling', data: CLIFFDWELLING, width: 18, ground: '#3a2018' },
  suntemple: { title: 'Sun temple ruin', data: SUNTEMPLE, width: 22, ground: '#3a2018' },
  glassdune: { title: 'Glass dune', data: GLASSDUNE, width: 14, ground: '#3a2c1c', shine: true },
  glassshards: { title: 'Glass shards', data: GLASSSHARDS, width: 6, ground: '#3a2c1c', shine: true },
  scrub: { title: 'Desert scrub', data: SCRUB, width: 2.2, ground: '#3a2c1c' },
};
for (const [k, v] of Object.entries(KIT)) v.bytes = SIZES[k] || 0;
