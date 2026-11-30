// Source model: the new deer body (slip `deer`, November 29, 2026). Under the red deer hind and stag, the lake elk cow
// and bull, and the Elder Hart, in place of Chris's Rot-Stag body (his M7 files are read only and unchanged).
// Built on the four-legged kit (common/model.js lofts and blobs, the quad bones of common/anim.js, so every quad move
// works on it). One body for all five, so the game carries one model:
//   make(coat, { mane })   coat 'red' (red deer), 'elk' (lake elk) or 'hart' (the Elder Hart): only the painting differs;
//                          mane 0..1 thickens the neck and hangs a mane from the throat (the game blends it per animal)
// The brush strokes are cut from the Rot-Stag's own colour map (tools/swatches.py: fur3 short strokes, fur4 long ones).
// Built at the size of a red deer hind, 1.1 m at the shoulder; the catalog scales each animal.
import { B, mirrorBones, loft, blob, table, add, sub, mul, norm, cross, Path } from './model.js';
import { fur, sw, sst, n3, fbm, clamp, cell2 } from './paint.js';
import { hex, cmix, cmul } from './noise.js';
const { sin, cos, PI, abs, max, min, pow, hypot } = Math;

export const HEAD = [0, 1.37, 0.875]; // the head bone (the poll)

// coats: the colours the creatures session chose with Chris (second pass), laid out as a real coat
const COATS = {
  red: { back: '#5e3c2a', side: '#6a4530', belly: '#9a8a72', leg: '#4e3a2c', legLo: '#3e2e24', neck: '#64432f', face: '#685646', muzzle: '#2a221e', rump: '#d6c29c', rumpEdge: '#4a3426', tail: '#c8b08a', earIn: '#e2d6c2', chin: '#cdbfa6' },
  elk: { back: '#a8916c', side: '#ae9672', belly: '#4e3c2a', leg: '#3a2b1e', legLo: '#2a2018', neck: '#4a3828', face: '#56432f', muzzle: '#1c1612', rump: '#e2d4b0', rumpEdge: '#33261a', tail: '#d8c8a2', earIn: '#d4c8b0', chin: '#6a5844' },
  hart: { back: '#7e7c6a', side: '#8a8878', belly: '#686654', leg: '#56564a', legLo: '#44443a', neck: '#7a7c66', face: '#8a8676', muzzle: '#2e2c26', rump: '#cecab2', rumpEdge: '#4e4e40', tail: '#c4c0a6', earIn: '#d8d4c0', chin: '#b4b09c', moss: '#56703a', mossDark: '#3a4a28', lichen: '#b4b88e' },
};

