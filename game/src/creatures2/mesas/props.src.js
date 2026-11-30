// Source models: the stolen things the Gnaw of the Red Mesas wear (each baked like a creature).
//   pot     - a painted clay pot from the cliff dwellings: round, a narrow neck, black-on-cream bands of steps and stars
//   jar     - a tall painted water jar, red and black on cream, ten-pointed stars round its shoulder (snarls)
//   mirror  - one of the sun temple's bronze mirrors: a polished face, a cast back with the sun's rays (mirror husks)
//   sundisc - the temple's great bronze sun disc, tarnished: rays round a raised boss, the ten-pointed star cast in
//             it, the rings of the sky round the rim (the Third Sun). No face is ever shown: the sun has none.
import { B, loft, blob, table, add, mul, turned, one, clay, bronzeG, bronzeP, sst, n3, fbm, clamp, cell2, hex, cmix, cmul } from '../common/props8kit.src.js';
const { sin, cos, PI, abs, max, min, atan2, hypot, floor } = Math;
const ink = hex('#1e1612'), red = hex('#9a3a22'), cream = hex('#ecdcc0');
// the painted bands: by height on the pot, and by angle round it
const steps = (c, y0, y1, n, col) => { const a = (atan2(c.z, c.x) / PI * 0.5 + 0.5) * n, t = (c.y - y0) / (y1 - y0); if (t < 0 || t > 1) return null; const f = a - floor(a); return (f < 0.5 ? t < 0.3 + f : t > 0.7 - (f - 0.5)) ? col : null; };
const star10 = (x, y, R) => { const r = hypot(x, y), a = atan2(y, x), k = 0.5 + 0.5 * cos(a * 10); return r < R * (0.45 + 0.55 * k); };
export function make(kind) {
  const P = [];
  if (kind === 'pot') {
    P.push(turned({ name: 'body', prof: [[0, 0.03], [0.01, 0.06], [0.05, 0.1], [0.1, 0.115], [0.15, 0.1], [0.19, 0.06], [0.21, 0.045], [0.235, 0.048], [0.24, 0.052]], bind: 'root',
      detail: c => 0.0006 * fbm(c.x * 200, c.y * 200, c.z * 200, 2) - 0.0008 * sst(0.003, 0.0, abs(c.y - 0.205)), paint: c => {
        let col = clay(c); col = cmix(col, cream, 0.75 * sst(0.04, 0.06, c.y) * sst(0.22, 0.2, c.y));
        const s = steps(c, 0.07, 0.13, 12, ink) || steps(c, 0.14, 0.18, 18, red); if (s) col = cmix(col, s, 0.9);
        if (abs(c.y - 0.135) < 0.004 || abs(c.y - 0.065) < 0.003 || abs(c.y - 0.185) < 0.003) col = cmix(col, ink, 0.85);
        return cmul(col, 0.92 + 0.12 * n3(c.x * 80, c.y * 80, c.z * 80)); } }));
    P.push(turned({ name: 'inside', prof: [[0.2, 0.038], [0.238, 0.044]], bind: 'root', flip: true, paint: () => hex('#3a2a1e'), veins: false }));
    return one('A painted clay pot', P, [512, 512], 1.1e6, 0.005);
  }
  if (kind === 'jar') {
    P.push(turned({ name: 'body', prof: [[0, 0.04], [0.02, 0.07], [0.09, 0.105], [0.17, 0.11], [0.24, 0.085], [0.29, 0.05], [0.31, 0.042], [0.33, 0.046]], bind: 'root',
      detail: c => 0.0006 * fbm(c.x * 200, c.y * 200, c.z * 200, 2), paint: c => {
        let col = clay(c); col = cmix(col, cream, 0.8 * sst(0.05, 0.08, c.y) * sst(0.31, 0.29, c.y));
        const a = atan2(c.z, c.x), slot = floor((a / PI * 0.5 + 0.5) * 6), ca = ((slot + 0.5) / 6 * 2 - 1) * PI; // six ten-pointed stars round the shoulder
        if (c.y > 0.19 && c.y < 0.27) { const dx = (a - ca) * 0.105, dy = c.y - 0.23; if (star10(dx, dy, 0.03)) col = cmix(col, red, 0.9); if (star10(dx, dy, 0.012)) col = cmix(col, ink, 0.9); }
        const s = steps(c, 0.09, 0.15, 10, ink); if (s) col = cmix(col, s, 0.85); if (abs(c.y - 0.17) < 0.005 || abs(c.y - 0.08) < 0.004) col = cmix(col, red, 0.85);
        return cmul(col, 0.92 + 0.12 * n3(c.x * 80, c.y * 80, c.z * 80)); } }));
    P.push(turned({ name: 'inside', prof: [[0.29, 0.036], [0.328, 0.042]], bind: 'root', flip: true, paint: () => hex('#3a2a1e'), veins: false }));
    return one('A painted water jar', P, [512, 512], 1.1e6, 0.006);
  }
  if (kind === 'mirror') { // standing on edge: the polished face toward +z, the cast back toward -z, a knob and a cord
    const R = 0.32;
    P.push(loft({ name: 'face', path: [[0, R, 0.006], [0, R, 0.012], [0, R, 0.0121]], rad: v => [R * sst(1, 0.3, v) + 0.001, R * sst(1, 0.3, v) + 0.001], bind: 'root', mat: 'metal',
      detail: c => 0.0004 * n3(c.x * 60, c.y * 60, c.z * 60), paint: c => cmix(bronzeP(c), bronzeG(c), 0.25 * sst(0.6, 0.95, hypot(c.x, c.y - R) / R)), veins: false }));
    P.push(turned({ name: 'rimM', prof: [[-0.012, R * 0.97], [-0.006, R * 1.03], [0.006, R * 1.03], [0.012, R * 0.98]], at: [0, 0, 0], bind: 'root', mat: 'metal', paint: bronzeG }));
    // (the rim and back are turned round y, then laid on edge by the bone's rest: easier to build the back as a disc on z)
    P.push(loft({ name: 'back', path: [[0, R, 0.0], [0, R, -0.006], [0, R, -0.012]], rad: v => [R * (0.98 - 0.98 * sst(0.1, 1.0, v)) + 0.001, R * (0.98 - 0.98 * sst(0.1, 1.0, v)) + 0.001], bind: 'root', mat: 'metal',
      detail: c => { const x = c.x, y = c.y - R, r = hypot(x, y), a = atan2(y, x); return 0.003 * sst(0.4, 1, cos(a * 10)) * sst(0.08, 0.12, r) * sst(0.27, 0.22, r) + 0.004 * sst(0.07, 0.05, r) + 0.0015 * sst(0.004, 0, abs(r - 0.25)); }, paint: bronzeG }));
    P.push(blob({ name: 'knob', c: [0, R, -0.03], r: [0.035, 0.035, 0.025], bind: 'root', mat: 'metal', paint: bronzeG }));
    P.push(loft({ name: 'cord', path: [[0, R, -0.05], [0.03, R - 0.08, -0.055], [0.02, R - 0.22, -0.05]], rad: 0.006, bind: 'root', lo: [6, 10], paint: () => hex('#9a3a22'), veins: false }));
    const def = one('A temple mirror', P, [512, 512], 1.2e6, 0.012);
    for (const p of def.parts) if (p.name === 'rimM') { const e0 = p.eval; p.eval = (u, v) => { const r = e0(u, v), [x, y, z] = r.P; return { ...r, P: [x, -z + R, y] }; }; } // lay the turned rim on edge
    return def;
  }
  if (kind === 'sundisc') { // 4 m across, standing on edge (face toward +z), its rays round it
    const R = 1.5, C = [0, 0, 0];
    P.push(loft({ name: 'disc', path: [[0, 0, -0.08], [0, 0, 0.02], [0, 0, 0.1], [0, 0, 0.1001]], rad: v => { const r = R * (v < 0.7 ? 1 : 1 - sst(0.7, 1, v)) + 0.002; return [r, r]; }, ends: [0.06, 0], bind: 'root', mat: 'metal', lo: [160, 12],
      detail: c => { const x = c.x, y = c.y, r = hypot(x, y), a = atan2(y, x), front = sst(0.0, 0.08, c.z);
        const boss = 0.06 * sst(0.55, 0.0, r) * front, star = star10(x, y, 0.9) && r > 0.4 ? 0.02 * front : 0, ring = 0.012 * (sst(0.02, 0, abs(r - 1.15)) + sst(0.02, 0, abs(r - 1.3)) + sst(0.015, 0, abs(r - 1.42))) * front;
        const marks = 0.008 * sst(0.3, 0, abs(((a / PI * 0.5 + 0.5) * 60) % 1 - 0.5)) * sst(1.2, 1.25, r) * sst(1.42, 1.38, r) * front;
        return boss + star + ring + marks + 0.003 * fbm(c.x * 6, c.y * 6, c.z * 6, 3); },
      paint: c => { const r = hypot(c.x, c.y); let col = bronzeG(c); col = cmix(col, bronzeP(c), 0.6 * sst(0.0, 0.08, c.z) * (sst(0.55, 0.3, r) + (star10(c.x, c.y, 0.9) && r > 0.4 ? 0.7 : 0))); return col; }, glow: c => sst(0.0, 0.08, c.z) * (0.25 + 0.3 * sst(0.6, 0.2, hypot(c.x, c.y))) }));
    for (let k = 0; k < 20; k++) { const a = k / 20 * PI * 2, L = k % 2 ? 0.55 : 0.95, w = k % 2 ? 0.12 : 0.18;
      P.push(loft({ name: 'ray' + k, path: [[cos(a) * (R - 0.05), sin(a) * (R - 0.05), 0], [cos(a) * (R + L * 0.5), sin(a) * (R + L * 0.5), 0], [cos(a) * (R + L), sin(a) * (R + L), 0]], side: [0, 0, 1], rad: table([[0, w, 0.05], [0.7, w * 0.45, 0.035], [1, 0.01, 0.01]]), bind: 'root', mat: 'metal', lo: [8, 10],
        detail: c => 0.006 * sst(0.3, 0, abs(c.cs)) + 0.002 * fbm(c.x * 8, c.y * 8, c.z * 8, 2), paint: bronzeG })); }
    return one('The temple\'s bronze sun disc', P, [2048, 1024], 2.2e6, 0.07, [], { veinK: 2, aoDist: 0.6 });
  }
  throw new Error('no prop ' + kind);
}
