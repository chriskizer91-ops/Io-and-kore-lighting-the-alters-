// The altar pieces' looks by place (docs/assets.md 2b; docs/lore/4-things-to-find.md "Altar pieces, by kind"). The
// rules count only the KIND of piece a level lays on an altar (a candle, a jar, a crystal, a bone, a herb ...); here
// are the first places' own looks for those kinds, so a level built at Mirrormere's great altar is laid with a lily-pad
// jar and pearls rather than the home valley's bottle and amethyst. No numbers change.
// They are made with the Altar Workshop's own kit (altars.js KIT, the same as the eleven altars' parts and the level
// pieces in workshop/levelpieces.js): hand-sized pieces built at the origin, resting on y = 0, their front toward +z.
//   LOOK_PIECES                    piece definitions, the Workshop's format ({ id, cat, name, build })
//   REGION_LOOKS[region][kind]     the piece id that shows that kind in that region (kinds not listed keep the home look)
//   lookFor(kind, region)          the id to use, or null (then the home look, KIND_PIECE in levelpieces.js)
import { KIT } from '../../altars.js';
import { lathe, ell, tube, warp, V3 } from '../../kit.js';

const { THREE, candle, flower, bough, mix, n3, sst, GOLD, IRON, BRASS, WAX, LEAF } = KIT;
const TAU = Math.PI * 2, PI = Math.PI, { sin, cos, abs, sqrt, atan2, max, min } = Math;

