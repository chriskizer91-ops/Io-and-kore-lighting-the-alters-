// Source models: the stolen things the Gnaw of Frostcrown Peaks wear (each baked like a creature).
//   icicle      - a hand of icicles broken from the ice town's eaves (snarls)
//   frozenbell  - a little bronze house-bell sheathed in ice, icicles from its lip (snarls)
//   orrery      - the mountain observatory's great orrery: three rings of frosted silver, sheathed in rime and hung with
//                 icicles, round a brass sun on its pivot; each ring on its own bone so it can turn (the Rime Orrery)
import { B, loft, blob, table, add, mul, turned, one, ice, iceD, rime, rimeD, silver, brass, bronzeG, sst, n3, fbm, clamp, cell2, hex, cmix, cmul } from '../common/props8kit.src.js';
const { sin, cos, PI, abs, max, min } = Math;
const icicle = (name, top, L, r, bone = 'root', bend = 0) => loft({ name, path: [top, add(top, [bend * 0.3, -L * 0.5, 0]), add(top, [bend, -L, 0])], rad: table([[0, r], [0.25, r * 0.85], [0.7, r * 0.4], [1, r * 0.02]]), ends: [0.15, 0], bind: bone, mat: 'glass',
  shape: (v, th) => 1 + 0.12 * sin(th * 5 + v * 9), detail: c => iceD(c) + 0.0008 * sin(c.l * 600 / max(0.2, L)), paint: ice, veins: false });
