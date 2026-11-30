// Source models: the stolen things the Gnaw of the Glass Desert wear (each baked like a creature).
//   shard       - a shard of the desert's own fused glass, green and smoky (snarls)
//   bottle      - a broken blue caravan bottle, its neck whole (snarls)
//   hglass      - a caravan hourglass: brass end-plates on three turned posts, two glass bulbs, sand in the lower (husks)
//   greatglass  - the ruined hourglass as tall as a tower: stone end-plates, six brass-banded columns, two great glass
//                 bulbs, one cracked open, a heap of sand in the lower (the Hourglass)
import { B, loft, blob, table, add, mul, turned, one, brass, glassC, clay, sst, n3, fbm, clamp, cell2, sw, swk, hex, cmix, cmul } from '../common/props8kit.src.js';
const { sin, cos, PI, abs, max, min, atan2, hypot, floor } = Math;
const sand = c => cmul(cmix(hex('#e2c890'), hex('#c8a468'), 0.4 * sst(0.3, 0.8, fbm(c.x * 60, c.y * 60, c.z * 60, 3) * 0.5 + 0.5)), swk('stone', c.a * 8, c.l * 8, 0.25));
const stoneC = c => cmul(cmix(hex('#cbb894'), hex('#9a8664'), 0.4 * sst(0.3, 0.8, fbm(c.x * 3, c.y * 3, c.z * 3, 3) * 0.5 + 0.5)), swk('stone', c.a * 1.2, c.l * 1.2, 0.4));
export function make(kind) {
  const P = [];
  if (kind === 'shard') { // an irregular blade of glass: a flattened, faceted blob
    P.push(blob({ name: 'shard', c: [0, 0.12, 0], r: [0.05, 0.12, 0.018], axis: [0.2, 1, 0.1], bind: 'root', mat: 'glass', lo: [24, 26],
      shape: (v, th) => 1 + 0.25 * sin(th * 3 + v * 7) * sst(0.1, 0.5, v) - 0.3 * sst(0.7, 1, v) * (0.5 + 0.5 * sin(th * 2)),
      detail: c => 0.002 * sst(0.4, 0.0, abs(cell2(c.a * 30, c.l * 30).d2 - cell2(c.a * 30, c.l * 30).d1)) + 0.0006 * n3(c.x * 300, c.y * 300, c.z * 300), paint: glassC('#4a8a6a', '#a8d8b8'), glow: () => 0.05, veins: false }));
    return one('A shard of desert glass', P, [256, 256], 1.0e6, 0.006);
  }
  if (kind === 'bottle') { // the neck and shoulder whole, the body broken off jagged
    P.push(turned({ name: 'bottle', prof: [[0.0, 0.06], [0.06, 0.062], [0.1, 0.05], [0.13, 0.022], [0.17, 0.018], [0.175, 0.022], [0.185, 0.0005]], bind: 'root', mat: 'glass',
      shape: (v, th) => 1, detail: c => 0.0005 * n3(c.x * 200, c.y * 200, c.z * 200), paint: glassC('#2a4a9a', '#7aa0e0'), veins: false }));
    const def = one('A broken caravan bottle', P, [256, 256], 1.0e6, 0.006);
    // break the body off: below a jagged line round it, the surface folds up inside (as broken glass shows its edge)
    const p = def.parts[0], e0 = p.eval; p.eval = (u, v) => { const r = e0(u, v), [x, y, z] = r.P, cut = 0.035 + 0.02 * sin(atan2(z, x) * 5) + 0.012 * sin(atan2(z, x) * 13); return y < cut ? { ...r, P: [x * 0.9, cut, z * 0.9] } : r; };
    return def;
  }
  if (kind === 'hglass' || kind === 'greatglass') {
    const G = kind === 'greatglass', S = G ? 24 : 1; // the great one is the small one's shape, 24 times the size, in stone and brass, broken
    const s = v => v * S;
    for (const [nm, y] of [['plateB', 0], ['plateT', s(0.46)]]) P.push(turned({ name: nm, prof: [[s(0.0) + y, s(0.13)], [s(0.015) + y, s(0.14)], [s(0.03) + y, s(0.13)], [s(0.04) + y, s(0.12)]], bind: 'root', mat: G ? 'skin' : 'metal',
      detail: c => G ? 0.02 * fbm(c.x * 1.2, c.y * 1.2, c.z * 1.2, 3) + 0.01 * (sw('stone', c.a * 0.4, c.l * 0.4) - 0.6) : 0.0004 * n3(c.x * 300, c.y * 300, c.z * 300), paint: G ? stoneC : brass }));
    const NC = G ? 6 : 3;
    for (let k = 0; k < NC; k++) { const a = k / NC * PI * 2 + 0.3, x = cos(a) * s(0.105), z = sin(a) * s(0.105), broken = G && k === 2;
      P.push(turned({ name: 'post' + k, at: [x, 0, z], prof: broken ? [[s(0.035), s(0.012)], [s(0.06), s(0.014)], [s(0.2), s(0.011)], [s(0.27), s(0.006)]] : [[s(0.035), s(0.012)], [s(0.06), s(0.014)], [s(0.08), s(0.009)], [s(0.38), s(0.009)], [s(0.4), s(0.014)], [s(0.43), s(0.012)]], bind: 'root', mat: 'metal',
        detail: c => 0.0006 * S * sst(0.5, 1, sin(c.y / S * 300)), paint: c => G ? cmix(brass(c), hex('#4e7a62'), 0.45 * sst(0.3, 0.8, fbm(c.x, c.y, c.z, 3) * 0.5 + 0.5)) : brass(c) })); }
    // the two bulbs, pinched at the waist; in the great one the upper bulb is cracked open on one side
    P.push(turned({ name: 'bulbs', prof: [[s(0.04), s(0.02)], [s(0.07), s(0.075)], [s(0.13), s(0.085)], [s(0.2), s(0.03)], [s(0.235), s(0.008)], [s(0.27), s(0.03)], [s(0.34), s(0.085)], [s(0.4), s(0.075)], [s(0.43), s(0.02)]], bind: 'root', mat: 'glass',
      detail: c => 0.0003 * S * n3(c.x / S * 200, c.y / S * 200, c.z / S * 200) + (G ? 0.004 * S * sst(0.02, 0.0, abs(cell2(c.a / S * 12, c.l / S * 12).d2 - cell2(c.a / S * 12, c.l / S * 12).d1)) * sst(0.2, 0.3, c.y / S) : 0), paint: glassC('#d8e8e0', '#a8c4b8'), veins: false }));
    // sand: a heap in the lower bulb, a cone hanging in the upper (the sand that runs wrong)
    P.push(turned({ name: 'sandLo', prof: [[s(0.045), s(0.06)], [s(0.07), s(0.07)], [s(0.1), s(0.05)], [s(0.13), s(0.004)]], bind: 'root', detail: c => 0.0005 * S * n3(c.x / S * 400, c.y / S * 400, c.z / S * 400), paint: sand }));
    P.push(turned({ name: 'sandHi', prof: [[s(0.3), s(0.004)], [s(0.34), s(0.05)], [s(0.37), s(0.065)], [s(0.385), s(0.066)]], bind: 'root', detail: c => 0.0005 * S * n3(c.x / S * 400, c.y / S * 400, c.z / S * 400), paint: sand }));
    return one(G ? 'The great hourglass (a ruin as tall as a tower)' : 'A caravan hourglass', P, G ? [2048, 1024] : [512, 512], G ? 2.4e6 : 1.2e6, G ? 0.14 : 0.006, [], { veinK: G ? 1 : 8, aoDist: G ? 2 : 0.1 });
  }
  throw new Error('no prop ' + kind);
}
