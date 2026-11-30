// Source model: the glass scorpion of the Glass Desert: pale and see-through, its shell like the desert's own glass, a
// dark amber thread of a gut and a darker sting showing inside it, the tail held curled over its back.
// Bones: root body abd, tail0..tail4 sting, l_arm0 l_arm1 l_claw l_finger, l_leg0a l_leg0b .. l_leg3a l_leg3b (+ r_).
import { B, loft, blob, table, add, mul, sub } from '../common/model.js';
import { sst, n3, fbm, clamp, swk, cell2, sw } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, cos, abs, max, min, PI, floor } = Math;
export function make() {
  const y = 0.03, glass = hex('#dce8e4'), glassD = hex('#9ab8b4'), gut = hex('#8a5a26'), stingC = hex('#5a3a1e'), eyeC = hex('#141010');
  const T = [[0, y + 0.004, -0.066], [0, y + 0.021, -0.085], [0, y + 0.043, -0.094], [0, y + 0.066, -0.09], [0, y + 0.084, -0.076], [0, y + 0.094, -0.056]];
  const bones = [B('root', null, [0, 0, 0]), B('body', 'root', [0, y, 0.035]), B('abd', 'body', [0, y, 0.0])];
  T.forEach((p, i) => bones.push(B(i < 5 ? 'tail' + i : 'sting', i ? (i - 1 < 5 ? 'tail' + (i - 1) : 'tail4') : 'abd', p)));
  const sides = [['l_', 1], ['r_', -1]], legZ = [0.047, 0.033, 0.019, 0.005];
  for (const [sd, s] of sides) {
    bones.push(B(sd + 'arm0', 'body', [s * 0.016, y + 0.002, 0.056]), B(sd + 'arm1', sd + 'arm0', [s * 0.036, y + 0.006, 0.072]), B(sd + 'claw', sd + 'arm1', [s * 0.044, y + 0.004, 0.096]), B(sd + 'finger', sd + 'claw', [s * 0.04, y + 0.004, 0.118]));
    legZ.forEach((z, k) => { bones.push(B(`${sd}leg${k}a`, k < 2 ? 'body' : 'abd', [s * 0.014, y - 0.002, z]), B(`${sd}leg${k}b`, `${sd}leg${k}a`, [s * 0.045, y + 0.018, z + (k - 1.5) * 0.012])); });
  }
  const parts = [];
  const shellD = c => 0.00025 * sst(0.3, 0.9, n3(c.x * 600, c.y * 600, c.z * 600)) + 0.0002 * sst(0.85, 1, sin(c.l * 900));
  const shell = (c, k = 0) => { const g = sst(0.3, 0.8, fbm(c.x * 90, c.y * 90, c.z * 90, 3) * 0.5 + 0.5); return cmul(cmix(glass, glassD, 0.35 * g + k), swk('ice', c.a * 30, c.l * 30, 0.3)); };
  const G = { mat: 'glass' };
  // the carapace and the plated abdomen (glass), with the gut inside (opaque)
  parts.push(blob({ name: 'cara', c: [0, y + 0.002, 0.042], r: [0.022, 0.01, 0.021], axis: [0, 0, 1], bind: 'body', lo: [22, 14], ...G, shape: (v, th) => 1 - 0.2 * max(0, -sin(th)), detail: shellD, paint: c => shell(c, 0.1) }));
  parts.push(loft({ name: 'abdomen', path: [[0, y + 0.002, 0.028], [0, y + 0.003, 0.0], [0, y + 0.003, -0.04], [0, y + 0.004, -0.07]], ...G,
    rad: table([[0, 0.021, 0.01], [0.35, 0.025, 0.011], [0.75, 0.02, 0.01], [1, 0.0095, 0.007]]), shape: (v, th) => 1 + 0.06 * abs(sin(v * PI * 7)) - 0.15 * max(0, -sin(th)), ends: [0.05, 0.05],
    bind: [['body', 0], ['abd', 0.25], ['tail0', 0.95]], blend: 0.1, detail: c => shellD(c) - 0.0006 * sst(0.92, 1, abs(sin(c.v * PI * 7))), paint: c => shell(c) }));
  parts.push(loft({ name: 'gut', path: [[0, y + 0.002, 0.05], [0, y + 0.002, 0.0], [0, y + 0.004, -0.06], ...T.slice(1, 5)], rad: table([[0, 0.006], [0.3, 0.007], [0.55, 0.004], [1, 0.0015]]), ends: [0.05, 0.05],
    bind: [['body', 0], ['abd', 0.25], ['tail0', 0.45], ['tail1', 0.6], ['tail2', 0.73], ['tail3', 0.86]], blend: 0.06, noShadow: true, paint: c => cmix(gut, hex('#c08a40'), 0.4 * n3(c.x * 400, c.y * 400, c.z * 400)), glow: c => 0.25 * sst(0.3, 0.8, c.v) }));
  // the tail: five glass segments, the sting bulb and its dark barb
  for (let i = 0; i < 5; i++) { const a = T[i], b = T[i + 1], m = mul(add(a, b), 0.5), d = sub(b, a), Ls = Math.hypot(...d), r = 0.0082 - i * 0.0005;
    parts.push(blob({ name: 'seg' + i, c: m, r: [r, r * 0.95, Ls * 0.62], axis: d, bind: 'tail' + i, lo: [14, 10], ...G, detail: shellD, paint: c => shell(c, 0.05) })); }
  const S0 = T[5]; parts.push(blob({ name: 'bulb', c: add(S0, [0, 0.002, 0.008]), r: [0.0065, 0.006, 0.01], axis: [0, -0.2, 1], bind: 'sting', lo: [14, 10], ...G, paint: c => cmix(glass, stingC, 0.35) }));
  parts.push(loft({ name: 'barb', path: [add(S0, [0, 0.0, 0.014]), add(S0, [0, -0.004, 0.022]), add(S0, [0, -0.012, 0.026])], rad: table([[0, 0.0026], [0.6, 0.0016], [1, 0.0002]]), bind: 'sting', mat: 'horn', lo: [6, 8], paint: () => stingC, veins: false }));
  for (const [sd, s] of sides) {
    // the arm and its pincer (a heavy hand and the moving finger)
    parts.push(loft({ name: 'arm' + s, path: [[s * 0.012, y + 0.001, 0.052], [s * 0.016, y + 0.002, 0.056], [s * 0.036, y + 0.006, 0.072], [s * 0.044, y + 0.004, 0.094]], mir: s, rad: table([[0, 0.003], [0.4, 0.0036], [1, 0.0042]]), ends: [0.05, 0.05], ...G,
      bind: [['body', 0], [sd + 'arm0', 0.15], [sd + 'arm1', 0.55]], blend: 0.05, detail: shellD, paint: c => shell(c, 0.05) }));
    parts.push(blob({ name: 'hand' + s, c: [s * 0.044, y + 0.004, 0.103], r: [0.0088, 0.0068, 0.013], axis: [s * 0.1, 0, 1], bind: sd + 'claw', lo: [16, 12], ...G, detail: shellD, paint: c => shell(c, 0.12) }));
    parts.push(loft({ name: 'fixed' + s, path: [[s * 0.046, y + 0.003, 0.11], [s * 0.046, y + 0.003, 0.122], [s * 0.043, y + 0.002, 0.132]], mir: s, rad: table([[0, 0.003, 0.0026], [1, 0.0004, 0.0004]]), bind: sd + 'claw', lo: [8, 8], ...G, paint: c => shell(c, 0.2) }));
    parts.push(loft({ name: 'finger' + s, path: [[s * 0.039, y + 0.004, 0.112], [s * 0.039, y + 0.004, 0.123], [s * 0.042, y + 0.003, 0.133]], mir: s, rad: table([[0, 0.0028, 0.0024], [1, 0.0004, 0.0004]]), bind: sd + 'finger', lo: [8, 8], ...G, paint: c => shell(c, 0.2) }));
    // four legs a side: up to the knee, down to the sand
    legZ.forEach((z, k) => { const A = [s * 0.012, y - 0.002, z], K = [s * 0.045, y + 0.018, z + (k - 1.5) * 0.012], F = [s * 0.07, 0.0, z + (k - 1.5) * 0.026];
      parts.push(loft({ name: `leg${k}${s}`, path: [A, add(A, mul(sub(K, A), 0.5)), K, add(K, mul(sub(F, K), 0.5)), F], mir: s, rad: table([[0, 0.0024], [0.45, 0.0019], [1, 0.0005]]), ends: [0.05, 0.05], ...G,
        bind: [[k < 2 ? 'body' : 'abd', 0], [`${sd}leg${k}a`, 0.1], [`${sd}leg${k}b`, 0.48]], blend: 0.05, lo: [8, 14], paint: c => shell(c, 0.08) })); });
    // the eyes: a pair on top, three at each front corner
    parts.push(blob({ name: 'eyeT' + s, c: [s * 0.003, y + 0.0105, 0.046], r: [0.0016, 0.0016, 0.0016], axis: [s * 0.3, 1, 0.2], mat: 'eye', bind: 'body', lo: [8, 6], flat: true, veins: false, paint: () => eyeC }));
    for (let k = 0; k < 3; k++) parts.push(blob({ name: `eyeS${s}${k}`, c: [s * (0.012 + k * 0.0015), y + 0.007, 0.058 - k * 0.002], r: [0.0009, 0.0009, 0.0009], axis: [s, 0.4, 0.4], mat: 'eye', bind: 'body', lo: [6, 4], flat: true, veins: false, paint: () => eyeC }));
  }
  return { name: 'Glass scorpion', bones, parts, atlas: [1024, 512], edge: 0.0013, hiTris: 1.2e6, veinK: 60, aoDist: 0.03 };
}