export function make(kind) {
  const P = [];
  if (kind === 'icicle') {
    P.push(blob({ name: 'cap', c: [0, 0.27, 0], r: [0.07, 0.025, 0.05], bind: 'root', mat: 'glass', detail: c => iceD(c) * 2, paint: ice, veins: false }));
    [[0, 0.26, 0, 0.26, 0.022, 0.01], [0.035, 0.26, 0.01, 0.2, 0.016, -0.01], [-0.04, 0.26, -0.01, 0.17, 0.015, 0.012], [0.015, 0.26, -0.025, 0.12, 0.011, 0], [-0.015, 0.26, 0.025, 0.1, 0.01, 0.005]]
      .forEach(([x, y, z, L, r, b], i) => P.push(icicle('ic' + i, [x, y, z], L, r, 'root', b)));
    return one('A hand of icicles', P, [512, 256], 1.0e6, 0.004);
  }
  if (kind === 'frozenbell') {
    P.push(turned({ name: 'cup', prof: [[0.02, 0.06], [0.03, 0.058], [0.06, 0.046], [0.1, 0.036], [0.12, 0.03], [0.13, 0.0005]], bind: 'root', mat: 'metal', detail: c => 0.0008 * sst(0.003, 0, abs(c.y - 0.05)) + 0.0003 * fbm(c.x * 300, c.y * 300, c.z * 300, 2), paint: bronzeG }));
    P.push(turned({ name: 'crown', prof: [[0.125, 0.012], [0.14, 0.016], [0.16, 0.004], [0.165, 0.0005]], bind: 'root', mat: 'metal', paint: bronzeG }));
    P.push(turned({ name: 'sheath', prof: [[0.005, 0.072], [0.03, 0.07], [0.07, 0.058], [0.11, 0.046], [0.15, 0.03], [0.175, 0.0005]], bind: 'root', mat: 'glass', detail: c => iceD(c) * 2 + 0.002 * sst(0.3, 0, cell2(c.a * 40, c.l * 40).d1), paint: ice, veins: false }));
    for (let k = 0; k < 7; k++) { const a = k / 7 * PI * 2 + 0.2; P.push(icicle('ic' + k, [cos(a) * 0.062, 0.012, sin(a) * 0.062], 0.05 + 0.04 * ((k * 5) % 3) / 2, 0.007)); }
    P.push(blob({ name: 'clapper', c: [0, 0.02, 0], r: [0.013, 0.013, 0.013], bind: 'root', mat: 'metal', lo: [10, 8], paint: () => hex('#3a3a3a'), veins: false }));
    return one('A frozen bell', P, [512, 512], 1.2e6, 0.006);
  }
  if (kind === 'orrery') { // three rings (r0 outer .. r2 inner), each on a bone at the centre, round the brass sun
    const C = [0, 0, 0], RR = [3.2, 2.5, 1.85], bones = [B('ring0', 'root', C), B('ring1', 'ring0', C), B('ring2', 'ring1', C), B('sun', 'ring2', C)];
    RR.forEach((R, i) => {
      const bone = 'ring' + i, tilt = [0, 0.5, -0.45][i], N = 40, path = [];
      for (let k = 0; k <= N; k++) { const a = k / N * PI * 2; const p = [cos(a) * R, sin(a) * R * cos(tilt), sin(a) * R * sin(tilt)]; path.push(i === 1 ? [p[0], p[2], p[1]] : i === 2 ? [p[2], p[1], p[0]] : [p[0], p[1], p[2]]); }
      path[N] = add(path[0], [0.0001, 0, 0]);
      const side = i === 0 ? [0, 0, 1] : i === 1 ? [0, cos(tilt), -sin(tilt)] : [cos(tilt), -sin(tilt), 0]; // the ring's own axis: the band's width lies along it, like a bracelet
      // the silver band, flat on its face, with engraved degree marks; a crust of rime on its upper side
      P.push(loft({ name: 'band' + i, path, side, rad: [0.26 - 0.03 * i, 0.07], bind: bone, mat: 'metal', minU: 8, lo: [8, 220],
        detail: c => 0.0025 * sst(0.4, 0.0, abs(((c.l * 6) % 1) - 0.5)) * sst(0.6, 0.9, abs(c.sn)) - 0.002 * sst(0.85, 1, sin(c.l * 40)), paint: c => cmix(silver(c), hex('#4a5058'), 0.5 * sst(0.85, 1, sin(c.l * 40))) }));
      P.push(loft({ name: 'rime' + i, path, side, rad: [0.3 - 0.03 * i, 0.12], bind: bone, mat: 'glass', minU: 8, lo: [8, 220], shape: (v, th) => 1 + 0.35 * sst(0.3, 0.9, n3(v * 60, th * 2, i)),
        detail: c => rimeD(c, 3), paint: rime, veins: false }));
      for (let k = 0; k < 9; k++) { const q = path[floor9(k, N, i)], L = 0.35 + 0.35 * ((k * 7 + i) % 4) / 3; P.push(icicle(`ic${i}_${k}`, add(q, [0, -0.05, 0]), L, 0.035 + 0.01 * (k % 2), bone, 0.04 * ((k % 3) - 1))); }
    });
    P.push(blob({ name: 'sun', c: C, r: [0.55, 0.55, 0.55], bind: 'sun', mat: 'metal', lo: [32, 24], detail: c => 0.004 * sst(0.4, 0, abs(sin(c.a * 18))) * sst(0.2, 0.5, c.v) * sst(0.8, 0.5, c.v), paint: brass, glow: c => 0.18 }));
    for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; P.push(loft({ name: 'ray' + k, path: [[cos(a) * 0.5, sin(a) * 0.5, 0], [cos(a) * 0.95, sin(a) * 0.95, 0]], rad: table([[0, 0.08, 0.025], [1, 0.005, 0.005]]), bind: 'sun', mat: 'metal', lo: [6, 6], paint: brass, veins: false })); }
    P.push(loft({ name: 'pivot', path: [[0, -3.35, 0], [0, 0, 0], [0, 3.35, 0]], rad: 0.05, bind: 'ring0', mat: 'metal', lo: [10, 30], paint: c => cmix(brass(c), hex('#5a4a2a'), 0.4) }));
    return one('The observatory\'s great orrery', P, [2048, 1024], 2.4e6, 0.09, bones, { veinK: 2, aoDist: 0.8 });
  }
  throw new Error('no prop ' + kind);
}
function floor9(k, N, i) { return Math.floor((k / 9 + i * 0.037) * N) % N; }
