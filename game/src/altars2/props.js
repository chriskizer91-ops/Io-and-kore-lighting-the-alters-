// The things set on and around the altars, built with the altar kit (src/altars.js) so they share its look and its
// candle, smoke and galaxy shaders: lanterns, lilac, the brass sky ring in the arch, Kore's red and gold threads with
// bells, each region's own touch, and the lesser altar's niche candles, basin, pendulum and spool.
import * as THREE from 'three';
import { KIT } from '../altars.js';
import { V3, tube, lathe, ell } from '../kit.js';

const { sin, cos, PI, abs, min, max, hypot, atan2, sqrt } = Math, TAU = PI * 2;
const { mix, n3, sst, IRON, GOLD, BRASS, WAX } = KIT;
const metalFn = (metal, lo = '#4a3014') => v => mix(lo, metal, 0.55 + 0.35 * sin(v.y * 60 + v.x * 20));
const R2 = (A, a, b) => a + (b - a) * A.R();

// ------------------------------------------------------------------ shared pieces
// a brass lantern on an iron post, a drip candle inside it
export function lantern(A, x, y, z, s = 1, metal = BRASS) {
  const P = l => l.map(([a, b]) => [a * s, b * s]);
  A.add(lathe(P([[0.001, 0], [0.075, 0], [0.08, 0.018], [0.05, 0.034], [0.026, 0.05], [0.001, 0.05]]), 18), IRON, 0, [x, y, z]);
  A.add(new THREE.CylinderGeometry(0.02 * s, 0.026 * s, 0.46 * s, 8), IRON, 0, [x, y + 0.27 * s, z]);
  const ly = y + 0.5 * s, mf = metalFn(metal);
  A.add(lathe(P([[0.001, 0], [0.068, 0], [0.074, 0.016], [0.06, 0.026], [0.001, 0.026]]), 18), mf, -0.25, [x, ly, z]);
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + PI / 4; A.add(new THREE.CylinderGeometry(0.005 * s, 0.005 * s, 0.17 * s, 5), mf, -0.2, [x + cos(a) * 0.06 * s, ly + 0.11 * s, z + sin(a) * 0.06 * s]); }
  A.add(lathe(P([[0.08, 0], [0.074, 0.012], [0.03, 0.06], [0.012, 0.085], [0.018, 0.095], [0.001, 0.11]]), 18), mf, -0.25, [x, ly + 0.19 * s, z]);
  A.add(new THREE.TorusGeometry(0.016 * s, 0.004 * s, 5, 14), mf, -0.2, [x, ly + 0.31 * s, z]);
  KIT.candle(A, x, ly + 0.026 * s, z, 0.075 * s, 0.02 * s, WAX.lilac, { drips: 3 });
}
// a cluster of tiny four-petalled florets on a cone, like lilac
function panicle(A, tip, s, cols, n = 30) {
  const R = A.R;
  for (let i = 0; i < n; i++) {
    const u = i / n, a = R() * TAU, rr = (0.07 * (1 - u) + 0.012) * s * (0.6 + 0.5 * R()), p = V3(tip.x + cos(a) * rr, tip.y - 0.05 * s + u * 0.24 * s, tip.z + sin(a) * rr);
    A.add(new THREE.OctahedronGeometry(0.014 * s * (0.7 + 0.5 * R()), 0), cols[(R() * cols.length) | 0], 0.14, [p.x, p.y, p.z], [R() * 3, R() * 3, 0], [1, 0.55, 1]);
  }
}
export function lilacBush(A, x, y, z, s = 1, cols = ['#c9a6e8', '#b48ed8', '#e2ccf4']) {
  const R = A.R, n = 4 + ((R() * 4) | 0);
  for (let k = 0; k < n; k++) {
    const a = R() * TAU, h = (0.4 + R() * 0.55) * s, lx = cos(a) * (0.12 + 0.18 * R()) * s, lz = sin(a) * (0.12 + 0.18 * R()) * s;
    const pts = [V3(x, y - 0.03, z), V3(x + lx * 0.4, y + h * 0.5, z + lz * 0.4), V3(x + lx, y + h, z + lz)];
    KIT.bough(A, pts, u => 0.016 * s * (1 - u * 0.7), k + 3, 10, 5);
    panicle(A, pts[2], s * (0.8 + R() * 0.4), cols);
    for (let l = 0; l < 7; l++) { const b = R() * TAU, m = pts[1].clone().lerp(pts[2], 0.1 + R() * 0.75), L = 0.11 * s, e = V3(m.x + cos(b) * L, m.y + 0.02, m.z + sin(b) * L), sx = -sin(b) * 0.03 * s, sz = cos(b) * 0.03 * s;
      A.soup.quad(m, V3((m.x + e.x) / 2 + sx, (m.y + e.y) / 2, (m.z + e.z) / 2 + sz), e, V3((m.x + e.x) / 2 - sx, (m.y + e.y) / 2, (m.z + e.z) / 2 - sz), mix(KIT.LEAF[0], KIT.LEAF[1], R())); }
  }
}
// Kore's red and gold thread hung between two points, with little brass bells
export function threads(A, a, b, sag = 0.35, bells = 4, cols = ['#a8182c', '#d8aa4a']) {
  for (let k = 0; k < cols.length; k++) {
    const off = V3(0, -k * 0.05, k * 0.03), pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(a.clone().lerp(b, t).add(off).add(V3(0, -sag * 4 * t * (1 - t), 0))); }
    A.add(KIT.wire(pts, 0.0045, cols[k], k ? -0.5 : 0.1, 30, 4), null);
    if (k) continue;
    for (let j = 0; j < bells; j++) { const t = (j + 0.5) / bells, p = a.clone().lerp(b, t).add(V3(0, -sag * 4 * t * (1 - t), 0)), L = 0.08 + 0.05 * (j % 2);
      A.add(KIT.wire([p, V3(p.x, p.y - L * 0.5, p.z), V3(p.x, p.y - L, p.z)], 0.002, cols[0], 0, 4, 3), null);
      A.add(KIT.bellGeo(0.03), metalFn('#e0b860', '#6a4214'), -0.3, [p.x, p.y - L - 0.035, p.z]); }
  }
}
// the brass sky round the arch's opening: two rings, the three suns (the Cresset, the Taper, the Vigil), the worlds
// on their paths, ten ten-pointed stars and the Amberwake's band across. Lies in the x-y plane.
export function skyRing(A, cx, cy, cz, R, metal = BRASS, o = {}) {
  const mf = metalFn(metal), at = (a, r) => [cx + sin(a) * r, cy + cos(a) * r, cz];
  A.add(new THREE.TorusGeometry(R, 0.032 * R / 1.15, 8, 120), mf, -0.35, [cx, cy, cz]);
  A.add(new THREE.TorusGeometry(R * 0.8, 0.02 * R / 1.15, 8, 96), mf, -0.35, [cx, cy, cz]);
  A.add(new THREE.TorusGeometry(R * 0.36, 0.016 * R / 1.15, 8, 64), mf, -0.35, [cx, cy, cz]);
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU;
    const p0 = at(a, R * 0.36), p1 = at(a, R); A.add(KIT.wire([V3(...p0), V3(...p1)], 0.01 * R / 1.15, metal, -0.3, 4, 5), null);
    A.add(KIT.star5(0.075 * R / 1.15, 0.012, 10, 0.45), mf, -0.9, at(a + TAU / 20, R * 0.9));
  }
  // the three suns at the heart
  for (const [a, r, rad, col] of [[0, 0, 0.11, '#ffd27a'], [2.2, 0.2, 0.06, '#ffb0a0'], [4.1, 0.22, 0.05, '#c8d8ff']]) {
    const p = at(a, r * R); A.add(new THREE.IcosahedronGeometry(rad * R, 2), col, 1.2, p);
    for (let k = 0; k < 10; k++) { const b = k / 10 * TAU; A.add(KIT.wire([V3(p[0] + sin(b) * rad * R * 1.15, p[1] + cos(b) * rad * R * 1.15, p[2]), V3(p[0] + sin(b) * rad * R * 1.7, p[1] + cos(b) * rad * R * 1.7, p[2])], 0.005 * R, metal, -0.6, 2, 3), null); }
  }
  // the worlds on their paths
  for (const [r, a, s, col] of [[0.5, 0.7, 0.045, '#7ab8e8'], [0.6, 3.6, 0.06, '#d89a60'], [0.68, 5.2, 0.035, '#b8e0a0'], [0.74, 1.9, 0.05, '#c8a0e0']]) {
    A.add(new THREE.TorusGeometry(r * R, 0.006 * R, 4, 80), mf, -0.2, [cx, cy, cz + 0.01]);
    A.add(new THREE.IcosahedronGeometry(s * R, 2), col, 0.35, at(a, r * R));
  }
  // the Amberwake: a soft amber band across the sky
  { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = -1.2 + t * 2.4; pts.push(V3(cx + sin(a) * R * 0.62, cy + cos(a) * R * 0.62 * 0.55 - R * 0.1, cz + 0.02)); }
    A.add(tube(pts, u => 0.03 * R * sin(u * PI) + 0.004, 40, 5), '#ffb850', -1.1); }
  return { cx, cy, cz, R };
}
// a few roots creeping out from round a stone
// dark roots, as in Chris's art (the kit's own are pale); they hug the ground as they go
const ROOT = ['#120d10', '#33282a', '#55463f'];
export function roots(A, cx, cy, cz, r0, n = 6, spread = 1, thick = 0.045, seed = 1) {
  const R = A.R;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + R() * 0.5, L = spread * (0.6 + R() * 0.6), w = 0.25 + R() * 0.3, p0 = V3(cx + cos(a) * r0 * 0.92, cy + 0.06 + 0.06 * R(), cz + sin(a) * r0 * 0.92), pts = [p0];
    for (let k = 1; k <= 5; k++) { const t = k / 5, aa = a + sin(t * 4 + i) * w; pts.push(V3(cx + cos(aa) * (r0 + L * t), cy + (p0.y - cy) * Math.pow(1 - t, 1.6) + 0.012 - t * 0.02, cz + sin(aa) * (r0 + L * t))); }
    KIT.bough(A, pts, u => thick * (1 - u * 0.85) * (1 + 0.14 * sin(u * 23 + i)), i + seed, 30, 7, { pal: ROOT, moss: 0.35 });
    if (R() < 0.55) { const m = new THREE.CatmullRomCurve3(pts).getPointAt(0.5), b = a + (R() - 0.5) * 1.6; KIT.bough(A, [m, V3(m.x + cos(b) * 0.3, cy + 0.01, m.z + sin(b) * 0.3), V3(m.x + cos(b) * 0.6, cy - 0.01, m.z + sin(b) * 0.6)], u => thick * 0.45 * (1 - u * 0.8), i + 40, 12, 5, { pal: ROOT }); }
  }
}
function flowerClump(A, x, y, z, n, cols, s = 1) { for (let i = 0; i < n; i++) { const a = A.R() * TAU, r = A.R() * 0.12 * s; KIT.flower(A, x + cos(a) * r, y, z + sin(a) * r, (0.06 + A.R() * 0.12) * s, { col: cols[(A.R() * cols.length) | 0], s: 0.8 + A.R() * 0.5 }); } }