// ---------------------------------------------------------------- Mirrormere (2): lily-pad jar, pearls, heron skull, water lilies
// a celadon stoneware jar, its shoulder moulded as overlapping lily pads, a lid with a bud for a knob
function lilyPadJar(A) {
  const body = lathe([[0.001, 0], [0.05, 0], [0.068, 0.02], [0.078, 0.07], [0.072, 0.11], [0.05, 0.135], [0.034, 0.14], [0.036, 0.152], [0.001, 0.152]], 36);
  warp(body, v => { const a = atan2(v.z, v.x), r = Math.hypot(v.x, v.z); if (v.y > 0.08 && v.y < 0.13) { const pad = max(0, cos(a * 7 + 0.3)) ** 2 * sst(0.08, 0.1, v.y) * (1 - sst(0.115, 0.13, v.y)); const k = 1 + 0.06 * pad; v.x *= k; v.z *= k; } });
  A.add(body, (v, n) => { const a = atan2(v.z, v.x), pad = v.y > 0.08 && v.y < 0.13 ? max(0, cos(a * 7 + 0.3)) : 0, vein = abs(sin(a * 21 + 0.9)) < 0.08 && pad > 0.2 ? 1 : 0;
    return mix(mix('#4f7a6a', '#9cc7b4', 0.45 + 0.35 * n3(v.x * 60, v.y * 60, v.z * 60)), '#2e5a48', pad * 0.45 + vein * 0.3); }, 0);
  A.add(lathe([[0.001, 0.152], [0.04, 0.152], [0.042, 0.158], [0.02, 0.168], [0.001, 0.17]], 28), '#86b8a2', 0);
  // the knob: a closed lily bud
  A.add(warp(ell(0.012, 0.02, 0.012, 12, 10), v => { v.y += 0.0; }), v => mix('#e8d8e8', '#ffffff', 0.5 + 0.5 * sin(v.y * 300)), 0.25, [0, 0.185, 0]);
}
// pearls: a small heap of pearls in an open mussel shell, a pearl or two spilled beside it
function pearls(A) {
  const R = A.R, shell = (side) => { const g = warp(ell(0.075, 0.016, 0.042, 28, 10), v => { if (v.y > 0) v.y *= 0.2; v.y += (v.x / 0.075) ** 2 * 0.012; });
    A.add(g, (v, n) => n.y > 0.3 ? mix('#d8d0e8', '#f2e8f4', 0.5 + 0.5 * sin(v.x * 400 + v.z * 300)) : mix('#1c1a2c', '#3a3a5a', 0.5 + 0.5 * sin(atan2(v.z, v.x) * 30)), 0, [side * 0.012, 0.016, side * 0.02], [side * 0.18, side * 0.5, 0]); };
  shell(-1); shell(1);
  for (let k = 0; k < 9; k++) { const a = R() * TAU, d = sqrt(R()) * 0.03, r = 0.009 + R() * 0.004; A.add(new THREE.SphereGeometry(r, 12, 8), v => mix('#e8e0ec', '#fff8f4', 0.5 + 0.5 * v.y / r), 0.12, [cos(a) * d, 0.03 + r * (k > 5 ? 2 : 0.8), sin(a) * d]); }
  for (const [x, z] of [[0.09, 0.03], [0.07, 0.07]]) A.add(new THREE.SphereGeometry(0.009, 12, 8), '#f4ece8', 0.12, [x, 0.009, z]);
}
// a heron's skull: long and narrow, a spear of a bill, big round orbits, laid on its side
function heronSkull(A) {
  const bone = v => mix('#b8a890', '#efe4d2', 0.55 + 0.4 * n3(v.x * 90, v.y * 90, v.z * 90));
  A.add(warp(ell(0.034, 0.028, 0.03, 24, 16), v => { if (v.x < 0) v.x *= 1.3; }), bone, 0, [-0.05, 0.027, 0]); // the braincase
  A.add(warp(new THREE.ConeGeometry(0.014, 0.2, 14, 8), v => { v.z *= 0.65; }), bone, 0, [0.075, 0.022, 0], [0, 0, -PI / 2 - 0.05]); // the bill
  for (const s of [-1, 1]) A.add(new THREE.TorusGeometry(0.015, 0.004, 6, 18), bone, 0, [-0.03, 0.035, s * 0.024], [0, 0, 0]); // the orbits' rims
  for (const s of [-1, 1]) A.add(new THREE.SphereGeometry(0.012, 10, 8), '#120c10', 0, [-0.03, 0.035, s * 0.022]);
}
// water lilies: two pads on a still dish of water, one open white flower with a gold heart
function waterLilies(A) {
  A.add(lathe([[0.001, 0], [0.12, 0], [0.13, 0.012], [0.124, 0.016], [0.001, 0.01]], 36), (v, n) => n.y > 0.8 ? '#1c3446' : '#4a5a5a', 0.05); // a shallow dish of dark water
  const pad = (x, z, r, a0) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, a0 + 0.25, a0 + TAU - 0.25, false); s.lineTo(0, 0);
    const g = new THREE.ShapeGeometry(s, 24); g.rotateX(-PI / 2); A.addThin(g, v => mix('#2a5a34', '#5a8a4a', 0.5 + 0.5 * sin(atan2(v.z - z, v.x - x) * 14)), 0, [x, 0.0175, z]); };
  pad(-0.04, 0.02, 0.055, 0.4); pad(0.05, -0.03, 0.04, 2.2);
  // the flower: two rings of pointed petals
  for (const [n, L, tilt, col] of [[8, 0.045, 0.7, '#f4f0f4'], [6, 0.032, 1.1, '#fff8ff']]) for (let k = 0; k < n; k++) { const a = k / n * TAU + (n === 6 ? 0.3 : 0), ca = cos(a), sa = sin(a), b = V3(0.02, 0.02, 0.025), tip = V3(0.02 + ca * L * cos(tilt), 0.02 + L * sin(tilt), 0.025 + sa * L * cos(tilt)), w = 0.011;
    A.soup.quad(b, V3(b.x + ca * L * 0.5 - sa * w, b.y + L * 0.25, b.z + sa * L * 0.5 + ca * w), tip, V3(b.x + ca * L * 0.5 + sa * w, b.y + L * 0.25, b.z + sa * L * 0.5 - ca * w), col, 0.3); }
  A.add(new THREE.SphereGeometry(0.009, 10, 8), '#ffd060', 0.9, [0.02, 0.026, 0.025]);
}

