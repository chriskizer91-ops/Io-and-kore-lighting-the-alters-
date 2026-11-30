// Source models (slip creatures5): the stolen things the Gnaw of Northwood, Harvest Downs and the Stormwall wear, each
// baked like a creature (a very detailed source model onto a light game model), in the manner of common/props.src.js.
//   Northwood:      antler (a shed antler), bone (an old long bone), crown (the Bare Crown's antlers: an elk's that died
//                   before the First Coven came, a ring of points far too wide for any living elk, a scrap of skull)
//   Harvest Downs:  sickle (a rusted farm sickle), vane (a weathervane: a cockerel on an arrow), scarecrow (a coat on a
//                   cross of poles, a sack head tied at the neck with no face on it, a straw hat; its arms and head on
//                   bones), sails (the windmill's four lattice sails), millstone
//   The Stormwall:  net (a bundle of old fishing net), cork (a cork float on its rope), anchor (a rusted anchor), chain
//                   (its links), lens (the lighthouse's great lens: rings of prisms in a brass frame)
// Painted with the slip's swatches (common/viewer5/swatches5.py): horn (Kore's horn), straw (the Glowcap's chevrons),
// cloth (Kore's cloak), stone (the Thornhound's plates), and Chris's Thornhound bark.
import { B, loft, blob, table, add, sub, mul, norm, cross } from './model.js';
import { sst, n3, fbm, ridge, clamp, swk, sw, cell2 } from './paint.js';
import { hex, cmix, cmul, cell3 } from './noise.js';
const { sin, cos, PI, abs, max, min, pow, sqrt, atan2 } = Math;

