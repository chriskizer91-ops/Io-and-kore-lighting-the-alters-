// Source model: the mountain goat of Frostcrown Peaks (a shaggy white coat painted with the Hoarmantle's long hanging
// strokes, a beard, short black dagger horns, a hump over the shoulders, short sturdy legs in long-haired "trousers"),
// and its recolour, the bighorn sheep of the Red Mesas (a sleek brown coat, a white rump, belly and muzzle, the great
// curled horns). Built on the deer session's body (common/deer.src.js, unchanged): its bones, knees, hocks, hooves, eyes
// and ears, reshaped here (shorter legs, a deeper barrel, a thicker neck) with common/reshape8.src.js.
import { make as deerBody } from '../common/deer.src.js';
import { reshape, bump } from '../common/reshape8.src.js';
import { loft, blob, table } from '../common/model.js';
import { fur, sw, sst, n3, fbm, clamp, cell2 } from '../common/paint.js';
import { hex, cmix } from '../common/noise.js';
const { sin, cos, abs, max, min, PI } = Math;
export function make(kind = 'mountain') {
  const BH = kind === 'bighorn';
  const C = BH ? { coat: hex('#7c5c42'), back: hex('#634632'), belly: hex('#efe6d6'), rump: hex('#f4efe4'), leg: hex('#4a3626'), legBack: hex('#e8e0d0'), muzzle: hex('#e8dfcf'), face: hex('#6e5240'), horn: hex('#a08a64'), hornD: hex('#5c4a32'), earIn: hex('#e8dccb') }
    : { coat: hex('#f1ede3'), back: hex('#e9e3d5'), belly: hex('#f5f1e9'), rump: hex('#f1ede3'), leg: hex('#e4ddcd'), legBack: hex('#e4ddcd'), muzzle: hex('#ece7db'), face: hex('#eeeadf'), horn: hex('#1e1c1a'), hornD: hex('#0b0a09'), earIn: hex('#e8dcd0') };
  // the shape: legs shorter, a hump over the withers (the goat), everything above the legs drops with them
  const drop = BH ? 0.07 : 0.16, legTop = 0.7;
  const warp = P => { const [x, y, z] = P; const hump = BH ? 0 : 0.075 * bump(z, 0.28, 0.2) * sst(0.95, 1.12, y) * sst(0.2, 0.0, abs(x) - 0.05);
    return [x, y - drop * min(1, y / legTop) + hump, z]; };
  const W = (x, y, z) => warp([x, y, z]);
  const def = deerBody('red', { mane: BH ? 0.45 : 1, edge: 0.0162 });
  // the coat: by place on the body (warped space), with the strokes of Chris's own creatures
  const strokes = (c, name, s, k) => 1 + k * (0.5 * (sw(name, c.a * s, c.l * s * 0.5) + sw(name, c.a * s * 0.71 + 3.7, c.l * s * 0.38 + 1.3)) - 0.62);
  const coat = (c, part) => {
    const up = c.N[1], y = c.y, z = c.z;
    let col = cmix(C.coat, C.back, sst(0.3, 0.95, up));
    col = cmix(col, C.belly, sst(-0.2, -0.75, up) * (part === 'torso' ? 1 : 0.5));
    if (part.startsWith('leg')) { col = cmix(col, C.leg, sst(0.75, 0.45, y + drop) * (BH ? 1 : 0.4)); if (BH) col = cmix(col, C.legBack, 0.8 * sst(0.2, 0.7, -c.N[2]) * sst(0.62, 0.3, y + drop) * sst(0.06, 0.2, y)); }
    if (BH && part === 'torso') col = cmix(col, C.rump, sst(-0.42, -0.55, z) * sst(-0.2, -0.75, c.N[2]) * sst(0.62, 0.72, y + drop)); // the white rump patch
    if (BH && part === 'tail') col = C.back;
    if (part === 'head') { col = cmix(col, C.face, 0.6); col = cmix(col, C.muzzle, sst(0.62, 0.9, c.v)); }
    if (part === 'jawLo') col = cmix(C.face, C.muzzle, 0.7);
    if (part.startsWith('ear')) col = cmix(C.face, C.earIn, sst(0.2, -0.6, cos(c.th)) * 0.8);
    const k = BH ? strokes(c, 'fur3', 7, 0.3) : strokes(c, 'hair', 2.4, 0.55);
    col = [col[0] * k, col[1] * k, col[2] * k];
    return cmix(col, C.back, 0.08 * n3(c.x * 20, c.y * 20, c.z * 20));
  };
  // the goat's long hair: hanging locks (the Hoarmantle's strokes) with fine strands along them
  const shag = (c, L) => L * (0.45 * n3(c.a * 900, c.l * 60, 1) + 0.25 * n3(c.a * 2200, c.l * 150, 2) + 0.55 * (sw('hair', c.a * 2.6, c.l * 1.6) - 0.6) + 0.35 * n3(c.a * 70, c.l * 7, 3));
  const COAT = ['torso', 'neck', 'head', 'jawLo', 'ear', 'legF', 'legB', 'tail'];
  reshape(def, {
    warp, glowOff: true,
    rad: BH ? { torso: 1.08, neck: 1.1, head: 1.06, ear: 0.82, legF: v => 1 + 0.1 * sst(0.4, 0.05, v), legB: v => 1 + 0.08 * sst(0.4, 0.05, v) }
      : { torso: (v, th) => 1.13 + 0.06 * max(0, -sin(th)), neck: 1.12, head: 1.04, ear: 0.72, legF: v => 1 + 0.55 * sst(0.5, 0.08, v), legB: v => 1 + 0.45 * sst(0.45, 0.08, v), tail: 1.3 },
    paint: (c, name) => COAT.some(n => name.startsWith(n)) ? coat(c, name) : null,
    detail: BH ? undefined : (c, name, d0) => {
      if (name === 'torso' || name === 'neck') return shag(c, 0.011) * sst(0.0, 0.08, c.v);
      if (name.startsWith('legF') || name.startsWith('legB')) return shag(c, 0.009) * sst(0.62, 0.35, c.v) + (d0 ? d0(c) : 0) * sst(0.35, 0.62, c.v);
      if (name === 'tail') return shag(c, 0.008);
      return undefined;
    },
  });
  // horns: the goat's short black daggers; the bighorn's great curl, flattened on its inner face and ringed
  const ridge = (c, k, f) => 0.0035 * k * (0.5 + 0.5 * sin(c.l * f)) + 0.001 * k * n3(c.a * 300, c.l * 300, 4);
  for (const s of [1, -1]) {
    const path = BH ? [W(s * 0.035, 1.41, 0.92), W(s * 0.075, 1.52, 0.85), W(s * 0.13, 1.545, 0.71), W(s * 0.18, 1.45, 0.62), W(s * 0.21, 1.31, 0.66), W(s * 0.22, 1.215, 0.79), W(s * 0.2, 1.225, 0.91), W(s * 0.18, 1.3, 0.97)]
      : [W(s * 0.03, 1.41, 0.935), W(s * 0.04, 1.5, 0.915), W(s * 0.047, 1.58, 0.865), W(s * 0.05, 1.63, 0.8)];
    def.parts.push(loft({ name: 'horn' + s, path, mat: 'horn', bind: 'head', mir: s, minU: 12, ends: [0, 0.03], side: [0, 1, 0],
      rad: BH ? table([[0, 0.06, 0.052], [0.2, 0.058, 0.048], [0.55, 0.044, 0.036], [0.85, 0.026, 0.022], [1, 0.006, 0.006]]) : table([[0, 0.024, 0.026], [0.45, 0.017, 0.018], [0.85, 0.008, 0.008], [1, 0.0015, 0.0015]]),
      shape: BH ? (v, th) => 1 - 0.18 * max(0, -cos(th)) ** 2 : undefined,
      detail: c => ridge(c, BH ? 1 : 0.35, BH ? 120 : 170),
      paint: c => { const k = 1 + 0.4 * (sw('horn', c.a * 5, c.l * 5) - 0.6); const col = cmix(C.horn, C.hornD, 0.35 * sst(0.3, 0.9, sw('horn', c.a * 7, c.l * 3)) + (BH ? 0.25 * sst(0.4, 1, sin(c.l * 120)) : 0) + (BH ? 0.3 * sst(0.7, 1, c.v) : 0)); return [col[0] * k, col[1] * k, col[2] * k]; }, veins: false }));
  }
  if (!BH) { // the beard, hanging from the chin
    const chin = W(0, 1.2, 1.0);
    def.parts.push(loft({ name: 'beard', path: [[chin[0], chin[1] + 0.03, chin[2] - 0.04], chin, [chin[0], chin[1] - 0.07, chin[2] - 0.02], [chin[0], chin[1] - 0.15, chin[2] - 0.04]], rad: table([[0, 0.028, 0.034], [0.35, 0.026, 0.03], [1, 0.005, 0.007]]), ends: [0.1, 0.1], bind: 'jaw', lo: [14, 16],
      detail: c => shag(c, 0.008), paint: c => { const k = 1 + 0.5 * (sw('hair', c.a * 3, c.l * 2) - 0.6); return [C.belly[0] * k, C.belly[1] * k, C.belly[2] * k]; } }));
  }
  def.name = BH ? 'Bighorn sheep' : 'Mountain goat';
  def.veinK = 8; def.aoDist = 0.32;
  return def;
}