// ---------------------------------------------------------------- Bogmire Fen (3): rush-light, toad skull, bog myrtle
// a rush-light: a peeled rush dipped in tallow, held at a slant in a little iron nip on a bog-oak block
function rushLight(A) {
  A.add(warp(new THREE.BoxGeometry(0.09, 0.05, 0.07, 4, 2, 4), v => { v.y += 0.004 * n3(v.x * 80, 0, v.z * 80); }), v => mix('#1a1416', '#3a3036', 0.5 + 0.5 * n3(v.x * 120, v.y * 30, v.z * 120)), 0, [0, 0.025, 0]);
  A.add(tube([V3(0, 0.05, 0), V3(0.002, 0.09, 0), V3(0.004, 0.12, 0)], 0.004, 8, 6), '#2c282b', 0);
  for (const s of [-1, 1]) A.add(tube([V3(0.004, 0.118, 0), V3(0.006, 0.13, s * 0.01), V3(0.008, 0.15, s * 0.004)], 0.0025, 8, 5), '#2c282b', 0);
  const g = tube([V3(-0.01, 0.11, 0), V3(0.02, 0.18, 0), V3(0.05, 0.25, 0)], 0.004, 16, 8);
  A.add(g, v => [mix('#a3946a', '#16100e', sst(0.23, 0.25, v.y)), 0], 0);
  A.flames.push(KIT.flameGeo(0.052, 0.252, 0, 0.8));
}
// a fen toad's skull: broad and flat, wide round orbits, a wide jaw
function toadSkull(A) {
  const bone = v => mix('#8a7c62', '#c8bca4', 0.55 + 0.4 * n3(v.x * 90, v.y * 90, v.z * 90));
  A.add(warp(ell(0.06, 0.022, 0.07, 28, 14), v => { if (v.y < 0) v.y *= 0.4; v.y -= (v.x / 0.06) ** 2 * 0.006; }), bone, 0, [0, 0.016, 0]);
  for (const s of [-1, 1]) { A.add(new THREE.TorusGeometry(0.022, 0.005, 6, 22), bone, 0, [s * 0.026, 0.03, 0.01], [-PI / 2 + 0.25, 0, 0]); A.add(new THREE.CylinderGeometry(0.019, 0.019, 0.01, 18), '#100a0c', 0, [s * 0.026, 0.026, 0.01]); }
  A.add(warp(new THREE.TorusGeometry(0.058, 0.006, 6, 30, PI), v => { v.y *= 0.4; }), bone, 0, [0, 0.008, 0.012], [-PI / 2, 0, 0]);
}
// bog myrtle: a bunch of its woody sprigs with narrow grey-green leaves and little catkins, tied with reed
function bogMyrtle(A) {
  const R = A.R;
  for (let k = 0; k < 6; k++) {
    const a = (k - 2.5) * 0.09, L = 0.17 + R() * 0.05, p0 = V3(-0.07, 0.01, (k - 2.5) * 0.006), p1 = V3(-0.07 + cos(a) * L, 0.014 + R() * 0.01, sin(a) * L);
    A.add(tube([p0, p0.clone().lerp(p1, 0.5).add(V3(0, 0.005, 0)), p1], 0.0022, 8, 4), '#5a3a2a', 0);
    for (let i = 0; i < 10; i++) { const u = 0.35 + i / 10 * 0.62, p = p0.clone().lerp(p1, u), side = i % 2 ? 1 : -1, d = V3(cos(a + side * 0.9), 0.15, sin(a + side * 0.9)).multiplyScalar(0.022);
      A.soup.quad(p, V3(p.x + d.x * 0.5 - d.z * 0.12, p.y + d.y * 0.5 + 0.002, p.z + d.z * 0.5 + d.x * 0.12), V3(p.x + d.x, p.y + d.y, p.z + d.z), V3(p.x + d.x * 0.5 + d.z * 0.12, p.y + d.y * 0.5 + 0.002, p.z + d.z * 0.5 - d.x * 0.12), mix('#4a6a50', '#8aa08a', R()), 0); }
    A.add(warp(ell(0.004, 0.004, 0.009, 8, 6), () => {}), '#8a4a2a', 0, [p1.x, p1.y + 0.004, p1.z]);
  }
  for (let k = 0; k < 2; k++) A.add(new THREE.TorusGeometry(0.014, 0.0025, 5, 14), '#9a8650', 0, [-0.04 + k * 0.012, 0.014, 0], [0, PI / 2, 0]);
}