const turned = (o) => { const ys = o.prof.map(p => p[0]), y0 = ys[0], y1 = ys[ys.length - 1]; return loft({ ...o, path: [[0, y0, 0], [0, (y0 + y1) / 2, 0], [0, y1, 0]], side: [1, 0, 0], rad: v => { const y = y0 + (y1 - y0) * v, r = profAt(o.prof, y); return [r, r]; } }); };
function profAt(p, y) { for (let i = 1; i < p.length; i++) if (y <= p[i][0]) { const t = (y - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t; } return p[p.length - 1][1]; }
const square = n => (v, th) => pow(pow(abs(cos(th)), n) + pow(abs(sin(th)), n), -1 / n);
const rust = c => { const r = sst(0.3, 0.8, fbm(c.x * 30, c.y * 30, c.z * 30, 3) * 0.5 + 0.5); return cmul(cmix(hex('#2a2624'), hex('#7a3e1e'), r * 0.85), swk('bark', c.a * 6, c.l * 6, 0.3)); };
const iron = c => cmix(rust(c), hex('#3a3634'), 0.35);
const oak = c => cmul(cmix(hex('#3a2a1c'), hex('#6a5038'), sst(0.2, 0.8, ridge(c.a * 20, c.l * 2, 0.3, 3))), swk('bark', c.a * 3, c.l * 1.5, 0.5));
const weathered = c => cmul(cmix(hex('#5a5048'), hex('#8a8070'), sst(0.2, 0.8, ridge(c.a * 30, c.l * 3, 0.3, 3))), swk('bark', c.a * 3, c.l * 1.5, 0.45));
const woodGrain = c => 0.004 * ridge(c.a * 40, c.l * 3, 0.7, 4) + 0.002 * n3(c.x * 60, c.y * 60, c.z * 60);
const boneCol = c => cmul(cmix(hex('#d8ccb0'), hex('#8a7a5a'), sst(0.3, 0.9, fbm(c.x * 20, c.y * 20, c.z * 20, 3) * 0.5 + 0.5) * 0.5 + 0.3 * sst(-0.5, -2, c.cav || 0)), 0.85 + 0.25 * sw('horn', c.a * 4, c.l * 3));
const one = (name, parts, atlas, hi, edge, extraBones = [], o = {}) => ({ name, bones: [B('root', null, [0, 0, 0]), ...extraBones], parts, atlas, hiTris: hi, edge, veinK: o.veinK ?? 8, aoDist: o.aoDist ?? 0.2 });
const R = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

export function make(kind) {
  const P = [];
  if (kind === 'antler' || kind === 'crown') return antlers(kind);
  if (kind === 'bone') { // a long bone, weathered: the shaft, the round head at the top, two knuckles at the bottom
    P.push(loft({ name: 'shaft', path: [[0, 0.04, 0], [0.004, 0.2, 0.002], [0, 0.36, 0]], rad: table([[0, 0.022], [0.15, 0.016], [0.5, 0.0135], [0.85, 0.016], [1, 0.022]]), shape: (v, th) => 1 + 0.12 * cos(th * 2) * sst(0.3, 0.7, v), bind: 'root', ends: [0, 0],
      detail: c => 0.0008 * fbm(c.x * 120, c.y * 40, c.z * 120, 3) - 0.0012 * sst(0.0015, 0, abs(c.a - 0.03 - 0.01 * sin(c.y * 40))) * sst(0.2, 0.6, c.v), paint: boneCol }));
    P.push(blob({ name: 'head', c: [-0.012, 0.385, 0.004], r: [0.024, 0.024, 0.024], bind: 'root', detail: c => 0.0006 * fbm(c.x * 200, c.y * 200, c.z * 200, 3), paint: boneCol }));
    P.push(blob({ name: 'neck', c: [-0.004, 0.37, 0.002], r: [0.016, 0.022, 0.016], axis: [-0.5, 1, 0], bind: 'root', paint: boneCol }));
    for (const s of [1, -1]) P.push(blob({ name: 'knuckle' + s, c: [s * 0.014, 0.025, 0.004], r: [0.017, 0.022, 0.02], bind: 'root', detail: c => 0.0006 * fbm(c.x * 200, c.y * 200, c.z * 200, 3), paint: boneCol }));
    return one('Old bone', P, [512, 512], 1.0e6, 0.005);
  }
  if (kind === 'sickle') { // a rusted crescent blade on a worn wooden handle
    P.push(turned({ name: 'handle', prof: [[0, 0.016], [0.02, 0.018], [0.09, 0.019], [0.12, 0.016], [0.13, 0.013]], bind: 'root', detail: woodGrain, paint: c => cmul(oak(c), 1.15) }));
    P.push(turned({ name: 'ferrule', prof: [[0.125, 0.015], [0.15, 0.014]], bind: 'root', mat: 'metal', paint: iron }));
    const bl = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = -0.2 + t * 2.7, r = 0.11 + 0.02 * t; bl.push([sin(a) * r, 0.15 + 0.11 - cos(a) * r * 0.95, 0]); }
    P.push(loft({ name: 'blade', path: bl, side: [0, 0, 1], rad: v => [0.0025 * (1 - 0.6 * v), 0.016 * Math.sqrt(sst(0, 0.05, v)) * (1 - 0.85 * pow(v, 1.6))], off: (v, th) => [0, 0.01 * (1 - v), 0], bind: 'root', mat: 'metal', ends: [0.02, 0.02],
      detail: c => 0.0003 * fbm(c.x * 300, c.y * 300, c.z * 300, 3) - 0.0004 * sst(0.6, 0.9, n3(c.x * 800, c.y * 800, c.z * 800)), paint: c => cmix(rust(c), hex('#9a948a'), sst(0.0, -0.8, sin(c.th)) * 0.4) }));
    return one('Rusted sickle', P, [512, 512], 1.0e6, 0.005);
  }
  if (kind === 'vane') { // a weathervane: the rod, the arrow, the four arms, a cockerel cut from sheet iron
    P.push(turned({ name: 'rod', prof: [[0, 0.008], [0.5, 0.007], [0.52, 0.016], [0.54, 0.008], [0.7, 0.006]], bind: 'root', mat: 'metal', paint: iron }));
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { P.push(loft({ name: `arm${dx}${dz}`, path: [[0, 0.3, 0], [dx * 0.1, 0.3, dz * 0.1], [dx * 0.2, 0.3, dz * 0.2]], rad: 0.004, bind: 'root', mat: 'metal', lo: [6, 6], paint: iron })); P.push(blob({ name: `ball${dx}${dz}`, c: [dx * 0.205, 0.3, dz * 0.205], r: [0.012, 0.012, 0.012], bind: 'root', mat: 'metal', lo: [10, 8], paint: iron })); }
    P.push(loft({ name: 'arrow', path: [[0, 0.56, -0.22], [0, 0.56, 0], [0, 0.56, 0.22]], rad: 0.005, bind: 'root', mat: 'metal', lo: [6, 10], paint: iron }));
    P.push(loft({ name: 'point', path: [[0, 0.56, 0.21], [0, 0.56, 0.25], [0, 0.56, 0.29]], side: [0, 1, 0], rad: v => [0.035 * (1 - v) + 0.001, 0.0025], bind: 'root', mat: 'metal', lo: [6, 8], paint: iron }));
    P.push(loft({ name: 'fin', path: [[0, 0.56, -0.2], [0, 0.56, -0.25], [0, 0.56, -0.3]], side: [0, 1, 0], rad: v => [0.022 + 0.03 * v, 0.0025], bind: 'root', mat: 'metal', lo: [6, 8], paint: iron }));
    // the cockerel: body, breast, tail plume, neck, head with its comb, legs on the arrow
    const flat = (name, c, r, axis, sh) => P.push(blob({ name, c, r, axis, bind: 'root', mat: 'metal', lo: [16, 10], shape: sh, detail: c2 => 0.0004 * fbm(c2.x * 200, c2.y * 200, c2.z * 200, 2), paint: iron }));
    flat('body', [0, 0.69, 0.0], [0.004, 0.05, 0.08], [0, 0, 1]); flat('breast', [0, 0.72, 0.06], [0.004, 0.045, 0.035], [0, 1, 0.5]);
    flat('tail', [0, 0.75, -0.09], [0.004, 0.07, 0.035], [0, 1, -0.6], (v, th) => 1 + 0.25 * sin(v * 18) * sst(0.3, 1, v)); flat('neck', [0, 0.77, 0.08], [0.004, 0.035, 0.022], [0, 1, 0.3]);
    flat('head', [0, 0.82, 0.095], [0.004, 0.022, 0.025], [0, 0.2, 1]); flat('comb', [0, 0.85, 0.09], [0.0035, 0.016, 0.022], [0, 0, 1], (v, th) => 1 + 0.3 * max(0, sin(th)) * sin(v * 20));
    flat('beak', [0, 0.818, 0.125], [0.003, 0.006, 0.012], [0, -0.3, 1]);
    for (const z of [-0.02, 0.03]) P.push(loft({ name: 'leg' + z, path: [[0, 0.645, z], [0, 0.6, z + 0.005], [0, 0.565, z]], rad: 0.004, bind: 'root', mat: 'metal', lo: [6, 6], paint: iron }));
    return one('Weathervane', P, [512, 512], 1.1e6, 0.006);
  }
  if (kind === 'scarecrow') return scarecrow();
  if (kind === 'sails') { // the windmill's sails: a hub, four stocks, each with its lattice frame and rags of sailcloth
    const rr = R(7), L = 5.2;
    P.push(blob({ name: 'hub', c: [0, 0, 0.1], r: [0.35, 0.35, 0.3], axis: [0, 0, 1], bind: 'root', detail: woodGrain, paint: c => cmul(weathered(c), 0.8) }));
    P.push(loft({ name: 'windshaft', path: [[0, 0, -0.8], [0, 0, -0.3], [0, 0, 0.15]], rad: 0.22, bind: 'root', shape: square(4), detail: woodGrain, paint: weathered }));
    for (let k = 0; k < 4; k++) {
      const a = k * PI / 2 + 0.25, d = [cos(a), sin(a), 0], s2 = [-sin(a), cos(a), 0];
      P.push(loft({ name: 'stock' + k, path: [add(mul(d, 0.2), [0, 0, 0.2]), add(mul(d, L * 0.5), [0, 0, 0.25]), add(mul(d, L), [0, 0, 0.28])], rad: v => [0.11 * (1 - 0.4 * v), 0.09 * (1 - 0.4 * v)], side: [0, 0, 1], shape: square(5), bind: 'root', ends: [0.01, 0.01], detail: woodGrain, paint: weathered }));
      for (let i = 0; i <= 9; i++) { const t = 0.2 + i / 9 * 0.78, p0 = add(mul(d, L * t), [0, 0, 0.3]); if (i === 6 && k === 2) continue; // a bar is gone from one sail
        P.push(loft({ name: `bar${k}_${i}`, path: [p0, add(p0, mul(s2, 0.55)), add(p0, add(mul(s2, 1.1), [0, 0, -0.02]))], rad: 0.03, side: [0, 0, 1], shape: square(4), bind: 'root', lo: [6, 8], ends: [0.02, 0.02], detail: woodGrain, paint: weathered })); }
      for (const off of [0.55, 1.1]) P.push(loft({ name: `rail${k}_${off}`, path: [add(add(mul(d, L * 0.18), mul(s2, off)), [0, 0, 0.32]), add(add(mul(d, L * 0.6), mul(s2, off)), [0, 0, 0.33]), add(add(mul(d, L * 0.99), mul(s2, off)), [0, 0, 0.34])], rad: 0.028, side: [0, 0, 1], shape: square(4), bind: 'root', lo: [6, 20], detail: woodGrain, paint: weathered }));
      // a rag of sailcloth on each frame, torn
      const c0 = add(add(mul(d, L * (0.45 + rr() * 0.2)), mul(s2, 0.55)), [0, 0, 0.36]);
      P.push(loft({ name: 'cloth' + k, path: [add(c0, mul(d, -L * 0.22)), c0, add(c0, mul(d, L * 0.22))], side: s2, rad: v => [0.5 * (0.7 + 0.3 * sin(v * 9 + k)), 0.008], bind: 'root', lo: [12, 16],
        shape: (v, th) => 1 - 0.4 * max(0, sin(v * 23 + k * 3)) * sst(0.6, 1, abs(cos(th))), off: (v, th) => [0, 0, 0.06 * sin(v * 7 + k)],
        detail: c => 0.003 * (sw('cloth', c.a * 2, c.l * 2) - 0.5), paint: c => cmul(cmix(hex('#b8a888'), hex('#6a5a44'), sst(0.2, 0.9, fbm(c.x * 4, c.y * 4, c.z * 4, 3) * 0.5 + 0.5)), 0.8 + 0.3 * sw('cloth', c.a * 2, c.l * 2)) }));
    }
    return one('The windmill\'s sails', P, [1024, 1024], 1.8e6, 0.12, [], { aoDist: 1.2 });
  }
  if (kind === 'millstone') { // a round stone with a square eye, its face dressed with furrows
    const Rm = 0.62, Rh = 0.12, H = 0.16;
    const ring = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * 2 * PI; ring.push([cos(a) * (Rm + Rh) / 2, 0, sin(a) * (Rm + Rh) / 2]); }
    P.push(loft({ name: 'stone', path: ring, side: [0, 1, 0], rad: [(Rm - Rh) / 2, H], shape: square(6), bind: 'root', lo: [24, 120], ends: [0, 0],
      detail: c => { const face = abs(c.N[1]) > 0.7; const fr = face ? 0.006 * sst(0.85, 1, abs(sin(atan2(c.z, c.x) * 10 + Math.hypot(c.x, c.z) * 9))) : 0; return 0.004 * fbm(c.x * 20, c.y * 20, c.z * 20, 4) - fr + 0.003 * (sw('stone', c.a * 1.5, c.l * 1.5) - 0.5); },
      paint: c => cmul(cmix(hex('#8a8478'), hex('#5a5650'), sst(0.2, 0.9, fbm(c.x * 6, c.y * 6, c.z * 6, 3) * 0.5 + 0.5)), 0.8 + 0.35 * sw('stone', c.a * 1.5, c.l * 1.5)) }));
    return one('Millstone', P, [1024, 512], 1.4e6, 0.03, [], { aoDist: 0.4 });
  }
  if (kind === 'net') { // a bundle of old fishing net, knotted, a cork or two in it, a rope round it
    const rr = R(13);
    P.push(blob({ name: 'bundle', c: [0, 0.13, 0], r: [0.2, 0.13, 0.15], axis: [1, 0.1, 0.2], bind: 'root', lo: [40, 30],
      shape: (v, th) => 1 + 0.18 * n3(cos(th) * 2, sin(th) * 2, v * 4) + 0.1 * sin(th * 5 + v * 9),
      detail: c => { const g1 = abs(sin((c.x + c.y) * 260)), g2 = abs(sin((c.x - c.y + c.z) * 260)); return -0.004 * sst(0.25, 0.0, min(g1, g2)) + 0.006 * fbm(c.x * 30, c.y * 30, c.z * 30, 3); },
      paint: c => { const g1 = abs(sin((c.x + c.y) * 260)), g2 = abs(sin((c.x - c.y + c.z) * 260)); const cord = sst(0.3, 0.05, min(g1, g2)); return cmix(hex('#2a2a20'), cmix(hex('#6a6a48'), hex('#8a7a52'), sst(0.2, 0.8, n3(c.x * 20, c.y * 20, c.z * 20))), 0.35 + 0.65 * cord); } }));
    for (let k = 0; k < 3; k++) { const c = [(rr() - 0.5) * 0.3, 0.12 + rr() * 0.12, (rr() - 0.5) * 0.25]; P.push(turnedAt('cork' + k, c, norm([rr() - 0.5, 0.3, rr() - 0.5]), [[-0.035, 0.022], [-0.03, 0.03], [0.03, 0.03], [0.035, 0.022]])); }
    const rope = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * 2 * PI; rope.push([sin(a) * 0.02, 0.13 + cos(a) * 0.14, sin(a) * 0.165 + cos(a * 2) * 0.01]); }
    P.push(loft({ name: 'rope', path: rope, rad: 0.012, bind: 'root', lo: [8, 60], ends: [0, 0], detail: c => 0.003 * sin(c.l * 300 + c.a * 600), paint: c => cmix(hex('#8a7a58'), hex('#5a4a34'), sst(0.4, 1, sin(c.l * 300 + c.a * 600))) }));
    return one('Fishing net', P, [512, 512], 1.2e6, 0.01);
  }
  if (kind === 'cork') { // a cork float, threaded on a short rope
    P.push(turnedAt('float', [0, 0.09, 0], [1, 0, 0], [[-0.07, 0.035], [-0.065, 0.045], [0.065, 0.045], [0.07, 0.035]]));
    P.push(loft({ name: 'rope', path: [[-0.2, 0.03, 0.02], [-0.1, 0.085, 0], [0, 0.09, 0], [0.1, 0.085, 0], [0.2, 0.05, -0.04], [0.26, 0.02, 0.02]], rad: 0.009, bind: 'root', lo: [8, 30], detail: c => 0.0025 * sin(c.l * 400 + c.a * 700), paint: c => cmix(hex('#8a7a58'), hex('#5a4a34'), sst(0.4, 1, sin(c.l * 400 + c.a * 700))) }));
    return one('Cork float', P, [256, 256], 1.0e6, 0.006);
  }
  if (kind === 'anchor') { // a fisherman's anchor: the shank, the ring, the stock across the top, two arms with flukes
    P.push(loft({ name: 'shank', path: [[0, 0.12, 0], [0, 0.8, 0], [0, 1.45, 0]], rad: table([[0, 0.05], [1, 0.04]]), shape: square(3.5), bind: 'root', ends: [0.02, 0.02], detail: c => 0.004 * fbm(c.x * 30, c.y * 30, c.z * 30, 3), paint: rust }));
    const ringP = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * 2 * PI; ringP.push([0, 1.58 + 0.12 * cos(a), 0.12 * sin(a)]); }
    P.push(loft({ name: 'ring', path: ringP, rad: 0.025, bind: 'root', lo: [10, 50], ends: [0, 0], detail: c => 0.003 * fbm(c.x * 40, c.y * 40, c.z * 40, 2), paint: rust }));
    P.push(loft({ name: 'stock', path: [[-0.75, 1.32, 0], [0, 1.35, 0], [0.75, 1.32, 0]], rad: table([[0, 0.025], [0.5, 0.045], [1, 0.025]]), bind: 'root', ends: [0.04, 0.04], detail: c => 0.004 * fbm(c.x * 30, c.y * 30, c.z * 30, 3), paint: rust }));
    for (const s of [1, -1]) { // the arms sweep up from the crown, a fluke on each
      const arm = [[0, 0.12, 0], [s * 0.3, 0.1, 0], [s * 0.55, 0.3, 0], [s * 0.62, 0.55, 0]];
      P.push(loft({ name: 'arm' + s, path: arm, rad: table([[0, 0.05], [1, 0.03]]), shape: square(3), bind: 'root', ends: [0, 0.05], detail: c => 0.004 * fbm(c.x * 30, c.y * 30, c.z * 30, 3), paint: rust }));
      P.push(loft({ name: 'fluke' + s, path: [[s * 0.52, 0.32, 0], [s * 0.6, 0.48, 0], [s * 0.66, 0.66, 0]], side: [0, 0, 1], rad: v => [0.015, 0.14 * sin(PI * min(1, v * 1.1)) + 0.01], bind: 'root', ends: [0.05, 0.05], detail: c => 0.004 * fbm(c.x * 30, c.y * 30, c.z * 30, 3), paint: rust }));
    }
    return one('Rusted anchor', P, [1024, 1024], 1.6e6, 0.03, [], { aoDist: 0.5 });
  }
  if (kind === 'chain') { // twelve links, each turned a quarter from the last
    for (let k = 0; k < 12; k++) {
      const y = k * 0.13, rot = k % 2, pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * 2 * PI; const x = 0.045 * cos(a), yy = y + 0.085 * sin(a); pts.push(rot ? [0, yy, x] : [x, yy, 0]); }
      P.push(loft({ name: 'link' + k, path: pts, rad: 0.016, bind: 'root', lo: [8, 32], ends: [0, 0], detail: c => 0.002 * fbm(c.x * 60, c.y * 60, c.z * 60, 2), paint: rust }));
    }
    return one('Anchor chain', P, [512, 512], 1.0e6, 0.02);
  }
  if (kind === 'lens') { // the lighthouse's great lens: a belt of glass round a central bull's-eye, rings of prisms above and below, a brass frame
    const H = 1.8, Rl = 0.62;
    P.push(turned({ name: 'glass', prof: [[0.12, 0.2], [0.18, 0.45], [0.32, 0.58], [0.6, 0.62], [1.2, 0.62], [1.48, 0.58], [1.62, 0.45], [1.68, 0.2]], bind: 'root', mat: 'glass', lo: [64, 40],
      detail: c => { const y = c.y; const belt = y > 0.6 && y < 1.2; return belt ? 0.004 * sst(0.7, 1.0, abs(sin(Math.hypot(c.x - Rl * cos(Math.round(atan2(c.z, c.x) / (PI / 4)) * PI / 4), y - 0.9) * 60))) : 0.006 * sst(0.6, 1, abs(sin(y * 110))); },
      paint: c => cmix(hex('#c8d8d0'), hex('#8aa8a0'), 0.4 + 0.3 * n3(c.x * 20, c.y * 20, c.z * 20)), glow: c => 0.35 + 0.3 * sst(0.6, 0.9, abs(sin(c.y * 110))), veins: false }));
    for (const y of [0.1, 0.6, 1.2, 1.7]) P.push(turned({ name: 'band' + y, prof: [[y - 0.025, Rl * (y > 0.3 && y < 1.5 ? 1.03 : 0.38) + 0.01], [y + 0.025, Rl * (y > 0.3 && y < 1.5 ? 1.03 : 0.38) + 0.01]], bind: 'root', mat: 'metal', lo: [64, 3], paint: c => cmix(hex('#8a6a2a'), hex('#4e8a72'), sst(0.3, 0.9, fbm(c.x * 10, c.y * 10, c.z * 10, 3) * 0.5 + 0.5) * 0.6) }));
    for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI, r = (y) => profAt([[0.12, 0.2], [0.18, 0.45], [0.32, 0.58], [0.6, 0.62], [1.2, 0.62], [1.48, 0.58], [1.62, 0.45], [1.68, 0.2]], y) + 0.015;
      P.push(loft({ name: 'rib' + k, path: [0.12, 0.32, 0.6, 0.9, 1.2, 1.48, 1.68].map(y => [cos(a) * r(y), y, sin(a) * r(y)]), rad: 0.018, bind: 'root', mat: 'metal', lo: [6, 30], detail: c => 0.001 * fbm(c.x * 60, c.y * 60, c.z * 60, 2), paint: c => cmix(hex('#9a7a3a'), hex('#4e8a72'), sst(0.4, 0.9, fbm(c.x * 10, c.y * 10, c.z * 10, 3) * 0.5 + 0.5) * 0.6) })); }
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * 2 * PI; P.push(blob({ name: 'eye' + k, c: [cos(a) * Rl * 0.99, 0.9, sin(a) * Rl * 0.99], r: [0.16, 0.16, 0.05], axis: [cos(a), 0, sin(a)], bind: 'root', mat: 'glass', lo: [20, 10], detail: c => 0.004 * sst(0.6, 1, abs(sin(c.v * 40))), paint: () => hex('#d0e4dc'), glow: () => 0.6, veins: false })); }
    return one('The great lens', P, [1024, 1024], 2.2e6, 0.05, [], { aoDist: 0.5 });
  }
  throw new Error('no prop ' + kind);

  function turnedAt(name, c, axis, prof) { // cork: a turned shape along any axis
    const a = norm(axis), y0 = prof[0][0], y1 = prof[prof.length - 1][0];
    return loft({ name, path: [add(c, mul(a, y0)), c, add(c, mul(a, y1))], rad: v => { const r = profAt(prof, y0 + (y1 - y0) * v); return [r, r]; }, bind: 'root', lo: [18, 10], ends: [0.04, 0.04],
      detail: c2 => -0.002 * sst(0.35, 0.0, cell2(c2.a * 260, c2.l * 260).d1) + 0.0008 * n3(c2.x * 300, c2.y * 300, c2.z * 300),
      paint: c2 => cmul(cmix(hex('#a8885a'), hex('#6a5034'), sst(0.2, 0.8, n3(c2.x * 60, c2.y * 60, c2.z * 60) * 0.5 + 0.5)), 0.85 + 0.3 * sst(0.3, 0.0, cell2(c2.a * 260, c2.l * 260).d1)) });
  }
}