// ------------------------------------------------------------------ each region's touch, set at the spots it is given
// spots: [[x, y, z, angle]] on the dais floor; o: { meta, metal } for things that hang on the arch
export const TOUCH = {
  lilac(A, spots, cols) { for (const [x, y, z] of spots) lilacBush(A, x, y, z, 0.9, cols); },
  lilies(A, spots, cols) { // shallow basins of still water with lily pads and white lilies; pearls
    for (const [x, y, z] of spots) {
      A.add(lathe([[0.001, 0], [0.22, 0], [0.26, 0.04], [0.27, 0.1], [0.24, 0.1], [0.2, 0.05], [0.001, 0.05]], 28), v => mix('#20262e', '#4a5866', 0.5 + 0.5 * n3(v.x * 20, v.y * 20, v.z * 20)), 0, [x, y, z]);
      A.addThin(new THREE.CircleGeometry(0.235, 28).rotateX(-PI / 2), '#162436', 0.12, [x, y + 0.085, z]);
      for (let k = 0; k < 3; k++) { const a = A.R() * TAU, r = 0.1 * A.R(); const pad = new THREE.CircleGeometry(0.07, 12, 0.3, TAU - 0.6).rotateX(-PI / 2); A.addThin(pad, '#3a6a3a', 0.05, [x + cos(a) * r, y + 0.09, z + sin(a) * r], [0, A.R() * TAU, 0]); }
      KIT.flower(A, x + 0.03, y + 0.08, z, 0.03, { col: cols[0], s: 2.2, tilt: 0.7 });
      A.add(new THREE.IcosahedronGeometry(0.03, 2), '#f4f4fa', -0.7, [x + 0.24, y + 0.11, z]);
    }
  },
  rushlights(A, spots) { for (const [x, y, z] of spots) { const h = 1.2 + A.R() * 0.3; KIT.bough(A, [V3(x, y, z), V3(x + 0.02, y + h * 0.5, z), V3(x, y + h, z + 0.02)], u => 0.022 * (1 - u * 0.4), 7, 10, 5, { pal: ['#2a1e14', '#5a4430', '#7a6448'] });
    A.add(new THREE.CylinderGeometry(0.018, 0.014, 0.16, 6), '#c8b070', -0.3, [x, y + h + 0.06, z + 0.02]); A.flames.push(KIT.flameGeo(x, y + h + 0.14, z + 0.02, 2.8)); } },
  acorns(A, spots) { for (const [x, y, z] of spots) { for (let k = 0; k < 7; k++) { const a = A.R() * TAU, r = A.R() * 0.1, p = [x + cos(a) * r, y + 0.018, z + sin(a) * r];
    A.add(ell(0.014, 0.019, 0.014, 8, 6), '#8a5a2a', 0, p); A.add(ell(0.016, 0.009, 0.016, 8, 4), '#5a4024', 0, [p[0], p[1] + 0.014, p[2]]); }
    for (let k = 0; k < 4; k++) { const a = A.R() * TAU; A.addThin(new THREE.PlaneGeometry(0.1, 0.05).rotateX(-PI / 2), mix('#5a6a2a', '#a07a30', A.R()), 0, [x + cos(a) * 0.08, y + 0.005, z + sin(a) * 0.08], [0, a, 0]); } } },
  feathers(A, spots) { for (const [x, y, z] of spots) { for (let k = 0; k < 3; k++) { const a = A.R() * TAU, g = new THREE.PlaneGeometry(0.05, 0.22, 1, 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const yy = p.getY(i); p.setX(i, p.getX(i) * (1 - sst(-0.11, 0.11, yy) * 0.6)); p.setZ(i, 0.04 * sin(yy * 9)); } g.computeVertexNormals();
    A.addThin(g, v => [mix('#6a5440', '#e8dcc8', 0.5 + 0.5 * sin(v.y * 80)), 0], 0, [x + cos(a) * 0.08, y + 0.11, z + sin(a) * 0.08], [0.3, a, 0.2]); }
    A.add(new THREE.IcosahedronGeometry(0.028, 2), '#ffa030', 0.9, [x, y + 0.03, z]); } },
  sheaves(A, spots, cols) { for (const [x, y, z] of spots) { for (let k = 0; k < 26; k++) { const a = A.R() * TAU, r = A.R() * 0.05, top = V3(x + cos(a) * (r + 0.06), y + 0.5 + A.R() * 0.06, z + sin(a) * (r + 0.06));
    A.add(KIT.wire([V3(x + cos(a) * r * 0.6, y, z + sin(a) * r * 0.6), V3(x + cos(a) * r * 0.3, y + 0.25, z + sin(a) * r * 0.3), top], 0.003, '#c8a858', 0, 4, 3), null); A.add(ell(0.008, 0.03, 0.008, 5, 4), '#d8b868', 0, [top.x, top.y + 0.02, top.z]); }
    A.add(new THREE.TorusGeometry(0.045, 0.008, 5, 16), '#8a6a2a', 0, [x, y + 0.22, z], [PI / 2, 0, 0]); flowerClump(A, x + 0.18, y, z + 0.1, 4, cols, 1.2); } },
  shells(A, spots) { for (const [x, y, z] of spots) { for (let k = 0; k < 3; k++) { const a = A.R() * TAU; const g = new THREE.CircleGeometry(0.06, 10, -0.9, 1.8); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const an = atan2(p.getY(i), p.getX(i)); p.setZ(i, 0.008 * cos(an * 12) * hypot(p.getX(i), p.getY(i)) / 0.06 + 0.02 * hypot(p.getX(i), p.getY(i)) / 0.06); } g.computeVertexNormals();
    A.addThin(g, '#f0dcd0', 0.05, [x + cos(a) * 0.1, y + 0.012, z + sin(a) * 0.1], [-PI / 2 + 0.2, a, 0]); }
    for (let k = 0; k < 5; k++) { const a = A.R() * TAU; A.add(new THREE.IcosahedronGeometry(0.018, 0), ['#7ad8c8', '#a0e8f0', '#c8f0d8'][k % 3], 0.4, [x + cos(a) * 0.07, y + 0.012, z + sin(a) * 0.07]); } } },
  icicles(A, spots, cols, o) { for (const [x, y, z] of spots) { flowerClump(A, x, y, z, 6, cols, 0.8); for (let k = 0; k < 3; k++) { const a = A.R() * TAU; A.add(new THREE.ConeGeometry(0.03, 0.22, 6), '#d8f0ff', 0.25, [x + cos(a) * 0.06, y + 0.11, z + sin(a) * 0.06]); } }
    if (o && o.arch) { const { a: span, spring, top, z: az } = o.arch; for (let k = 0; k < 24; k++) { const u = (k + 0.5) / 24, xx = -span + u * span * 2, yy = spring + (top - spring) * (1 - Math.pow(abs(xx) / span, 1.6)) - 0.02; const L = 0.12 + 0.3 * A.R(); A.add(new THREE.ConeGeometry(0.018 + 0.02 * A.R(), L, 6).rotateX(PI), '#dff4ff', 0.3, [xx, yy - L / 2, az]); } } },
  turquoise(A, spots) { for (const [x, y, z] of spots) { A.add(new THREE.CylinderGeometry(0.03, 0.04, 0.32, 8), '#5a3018', 0, [x, y + 0.16, z]); A.add(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 32).rotateX(PI / 2), metalFn('#d8904a', '#5a2a10'), -0.6, [x, y + 0.46, z]);
    for (let k = 0; k < 5; k++) { const a = A.R() * TAU; A.add(new THREE.IcosahedronGeometry(0.022, 1), '#3ac0b0', 0.35, [x + cos(a) * 0.1, y + 0.02, z + sin(a) * 0.1], [0, 0, 0], [1, 0.6, 1]); } } },
  astrolabes(A, spots) { for (const [x, y, z, a] of spots) { const mf = metalFn('#e0be6a'); A.add(new THREE.CylinderGeometry(0.02, 0.03, 0.4, 8), mf, -0.2, [x, y + 0.2, z]); const c = [x, y + 0.56, z];
    A.add(new THREE.TorusGeometry(0.15, 0.012, 6, 40), mf, -0.4, c, [0, a, 0]); A.add(new THREE.TorusGeometry(0.11, 0.006, 6, 40), mf, -0.4, c, [0, a, 0]);
    for (let k = 0; k < 6; k++) { const b = k / 6 * PI; A.add(new THREE.BoxGeometry(0.004, 0.22, 0.004), mf, -0.3, c, [0, a, b]); }
    A.add(new THREE.ConeGeometry(0.03, 0.12, 5), '#e8f0d8', 0.4, [x + 0.14, y + 0.06, z]); } },
  crown() { },
};

