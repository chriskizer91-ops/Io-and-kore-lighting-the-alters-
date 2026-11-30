// Source models (slip creatures5), the Stormwall's shore beasts, each with its own small skeleton:
//   seal: a grey seal hauled out on the rocks: a long heavy body, the long "Roman" nose of the grey seal, big dark eyes,
//         whiskers, clawed fore flippers, the hind flippers fanned behind; a mottled grey coat, paler below
//   crab: a shore crab: a broad toothed shell, two claws (the right one bigger), eight walking legs, eyes on stalks;
//         green-brown above, an orange flush under the claws
// Moves: PLANS.seal and PLANS.crab (common/plans5.js). Brush strokes from Chris's Rot-Stag (fur3) and Thornhound (bark).
import { B, mirrorBones, loft, blob, table, add, sub, mul, norm, cross } from '../common/model.js';
import { fur, sw, swk, sst, n3, fbm, clamp, cell2, scales, wrinkles } from '../common/paint.js';
import { hex, cmix, cmul, cell3 } from '../common/noise.js';
const { sin, cos, PI, abs, max, min, pow } = Math;

export function make(kind = 'seal') { return kind === 'crab' ? crab() : seal(); }

function seal() {
  const back = hex('#4e5052'), mid = hex('#7a7a78'), belly = hex('#b4b0a6'), blotD = hex('#2e2e30'), blotP = hex('#c8c4ba');
  const bones = mirrorBones([
    B('root', null, [0, 0, 0]), B('hips', 'root', [0, 0.15, -0.55]), B('spine', 'hips', [0, 0.2, -0.1]), B('chest', 'spine', [0, 0.23, 0.3]),
    B('neck', 'chest', [0, 0.27, 0.6]), B('head', 'neck', [0, 0.37, 0.8]), B('jaw', 'head', [0, 0.335, 0.93]),
    B('l_fore', 'chest', [0.17, 0.14, 0.36]), B('l_hand', 'l_fore', [0.25, 0.06, 0.43]), B('l_hind', 'hips', [0.05, 0.1, -0.86]),
  ]);
  const parts = [];
  const coat = c => { const ce = cell3(c.x * 9 + 0.3 * n3(c.x * 6, c.y * 6, c.z * 6), c.y * 9, c.z * 6), bl = sst(0.32, 0.18, ce.d1) * sst(0.25, 0.5, ce.id);
    let col = cmix(mid, back, sst(-0.1, 0.7, c.N[1])); col = cmix(col, belly, sst(-0.3, -0.85, c.N[1]));
    col = cmix(col, ce.id > 0.75 ? cmix(blotP, mid, 0.5) : blotD, bl * (c.N[1] > 0 ? 0.4 : 0.25) * (0.6 + 0.4 * n3(c.x * 40, c.y * 40, c.z * 40))); return col; };
  const hair = c => 0.0012 * (0.55 * n3(c.a * 900, c.l * 70, c.u * 3) + 0.3 * n3(c.a * 2000, c.l * 160, 7) + 0.4 * n3(c.a * 50, c.l * 7, 3)) + 0.0008 * wrinkles(c, 30, 1) * sst(0.2, -0.6, c.N[1]);
  const P = c => cmul(coat(c), swk('fur3', c.a * 3, c.l * 2, 0.3));
  parts.push(loft({ name: 'body', path: [[0, 0.1, -0.9], [0, 0.15, -0.62], [0, 0.2, -0.26], [0, 0.225, 0.1], [0, 0.245, 0.38], [0, 0.275, 0.6]],
    rad: table([[0, 0.05, 0.035], [0.12, 0.12, 0.09], [0.35, 0.22, 0.175], [0.6, 0.255, 0.21], [0.82, 0.215, 0.195], [1, 0.14, 0.135]]), ends: [0.04, 0],
    shape: (v, th) => 1 - 0.22 * max(0, -sin(th)) ** 3 + 0.04 * max(0, cos(th)) ** 2 * sst(0.3, 0.6, v),
    bind: { near: ['hips', 'spine', 'chest', 'neck'], pow: 3 }, detail: hair, paint: P }));
  parts.push(loft({ name: 'neck', path: [[0, 0.255, 0.5], [0, 0.29, 0.65], [0, 0.345, 0.77], [0, 0.375, 0.84]], rad: table([[0, 0.15, 0.14], [0.5, 0.11, 0.106], [1, 0.084, 0.084]]), bind: [['chest', 0], ['neck', 0.35], ['head', 0.9]], blend: 0.15, detail: hair, paint: P }));
  // the head: a round skull and the long, high-bridged muzzle of the grey seal
  parts.push(loft({ name: 'head', path: [[0, 0.37, 0.79], [0, 0.39, 0.86], [0, 0.39, 0.95], [0, 0.375, 1.03], [0, 0.355, 1.1], [0, 0.34, 1.14]],
    rad: table([[0, 0.085, 0.085], [0.2, 0.1, 0.098], [0.45, 0.085, 0.085], [0.7, 0.064, 0.07], [0.9, 0.054, 0.058], [1, 0.03, 0.032]]), ends: [0.05, 0.1],
    shape: (v, th) => 1 + 0.08 * max(0, sin(th)) * sst(0.4, 0.8, v) + 0.06 * cos(th) ** 2 * sst(0.7, 0.92, v) * max(0, -sin(th) + 0.3), bind: 'head',
    detail: c => hair(c) * 0.8 - 0.012 * sst(0.02, 0.006, abs(abs(c.x) - 0.022 - 0.01 * (c.z - 1.12) * -10)) * sst(1.08, 1.13, c.z) * sst(-0.2, 0.4, c.N[1]), // the V of the nostrils
    paint: c => { let col = coat(c); col = cmix(col, hex('#2a2a2c'), sst(1.1, 1.14, c.z) * sst(0.0, 0.5, c.N[1]) * 0.6); return cmul(col, swk('fur3', c.a * 4, c.l * 3, 0.25)); } }));
  parts.push(loft({ name: 'jawLo', path: [[0, 0.325, 0.9], [0, 0.315, 1.0], [0, 0.315, 1.08], [0, 0.32, 1.12]], rad: table([[0, 0.065, 0.04], [0.5, 0.05, 0.03], [1, 0.022, 0.016]]), ends: [0.15, 0.25], bind: 'jaw', lo: [16, 10], detail: hair, paint: P }));
  for (const s of [1, -1]) {
    const ec = [s * 0.072, 0.415, 0.955], look = norm([s, 0.25, 0.6]);
    parts.push(blob({ name: 'eye' + s, c: ec, r: [0.022, 0.02, 0.022], axis: look, mat: 'eye', bind: 'head', lo: [16, 10], flat: true, veins: false, paint: c => c.v > 0.75 ? hex('#020203') : c.v > 0.55 ? hex('#1a1210') : hex('#0c0a08') }));
    for (let k = 0; k < 7; k++) { const b0 = [s * 0.048, 0.355 - k * 0.005, 1.085 - k * 0.004], L2 = 0.11 * (0.75 + 0.25 * sin(k * 2.1)); parts.push(loft({ name: `wh${s}_${k}`, path: [b0, add(b0, [s * L2 * 0.6, -L2 * 0.03 * k, L2 * 0.05]), add(b0, [s * L2, -L2 * (0.08 + 0.04 * k), -L2 * 0.2])], rad: table([[0, 0.0012], [1, 0.0003]]), lo: [4, 6], mat: 'horn', bind: 'head', noShadow: true, paint: () => hex('#d8d2c4'), veins: false })); }
    // fore flipper: a short paddle with five claws, held under the chest
    const sd = s > 0 ? 'l_' : 'r_', X = p => [s * p[0], p[1], p[2]];
    parts.push(loft({ name: 'fore' + s, path: [X([0.12, 0.17, 0.33]), X([0.18, 0.12, 0.37]), X([0.24, 0.06, 0.42]), X([0.29, 0.03, 0.48]), X([0.31, 0.025, 0.53])], side: [0, 1, 0], mir: s,
      rad: table([[0, 0.055, 0.04], [0.3, 0.06, 0.032], [0.7, 0.055, 0.018], [1, 0.03, 0.01]]), ends: [0.05, 0.15], bind: [['chest', 0], [sd + 'fore', 0.3], [sd + 'hand', 0.7]], blend: 0.08, detail: hair, paint: P }));
    for (let k = 0; k < 5; k++) { const cb = X([0.3 - 0.0, 0.028, 0.52 + 0.0]), off = (k - 2) * 0.014; parts.push(loft({ name: `fclaw${s}${k}`, path: [add(cb, [s * off, 0.002, -0.01]), add(cb, [s * off * 1.1, 0.0, 0.015]), add(cb, [s * off * 1.2, -0.008, 0.028])], rad: table([[0, 0.004], [1, 0.0005]]), mat: 'horn', bind: sd + 'hand', lo: [5, 6], paint: () => hex('#1a1614'), veins: false })); }
    // hind flipper: a fan, the toes webbed, pointing back
    parts.push(loft({ name: 'hind' + s, path: [X([0.025, 0.1, -0.84]), X([0.05, 0.095, -0.95]), X([0.085, 0.085, -1.07]), X([0.11, 0.08, -1.17])], side: [0, 1, 0], mir: s,
      rad: table([[0, 0.04, 0.035], [0.3, 0.05, 0.02], [0.8, 0.085, 0.01], [1, 0.09, 0.006]]), ends: [0.05, 0.05],
      shape: (v, th) => 1 - 0.18 * max(0, sin(th * 5 * 0 + v * 0) ) * 0 - 0.25 * sst(0.85, 1, v) * (0.5 + 0.5 * cos(th * 5)), bind: [['hips', 0], [sd + 'hind', 0.25]], blend: 0.1,
      detail: c => hair(c) * 0.6 + 0.002 * sin(c.a * 120) * sst(0.4, 1, c.v), paint: c => cmul(cmix(coat(c), back, 0.4), swk('fur3', c.a * 4, c.l * 3, 0.25)) }));
  }
  return { name: 'Grey seal', bones, parts, atlas: [1024, 1024], edge: 0.0155, hiTris: 1.6e6, veinK: 7, aoDist: 0.35, cavK: 0.1 };
}

