// Source models: new antlers for Chris's Rot-Stag body (game/src/m7data.js, key rotstag), in its own space.
//   red:   the red deer stag's plain antlers (a royal: brow, bez and trez tines and a crown)
//   elk:   the lake elk bull's great swept-back antlers (Mirrormere)
//   grove: the Elder Hart's antlers, carrying a grove: birch saplings, moss and a nest
// The game hangs them on the Rot-Stag's head bone (its own antlers and halo are cut away there).
import { B, loft, blob, table, add, mul, norm, Path, cross, sub } from '../common/model.js';
import { sst, n3, fbm, ridge, clamp, swk, cell2 } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, cos, PI, abs, max, min } = Math;

export const HEAD = [0, 1.3047, 0.4372]; // the Rot-Stag's head bone at rest
const BASE = s => [s * 0.07, 1.5, 0.43]; // on the skull, clear of the ear roots

export function make(kind = 'red') {
  const parts = [], bones = [B('root', null, [0, 0, 0])];
  const R = (() => { let s = kind === 'grove' ? 11 : kind === 'elk' ? 5 : 3; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const col = kind === 'elk' ? { base: hex('#6a5038'), tip: hex('#efe4cc'), mid: hex('#9a7a56') } : kind === 'grove' ? { base: hex('#3e3226'), tip: hex('#d8ccb0'), mid: hex('#6a5a44') } : { base: hex('#4a3624'), tip: hex('#f0e6d0'), mid: hex('#7a5e40') };
  const antlerDetail = c => { // grooves running along the beam, pearling near the base
    const g = ridge(c.a * 160, c.l * 14, 0.5, 3), pearl = sst(0.5, 0.9, n3(c.x * 260, c.y * 260, c.z * 260)) * sst(0.5, 0.0, c.v) * (c.base ? 1 : 0.3);
    return c.rx * (0.06 * g + 0.12 * pearl - 0.06) + 0.0006 * n3(c.x * 900, c.y * 900, c.z * 900);
  };
  const antlerPaint = c => { const k = swk('bark', c.a * 14, c.l * 4, 0.45); let cc = cmix(col.base, col.mid, sst(0.0, 0.8, c.v) + 0.3 * n3(c.x * 30, c.y * 30, c.z * 30)); cc = cmix(cc, col.tip, sst(0.72, 1.0, c.v) * (c.tine ? 1 : 0.6)); return cmul(cc, k * (0.85 + 0.25 * clamp(c.cav, -1.5, 1.5) * 0.4)); };
  let tineN = 0;
  const branch = (name, pts, r0, r1, isBase) => {
    const p = loft({ name, path: pts, rad: v => { const r = r0 + (r1 - r0) * v; return r * Math.sqrt(sst(1, 0.9, v)); }, ends: [0.02, 0], bind: 'root', mat: 'horn',
      detail: c => antlerDetail({ ...c, base: isBase }), paint: c => antlerPaint({ ...c, tine: !isBase }), veins: c => isBase ? 0.22 * sst(0.02, 0.0, Math.abs(fbm(c.x * 9, c.y * 9, c.z * 9, 2))) : 0 });
    parts.push(p); return p;
  };
  // a tine leaves the beam at v, heading dir, curving up a little
  const tine = (beam, v, dir, L, r, up = kind === 'grove' ? 0.18 : 0.45) => { const p0 = beam.path.at(v).p, d = norm(dir); const p1 = add(p0, mul(d, L * 0.5)), p2 = add(add(p0, mul(d, L)), [0, L * up, 0]); branch('tine' + (tineN++), [add(p0, mul(d, -r * 0.8)), p0, p1, p2], r, r * 0.12, false); };
  for (const s of [1, -1]) {
    const b = BASE(s), X = (x, y, z) => add(b, [s * x, y, z]);
    // the burr (coronet) round the base
    // the pedicle: the antler's root, sunk into the skull
    parts.push(loft({ name: 'pedicle' + s, path: [X(0, -0.08, 0), X(0.002, -0.03, -0.001), X(0.006, 0.02, -0.003)], rad: (kind === 'grove' ? 0.05 : 0.036) * 0.85, ends: [0, 0.3], bind: 'root', mat: 'horn', lo: [14, 6], paint: () => cmix(col.base, hex('#2a2018'), 0.5), veins: false }));
    parts.push(loft({ name: 'burr' + s, path: [X(0, -0.035, 0), X(0.004, 0.0, -0.002), X(0.008, 0.032, -0.004)], rad: kind === 'grove' ? 0.05 : 0.036, ends: [0.3, 0.3], bind: 'root', mat: 'horn', lo: [16, 6],
      detail: c => 0.006 * sst(0.3, 0.9, n3(c.x * 300, c.y * 300, c.z * 300)), paint: c => cmix(col.base, hex('#2a2018'), 0.4), veins: false }));
    if (kind === 'red') {
      // a lyre: out, up and in, with brow, bez and trez tines forward and a crown of three
      const beam = branch('beam' + s, [X(0, -0.08, 0), X(0, 0, 0), X(0.1, 0.12, -0.07), X(0.24, 0.3, -0.15), X(0.31, 0.5, -0.14), X(0.29, 0.68, -0.07), X(0.22, 0.8, -0.01)], 0.032, 0.014, true);
      tine(beam, 0.1, [s * 0.15, 0.25, 1], 0.26, 0.017); tine(beam, 0.19, [s * 0.2, 0.3, 1], 0.18, 0.014); tine(beam, 0.45, [s * 0.35, 0.25, 1], 0.22, 0.013);
      tine(beam, 0.84, [s * 0.5, 0.8, 0.3], 0.2, 0.011); tine(beam, 0.9, [-s * 0.4, 0.8, 0.3], 0.17, 0.01); tine(beam, 0.95, [0, 0.8, -0.5], 0.16, 0.009);
    } else if (kind === 'elk') {
      // swept up and back in a long curve; brow and bez low and forward, the long upright 'dagger' tine in the middle
      const beam = branch('beam' + s, [X(0, -0.08, 0), X(0, 0, 0), X(0.14, 0.16, -0.06), X(0.3, 0.36, -0.22), X(0.38, 0.58, -0.44), X(0.36, 0.78, -0.62), X(0.3, 0.92, -0.74)], 0.04, 0.014, true);
      tine(beam, 0.1, [s * 0.15, 0.2, 1], 0.34, 0.02); tine(beam, 0.16, [s * 0.15, 0.3, 1], 0.3, 0.018); tine(beam, 0.34, [s * 0.25, 0.3, 1], 0.22, 0.015);
      tine(beam, 0.55, [s * 0.1, 1, 0.25], 0.42, 0.018); tine(beam, 0.76, [0, 1, -0.2], 0.24, 0.012);
    } else { // the grove: a heavier, branching crown
      const beam = branch('beam' + s, [X(0, 0, 0), X(0.13, 0.2, -0.04), X(0.27, 0.42, -0.12), X(0.36, 0.64, -0.08), X(0.4, 0.86, 0.02), X(0.36, 1.02, 0.08)], 0.04, 0.014, true);
      const forks = [[0.06, [s * 0.15, 0.25, 1], 0.26], [0.2, [s * 0.3, 0.35, 1], 0.22], [0.42, [s * 0.5, 0.35, 0.9], 0.3], [0.6, [s * 0.7, 0.6, 0.2], 0.3], [0.75, [-s * 0.3, 0.7, 0.7], 0.24], [0.86, [s * 0.5, 0.8, -0.4], 0.22], [0.94, [s * 0.2, 1, 0.3], 0.2]];
      for (const [v, d, L] of forks) {
        const p0 = beam.path.at(v).p, dd = norm(d), p2 = add(add(p0, mul(dd, L)), [0, L * 0.25, 0]);
        const br = branch('fork' + (tineN++), [add(p0, mul(dd, -0.01)), p0, add(p0, mul(dd, L * 0.5)), p2], 0.018, 0.005, false);
        if (L > 0.21) tine(br, 0.6, [dd[0] + 0.4 * (R() - 0.5), dd[1] + 0.5, dd[2] + 0.4 * (R() - 0.5)], L * 0.45, 0.008);
      }
      // moss along the beam
      for (let k = 0; k < 6; k++) { const v = 0.08 + k * 0.15, p = beam.path.at(v).p; parts.push(blob({ name: `moss${s}_${k}`, c: add(p, [0, 0.02, 0]), r: [0.06, 0.03, 0.08], axis: beam.path.at(v).t, bind: 'root', mat: 'moss', lo: [14, 10],
        detail: c => 0.006 * fbm(c.x * 120, c.y * 120, c.z * 120, 3) + 0.003 * sst(0.4, 0.8, n3(c.x * 500, c.y * 500, c.z * 500)), paint: c => cmix(hex('#3e5a26'), hex('#7a9a3a'), sst(-0.3, 0.6, fbm(c.x * 60, c.y * 60, c.z * 60, 2)) * 0.8 + 0.2 * sst(0.3, 0.9, c.N[1])), veins: c => 0.1 * sst(0.03, 0, Math.abs(fbm(c.x * 30, c.y * 30, c.z * 30, 2))) })); }
      // birch saplings growing out of the crown
      for (let k = 0; k < 3; k++) {
        const v = [0.55, 0.78, 0.97][k], p = beam.path.at(v).p, H = 0.42 + 0.16 * k * (s > 0 ? 1 : 0.7), lean = [s * (0.08 + 0.05 * k), 1, (k - 1) * 0.15];
        const top = add(p, mul(norm(lean), H));
        parts.push(loft({ name: `birch${s}_${k}`, path: [add(p, [0, -0.01, 0]), add(p, mul(norm(lean), H * 0.5)), top], rad: v2 => 0.022 * (1 - 0.75 * v2), ends: [0, 0.1], bind: 'root', lo: [8, 10],
          detail: c => 0.0015 * sst(0.6, 0.9, n3(c.a * 80, c.l * 30, 2)), paint: c => { const band = sst(0.62, 0.8, n3(c.a * 30, c.l * 60, 7) * 0.5 + 0.5); return cmix(hex('#ece8df'), hex('#2a2622'), band * 0.85); }, veins: false }));
        for (let j = 0; j < 7; j++) { const q = add(top, [(R() - 0.5) * 0.2, -0.02 - R() * 0.18, (R() - 0.5) * 0.2]); parts.push(blob({ name: `leaf${s}_${k}_${j}`, c: q, r: [0.07 + R() * 0.04, 0.06, 0.07 + R() * 0.04], axis: [R() - 0.5, 1, R() - 0.5], bind: 'root', mat: 'moss', lo: [12, 8],
          detail: c => 0.009 * (cell2(c.a * 90, c.l * 90).d1 - 0.35) + 0.004 * n3(c.x * 200, c.y * 200, c.z * 200), paint: c => cmix(hex('#5e8a2e'), hex('#b8c84a'), sst(0.2, 0.9, c.N[1] * 0.5 + 0.5 + 0.3 * n3(c.x * 80, c.y * 80, c.z * 80))), veins: false, glow: c => 0 })); }
      }
      if (s > 0) { // a nest in the right crown
        const p = beam.path.at(0.82).p;
        parts.push(loft({ name: 'nest', path: [add(p, [-0.07, 0.03, 0]), add(p, [0, 0.03, -0.07]), add(p, [0.07, 0.03, 0]), add(p, [0, 0.03, 0.07]), add(p, [-0.07, 0.03, 0.001])], rad: [0.03, 0.022], bind: 'root', lo: [10, 24],
          detail: c => 0.006 * ridge(c.x * 140 + c.z * 60, c.y * 40, c.z * 140 - c.x * 60, 3), paint: c => cmix(hex('#5a4630'), hex('#a08a5a'), ridge(c.x * 150, c.y * 50, c.z * 150, 2)), veins: false }));
        for (let k = 0; k < 3; k++) parts.push(blob({ name: 'egg' + k, c: add(p, [(k - 1) * 0.022, 0.035, (k % 2) * 0.015]), r: [0.012, 0.01, 0.015], bind: 'root', lo: [10, 8], mat: 'wet', paint: () => hex('#b8d0d8'), veins: false }));
      }
    }
  }
  return {
    name: { red: 'Red deer antlers', elk: 'Lake elk antlers', grove: 'The Elder Hart\'s grove antlers' }[kind], bones, parts,
    atlas: kind === 'grove' ? [2048, 1024] : [1024, 512], edge: kind === 'grove' ? 0.016 : 0.012, hiTris: kind === 'grove' ? 3e6 : 1.2e6, veinK: 14, aoDist: 0.3,
  };
}