// ------------------------------------------------------------------ the lesser altar's own things
// meta: from the bake (table top height, niche floor and place). Three parts, so each can rise with its own stone.
// in the niche: two lilac drip candles and a little galaxy jar (Chris's wayside art)
export function lesserNiche(A, meta) {
  const N = meta.niche;
  KIT.candle(A, -0.075, N.y, N.z + 0.01, 0.17, 0.028, WAX.lilac, { smoke: 1.4, drips: 7 });
  KIT.candle(A, -0.005, N.y, N.z + 0.045, 0.1, 0.024, WAX.lilac, { drips: 6 });
  KIT.vessel(A, 0.085, N.y, N.z, 0.28, 'jar');
}
// on the table: a drip candle, a small black basin of water, an iron arm with a pendulum and Kore's bell, a spool of
// red thread. The middle and the front right stay free for the pieces a level-up lays there.
export function lesserTable(A, meta) {
  const top = meta.topY;
  KIT.candle(A, -0.36, top, 0.3, 0.16, 0.03, WAX.lilac, { smoke: 1.0, drips: 8 });
  { const bx = -0.3, bz = -0.34; A.add(lathe([[0.001, 0], [0.09, 0], [0.12, 0.03], [0.13, 0.07], [0.115, 0.08], [0.095, 0.05], [0.001, 0.04]], 30), v => mix('#0e0c12', '#3a3444', 0.5 + 0.5 * n3(v.x * 30, v.y * 30, v.z * 30)), 0, [bx, top, bz]);
    A.addThin(new THREE.CircleGeometry(0.107, 30).rotateX(-PI / 2), '#16243a', 0.2, [bx, top + 0.068, bz]); }
  const ax = 0.44, az = -0.3, ay = top, h = 0.5, hook = [V3(ax, ay, az), V3(ax, ay + h * 0.7, az), V3(ax, ay + h, az - 0.01), V3(ax - 0.06, ay + h + 0.07, az), V3(ax - 0.16, ay + h + 0.05, az), V3(ax - 0.2, ay + h - 0.01, az)];
  A.add(lathe([[0.001, 0], [0.05, 0], [0.055, 0.015], [0.03, 0.025], [0.001, 0.03]], 14), IRON, 0, [ax, ay, az]);
  A.add(tube(hook, u => 0.008 * (1 - 0.35 * u), 40, 6), v => mix('#120e16', '#3a3040', 0.5 + 0.5 * sin(v.y * 40)), 0);
  const px = ax - 0.2, py = ay + h - 0.01, bob = py - 0.3; A.add(KIT.wire([V3(px, py, az), V3(px, bob + 0.02, az)], 0.0018, '#a8182c', 0.15, 4, 3), null);
  A.add(lathe([[0.001, 0.07], [0.012, 0.07], [0.02, 0.05], [0.025, 0.03], [0.001, -0.02]], 16), metalFn('#e0b450'), -0.4, [px, bob - 0.05, az]);
  A.add(KIT.wire([V3(ax - 0.11, ay + h + 0.06, az), V3(ax - 0.11, ay + h - 0.07, az)], 0.0018, '#d8aa4a', -0.3, 4, 3), null);
  A.add(KIT.bellGeo(0.026), metalFn('#e0b860', '#6a4214'), -0.3, [ax - 0.11, ay + h - 0.1, az]);
  const sx = 0.3, sz = -0.36; A.add(lathe([[0.001, 0], [0.04, 0], [0.042, 0.012], [0.028, 0.016], [0.028, 0.07], [0.042, 0.074], [0.04, 0.086], [0.001, 0.086]], 18), '#5a3a28', 0, [sx, top, sz]);
  A.add(new THREE.CylinderGeometry(0.034, 0.034, 0.056, 18), v => mix('#7a0e20', '#c82a3a', 0.5 + 0.5 * sin(v.y * 600)), 0.06, [sx, top + 0.043, sz]);
  A.add(KIT.wire([V3(sx + 0.03, top + 0.05, sz), V3(0.5, top - 0.005, -0.18), V3(0.62, top - 0.05, 0.0), V3(0.68, top * 0.5, 0.18), V3(0.76, 0.02, 0.36), V3(0.95, 0.005, 0.5)], 0.0025, '#b01c30', 0.12, 40, 4), null);
  A.add(KIT.wire([V3(sx - 0.03, top + 0.04, sz), V3(0.12, top + 0.004, -0.2), V3(-0.1, top + 0.004, -0.12), V3(-0.3, top + 0.003, 0.0)], 0.0018, '#d8aa4a', -0.4, 30, 3), null);
}
// round the foot: roots, small white flowers and a fern (the wayside art). These stay when the altar sleeps.
export function lesserGround(A, cols = ['#f6f2ea', '#efe6f6', '#fff8e8']) {
  roots(A, 0, -0.02, 0, 0.6, 5, 0.9, 0.035, 3);
  for (const [x, z, n] of [[-0.75, 0.35, 5], [0.7, 0.5, 4], [-0.45, -0.75, 3], [0.55, -0.9, 3]]) flowerClump(A, x, 0, z, n, cols, 1.1);
  KIT.fern(A, -0.82, 0, -0.4, 0.9); KIT.fern(A, 0.86, 0, -0.55, 0.7);
}