// ---------------------------------------------------------------- the Heartwood (4): beeswax taper, acorns and oak leaves
// a beeswax taper: tall and slim, honey-gold, rolled from a sheet (a faint honeycomb), in a turned oak holder
function beeswaxTaper(A) {
  A.add(lathe([[0.001, 0], [0.05, 0], [0.052, 0.01], [0.03, 0.02], [0.024, 0.035], [0.03, 0.05], [0.018, 0.055], [0.001, 0.055]], 24), v => mix('#3a2418', '#7a5236', 0.5 + 0.5 * sin(v.y * 400 + n3(v.x * 60, v.y * 60, v.z * 60) * 3)), 0);
  const h = 0.42, r = 0.016, body = lathe([[r, 0], [r, h - 0.01], [r * 0.8, h - 0.002], [0.003, h]], 24);
  warp(body, v => { const a = atan2(v.z, v.x), k = 1 + 0.06 * max(0, sin(a * 6 + v.y * 40)) * (v.y < h - 0.01 ? 1 : 0); v.x *= k; v.z *= k; });
  A.add(body, v => mix('#b07a2a', '#e8b860', 0.5 + 0.5 * sin(atan2(v.z, v.x) * 6 + v.y * 40)), 0.05, [0, 0.055, 0]);
  A.add(new THREE.CylinderGeometry(0.0015, 0.0015, 0.012, 4), '#120a0e', 0, [0, 0.055 + h + 0.004, 0]);
  A.flames.push(KIT.flameGeo(0, 0.055 + h + 0.008, 0, 1.1));
}
// acorns in their cups and three oak leaves, laid together
function acornsLeaves(A) {
  const R = A.R;
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5, x = cos(a) * 0.07, z = sin(a) * 0.05, L = 0.1, ca = cos(a + 0.6), sa = sin(a + 0.6);
    const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i <= 14; i++) { const t = i / 14, w = 0.026 * sin(t * PI) * (1 + 0.35 * sin(t * PI * 7)); s.lineTo(t * L, w); } for (let i = 14; i >= 0; i--) { const t = i / 14, w = 0.026 * sin(t * PI) * (1 + 0.35 * sin(t * PI * 7 + 0.4)); s.lineTo(t * L, -w); }
    const g = new THREE.ShapeGeometry(s, 4); g.rotateX(-PI / 2); g.rotateY(-(a + 0.6)); A.addThin(g, v => mix('#3a5a2a', '#7a8a3a', 0.4 + 0.3 * R()), 0, [x, 0.004 + k * 0.002, z]); }
  for (const [x, z, ang] of [[0.0, 0.01, 0.4], [0.03, -0.02, 1.5], [-0.025, -0.01, 2.6]]) {
    const nut = warp(ell(0.011, 0.016, 0.011, 14, 10), v => { if (v.y > 0) { v.x *= 1 - 0.3 * v.y / 0.016; v.z *= 1 - 0.3 * v.y / 0.016; } });
    A.add(nut, v => mix('#8a5a2a', '#c8904a', 0.5 + 0.5 * v.y / 0.016), 0, [x, 0.02, z], [PI / 2 - 0.2, ang, 0]);
    A.add(warp(new THREE.SphereGeometry(0.013, 14, 8, 0, TAU, PI / 2, PI / 2), v => {}), v => mix('#4a3a24', '#7a6040', 0.5 + 0.5 * sin(v.x * 600) * sin(v.z * 600)), 0, [x, 0.02, z], [-PI / 2 + 0.2 - PI, ang, 0]);
  }
}

export const LOOK_PIECES = [
  { id: 'look_lilypadjar', cat: 'charms', name: 'Lily-pad jar (Mirrormere)', build: lilyPadJar, region: 'mirrormere' },
  { id: 'look_pearls', cat: 'charms', name: 'Pearls in a mussel shell (Mirrormere)', build: pearls, region: 'mirrormere' },
  { id: 'look_heronskull', cat: 'hearts', name: 'Heron skull (Mirrormere)', build: heronSkull, region: 'mirrormere' },
  { id: 'look_waterlilies', cat: 'plants', name: 'Water lilies (Mirrormere)', build: waterLilies, region: 'mirrormere' },
  { id: 'look_rushlight', cat: 'lights', name: 'Rush-light (Bogmire Fen)', build: rushLight, region: 'bogmire' },
  { id: 'look_toadskull', cat: 'hearts', name: 'Toad skull (Bogmire Fen)', build: toadSkull, region: 'bogmire' },
  { id: 'look_bogmyrtle', cat: 'plants', name: 'Bog myrtle (Bogmire Fen)', build: bogMyrtle, region: 'bogmire' },
  { id: 'look_beeswax', cat: 'lights', name: 'Beeswax taper (the Heartwood)', build: beeswaxTaper, region: 'heartwood' },
  { id: 'look_acorns', cat: 'plants', name: 'Acorns and oak leaves (the Heartwood)', build: acornsLeaves, region: 'heartwood' },
];
// region -> kind -> piece id (the kinds are the rules' own: workshop/levelpieces.js KIND_PIECE)
export const REGION_LOOKS = {
  mirrormere: { jar: 'look_lilypadjar', crystal: 'look_pearls', bone: 'look_heronskull', herb: 'look_waterlilies' },
  bogmire: { candle: 'look_rushlight', bone: 'look_toadskull', herb: 'look_bogmyrtle' },
  heartwood: { candle: 'look_beeswax', tallCandle: 'look_beeswax', herb: 'look_acorns' },
};
export function lookFor(kind, region) { return REGION_LOOKS[region]?.[kind] || null; }