// ---------------------------------------------------------------- antlers: a shed antler, or the Bare Crown's great pair
function antlers(kind) {
  const P = [], crown = kind === 'crown', rr = R(crown ? 21 : 9);
  const col = c => { let cc = cmix(hex('#d6cab0'), hex('#8a7a5c'), sst(0.0, 0.8, 1 - c.v) * 0.5 + 0.25 * n3(c.x * 20, c.y * 20, c.z * 20)); cc = cmix(cc, hex('#f0e8d6'), sst(0.75, 1.0, c.v) * (c.tine ? 1 : 0.5)); if (crown) cc = cmix(cc, hex('#a8ac88'), sst(0.62, 0.72, cell2(c.x * 8 + c.z * 3, c.y * 8).d2 - cell2(c.x * 8 + c.z * 3, c.y * 8).d1 + 0.3 * n3(c.x * 20, c.y * 20, c.z * 20)) * 0.35); return cmul(cc, 0.82 + 0.3 * sw('horn', c.a * (crown ? 2 : 10), c.l * (crown ? 1 : 4))); };
  const det = (c, r) => c.rx * (0.06 * ridge(c.a * 160 / r, c.l * 14 / r, 0.5, 3) - 0.04) + 0.0006 * r * n3(c.x * 900 / r, c.y * 900 / r, c.z * 900 / r);
  const branch = (name, pts, r0, r1, tine, k = 1) => { const p = loft({ name, path: pts, rad: v => { const r = r0 + (r1 - r0) * v; return [r, r * (crown && !tine ? 0.85 : 1)]; }, ends: [0.02, 0.06], bind: 'root', mat: 'horn', detail: c => det(c, k), paint: c => col({ ...c, tine }), lo: crown ? [14, 26] : [12, 20] }); P.push(p); return p; };
  if (!crown) { // a red deer's shed antler, lying as it fell: the coronet, the beam, brow, bez and trez tines, a crown of three
    const s = 1, X = (x, y, z) => [x, y, z];
    P.push(loft({ name: 'burr', path: [X(0, 0.02, -0.02), X(0, 0.03, 0), X(0, 0.04, 0.02)], rad: 0.03, ends: [0.3, 0.3], bind: 'root', mat: 'horn', lo: [16, 6], detail: c => 0.005 * sst(0.3, 0.9, n3(c.x * 300, c.y * 300, c.z * 300)), paint: c => cmix(hex('#8a7a5c'), hex('#5a4a36'), 0.5) }));
    const beam = branch('beam', [X(0, 0.035, 0), X(0.05, 0.05, 0.1), X(0.15, 0.06, 0.25), X(0.25, 0.05, 0.4), X(0.3, 0.06, 0.55), X(0.32, 0.1, 0.65)], 0.024, 0.01, false, 0.5);
    const tine = (v, dir, L, r) => { const p0 = beam.path.at(v).p, d = norm(dir); branch('tine' + P.length, [add(p0, mul(d, -r * 0.8)), p0, add(p0, mul(d, L * 0.5)), add(add(p0, mul(d, L)), [0, L * 0.2, 0])], r, r * 0.12, true, 0.5); };
    tine(0.08, [-0.4, 0.6, 0.5], 0.2, 0.013); tine(0.2, [-0.5, 0.7, 0.4], 0.14, 0.011); tine(0.48, [-0.6, 0.6, 0.3], 0.16, 0.01); tine(0.86, [0.3, 0.8, 0.4], 0.12, 0.008); tine(0.93, [-0.4, 0.8, 0.3], 0.1, 0.007);
    return one('Shed antler', P, [512, 512], 1.1e6, 0.006);
  }
  // the Bare Crown: a scrap of skull between two great palms; points all round the palms' edges; nothing under them
  P.push(blob({ name: 'skull', c: [0, 0, 0], r: [0.36, 0.14, 0.3], axis: [0, 0, 1], bind: 'root', mat: 'horn', lo: [30, 20], shape: (v, th) => 1 - 0.4 * max(0, -sin(th)) - 0.15 * sst(0.75, 1, v) * max(0, -sin(th) + 0.5),
    detail: c => 0.01 * fbm(c.x * 8, c.y * 8, c.z * 8, 4) - 0.02 * sst(0.012, 0.0, abs(c.x + 0.05 * sin(c.z * 9))) * sst(0, 0.5, c.N[1]), paint: c => cmul(cmix(hex('#cfc4a6'), hex('#7a6a4e'), sst(0.3, 0.9, fbm(c.x * 5, c.y * 5, c.z * 5, 3) * 0.5 + 0.5) * 0.6), 0.85 + 0.3 * sw('horn', c.a * 1.5, c.l * 1.5)) }));
  for (const s of [1, -1]) {
    const X = (x, y, z) => [s * x, y, z];
    P.push(loft({ name: 'burr' + s, path: [X(0.26, 0.06, 0.02), X(0.32, 0.09, 0.02), X(0.38, 0.12, 0.02)], rad: 0.17, ends: [0.3, 0.3], bind: 'root', mat: 'horn', lo: [20, 8], detail: c => 0.04 * sst(0.3, 0.9, n3(c.x * 40, c.y * 40, c.z * 40)), paint: c => cmix(hex('#8a7a5c'), hex('#4a3e2e'), 0.5) }));
    const beam = branch('beam' + s, [X(0.3, 0.08, 0.02), X(0.55, 0.2, 0.06), X(0.95, 0.38, 0.0), X(1.3, 0.5, -0.12)], 0.15, 0.1, false, 6);
    // the palm: broad and flat, cupped upward, turning back; its edge runs from the front points round to the back ones
    const palmC = X(1.75, 0.72, -0.2);
    P.push(blob({ name: 'palm' + s, c: palmC, r: [0.5, 0.075, 0.78], axis: norm(X(0.75, 0.35, -0.55)), bind: 'root', mat: 'horn', lo: [40, 40], pow: 0.4,
      shape: (v, th) => 1 + 0.08 * sin(v * 14 + th * 2), off: (v, th) => [0, 0.18 * cos(th) ** 2 * (1 - abs(2 * v - 1)), 0],
      detail: c => det(c, 6) + 0.012 * fbm(c.x * 4, c.y * 4, c.z * 4, 3), paint: c => col({ ...c, v: 0.5 + 0.5 * sst(0.4, 1.0, abs(cos(c.th))) }) }));
    // the points: a brow tine low and forward, then twelve round the palm's rim, longest at the back and top
    const n = 12;
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1), a = -0.9 + t * 2.4, along = norm(X(0.75, 0.35, -0.55)), up = norm(cross(along, X(0, 0, 1))), rim = add(palmC, add(mul(along, 0.55 * cos(a) + 0.25), mul(X(0, 0.25, 1), 0.85 * sin(a) * 0.9)));
      const dir = norm(add(add(mul(along, 0.6 + 0.3 * cos(a)), [0, 0.55 + 0.25 * t, 0]), mul(X(0, 0, 1), 0.6 * sin(a))));
      const L = 0.7 + 0.6 * sin(PI * t) + 0.2 * rr();
      branch(`point${s}_${k}`, [add(rim, mul(dir, -0.15)), rim, add(rim, mul(dir, L * 0.5)), add(add(rim, mul(dir, L)), [0, 0.12 * L, 0])], 0.095, 0.01, true, 6);
    }
    const bp = beam.path.at(0.2).p; branch('brow' + s, [add(bp, X(0, 0, -0.05)), bp, add(bp, X(0.2, 0.18, 0.4)), add(bp, X(0.3, 0.42, 0.62))], 0.08, 0.01, true, 6);
  }
  return one('The Bare Crown\'s antlers', P, [1024, 1024], 3.2e6, 0.085, [], { aoDist: 1.0, veinK: 2 });
}

