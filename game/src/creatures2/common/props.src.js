// Source models: the stolen things the Gnaw wear (each baked like a creature, with one bone).
//   Mirrormere: a fishing float, a spoon lure.   Bogmire Fen: a dead lamp, a lamp-hook, a lamp-pole with its bracket.
//   The Heartwood: a handbell, a chapel candlestick, the town's great bell (with its clapper), the belfry's timbers.
import { B, loft, blob, table, add, mul } from './model.js';
import { sst, n3, fbm, ridge, clamp, swk, cell2, wrinkles } from './paint.js';
import { hex, cmix, cmul } from './noise.js';
const { sin, cos, PI, abs, max, min, pow } = Math;

// a turned shape round the y axis: prof = [[y, r], ...]
const turned = (o) => { const ys = o.prof.map(p => p[0]), y0 = ys[0], y1 = ys[ys.length - 1]; return loft({ ...o, path: [[0, y0, 0], [0, (y0 + y1) / 2, 0], [0, y1, 0]], side: [1, 0, 0], rad: v => { const y = y0 + (y1 - y0) * v; return [profAt(o.prof, y), profAt(o.prof, y)]; } }); };
function profAt(p, y) { for (let i = 1; i < p.length; i++) if (y <= p[i][0]) { const t = (y - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t; } return p[p.length - 1][1]; }
const square = n => (v, th) => pow(pow(abs(cos(th)), n) + pow(abs(sin(th)), n), -1 / n); // a squared-off section
const rust = c => { const r = sst(0.3, 0.8, fbm(c.x * 30, c.y * 30, c.z * 30, 3) * 0.5 + 0.5); return cmix(hex('#2a2624'), hex('#7a3e1e'), r * 0.8); };
const bronze = c => { const pat = sst(-0.2, 1.5, -c.cav) * 0.8 + 0.4 * sst(0.3, 0.8, fbm(c.x * 6, c.y * 6, c.z * 6, 3) * 0.5 + 0.5); return cmix(hex('#7a5a2e'), hex('#4e8a72'), clamp(pat)); };
const oak = c => cmul(cmix(hex('#3a2a1c'), hex('#6a5038'), sst(0.2, 0.8, ridge(c.a * 20, c.l * 2, 0.3, 3))), swk('bark', c.a * 3, c.l * 1.5, 0.5));
const woodGrain = c => 0.004 * ridge(c.a * 40, c.l * 3, 0.7, 4) + 0.002 * n3(c.x * 60, c.y * 60, c.z * 60);
const one = (name, parts, atlas, hi, edge, extraBones = []) => ({ name, bones: [B('root', null, [0, 0, 0]), ...extraBones], parts, atlas, hiTris: hi, edge, veinK: 8, aoDist: 0.2 });

export function make(kind) {
  const P = [];
  if (kind === 'float') { // a quill float, red top, white band, a little brass eye
    P.push(turned({ name: 'float', prof: [[-0.06, 0.0005], [-0.05, 0.004], [-0.01, 0.011], [0.01, 0.012], [0.04, 0.007], [0.075, 0.003], [0.09, 0.0006]], bind: 'root', mat: 'wet',
      detail: c => 0.00015 * n3(c.x * 2000, c.y * 2000, c.z * 2000) - 0.0003 * sst(0.0006, 0, abs(c.y - 0.012)), paint: c => c.y > 0.012 ? cmix(hex('#c0201a'), hex('#e8402a'), 0.3) : c.y > 0.006 ? hex('#f0ece0') : cmix(hex('#5a4a2a'), hex('#8a7a4a'), 0.5) }));
    return one('Fishing float', P, [256, 256], 1.0e6, 0.003);
  }
  if (kind === 'lure') { // a spoon lure: hammered brass, a treble hook
    P.push(loft({ name: 'spoon', path: [[0, 0, -0.03], [0, 0.002, 0], [0, 0, 0.03]], side: [1, 0, 0], rad: v => [0.012 * sin(PI * v) ** 0.6 + 0.0005, 0.0018], off: (v, th) => [0, 0.003 * cos(th) ** 2, 0], bind: 'root', mat: 'metal',
      detail: c => 0.0002 * (cell2(c.a * 500, c.l * 500).d1 - 0.4), paint: c => cmix(hex('#c8a050'), hex('#e8d080'), 0.5 + 0.5 * n3(c.x * 300, c.y * 300, c.z * 300)) }));
    P.push(loft({ name: 'ring', path: [[0, 0, 0.03], [0, 0.002, 0.036], [0, 0, 0.042], [0, -0.002, 0.036], [0, 0, 0.0301]], rad: 0.0009, bind: 'root', mat: 'metal', lo: [6, 16], paint: () => hex('#8a8a8a'), veins: false }));
    for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2; P.push(loft({ name: 'hook' + k, path: [[0, 0, -0.03], [0, 0, -0.045], [sin(a) * 0.008, cos(a) * 0.008, -0.055], [sin(a) * 0.006, cos(a) * 0.006, -0.048]], rad: 0.0008, bind: 'root', mat: 'metal', lo: [6, 12], paint: () => hex('#5a5a5e'), veins: false })); }
    return one('Spoon lure', P, [256, 256], 1.0e6, 0.003);
  }
  if (kind === 'lamp') { // a dead iron lamp: base, four bars, cracked glass, a cone roof and a ring
    P.push(turned({ name: 'base', prof: [[0, 0.06], [0.02, 0.065], [0.03, 0.055], [0.035, 0.05]], bind: 'root', mat: 'metal', detail: c => 0.0006 * fbm(c.x * 200, c.y * 200, c.z * 200, 2), paint: rust }));
    P.push(turned({ name: 'glass', prof: [[0.03, 0.045], [0.2, 0.048]], bind: 'root', mat: 'glass', detail: c => -0.0004 * sst(0.01, 0, abs(ridge(c.x * 40, c.y * 40, c.z * 40, 2) - 0.9)),
      paint: c => cmix(hex('#8a9a8a'), hex('#3a4038'), 0.5 + 0.3 * n3(c.x * 50, c.y * 50, c.z * 50)), glow: c => 0.55, veins: false }));
    P.push(turned({ name: 'wick', prof: [[0.03, 0.012], [0.08, 0.01], [0.1, 0.004]], bind: 'root', paint: () => hex('#3a3026'), glow: c => sst(0.06, 0.1, c.y), veins: false }));
    for (let k = 0; k < 4; k++) { const a = k / 4 * PI * 2 + PI / 4; P.push(loft({ name: 'bar' + k, path: [[sin(a) * 0.052, 0.03, cos(a) * 0.052], [sin(a) * 0.055, 0.12, cos(a) * 0.055], [sin(a) * 0.052, 0.205, cos(a) * 0.052]], rad: 0.0045, ends: [0.05, 0.05], bind: 'root', mat: 'metal', lo: [6, 8], detail: c => 0.0005 * n3(c.x * 300, c.y * 300, c.z * 300), paint: rust })); }
    P.push(turned({ name: 'roof', prof: [[0.2, 0.062], [0.215, 0.064], [0.25, 0.03], [0.27, 0.012], [0.28, 0.0005]], bind: 'root', mat: 'metal', detail: c => 0.0007 * fbm(c.x * 200, c.y * 200, c.z * 200, 2), paint: rust }));
    P.push(loft({ name: 'handle', path: [[0, 0.275, 0], [0.018, 0.29, 0], [0, 0.31, 0], [-0.018, 0.29, 0], [0, 0.2751, 0.0001]], side: [0, 0, 1], rad: 0.0035, bind: 'root', mat: 'metal', lo: [6, 16], paint: rust }));
    return one('Dead lamp', P, [512, 512], 1.2e6, 0.008);
  }
  if (kind === 'hook') { // a lamp-hook: an iron S
    P.push(loft({ name: 'hook', path: [[0, 0.12, 0], [0.025, 0.11, 0], [0.028, 0.08, 0], [0, 0.06, 0], [-0.028, 0.04, 0], [-0.025, 0.01, 0], [0, 0.0, 0], [0.012, 0.012, 0]], side: [0, 0, 1], rad: table([[0, 0.003], [0.5, 0.0055], [1, 0.002]]), ends: [0.03, 0.03], bind: 'root', mat: 'metal',
      detail: c => 0.0004 * fbm(c.x * 300, c.y * 300, c.z * 300, 2), paint: rust }));
    return one('Lamp-hook', P, [256, 256], 1.0e6, 0.004);
  }
  if (kind === 'pole') { // the stilt town's lamp-pole: a weathered post, a cross-arm, an iron bracket with the hook and lamp hanging
    P.push(loft({ name: 'post', path: [[0, -0.2, 0], [0, 2.5, 0.02], [0, 5.2, 0]], shape: square(5), rad: table([[0, 0.12], [0.9, 0.1], [1, 0.095]]), ends: [0.01, 0.01], bind: 'root', detail: woodGrain, paint: c => cmul(oak(c), 0.9 + 0.3 * sst(0.7, 1, c.v)) }));
    P.push(loft({ name: 'arm', path: [[0, 4.9, -0.1], [0, 4.92, 0.4], [0, 4.9, 0.95]], shape: square(5), side: [0, 1, 0], rad: [0.07, 0.06], ends: [0.01, 0.01], bind: 'root', detail: woodGrain, paint: oak }));
    P.push(loft({ name: 'brace', path: [[0, 4.3, 0.06], [0, 4.6, 0.4], [0, 4.87, 0.7]], shape: square(5), rad: 0.04, ends: [0.02, 0.02], bind: 'root', detail: woodGrain, paint: oak }));
    P.push(loft({ name: 'strap', path: [[0.075, 4.86, 0.85], [0.075, 4.975, 0.85], [0, 4.975, 0.85], [-0.075, 4.975, 0.85], [-0.075, 4.86, 0.85]], side: [0, 0, 1], rad: [0.012, 0.004], bind: 'root', mat: 'metal', lo: [6, 14], paint: rust }));
    P.push(loft({ name: 'chain', path: [[0, 4.86, 0.88], [0, 4.7, 0.88], [0, 4.55, 0.88]], rad: 0.012, bind: 'root', mat: 'metal', lo: [8, 10], detail: c => 0.006 * (abs(sin(c.l * 70)) - 0.5), paint: rust }));
    P.push(blob({ name: 'cap', c: [0, 5.17, 0], r: [0.14, 0.05, 0.14], bind: 'root', detail: woodGrain, paint: c => cmix(hex('#2e3a20'), hex('#5a6a30'), 0.5) }));
    return one('Lamp-pole', P, [1024, 1024], 1.6e6, 0.06);
  }
  if (kind === 'handbell') { // a chapel handbell: bronze cup, a turned wooden handle
    P.push(turned({ name: 'cup', prof: [[0, 0.06], [0.01, 0.058], [0.04, 0.045], [0.08, 0.035], [0.1, 0.03], [0.11, 0.0005]], bind: 'root', mat: 'metal', detail: c => 0.0008 * sst(0.003, 0, abs(c.y - 0.05)) + 0.0003 * fbm(c.x * 300, c.y * 300, c.z * 300, 2), paint: bronze }));
    P.push(turned({ name: 'handle', prof: [[0.105, 0.012], [0.13, 0.016], [0.17, 0.012], [0.2, 0.017], [0.215, 0.0005]], bind: 'root', detail: woodGrain, paint: c => cmix(hex('#3a2416'), hex('#7a4a2a'), 0.5) }));
    P.push(blob({ name: 'clapperB', c: [0, 0.015, 0], r: [0.012, 0.012, 0.012], bind: 'root', mat: 'metal', lo: [10, 8], paint: () => hex('#3a3a3a'), veins: false }));
    return one('Handbell', P, [256, 256], 1.0e6, 0.006);
  }
  if (kind === 'candlestick') { // a brass chapel candlestick with a melted candle
    P.push(turned({ name: 'stick', prof: [[0, 0.075], [0.012, 0.075], [0.025, 0.04], [0.06, 0.02], [0.08, 0.03], [0.1, 0.015], [0.2, 0.013], [0.22, 0.03], [0.235, 0.035], [0.24, 0.02]], bind: 'root', mat: 'metal',
      detail: c => 0.0003 * fbm(c.x * 300, c.y * 300, c.z * 300, 2), paint: c => cmix(hex('#8a6a2a'), hex('#d8b060'), 0.5 + 0.4 * sst(-1, 1, c.cav)) }));
    P.push(turned({ name: 'candle', prof: [[0.235, 0.019], [0.3, 0.018], [0.34, 0.016], [0.345, 0.0006]], bind: 'root', detail: c => 0.003 * sst(0.4, 0.9, n3(c.a * 80, c.l * 10, 2)) * sst(0.25, 0.32, c.y), paint: () => hex('#ece0c8'), veins: false }));
    P.push(turned({ name: 'wickC', prof: [[0.34, 0.002], [0.36, 0.0015], [0.362, 0.0003]], bind: 'root', paint: () => hex('#1a1410'), glow: c => 0.4, veins: false }));
    return one('Chapel candlestick', P, [256, 256], 1.0e6, 0.006);
  }
  if (kind === 'bell') { // the town's great bell: two metres of bronze, an inscribed band, a crack, canons on the crown, the clapper on its own bone
    const prof = [[0, 1.0], [0.04, 1.02], [0.1, 0.98], [0.3, 0.86], [0.7, 0.66], [1.2, 0.56], [1.6, 0.54], [1.85, 0.5], [1.95, 0.38], [2.0, 0.0006]];
    P.push(turned({ name: 'bell', prof, bind: 'root', mat: 'metal',
      detail: c => { const band = sst(0.01, 0, abs(c.y - 1.62) - 0.06) * 0.006 + (abs(c.y - 1.62) < 0.05 ? 0.004 * sst(0.3, 0.7, cell2(c.a * 14, c.y * 30).d1) : 0); const crack = -0.012 * sst(0.012, 0, abs(c.a - 0.6 - 0.1 * sin(c.y * 7))) * sst(1.0, 0.2, c.y); const lip = 0.008 * sst(0.06, 0.0, abs(c.y - 0.08)); return band + crack + lip + 0.0015 * fbm(c.x * 20, c.y * 20, c.z * 20, 3); },
      paint: c => cmul(bronze(c), 0.85 + 0.3 * sst(0.0, 1.0, c.N[1] * 0.5 + 0.5)) }));
    P.push(turned({ name: 'inside', prof: [[0.02, 0.97], [0.3, 0.82], [0.7, 0.62], [1.2, 0.52], [1.6, 0.5], [1.85, 0.44], [1.9, 0.0006]], bind: 'root', mat: 'metal', flip: true, paint: () => hex('#3a2a18'), veins: false }));
    for (let k = 0; k < 4; k++) { const a = k / 4 * PI * 2; P.push(loft({ name: 'canon' + k, path: [[sin(a) * 0.15, 1.95, cos(a) * 0.15], [sin(a) * 0.28, 2.18, cos(a) * 0.28], [sin(a) * 0.08, 2.25, cos(a) * 0.08]], rad: 0.055, ends: [0.05, 0.1], bind: 'root', mat: 'metal', lo: [10, 10], detail: c => 0.002 * fbm(c.x * 30, c.y * 30, c.z * 30, 2), paint: bronze })); }
    P.push(loft({ name: 'clapper', path: [[0, 1.85, 0], [0, 1.2, 0], [0, 0.45, 0]], rad: table([[0, 0.05], [0.7, 0.04], [0.85, 0.11], [1, 0.0]]), ends: [0.02, 0.05], bind: 'clapper', mat: 'metal', lo: [12, 14], detail: c => 0.002 * fbm(c.x * 30, c.y * 30, c.z * 30, 2), paint: rust }));
    return one('The great bell', P, [2048, 1024], 2.5e6, 0.07, [B('clapper', 'root', [0, 1.85, 0])]);
  }
  if (kind === 'timbers') { // the belfry's frame: two posts, the headstock, braces, broken ends and iron straps
    const beam = (name, a, b, r, rough = 1) => loft({ name, path: [a, add(mul(a, 0.5), mul(b, 0.5)), b], shape: square(6), side: abs(b[1] - a[1]) > abs(b[0] - a[0]) ? [1, 0, 0] : [0, 1, 0], rad: v => r * (1 - 0.15 * sst(0.85, 1, v) * rough), ends: [0.005, 0.005], bind: 'root',
      detail: c => woodGrain(c) * 2 - 0.02 * sst(0.97, 1, c.v) * rough * abs(n3(c.x * 20, c.y * 20, c.z * 20)), paint: c => cmul(oak(c), 0.75 + 0.3 * sst(-0.5, 1, c.N[1])) });
    P.push(beam('postL', [-1.4, -0.2, 0], [-1.35, 3.2, 0], 0.18), beam('postR', [1.4, -0.2, 0], [1.38, 2.6, 0.1], 0.18), beam('head', [-1.7, 3.05, 0], [1.6, 2.75, 0.05], 0.17));
    P.push(beam('braceL', [-1.35, 2.1, 0], [-0.7, 2.95, 0], 0.09), beam('braceR', [1.35, 1.9, 0.08], [0.75, 2.83, 0.03], 0.09), beam('sill', [-1.6, 0.05, 0.25], [1.5, 0.0, -0.2], 0.14, 0.3), beam('broken', [1.38, 2.6, 0.1], [1.9, 3.3, 0.5], 0.14));
    for (const x of [-1.37, 1.39]) P.push(loft({ name: 'strap' + x, path: [[x - 0.2, 2.9 + (x > 0 ? -0.3 : 0), 0.2], [x, 2.9 + (x > 0 ? -0.3 : 0), 0.21], [x + 0.2, 2.9 + (x > 0 ? -0.3 : 0), 0.2]], side: [0, 1, 0], rad: [0.06, 0.012], bind: 'root', mat: 'metal', lo: [6, 8], paint: rust, veins: false }));
    return one('The belfry timbers', P, [1024, 1024], 2e6, 0.08);
  }
  throw new Error('no prop ' + kind);
}
