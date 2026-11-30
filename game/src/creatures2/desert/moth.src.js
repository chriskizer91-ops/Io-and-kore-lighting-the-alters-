// Source model: the desert moth of the Glass Desert: the recolour the master list asks for, of the Gloam Moth's shape as
// the creatures session rebuilt it (the marsh lantern, mirrormere/dragonfly.src.js, unchanged): pale sand-and-ash wings
// with glassy blue eye-spots that catch the moon, a soft fuzz, a lantern dimmed to moonlight.
import { make as dragonfly } from '../mirrormere/dragonfly.src.js';
import { reshape } from '../common/reshape8.src.js';
import { sst, n3, fbm } from '../common/paint.js';
import { hex, cmix } from '../common/noise.js';
export function make() {
  const def = dragonfly(true); // the marsh lantern's shape
  const sand = hex('#d8c4a0'), ash = hex('#8a7e70'), dusk = hex('#5a5048'), spotRing = hex('#2a2420'), spotGlass = hex('#9ad8e8'), fuzz = hex('#efe4d0'), lamp = hex('#e8f0ff');
  const eye = (c, s) => Math.hypot((c.P[0] * s - 0.36), c.P[2] - 0.05);
  reshape(def, {
    paint: (c, name) => {
      if (name.startsWith('fw')) { const s = name.endsWith('-1') ? -1 : 1, d = eye(c, s); let col = cmix(dusk, sand, sst(0.0, 0.8, c.v) * 0.8 + 0.2 * n3(c.x * 50, c.y * 50, c.z * 50));
        col = cmix(col, ash, 0.35 * sst(0.4, 0.8, n3(c.x * 120, c.y * 120, c.z * 120))); col = cmix(col, spotRing, sst(0.05, 0.04, d)); col = cmix(col, spotGlass, sst(0.04, 0.028, d)); col = cmix(col, hex('#e8f8ff'), sst(0.014, 0.006, d)); return col; }
      if (name.startsWith('hw')) return cmix(cmix(ash, sand, sst(0.1, 0.7, c.v)), dusk, 0.25 * sst(0.4, 0.8, n3(c.x * 80, c.y * 80, c.z * 80)));
      if (name === 'thorax' || name === 'headM') return cmix(fuzz, ash, 0.25 * n3(c.x * 60, c.y * 60, c.z * 60) + 0.1);
      if (name === 'abdomen') return cmix(fuzz, lamp, sst(0.5, 0.9, c.v));
      if (name.startsWith('ant')) return hex('#b8a890');
      return null;
    },
  });
  // the eye-spots glow faintly blue (they catch the moon); the lantern is moonlight, dimmer than the fen's
  for (const p of def.parts) {
    if (p.name.startsWith('fw')) { const s = p.name.endsWith('-1') ? -1 : 1; p.glow = c => sst(0.04, 0.026, eye(c, s)) * 0.6; }
    if (p.name === 'abdomen') p.glow = c => sst(0.55, 0.95, c.v) * 0.55;
  }
  def.name = 'Desert moth';
  return def;
}