// ---------------------------------------------------------------- the scarecrow: a coat on a cross of poles, a sack head, a straw hat
function scarecrow() {
  const P = [], rr = R(5);
  const bones = [B('pole', 'root', [0, 1.0, 0]), B('l_arm', 'pole', [0.1, 1.55, 0]), B('r_arm', 'pole', [-0.1, 1.55, 0]), B('head', 'pole', [0, 1.72, 0])];
  const coatCol = c => { const k = sw('cloth', c.a * 3, c.l * 3); let col = cmix(hex('#3a3a2a'), hex('#5a5238'), sst(0.2, 0.8, fbm(c.x * 6, c.y * 6, c.z * 6, 3) * 0.5 + 0.5)); col = cmix(col, hex('#6a3a2a'), sst(0.6, 0.75, n3(c.x * 3, c.y * 3, c.z * 3)) * 0.6); return cmul(col, 0.8 + 0.4 * k); };
  const straw = c => cmul(cmix(hex('#c8a85a'), hex('#8a6a34'), sst(0.2, 0.9, n3(c.x * 80, c.y * 20, c.z * 80) * 0.5 + 0.5)), 0.8 + 0.4 * sw('straw', c.a * 6, c.l * 6));
  const sack = c => cmul(cmix(hex('#a8946a'), hex('#7a6a4a'), sst(0.2, 0.8, fbm(c.x * 10, c.y * 10, c.z * 10, 3) * 0.5 + 0.5)), 0.85 + 0.3 * sst(0.4, 1, abs(sin(c.x * 900 + c.z * 900)) * abs(sin(c.y * 900))));
  P.push(loft({ name: 'pole', path: [[0, -0.2, 0], [0.01, 0.9, 0], [0, 1.68, 0]], rad: 0.045, shape: (v, th) => 1 + 0.08 * n3(v * 9, cos(th), sin(th)), bind: [['root', 0], ['pole', 0.2]], ends: [0.01, 0.01], detail: woodGrain, paint: weathered }));
  P.push(loft({ name: 'bar', path: [[-0.78, 1.55, 0], [0, 1.56, 0], [0.78, 1.54, 0]], rad: 0.035, bind: [['r_arm', 0], ['pole', 0.42], ['l_arm', 0.58]], blend: 0.05, ends: [0.01, 0.01], detail: woodGrain, paint: weathered }));
  // the coat: a body hung from the bar, sleeves along it, a torn hem flapping
  P.push(loft({ name: 'coat', path: [[0, 0.82, 0.0], [0, 1.1, 0.01], [0, 1.4, 0.0], [0, 1.6, 0]], rad: table([[0, 0.24, 0.16], [0.35, 0.22, 0.14], [0.75, 0.25, 0.15], [0.92, 0.18, 0.12], [1, 0.07, 0.07]]), ends: [0, 0.15], bind: 'pole', lo: [36, 26],
    shape: (v, th) => 1 + 0.12 * sst(0.25, 0.0, v) * sin(th * 7 + 2 * sin(th * 3)) + 0.05 * n3(cos(th) * 3, sin(th) * 3, v * 6), off: (v, th) => [0, 0, -0.04 * sst(0.2, 0, v) * max(0, sin(th * 5))],
    detail: c => 0.004 * (sw('cloth', c.a * 3, c.l * 3) - 0.5) + 0.006 * sst(0.5, 0.9, n3(c.x * 20, c.y * 8, c.z * 20)) * sst(0.3, 0.6, c.v), paint: coatCol }));
  for (const s of [1, -1]) {
    P.push(loft({ name: 'sleeve' + s, path: [[s * 0.15, 1.5, 0], [s * 0.35, 1.53, 0], [s * 0.6, 1.53, 0.01], [s * 0.72, 1.52, 0]], rad: table([[0, 0.1, 0.11], [0.5, 0.085, 0.09], [1, 0.08, 0.075]]), ends: [0, 0], bind: s > 0 ? 'l_arm' : 'r_arm', lo: [18, 18],
      off: (v, th) => [0, -0.025 * max(0, -sin(th)) * v, 0], detail: c => 0.004 * (sw('cloth', c.a * 3, c.l * 3) - 0.5) + 0.004 * sst(0.5, 0.9, n3(c.x * 20, c.y * 20, c.z * 20)), paint: coatCol }));
    for (let k = 0; k < 7; k++) { const a = rr() * 2 * PI, b0 = [s * 0.7, 1.52 + 0.05 * sin(a), 0.05 * cos(a)], L = 0.12 + rr() * 0.1; // straw out of the cuff
      P.push(loft({ name: `cuff${s}_${k}`, path: [b0, add(b0, [s * L * 0.5, -L * 0.25, 0.02 * cos(a)]), add(b0, [s * L, -L * 0.7, 0.04 * cos(a)])], rad: table([[0, 0.006], [1, 0.0015]]), bind: s > 0 ? 'l_arm' : 'r_arm', lo: [5, 6], paint: straw, veins: false })); }
  }
  for (let k = 0; k < 16; k++) { const a = rr() * 2 * PI, b0 = [0.2 * cos(a), 0.86, 0.13 * sin(a)], L = 0.15 + rr() * 0.15; // straw out of the hem
    P.push(loft({ name: 'hem' + k, path: [b0, add(b0, [0.04 * cos(a), -L * 0.5, 0.03 * sin(a)]), add(b0, [0.07 * cos(a), -L, 0.05 * sin(a)])], rad: table([[0, 0.007], [1, 0.0015]]), bind: 'pole', lo: [5, 6], paint: straw, veins: false })); }
  // the sack head, tied at the neck with rope; no face is drawn on it
  P.push(blob({ name: 'sack', c: [0, 1.79, 0.01], r: [0.13, 0.15, 0.13], axis: [0, 1, 0.1], bind: 'head', lo: [26, 20], pow: 0.6, shape: (v, th) => 1 - 0.35 * sst(0.25, 0.0, v) + 0.05 * n3(cos(th) * 2, sin(th) * 2, v * 5),
    detail: c => 0.0015 * sst(0.3, 1, abs(sin(c.x * 700 + c.z * 700)) * abs(sin(c.y * 700))) + 0.004 * fbm(c.x * 15, c.y * 15, c.z * 15, 3) - 0.004 * sst(0.004, 0, abs(c.x)) * sst(0.3, 0.8, c.v) * (c.z < 0 ? 1 : 0), paint: sack }));
  const tie = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * 2 * PI; tie.push([cos(a) * 0.075, 1.68 + 0.006 * sin(a * 3), sin(a) * 0.075]); }
  P.push(loft({ name: 'tie', path: tie, rad: 0.012, bind: 'head', lo: [8, 40], ends: [0, 0], detail: c => 0.003 * sin(c.l * 300 + c.a * 600), paint: c => cmix(hex('#8a7a58'), hex('#5a4a34'), sst(0.4, 1, sin(c.l * 300 + c.a * 600))) }));
  // the straw hat: a crown and a wide, broken, drooping brim
  P.push(turned({ name: 'crownH', prof: [[1.86, 0.1], [1.92, 0.1], [1.99, 0.085], [2.02, 0.05], [2.03, 0.001]], bind: 'head', lo: [30, 10], detail: c => 0.003 * (sw('straw', c.a * 6, c.l * 6) - 0.5), paint: straw }));
  const brim = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * 2 * PI; brim.push([cos(a) * 0.2, 1.88 - 0.035 * (1 + sin(a * 2 + 0.5)) * 0.5 - 0.03 * max(0, cos(a - 0.6)), sin(a) * 0.2]); }
  P.push(loft({ name: 'brim', path: brim, side: [0, 1, 0], rad: v => [0.1 * (1 - 0.25 * sst(0.6, 0.7, v) * sst(0.8, 0.7, v)), 0.006], bind: 'head', lo: [8, 72], ends: [0, 0], detail: c => 0.003 * (sw('straw', c.a * 6, c.l * 6) - 0.5), paint: straw }));
  return { name: 'Scarecrow', bones: [B('root', null, [0, 0, 0]), ...bones], parts: P, atlas: [1024, 1024], hiTris: 1.8e6, edge: 0.03, veinK: 5, aoDist: 0.4 };
}