function crab() {
  const shell = hex('#4e5228'), shellD = hex('#2e3018'), leg = hex('#5a5a30'), under = hex('#d8a050'), tip = hex('#1a1610');
  const W = 0.045; // the shell's half width
  const bones = [B('root', null, [0, 0, 0]), B('body', 'root', [0, 0.03, 0])];
  for (const s of [1, -1]) {
    const sd = s > 0 ? 'l_' : 'r_', X = p => [s * p[0], p[1], p[2]];
    bones.push(B(sd + 'arm', 'body', X([0.026, 0.028, 0.026])), B(sd + 'claw', sd + 'arm', X([0.046, 0.03, 0.05])), B(sd + 'pinch', sd + 'claw', X([0.038, 0.037, 0.072])), B(sd + 'eye', 'body', X([0.01, 0.042, 0.034])));
    for (let k = 0; k < 4; k++) { const z = 0.014 - k * 0.012; bones.push(B(`${sd}leg${k}a`, 'body', X([0.034, 0.024, z])), B(`${sd}leg${k}b`, `${sd}leg${k}a`, X([0.06 - k * 0.002, 0.034, z - 0.006 * k]))); }
  }
  const parts = [];
  const shellPaint = c => { let col = cmix(shell, shellD, sst(0.2, 0.8, fbm(c.x * 120, c.y * 120, c.z * 120, 3) * 0.5 + 0.5) * 0.6); col = cmix(col, hex('#7a7a3a'), sst(0.55, 0.8, n3(c.x * 400, c.y * 400, c.z * 400)) * 0.3); col = cmix(col, under, sst(-0.2, -0.7, c.N[1]) * 0.7); return cmul(col, swk('bark', c.a * 18, c.l * 18, 0.35)); };
  // the shell: broad, flat, five teeth down each front edge between the eyes and the widest point
  parts.push(blob({ name: 'shell', c: [0, 0.028, 0.0], r: [W, 0.015, 0.036], axis: [0, 0, 1], bind: 'body', lo: [100, 50], pow: 0.35,
    shape: (v, th) => { const a = cos(th), up = sin(th); let k = 1 + 0.06 * sst(0.45, 0.85, v) * abs(a) * max(0, sin((v - 0.45) * 60)) ** 2; k *= 1 - 0.3 * max(0, -up) ** 2 + 0.04 * max(0, up); return k; },
    off: (v, th) => [0, -0.006 * max(0, -sin(th)) - 0.004 * sst(0.7, 1, v), 0],
    detail: c => 0.0006 * fbm(c.x * 300, c.y * 300, c.z * 300, 3) + 0.0006 * sst(0.5, 0.9, n3(c.x * 900, c.y * 900, c.z * 900)) + 0.0012 * sst(0.0025, 0.0, abs(abs(c.x) - 0.012 - 0.3 * (0.03 - c.z) * 0.3)) * sst(0, 0.8, c.N[1]), paint: shellPaint }));
  for (const s of [1, -1]) {
    const sd = s > 0 ? 'l_' : 'r_', X = p => [s * p[0], p[1], p[2]], big = s < 0 ? 1.18 : 1; // the right claw is the bigger
    // the eye on its stalk
    parts.push(loft({ name: 'stalk' + s, path: [X([0.008, 0.036, 0.03]), X([0.01, 0.043, 0.035]), X([0.012, 0.047, 0.037])], rad: 0.0022, bind: sd + 'eye', lo: [8, 6], paint: shellPaint, veins: false }));
    parts.push(blob({ name: 'eye' + s, c: X([0.012, 0.0485, 0.037]), r: [0.0032, 0.0032, 0.0032], axis: [s, 0.3, 0.5], mat: 'eye', bind: sd + 'eye', lo: [12, 8], flat: true, veins: false, paint: () => hex('#0a0a0c') }));
    // the claw: arm (merus), wrist, the swollen hand with its fixed finger, and the moving finger on its own bone
    parts.push(loft({ name: 'arm' + s, path: [X([0.02, 0.026, 0.022]), X([0.034, 0.028, 0.034]), X([0.046, 0.03, 0.048])], rad: table([[0, 0.006, 0.005], [1, 0.0065 * big, 0.0055 * big]]), ends: [0.1, 0.1], bind: [[sd + 'arm', 0], [sd + 'claw', 0.9]], lo: [16, 14], detail: c => 0.0003 * n3(c.x * 900, c.y * 900, c.z * 900), paint: shellPaint }));
    parts.push(loft({ name: 'hand' + s, path: [X([0.045, 0.03, 0.05]), X([0.044, 0.031, 0.06]), X([0.04, 0.03, 0.07]), X([0.034, 0.027, 0.077]), X([0.024, 0.024, 0.086 * big])], rad: table([[0, 0.007 * big, 0.006 * big], [0.35, 0.0105 * big, 0.0085 * big], [0.6, 0.009 * big, 0.007 * big], [0.75, 0.0045 * big, 0.004], [1, 0.0008, 0.0008]]), ends: [0.1, 0.02], bind: sd + 'claw', lo: [22, 30],
      detail: c => 0.0004 * sst(0.4, 0.9, n3(c.x * 1400, c.y * 1400, c.z * 1400)) + 0.0006 * sst(0.75, 0.95, c.v) * sin(c.l * 2400), paint: c => cmix(shellPaint(c), tip, sst(0.82, 0.95, c.v)) }));
    parts.push(loft({ name: 'finger' + s, path: [X([0.038, 0.037, 0.072]), X([0.034, 0.039, 0.079]), X([0.028, 0.036, 0.085 * big]), X([0.023, 0.031, 0.088 * big])], rad: table([[0, 0.0035, 0.003], [0.6, 0.0025, 0.0022], [1, 0.0005, 0.0005]]), ends: [0.15, 0.02], bind: sd + 'pinch', lo: [14, 16], paint: c => cmix(shellPaint(c), tip, sst(0.6, 0.9, c.v)), veins: false }));
    // eight legs: out from the shell, up to the knee, down to a sharp tip
    for (let k = 0; k < 4; k++) {
      const z = 0.014 - k * 0.012, root = X([0.034, 0.024, z]), knee = X([0.06 - k * 0.002, 0.034, z - 0.006 * k]), foot = X([0.074 - k * 0.003, 0.002, z - 0.012 * k - 0.004]);
      parts.push(loft({ name: `legA${s}${k}`, path: [add(root, X([-0.006, 0, 0])), root, add(mul(add(root, knee), 0.5), [0, 0.006, 0]), knee], rad: table([[0, 0.0055, 0.004], [1, 0.0045, 0.0036]]), side: [0, 1, 0], ends: [0.05, 0.1], bind: `${sd}leg${k}a`, lo: [12, 18], detail: c => 0.0002 * n3(c.x * 900, c.y * 900, c.z * 900), paint: c => cmul(cmix(leg, under, sst(-0.2, -0.7, c.N[1]) * 0.5), swk('bark', c.a * 18, c.l * 18, 0.3)) }));
      parts.push(loft({ name: `legB${s}${k}`, path: [knee, add(mul(add(knee, foot), 0.5), X([0.006, 0.004, 0])), foot], rad: table([[0, 0.0042, 0.0036], [0.7, 0.003, 0.0026], [1, 0.0004, 0.0004]]), side: [0, 1, 0], ends: [0.1, 0.0], bind: `${sd}leg${k}b`, lo: [12, 20], paint: c => cmix(cmul(leg, 0.9), tip, sst(0.85, 1, c.v)), veins: false }));
    }
  }
  return { name: 'Shore crab', bones, parts, atlas: [1024, 1024], edge: 0.00085, hiTris: 1.2e6, veinK: 90, aoDist: 0.03, cavK: 0.15 };
}