export function make(coatName = 'red', o = {}) {
  const C = Object.fromEntries(Object.entries(COATS[coatName]).map(([k, v]) => [k, hex(v)]));
  const elk = coatName === 'elk', hart = coatName === 'hart', MANE = o.mane ?? 0;
  // ---------------------------------------------------------------- the skeleton (the kit's quad bones)
  const FU = [0.088, 0.85, 0.505], FL = [0.095, 0.62, 0.445], FF = [0.1, 0.33, 0.455];
  const BU = [0.10, 0.92, -0.43], BL = [0.118, 0.67, -0.27], BF = [0.106, 0.45, -0.50];
  const EAR = [0.05, 1.445, 0.865];
  const bones = mirrorBones([
    B('root', null, [0, 0, 0]),
    B('hips', 'root', [0, 1.0, -0.40]), B('spine', 'hips', [0, 1.02, 0.0]), B('chest', 'spine', [0, 1.0, 0.38]),
    B('neck0', 'chest', [0, 1.02, 0.56]), B('neck1', 'neck0', [0, 1.17, 0.69]),
    B('head', 'neck1', HEAD), B('jaw', 'head', [0, 1.29, 0.95]),
    B('ear_l', 'head', EAR),
    B('tail0', 'hips', [0, 0.99, -0.62]), B('tail1', 'tail0', [0, 0.955, -0.658]), B('tail2', 'tail1', [0, 0.912, -0.675]),
    B('l_fu', 'chest', FU), B('l_fl', 'l_fu', FL), B('l_ff', 'l_fl', FF),
    B('l_bu', 'hips', BU), B('l_bl', 'l_bu', BL), B('l_bf', 'l_bl', BF),
  ]);
  bones.push(B('ear_r', 'head', [-EAR[0], EAR[1], EAR[2]]));
  const parts = [];

  // ---------------------------------------------------------------- the coat: colour and hair
  // two samples of the swatch at unrelated scales, wandering a little, so its mirrored tiling never shows as a pattern
  const brush = (name, c, s, sl, k) => { const w = 0.45 * fbm(c.x * 4 + 7, c.y * 4, c.z * 4, 2);
    return 1 + k * (0.5 * (sw(name, c.a * s + w, c.l * sl + 0.6 * w) + sw(name, c.a * s * 0.71 + 3.7 - w, c.l * sl * 0.77 + 1.3 + 0.4 * w)) - 0.62); };
  const strokes = (c, s = 7, k = 0.32) => brush('fur3', c, s, s * 0.55, k); // the Rot-Stag's short stiff strokes
  const longStrokes = (c, s = 4, k = 0.4) => brush('fur4', c, s, s * 0.45, k); // its long hanging strokes
  const hair = (c, L = 0.0028, k = 1.2) => { void k; const a = c.a, l = c.l; // sleek short hair lying along the part, in soft locks
    return L * 0.45 * (0.55 * n3(a * 1500, l * 110, c.u * 3) + 0.3 * n3(a * 2900, l * 240, 7) + 0.45 * n3(a * 70, l * 9, 3) + 0.2 * n3(a * 220, l * 26, 11)); };
  const coat = (c, part) => {
    const x = abs(c.x), y = c.y, z = c.z, Ny = c.N[1], Nz = c.N[2];
    const g = fbm(c.x * 9, c.y * 9, c.z * 9, 3), g2 = n3(c.x * 30, c.y * 30, c.z * 30);
    let col = cmix(C.side, C.back, sst(0.3, 0.95, Ny));                                     // darker along the spine
    col = cmix(col, C.belly, sst(-0.15, -0.75, Ny) * (part === 'torso' ? 1 : 0.7));      // the underside
    col = cmix(col, C.neck, sst(-0.04, 0.07, z - 0.47 + 0.45 * (y - 1.0)) * (part === 'ear' ? 0 : 1)); // the neck down to the brisket (dark on the elk): by place, so the parts meet without a line
    if (part === 'legF' || part === 'legB') {                                               // legs darker below, paler inside
      col = cmix(col, C.leg, sst(0.86, 0.62, y)); col = cmix(col, C.legLo, sst(0.5, 0.3, y));
      col = cmix(col, C.belly, 0.22 * sst(0.2, 0.7, -c.N[0] * c.mir) * sst(0.4, 0.75, y));
    }
    // the rump patch round the tail and down the backs of the thighs, with a dark edge
    const rz = elk ? -0.46 : -0.525, ry0 = elk ? 0.7 : 0.77;
    const rp = sst(rz + 0.05, rz - 0.06, z + 0.04 * g) * sst(ry0 - 0.05, ry0 + 0.06, y + 0.05 * g) * sst(1.13, 1.04, y) * sst(-0.05, -0.45, Nz) * (x < 0.15 + 0.1 * sst(0.92, 0.75, y) ? 1 : 0.4);
    const rpE = sst(rz + 0.13, rz + 0.02, z + 0.04 * g) * sst(ry0 - 0.1, ry0, y) * sst(1.15, 1.0, y) * (1 - rp);
    col = cmix(col, C.rumpEdge, rpE * sst(-0.1, -0.5, Nz) * (elk ? 0.75 : 0.45));
    col = cmix(col, C.rump, rp);
    col = cmix(col, cmul(col, 0.8), sst(0.1, 0.8, g) * 0.45);                              // the grain of the coat
    col = cmul(col, 0.96 + 0.08 * g2);
    if (hart) { // silver with moss over the back and neck, lichen on the flanks
      const moss = sst(0.5, 0.95, Ny + 0.35 * fbm(c.x * 6, c.y * 6, c.z * 6, 3)) * (part === 'torso' || part === 'neck' ? 1 : 0.3);
      col = cmix(col, cmix(C.mossDark, C.moss, sst(-0.3, 0.6, g)), moss * 0.7);
      const ce = cell2(c.x * 14 + c.z * 5, c.y * 14 + c.z * 3), li = sst(0.6, 0.72, ce.d2 - ce.d1 + 0.4 * n3(c.x * 40, c.y * 40, c.z * 40));
      col = cmix(col, C.lichen, li * 0.35 * sst(-0.3, 0.3, Ny));
    }
    return col;
  };
  const P = part => c => cmul(coat(c, part), strokes(c));

  // ---------------------------------------------------------------- torso
  // the top line, the under line and the half width, by z (m): high withers, a level back, the croup, the rump
  const zs = [-0.66, -0.575, -0.45, -0.3, -0.11, 0.1, 0.27, 0.41, 0.515, 0.605];
  const top = [0.97, 1.05, 1.10, 1.085, 1.06, 1.07, 1.095, 1.105, 1.07, 0.97];
  const bot = [0.80, 0.755, 0.745, 0.75, 0.68, 0.635, 0.615, 0.635, 0.70, 0.80];
  const hw = [0.1, 0.142, 0.158, 0.16, 0.172, 0.175, 0.16, 0.14, 0.118, 0.07];
  const lookup = (arr, z) => { if (z <= zs[0]) return arr[0]; for (let i = 1; i < zs.length; i++) if (z <= zs[i]) { const t = (z - zs[i - 1]) / (zs[i] - zs[i - 1]), s = t * t * (3 - 2 * t); return arr[i - 1] + (arr[i] - arr[i - 1]) * (0.5 * t + 0.5 * s); } return arr[arr.length - 1]; };
  const tPts = zs.map(z => [0, (lookup(top, z) + lookup(bot, z)) / 2, z]), tPath = new Path(tPts);
  parts.push(loft({
    name: 'torso', path: tPts, ends: [0.13, 0.08],
    rad: v => { const z = tPath.at(v).p[2]; return [lookup(hw, z), (lookup(top, z) - lookup(bot, z)) / 2]; },
    shape: (v, th) => { // boxy ribs, a narrow keel at the brisket, a firm back, the haunches and shoulders
      const c = cos(th), s = sin(th), z = tPath.at(v).p[2], n = 2.35;
      let k = pow(pow(abs(c), n) + pow(abs(s), n), -1 / n);
      k *= 1 - 0.2 * max(0, -s) ** 2 * sst(0.05, 0.45, z) * abs(c) ** 0.5;
      k *= 1 + 0.05 * max(0, -s) * sst(-0.2, 0.1, z) * sst(0.3, 0.1, z);
      k *= 1 - 0.07 * max(0, s) ** 4 * sst(-0.3, 0.2, z);
      k *= 1 + 0.07 * c * c * max(0, 1 - abs(s + 0.25)) * sst(-0.25, -0.42, z);
      k *= 1 + 0.04 * c * c * max(0, 1 - abs(s + 0.1)) * sst(0.3, 0.45, z) * sst(0.6, 0.48, z);
      return k;
    },
    off: (v, th) => { const z = tPath.at(v).p[2]; return [0, 0.012 * max(0, sin(th)) ** 8 * sst(0.25, 0.42, z) * sst(0.55, 0.42, z), 0]; }, // the withers
    bind: { near: ['hips', 'spine', 'chest', 'tail0', 'neck0'], pow: 3 },
    detail: c => hair(c) + 0.0005 * (strokes(c, 7, 1) - 1) + 0.002 * sst(0.3, 0.9, abs(n3(c.x * 14, c.y * 22, c.z * 6))) * sst(-0.4, 0.4, c.N[1]) * sst(-0.3, 0.2, c.z) * sst(0.4, 0.1, c.z),
    paint: P('torso'),
  }));

  // ---------------------------------------------------------------- neck: deep and narrow, rising to the head
  // (the mane: thicker all round, deeper at the throat, a fringe hanging from it)
  const nPts = [[0, 0.90, 0.40], [0, 1.02, 0.555], [0, 1.17, 0.69], [0, 1.29, 0.79], [0, 1.375, 0.86]];
  const nRad = table([[0, 0.12, 0.2], [0.22, 0.11, 0.17], [0.55, 0.084, 0.132], [0.85, 0.07, 0.108], [1, 0.062, 0.09]]);
  const maneV = v => sst(0.08, 0.45, v) * sst(1.02, 0.72, v);
  const neck = loft({
    name: 'neck', path: nPts, ends: [0, 0.06], lo: [36, 26],
    rad: v => { const [rx, ry] = nRad(v), m = MANE * maneV(v); return [min(rx * (1 + 0.32 * m), 0.13), ry * (1 + 0.22 * m)]; },
    off: (v, th) => { const s = sin(th), thr = max(0, -s) ** 2; return [0, -thr * (0.012 + 0.05 * MANE * maneV(v)), 0]; },
    shape: (v, th) => 1 - 0.1 * max(0, sin(th)) ** 6 * sst(0.4, 0.9, v) + MANE * 0.05 * maneV(v) * sin(th * 7 + 3 * sin(v * 9)) * max(0, -sin(th)), // the fringe's locks
    bind: [['chest', 0], ['neck0', 0.22], ['neck1', 0.55], ['head', 0.96]], blend: 0.14,
    detail: c => { const m = sst(0.1, -0.6, c.sn) * maneV(c.v); return hair(c, 0.0028 + 0.0035 * m, 1.2) + 0.0015 * m * (longStrokes(c, 4, 1) - 1); },
    paint: c => { const col = coat(c, 'neck'); const m = sst(0.2, -0.7, c.sn) * maneV(c.v);
      const mc = hart ? cmix(col, cmix(C.mossDark, C.moss, sst(-0.1, 0.7, fbm(c.x * 12, c.y * 12, c.z * 12, 3))), m * 0.45) : col;
      return cmul(mc, strokes(c) * (1 - m) + longStrokes(c) * m); },
    glow: c => { const all = sst(0.02, 0.2, c.v) * sst(1.0, 0.85, c.v); return all * (0.65 + 0.35 * sst(0.3, -0.6, c.sn)); }, // the mane mask (the stag's dark neck)
  });
  parts.push(neck);

  // ---------------------------------------------------------------- head: a wedge, broad at the eyes, a narrow muzzle
  const HJ = HEAD, hAx = norm([0, -0.88, 1]); // the head's axis, sloping down to the nose
  const hp = v => add(HJ, add(mul(hAx, -0.045 + 0.355 * v), [0, 0.012 * sin(PI * v) + 0.02 * (1 - v) ** 2, -0.03 * (1 - v) ** 2]));
  const hPts = [0, 0.15, 0.3, 0.5, 0.7, 0.86, 1].map(hp);
  const hRad = table([[0, 0.062, 0.066], [0.12, 0.074, 0.078], [0.26, 0.084, 0.08], [0.4, 0.068, 0.072], [0.6, 0.046, 0.06], [0.8, 0.034, 0.051], [0.93, 0.031, 0.046], [1, 0.027, 0.039]]);
  const eyeV = 0.27, eyeTh = 0.38;
  const eyeC = [], glandC = [];
  const head = loft({
    name: 'head', path: hPts, ends: [0.08, 0.05], rad: hRad,
    shape: (v, th) => { const c = cos(th), s = sin(th);
      let k = 1 + 0.1 * c * c * sst(0.32, 0.5, v) * sst(0.75, 0.52, v) * max(0, -s + 0.3);  // the cheeks
      k *= 1 - 0.12 * max(0, s) ** 2 * c * c * sst(0.45, 0.8, v);                           // a narrow nasal bridge
      k *= 1 + 0.06 * max(0, s) * sst(0.0, 0.15, v) * sst(0.4, 0.2, v);                     // the brow
      k *= 1 + 0.07 * sst(0.5, 0.95, c * c) * max(0, 1 - abs(s - 0.35) * 2.2) * sst(0.12, 0.24, v) * sst(0.4, 0.28, v); // the orbits
      return k; },
    off: (v, th) => [0, -0.008 * max(0, -sin(th)) * sst(0.6, 0.95, v), 0], // the upper lip hangs a little
    bind: 'head',
    detail: c => { const h = hair(c, 0.0016 * (1 - 0.8 * sst(0.8, 0.97, c.v)), 1.6);
      const gd = min(...glandC.map(g => hypot(...sub(c.P, g)))); return h - 0.003 * sst(0.012, 0.004, gd); }, // a pit in front of each eye
    paint: c => {
      const v = c.v, s = c.sn, g = n3(c.x * 50, c.y * 50, c.z * 50);
      let col = cmix(C.face, C.neck, sst(0.22, 0.0, v) * 0.6);
      col = cmix(col, cmul(C.face, 1.12), sst(0.3, 0.95, s) * sst(0.25, 0.6, v) * 0.35);  // the paler forehead and bridge
      col = cmix(col, C.muzzle, sst(0.8, 0.93, v) * sst(-0.1, 0.5, s));                   // the dark muzzle
      col = cmix(col, C.chin, sst(0.84, 0.95, v) * sst(-0.35, -0.8, s) * 0.8);             // the lip
      const ed = min(...eyeC.map(e => hypot(...sub(c.P, e))));
      col = cmix(col, cmul(C.chin, 1.05), sst(0.032, 0.024, ed) * (elk ? 0.15 : 0.35));   // the pale ring round the eye
      const gd = min(...glandC.map(e => hypot(...sub(c.P, e))));
      col = cmix(col, hex('#1c1410'), sst(0.016, 0.006, gd));                             // the dark gland in front of it
      return cmul(col, strokes(c, 10, 0.22) * (0.97 + 0.06 * g));
    },
  });
  parts.push(head);
  // the lower jaw (closed; the jaw bone opens it a little when grazing)
  parts.push(loft({ name: 'jawLo', path: [add(hp(0.14), [0, -0.05, -0.03]), add(hp(0.36), [0, -0.058, -0.012]), add(hp(0.62), [0, -0.05, 0]), add(hp(0.9), [0, -0.032, 0.004]), add(hp(0.97), [0, -0.03, 0.006])],
    rad: table([[0, 0.05, 0.045], [0.25, 0.056, 0.04], [0.55, 0.042, 0.024], [0.85, 0.025, 0.017], [1, 0.012, 0.01]]), ends: [0.15, 0.25], bind: 'jaw', lo: [16, 10],
    detail: c => hair(c, 0.0014, 1.6), paint: c => cmul(cmix(cmix(C.face, C.neck, sst(0.3, 0.0, c.v) * 0.4), C.chin, sst(-0.3, -0.85, c.sn) * sst(0.5, 0.92, c.v) * 0.6), strokes(c, 10, 0.2)) }));
  // the nose pad: soft, wet, black
  const nP = add(hp(1), [0, -0.006, -0.012]);
  parts.push(blob({ name: 'nose', c: nP, r: [0.029, 0.026, 0.016], axis: norm(add(hAx, [0, -0.25, 0])), mat: 'wet', bind: 'head', lo: [16, 10], veins: false,
    detail: c => 0.0007 * sst(0.3, 0.9, abs(n3(c.x * 700, c.y * 700, c.z * 700))) - 0.004 * sst(0.012, 0.0, abs(c.x) - 0.016) * sst(0.4, 0.7, c.v) * sst(0.0, 0.3, c.sn + 0.2),
    paint: c => cmix(hex('#16110f'), hex('#3a302c'), 0.25 * sst(0.2, 0.9, n3(c.x * 400, c.y * 400, c.z * 400))) }));
  // the eyes: big and dark, on the sides, a little up; a dark lid round each
  for (const s of [1, -1]) {
    const th = s > 0 ? eyeTh : PI - eyeTh, u = (((th - 1.5 * PI) / (2 * PI)) % 1 + 1) % 1;
    const e = head.eval(u, eyeV), out = norm(sub(e.P, e.fr.p)), look = norm(add(out, mul(hAx, 0.35)));
    const ec = add(e.P, mul(out, -0.008)); eyeC.push(ec);
    glandC.push(add(add(e.P, mul(hAx, 0.034)), [0, -0.016, 0]));
    parts.push(blob({ name: 'eye' + s, c: ec, r: [0.019, 0.016, 0.019], axis: look, mat: 'eye', bind: 'head', lo: [16, 10], flat: true, veins: false,
      paint: c => c.v > 0.86 ? hex('#030203') : c.v > 0.55 ? cmix(hex('#2a1608'), hex('#060404'), sst(0.55, 0.86, c.v)) : hex('#0e0a08') }));
    parts.push(loft({ name: 'lid' + s, path: ring(add(ec, mul(look, 0.0055)), look, 0.019, 20), rad: [0.004, 0.003], bind: 'head', lo: [6, 26], veins: false,
      detail: c => 0.0004 * n3(c.x * 800, c.y * 800, c.z * 800), paint: () => hex('#1a1210') }));
  }
  // ---------------------------------------------------------------- ears: long, cupped, held up and out, open forward
  for (const s of [1, -1]) {
    const eb = [s * EAR[0], EAR[1] - 0.005, EAR[2] - 0.01], t = norm([s * 0.62, 0.74, -0.24]), open = norm([s * 0.5, 0.05, 1]), L = 0.178, W = 0.05;
    const side = norm(cross(open, t)), et = add(eb, mul(t, L));
    parts.push(loft({ name: 'ear' + s, path: [add(eb, mul(t, -0.03)), eb, add(eb, mul(t, L * 0.45)), add(eb, mul(t, L * 0.82)), et], side, mir: s,
      rad: table([[0, 0.022, 0.016], [0.15, 0.028, 0.012], [0.4, W, 0.008], [0.68, W * 0.92, 0.006], [0.9, W * 0.5, 0.005], [1, 0.004, 0.003]]), lo: [14, 10],
      off: (v, th) => [0, -0.03 * (1 - cos(th) ** 2) * sst(0.1, 0.4, v) * sst(1.0, 0.7, v), 0],
      bind: s > 0 ? 'ear_l' : 'ear_r',
      detail: c => { const inner = sst(-0.2, 0.4, c.sn); return hair(c, 0.0012 + 0.004 * inner * sst(0.2, 0.5, c.v) * sst(0.0, 0.25, 1 - abs(c.cs)), 1.4); },
      paint: c => { const inner = sst(-0.1, 0.35, c.sn), rim = sst(0.82, 0.97, abs(c.cs)) + sst(0.9, 1.0, c.v);
        let col = cmix(C.face, C.neck, 0.3); col = cmix(col, C.earIn, inner * 0.85); col = cmix(col, hex('#241a14'), clamp(rim) * (elk ? 0.6 : 0.8)); return cmul(col, strokes(c, 12, 0.18)); } }));
  }
  // ---------------------------------------------------------------- legs, hooves and dewclaws
  for (const s of [1, -1]) {
    const X = p => [s * p[0], p[1], p[2]], side = s > 0 ? 'l_' : 'r_';
    { // front: the shoulder along the chest, the upper arm, the forearm, the knee (carpus), the cannon, the fetlock
      const pts = [[0.055, 1.0, 0.42], FU, FL, FF, [0.1, 0.14, 0.462], [0.1, 0.105, 0.47], [0.1, 0.05, 0.495]].map(X);
      const vs = knots(pts), vFU = vs[1], vFL = vs[2], vFF = vs[3], vFet = vs[4];
      const R = vv => {
        if (vv < vFU) { const t = vv / vFU; return [0.02 + 0.012 * t, 0.055 + 0.045 * t]; }
        if (vv < vFL) { const t = (vv - vFU) / (vFL - vFU); return [0.032 + 0.014 * t, 0.1 - 0.032 * t]; }
        if (vv < vFF) { const t = (vv - vFL) / (vFF - vFL); return [0.046 - 0.02 * t * t, 0.066 - 0.034 * t]; }
        if (vv < vFet) { const t = (vv - vFF) / (vFet - vFF), knee = sst(0.15, 0, t); return [0.017 + 0.012 * knee, 0.021 + 0.012 * knee]; }
        const t = (vv - vFet) / (1 - vFet), f = sin(PI * min(1, t * 1.6)); return [0.017 + 0.008 * f, 0.022 + 0.008 * f];
      };
      parts.push(loft({ name: 'legF' + s, path: pts, mir: s, minU: 14, ends: [0.05, 0], rad: R,
        bind: [['chest', 0], [side + 'fu', vFU * 0.7], [side + 'fl', vFL], [side + 'ff', vFF - 0.01]], blend: 0.05,
        detail: c => hair(c, 0.0024 * (1 - 0.5 * sst(vFF, vFet, c.v)), 1.3) + 0.0004 * (strokes(c, 8, 1) - 1) * sst(vFF, vFL, c.v),
        paint: P('legF') }));
      hoof(X([0.1, 0.05, 0.495]), side + 'ff', 0.03, 0.068);
      dewclaws(X([0.1, 0.1, 0.45]), side + 'ff');
    }
    { // back: the haunch, the thigh to the stifle, the gaskin to the hock (its point behind), the cannon, the fetlock
      const pts = [[0.06, 1.02, -0.43], BU, BL, BF, [0.106, 0.145, -0.468], [0.106, 0.105, -0.462], [0.106, 0.05, -0.44]].map(X);
      const vs = knots(pts), vBU = vs[1], vBL = vs[2], vBF = vs[3], vFet = vs[4];
      const R = vv => {
        if (vv < vBU) { const t = vv / vBU; return [0.03 + 0.014 * t, 0.12 + 0.05 * t]; }
        if (vv < vBL) { const t = (vv - vBU) / (vBL - vBU); return [0.044 + 0.012 * t, 0.17 - 0.06 * t]; }
        if (vv < vBF) { const t = (vv - vBL) / (vBF - vBL); return [0.056 - 0.034 * t, 0.11 - 0.07 * pow(t, 0.8)]; }
        if (vv < vFet) { const t = (vv - vBF) / (vFet - vBF), hk = sst(0.18, 0, t); return [0.017 + 0.008 * hk, 0.022 + 0.016 * hk]; }
        const t = (vv - vFet) / (1 - vFet), f = sin(PI * min(1, t * 1.6)); return [0.017 + 0.008 * f, 0.022 + 0.008 * f];
      };
      parts.push(loft({ name: 'legB' + s, path: pts, mir: s, minU: 14, ends: [0.05, 0], rad: R,
        off: (vv, th) => { const back = max(0, -sin(th)); return [0, -(back ** 3) * 0.028 * sst(vBL, vBF - 0.02, vv) * sst(vBF + 0.03, vBF - 0.005, vv), 0]; }, // the hamstring to the point of the hock
        bind: [['hips', 0], [side + 'bu', vBU * 0.8], [side + 'bl', vBL], [side + 'bf', vBF - 0.005]], blend: 0.05,
        detail: c => hair(c, 0.0026 * (1 - 0.5 * sst(vBF, vFet, c.v)), 1.3) + 0.0004 * (strokes(c, 8, 1) - 1) * sst(vBF, vBL, c.v),
        paint: P('legB') }));
      hoof(X([0.106, 0.05, -0.44]), side + 'bf', 0.029, 0.064);
      dewclaws(X([0.106, 0.1, -0.475]), side + 'bf');
    }
  }
  // ---------------------------------------------------------------- tail: short, hanging over the rump patch
  parts.push(loft({ name: 'tail', path: [[0, 1.0, -0.575], [0, 0.99, -0.625], [0, 0.955, -0.658], [0, 0.91, -0.67], [0, 0.875, -0.669]], seam: PI / 2,
    rad: table([[0, 0.032, 0.032], [0.25, 0.036, 0.022], [0.7, 0.03, 0.017], [1, 0.012, 0.008]]), ends: [0, 0.2], lo: [12, 10],
    bind: [['hips', 0], ['tail0', 0.2], ['tail1', 0.5], ['tail2', 0.8]],
    detail: c => hair(c, 0.004, 1), paint: c => cmul(cmix(C.tail, hex('#3a2a1e'), sst(0.3, 0.9, c.sn) * (elk ? 0.2 : 0.7)), strokes(c, 10, 0.25)) }));

  function hoof(at, bone, r, L) { // two pointed halves, a little apart at the front, dark horn
    for (const d of [1, -1]) {
      const c = add(at, [d * r * 0.52, -0.014, L * 0.1]);
      parts.push(loft({ name: 'hoof' + parts.length, path: [add(c, [0, 0.022, -L * 0.42]), add(c, [0, 0.008, -L * 0.1]), add(c, [d * r * 0.08, -0.016, L * 0.32]), add(c, [d * r * 0.18, -0.034, L * 0.55])],
        rad: table([[0, r * 0.56, r * 0.5], [0.4, r * 0.6, r * 0.62], [0.8, r * 0.4, r * 0.42], [1, r * 0.06, r * 0.05]]), ends: [0.2, 0.06], shape: (v, th) => 1 - 0.25 * max(0, -sin(th)) ** 2,
        mat: 'horn', bind: bone, lo: [12, 8], veins: false,
        detail: c => 0.0005 * sin(c.l * 900 + 3 * n3(c.x * 200, c.y * 200, c.z * 200)) + 0.0004 * n3(c.x * 600, c.y * 600, c.z * 600),
        paint: c => cmix(hex('#1c1816'), hex('#3e3630'), 0.4 * sst(0.2, 0.9, n3(c.x * 90, c.y * 300, c.z * 90)) + 0.2 * sst(0.7, 1, c.v)) }));
    }
  }
  function dewclaws(at, bone) {
    for (const d of [1, -1]) parts.push(blob({ name: 'dew' + parts.length, c: add(at, [d * 0.012, -0.03, -0.012]), r: [0.007, 0.012, 0.008], axis: [0, -0.8, -0.6], mat: 'horn', bind: bone, lo: [8, 6], veins: false, paint: () => hex('#24201c') }));
  }
  return {
    name: { red: 'Deer body (red deer coat)', elk: 'Deer body (lake elk coat)', hart: 'Deer body (the Elder Hart\'s coat)' }[coatName], bones, parts,
    atlas: [1024, 1024], edge: o.edge ?? 0.017, hiTris: 1.5e6, veinK: 9, aoDist: 0.35, cavK: 0.1, // a sleek coat: shallow creases
  };
}
// arc-length fraction at each control point (to bind the legs to the right bones at the right joints)
function knots(pts) { const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + hypot(...sub(pts[i], pts[i - 1]))); return d.map(x => x / d[d.length - 1]); }
function ring(c, n, r, k) { const a = norm(cross(n, abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = cross(n, a), out = []; for (let i = 0; i <= k; i++) { const t = (i / k) * 2 * PI; out.push(add(c, add(mul(a, cos(t) * r), mul(b, sin(t) * r)))); } return out; }
