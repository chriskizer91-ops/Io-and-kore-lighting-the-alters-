// The Altar Workshop's pieces. Each one is modelled with the same kit as the game's altars; many are lifted
// straight out of the eleven altars by section (the dolmen's slab, the bell chapel's arch, the orrery's rings ...).
// A piece is built at the origin, resting on y = 0, with its front facing +z.
//   mount 'up'    stands upright on whatever surface you point at (most pieces)
//   mount 'wall'  sticks flat to the surface, facing out of it (roundels, shelf fungi)
//   mount 'cloth' a runner: it drapes over the front edge of the table you put it on
//   meta          tables say where their top and front edge are, so cloths know how to hang
import { KIT } from '../altars.js';
import { lathe, ell, tube, warp, V3 } from '../kit.js';
import { LEVEL_PIECES } from './levelpieces.js';
import { LOOK_PIECES } from '../props/altar-looks/looks.js'; // each place's own looks for the level pieces (the props slip)

const { THREE, block, rock, crescent, star5, wire, placeSkull, candle, glowcap, glowcapCluster, flower, fern, mossOn, vessel, runner, hewn, medallion, board, plinth, oathLamp,
  stoneCol, mix, n3, sst, C, STONE, BASALT, MOSS, MOSS2, GOLD, IRON, MOON, WAX, CAP, ASTONE, SLATE, WARM, BRASS, WALNUT, LEAF, TILE, KINDS, runeRow } = KIT;
const TAU = Math.PI * 2, PI = Math.PI, { sin, cos, abs, hypot, atan2 } = Math;

// a piece made from one altar's sections
const from = (kind, secs) => ({ altar: kind, secs: new Set(secs) });

const WAXES = { lilac: WAX.lilac, bone: WAX.bone, plum: WAX.plum, green: WAX.green, rose: ['#b0607a', '#f6c8d8'], midnight: ['#1c1838', '#5a50a0'] };
const CAPCOL = { green: CAP.green, teal: CAP.teal, pink: CAP.pink, violet: CAP.violet, gold: '#ffd27a' };
const STONES = { violet: ASTONE, slate: SLATE, warm: WARM, basalt: BASALT, moon: STONE };
const CLOTHS = { oxblood: ['#4a0c24', '#8a2840'], plum: ['#3c1246', '#7a2c78'], indigo: ['#2c2050', '#5a4a8a'], moss: ['#1e3a2a', '#4a7a54'], midnight: ['#10142c', '#2a3a6a'], ember: ['#5a2010', '#c06a2a'] };
const EMBLEMS = { flame: TILE.flame, bell: TILE.bell, moth: TILE.moth, loom: TILE.loom, orrery: TILE.orrery, tree: TILE.tree };
const PAINTINGS = { flame: TILE.pFlame, chapel: TILE.pBell, moth: TILE.pMoth, tapestry: TILE.pLoom, stars: TILE.pOrrery, tree: TILE.pTree, plain: TILE.plain };
const BOTTLE = { pink: CAP.pink, gold: '#ffe08a', teal: CAP.teal, violet: CAP.violet, green: CAP.green };
const CRYSTAL = { amethyst: '#a070ff', ice: '#6ad8f0', rose: '#ff8ad0', moon: '#f4f0dc' };
const keys = o => Object.keys(o);

// ---------------------------------------------------------------- hand-built pieces
function dressedTable(A, o) {
  A.only = new Set(['table']); // the table without its flagstones
  plinth(A, { w: 2.7, d: 1.3, h: 0.95, seed: 3, pal: STONES[o.stone], tile: o.emblem === 'none' ? null : EMBLEMS[o.emblem] });
  A.sec('table'); A.only = null; A.meta = { top: 0.95, front: 0.65, half: 1.35 };
}
function smallBlock(A, o) {
  const h = { low: 0.17, mid: 0.34, tall: 0.6 }[o.height];
  A.add(hewn(0.56, h, 0.42, { seed: 8, chamfer: 0.1 }), stoneCol(STONES[o.stone], 0.1, 8), 0, [0, h / 2, 0]);
  A.add(hewn(0.6, 0.03, 0.46, { seed: 9, chamfer: 0.11, bevel: 0.01 }), GOLD, 0.15, [0, h + 0.012, 0]);
  A.meta = { top: h + 0.027, front: 0.23, half: 0.3 };
}
function oneCandle(A, o) {
  const H = { stub: [0.1, 0.045], short: [0.2, 0.05], medium: [0.34, 0.058], tall: [0.52, 0.064], pillar: [0.62, 0.095] }[o.height], wax = WAXES[o.wax];
  let y = 0;
  if (o.dish === 'iron') { A.add(lathe([[0.001, 0], [H[1] * 1.5, 0.004], [H[1] * 2.3, 0.02], [H[1] * 2.4, 0.03], [H[1] * 2.1, 0.026], [0.001, 0.014]], 18), IRON, 0); y = 0.014; }
  if (o.dish === 'brass') { A.add(lathe([[0.001, 0], [H[1] * 1.7, 0], [H[1] * 2.4, 0.018], [H[1] * 2.5, 0.03], [H[1] * 2.3, 0.032], [H[1] * 1.6, 0.016], [0.001, 0.016]], 20), v => mix('#8a6028', BRASS, 0.6 + 0.4 * sin(v.x * 80)), -0.2); y = 0.016; }
  candle(A, 0, y, 0, H[0], H[1], wax, { smoke: o.smoke === 'on' ? 1.6 + H[0] * 1.6 : 0 });
}
function candleGroup(A, o) {
  const wax = WAXES[o.wax], R = A.R;
  for (const [x, z, h, r, sm] of [[0, 0, 0.5, 0.066, 1], [0.15, -0.1, 0.34, 0.058, 0], [-0.13, 0.12, 0.22, 0.05, 0], [0.12, 0.15, 0.13, 0.044, 0], [-0.16, -0.12, 0.28, 0.054, 0]]) candle(A, x + (R() - 0.5) * 0.02, 0, z, h, r, wax, { smoke: sm && o.smoke === 'on' ? 2.2 : 0 });
}
function oneLamp(A) { oathLamp(A, 0, 0, 0, 1.1); }
function oneCap(A, o) {
  const [hh, cr, warts] = { tiny: [0.1, 0.05, 0], small: [0.22, 0.1, 3], medium: [0.45, 0.24, 7], large: [0.9, 0.46, 12], giant: [2.4, 1.0, 22] }[o.size];
  glowcap(A, 0, 0, 0, hh, cr, CAPCOL[o.color], [(A.R() - 0.5) * cr * 0.25, (A.R() - 0.5) * cr * 0.25], { warts, seg: cr > 0.8 ? 48 : undefined, stem: cr > 0.8 ? 0.18 : undefined });
}
function capCluster(A, o) { glowcapCluster(A, 0, 0, 0, 6, 1.5, o.color === 'mixed' ? null : CAPCOL[o.color]); }
function oneFlower(A, o) {
  const R = A.R, col = { white: '#f3e2f4', lilac: '#e2ccf2', rose: '#f2c6d8', gold: '#f6e2a0' }[o.color];
  for (let k = 0; k < (o.kind === 'clump' ? 7 : 1); k++) { const a = R() * TAU, d = k ? 0.04 + R() * 0.1 : 0; flower(A, cos(a) * d, 0, sin(a) * d, 0.1 + R() * 0.2, { s: 1.3, col }); }
}
function oneFern(A, o) { fern(A, 0, 0, 0, { small: 0.6, medium: 1.0, large: 1.6 }[o.size], o.tone === 'dark' ? '#2f5040' : '#3d6b45'); }
function crystals(A, o) {
  const R = A.R, col = CRYSTAL[o.color], s = { small: 0.7, medium: 1.1, large: 1.8 }[o.size];
  for (let k = 0; k < 7; k++) {
    const h = (0.12 + R() * 0.22) * s * (k ? 1 : 1.5), r = (0.025 + R() * 0.02) * s * (k ? 1 : 1.4), g = new THREE.CylinderGeometry(r * 0.75, r, h, 6, 1); g.translate(0, h / 2, 0); const tip = new THREE.ConeGeometry(r * 0.75, r * 1.5, 6, 1).translate(0, h + r * 0.75, 0);
    const rot = k ? [(R() - 0.5) * 1.0, R() * 3, (R() - 0.5) * 1.0] : [0, R() * 3, 0], pos = k ? [(R() - 0.5) * 0.14 * s, -0.01, (R() - 0.5) * 0.14 * s] : [0, -0.01, 0];
    A.add(g.toNonIndexed(), v => [mix('#2a1840', col, v.y / h), 0.25 + 0.9 * v.y / h], 0, pos, rot); A.add(tip.toNonIndexed(), mix(col, '#ffffff', 0.3), 1.2, pos, rot);
  }
  A.add(rock(0.11 * s, 0.04 * s, 0.1 * s, 4, 2.6, 0.2, 10, 6), stoneCol(BASALT, 0.2, 2), 0, [0, 0, 0]);
}
function moonstones(A, o) {
  for (let k = 0; k < (o.count === 'one' ? 1 : 7); k++) { const a = k * 2.4, d = k ? 0.05 + (k % 3) * 0.03 : 0, w = k ? 0.03 : 0.045; A.add(ell(w, w * 0.8, w * 0.9, 10, 8), k % 3 ? MOON : '#cfc0ff', -1.2, [cos(a) * d, w * 0.7, sin(a) * d], [k, k * 2, 0]); }
}
function theSkull(A, o) { placeSkull(A, 0, 0, 0, { small: 1.0, medium: 1.42, large: 1.8 }[o.size]); }
function galaxyPot(A) { vessel(A, 0, 0, 0, 1.0, 'pot'); }
function galaxyJar(A, o) { vessel(A, 0, 0, 0, { small: 0.8, medium: 1.12, large: 1.5 }[o.size], 'jar'); }
function bottle(A, o) {
  const s = { small: 0.7, medium: 1, large: 1.4 }[o.size], col = BOTTLE[o.color];
  A.add(lathe([[0.001, 0], [0.05, 0.004], [0.062, 0.06], [0.05, 0.12], [0.02, 0.15], [0.022, 0.19]].map(([a, b]) => [a * s, b * s]), 16), v => [mix(col, '#ffffff', 0.15), 0.35 + 0.7 * sst(0.11 * s, 0.02 * s, v.y)], 0);
  A.add(new THREE.CylinderGeometry(0.018 * s, 0.021 * s, 0.035 * s, 8), '#8a6a4a', 0, [0, 0.2 * s, 0]);
}
function bookStack(A, o) {
  const R = A.R, cols = ['#3a1c40', '#1c2a4a', '#4a1c24', '#1e3a2a', '#5a3a1a']; let y = 0;
  for (let k = 0; k < (o.count === 'three' ? 3 : 5); k++) {
    const w = 0.34 - k * 0.025 + R() * 0.03, d = 0.24 - k * 0.012, h = 0.05 + R() * 0.03, ry = (R() - 0.5) * 0.5, c = cols[(k + (o.count === 'three' ? 2 : 0)) % 5];
    const g0 = A.solid.length;
    // boards top and bottom, a spine, and the block of pages between, with a gold band on the spine
    for (const yy of [h * 0.07, h * 0.93]) A.add(new THREE.BoxGeometry(w, h * 0.14, d, 3, 1, 2), c, 0, [0, yy, 0]);
    A.add(new THREE.BoxGeometry(0.022, h, d, 1, 2, 2), c, 0, [-w / 2 + 0.011, h / 2, 0]);
    A.add(new THREE.BoxGeometry(w - 0.03, h * 0.74, d - 0.014, 3, 2, 2), v => mix('#d8ccb4', '#f2e8d4', 0.5 + 0.5 * sin(v.y * 900)), 0, [0.008, h / 2, 0]);
    A.add(new THREE.BoxGeometry(0.006, h * 1.02, d * 1.01), GOLD, 0.15, [-w / 2 + 0.04, h / 2, 0]);
    const M = new THREE.Matrix4().makeRotationY(ry).setPosition(0, y, 0); for (let i = g0; i < A.solid.length; i++) A.solid[i].applyMatrix4(M); y += h;
  }
  if (o.candle === 'on') candle(A, 0.02, y, 0, 0.16, 0.045, WAX.bone, { drips: 6 });
}
function roundel(A, o) { const r = { small: 0.1, medium: 0.16, large: 0.26 }[o.size]; medallion(A, 0, 0, 0.026, r, EMBLEMS[o.emblem], 0, 0.3); }
function paintedBoard(A, o) {
  const [w, h, kind] = { gable: [0.9, 1.3, 'gable'], arch: [0.9, 1.3, 'arch'], round: [0.9, 0.9, 'disc'], oct: [0.95, 0.95, 'oct'] }[o.shape];
  const s = { small: 0.6, medium: 1, large: 1.6 }[o.size];
  board(A, 0, 0, 0.05, w * s, h * s, kind, PAINTINGS[o.painting], { peak: 0.3 * w * s, frame: 0.025 * s, frameCol: o.frame === 'silver' ? '#c8ccd8' : o.frame === 'wood' ? '#8a5a3a' : GOLD });
  // a little foot so it stands
  A.add(hewn(w * s * 0.7, 0.05, 0.16, { seed: 4, chamfer: 0.03 }), v => mix(WALNUT[0], WALNUT[1], 0.5), 0, [0, 0.025, 0.0]);
}
function shelfFungus(A, o) {
  const R = A.R, n = o.count === 'one' ? 1 : 4;
  for (let k = 0; k < n; k++) { const r = (0.12 + R() * 0.1) * (k ? 0.8 : 1), y = k * 0.11 - (n - 1) * 0.05, x = (R() - 0.5) * 0.12 * (k ? 1 : 0);
    const g = lathe([[0.001, -0.05], [r * 0.6, -0.035], [r * 0.97, -0.012], [r, 0.012], [r * 0.85, 0.04], [r * 0.4, 0.062], [0.001, 0.07]], 18, 0, PI);
    warp(g, v => { const rr = hypot(v.x, v.z); v.y += 0.012 * sin(rr * 40) * (rr / r); });
    A.add(g, v => { const rr = hypot(v.x, v.z) / r; return v.y < 0.0 ? [mix('#e8f6d8', CAPCOL[o.color], 0.45), 0.8] : [mix('#8a6a86', '#d8c2b0', sst(0.2, 1, rr) * 0.8 + 0.2 * sin(rr * 26)), rr > 0.88 ? 0.7 : 0.1]; }, 0, [x, y, 0], [0, -PI / 2, 0]);
  }
}
function runestone(A, o) {
  const h = { short: 0.45, tall: 0.8, great: 1.3 }[o.height];
  A.add(rock(0.3, h, 0.19, 30 + h * 10, 4.5, 0.24, 18, 16, 0.42), stoneCol(STONES[o.stone], 0.7, 3), 0, [0, h * 0.72, 0]);
  const g0 = A.solid.length; runeRow(A, -0.06, 0.06, 0, 0, 1, 0.2 * (h / 0.6), 41); for (let i = g0; i < A.solid.length; i++) A.solid[i].translate(0, h * 0.95, 0.19 + 0.012);
}
function clothRunner(A, o) {
  const back = o.back ?? 0.9, drop = o.drop ?? 0.6, w = { narrow: 0.6, medium: 0.9, wide: 1.25 }[o.width];
  runner(A, { w, back, drop, top: 0, edge: 0, cols: CLOTHS[o.color] });
}
function banner(A, o) {
  const R = A.R, w = 0.55, h = 1.2, cols = CLOTHS[o.color], ph = R() * 6;
  // a staff with a crossbar, and the banner hanging from it
  A.add(tube([V3(0, -0.05, 0), V3(0.01, 1.0, 0), V3(0, 2.05, 0)], 0.025, 10, 7), v => mix(WALNUT[0], WALNUT[2], 0.4 + 0.4 * n3(v.x * 40, v.y * 4, v.z * 40)), 0);
  A.add(crescent(0.12, 0.025, 0.01), MOON, -1.0, [0, 2.16, 0], [0, 0, PI / 2]);
  A.add(wire([V3(-w / 2 - 0.04, 1.95, 0.03), V3(w / 2 + 0.04, 1.95, 0.03)], 0.013, '#2a2030', 0, 2, 5));
  const g = new THREE.PlaneGeometry(w, h, 12, 26);
  A.addThin(warp(g, v => { const t = 0.5 - v.y / h; v.z += (0.05 * sin(v.x * 9 + t * 5 + ph) + 0.03 * sin(t * 13 + ph)) * sst(0.45, 0.9, t); if (t > 0.999) v.y += h * (0.03 + 0.16 * Math.max(0, n3(v.x * 9 + ph, 2, 5)) + 0.1 * abs(sin(v.x / w * PI * 3))); }),
    v => { const e = abs(v.x) / (w / 2), t = 0.5 - v.y / h; return e > 0.84 || t < 0.06 ? [GOLD, 0.2] : mix(cols[0], cols[1], 0.5 + 0.4 * sin(v.x * 30) + 0.3 * n3(v.x * 6, v.y * 6, ph) - t * 0.25); }, 0, [0, 1.95 - h / 2, 0.05]);
  A.add(crescent(w * 0.2, 0.004, 0.001), MOON, -0.9, [0, 1.95 - h * 0.3, 0.06], [0, 0, PI / 2]); A.add(star5(w * 0.075, 0.004), MOON, -0.9, [0, 1.95 - h * 0.3 + w * 0.05, 0.062], [0, 0, 0]);
}
function staffCharm(A, o) {
  const R = A.R, h = 1.6;
  A.add(tube([V3(0, -0.05, 0), V3(0.02, h * 0.5, 0.01), V3(0, h, 0)], u => 0.03 * (1 - u * 0.3), 14, 7), v => mix(WALNUT[0], WALNUT[2], 0.4 + 0.5 * n3(v.x * 40, v.y * 5, v.z * 40)), 0);
  if (o.top === 'crescent') A.add(crescent(0.2, 0.035, 0.012), MOON, -1.1, [0, h + 0.18, 0], [0, 0.3, PI / 2 + 0.15]);
  else if (o.top === 'star') A.add(star5(0.16, 0.03), MOON, -1.2, [0, h + 0.17, 0]);
  else { A.galaxy(new THREE.SphereGeometry(0.11, 24, 16).translate(0, h + 0.12, 0), [0, h + 0.12, 0], 0.11); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; A.add(wire([V3(0, h - 0.02, 0), V3(cos(a) * 0.1, h + 0.06, sin(a) * 0.1), V3(cos(a) * 0.05, h + 0.2, sin(a) * 0.05)], 0.006, GOLD, 0.3, 6, 4)); } }
  for (const sd of [-1, 1]) { const a = V3(sd * 0.03, h - 0.1, 0), b = V3(sd * 0.15, h - 0.5, 0.04), c = V3(sd * 0.1, h - 0.8, 0.02); A.soup.quad(a, V3(a.x + 0.03, a.y, a.z), V3(b.x + 0.035, b.y, b.z), b, sd > 0 ? '#7a2c78' : '#3c6a4a'); A.soup.tri(b, V3(b.x + 0.035, b.y, b.z), c, sd > 0 ? '#7a2c78' : '#3c6a4a'); }
  void R;
}

// ---------------------------------------------------------------- the catalogue
// thumb: how to frame its picture (zoom > 1 is closer)
export const CATS = [
  { id: 'tables', name: 'Tables' }, { id: 'backs', name: 'Backs & arches' }, { id: 'hearts', name: 'Centrepieces' }, { id: 'lights', name: 'Candles' },
  { id: 'plants', name: 'Plants' }, { id: 'charms', name: 'Crystals & charms' }, { id: 'cloth', name: 'Cloth & paintings' }, { id: 'ready', name: 'Whole altars' },
];
export const PIECES = [
  // tables
  { id: 'dressed', cat: 'tables', name: 'Dressed stone table', build: dressedTable, opts: { stone: keys(STONES), emblem: [...keys(EMBLEMS), 'none'] } },
  { id: 'dolmen', cat: 'tables', name: 'Dolmen slab', ...from('moon', ['table']), meta: { top: 0.98, front: 0.62, half: 1.37 } },
  { id: 'cairn', cat: 'tables', name: 'Stepped cairn', ...from('thorn', ['table']), center: { xz: true }, meta: { top: 1.02, front: 0.43, half: 0.75 } },
  { id: 'stump', cat: 'tables', name: 'Hollow stump', ...from('stump', ['table']) },
  { id: 'livestump', cat: 'tables', name: 'Living stump', ...from('graft', ['table']) },
  { id: 'mushtable', cat: 'tables', name: 'Giant mushroom table', ...from('glowcap', ['table']) },
  { id: 'mound', cat: 'tables', name: 'Root mound', ...from('root', ['table']) },
  { id: 'hexfloor', cat: 'tables', name: 'Hexagon floor', ...from('basin', ['table']) },
  { id: 'gearbase', cat: 'tables', name: 'Geared star floor', ...from('orrery', ['table']) },
  { id: 'pedestal', cat: 'tables', name: 'Turned pedestal', ...from('orrery', ['pedestal']), center: { y: 'min' } },
  { id: 'block', cat: 'tables', name: 'Dressed riser', build: smallBlock, opts: { height: ['low', 'mid', 'tall'], stone: keys(STONES) } },
  // backs and arches
  { id: 'triptych', cat: 'backs', name: 'Gabled triptych', ...from('votive', ['boards']), center: { xz: true, y: 'min' } },
  { id: 'chapel', cat: 'backs', name: 'Bell chapel arch', ...from('bell', ['arch']), center: { xz: true } },
  { id: 'briararch', cat: 'backs', name: 'Briar arch', ...from('thorn', ['arch']), center: { xz: true } },
  { id: 'rootarch', cat: 'backs', name: 'Root arch', ...from('root', ['arch']), center: { xz: true } },
  { id: 'boughs', cat: 'backs', name: 'Living bough arch', ...from('graft', ['boughs']), center: { xz: true } },
  { id: 'loom', cat: 'backs', name: "Weaver's loom", ...from('loom', ['loom']), center: { xz: true, y: 'min' } },
  { id: 'mothboard', cat: 'backs', name: 'Moth painting on an arm', ...from('basin', ['mothboard']), center: { xz: true, y: 'min' } },
  { id: 'starchart', cat: 'backs', name: 'Star chart on a stand', ...from('orrery', ['chart']), center: { xz: true, y: 'min' } },
  { id: 'archboard', cat: 'backs', name: 'Tree of life arch', ...from('graft', ['archboard']), center: { xz: true, y: 'min' } },
  { id: 'crescentstone', cat: 'backs', name: 'Standing crescent', ...from('moon', ['crescent']), center: { xz: true } },
  { id: 'runestone', cat: 'backs', name: 'Rune stone', build: runestone, opts: { height: ['short', 'tall', 'great'], stone: keys(STONES) } },
  { id: 'runering', cat: 'backs', name: 'Ring of rune stones', ...from('moon', ['ring']) },
  { id: 'giants', cat: 'backs', name: 'Glowcap grove', ...from('glowcap', ['giants']), center: { xz: true } },
  // centrepieces
  { id: 'skull', cat: 'hearts', name: 'Horned skull', build: theSkull, opts: { size: ['medium', 'small', 'large'] } },
  { id: 'skullstand', cat: 'hearts', name: 'Skull pedestal', ...from('votive', ['pedestal']), center: { xz: true, y: 'min' } },
  { id: 'jar', cat: 'hearts', name: 'Galaxy jar', build: galaxyJar, opts: { size: ['medium', 'small', 'large'] } },
  { id: 'pot', cat: 'hearts', name: 'Galaxy pot', build: galaxyPot },
  { id: 'cauldron', cat: 'hearts', name: 'Star cauldron', ...from('glowcap', ['cauldron']), center: { xz: true } },
  { id: 'basin', cat: 'hearts', name: 'Scrying basin', ...from('basin', ['basin']), center: { xz: true, y: 'min' } },
  { id: 'orrery', cat: 'hearts', name: 'Armillary orrery', ...from('orrery', ['orrery']), center: { xz: true, y: 'min' } },
  { id: 'ewer', cat: 'hearts', name: 'Shell ewer on a stand', ...from('basin', ['ewer']), center: { xz: true, y: 'min' } },
  { id: 'book', cat: 'hearts', name: 'Open spellbook', ...from('stump', ['book']), center: { xz: true, y: 'min' } },
  { id: 'books', cat: 'hearts', name: 'Stack of books', build: bookStack, opts: { count: ['five', 'three'], candle: ['on', 'off'] } },
  { id: 'grafts', cat: 'hearts', name: 'Spring and grafts', ...from('graft', ['grafts']), center: { xz: true, y: 'min' } },
  { id: 'nest', cat: 'hearts', name: 'Nest with eggs', ...from('root', ['nest']), center: { xz: true, y: 'min' } },
  { id: 'handbells', cat: 'hearts', name: 'Handbells', ...from('bell', ['handbells']), center: { xz: true, y: 'min' } },
  { id: 'basket', cat: 'hearts', name: 'Basket of yarn', ...from('loom', ['basket']), center: { xz: true, y: 'min' } },
  // candles and lights
  { id: 'candle', cat: 'lights', name: 'Candle', build: oneCandle, opts: { height: ['medium', 'stub', 'short', 'tall', 'pillar'], wax: keys(WAXES), smoke: ['off', 'on'], dish: ['none', 'iron', 'brass'] }, many: true },
  { id: 'candles', cat: 'lights', name: 'Candle group', build: candleGroup, opts: { wax: keys(WAXES), smoke: ['on', 'off'] }, many: true },
  { id: 'lamp', cat: 'lights', name: 'Oath lamp', build: oneLamp, many: true },
  { id: 'lamps', cat: 'lights', name: 'Three oath lamps', ...from('votive', ['lamps']), center: { xz: true, y: 'min' } },
  { id: 'stepcaps', cat: 'lights', name: 'Lit stepping caps', ...from('glowcap', ['stepcaps']), center: { xz: true } },
  // plants
  { id: 'cap', cat: 'plants', name: 'Glowcap', build: oneCap, opts: { size: ['medium', 'tiny', 'small', 'large', 'giant'], color: keys(CAPCOL) }, many: true },
  { id: 'capcluster', cat: 'plants', name: 'Glowcap cluster', build: capCluster, opts: { color: ['mixed', ...keys(CAPCOL)] }, many: true },
  { id: 'flower', cat: 'plants', name: 'Pale flowers', build: oneFlower, opts: { kind: ['clump', 'single'], color: ['white', 'lilac', 'rose', 'gold'] }, many: true },
  { id: 'fern', cat: 'plants', name: 'Fern', build: oneFern, opts: { size: ['medium', 'small', 'large'], tone: ['light', 'dark'] }, many: true },
  { id: 'shelf', cat: 'plants', name: 'Shelf fungus', build: shelfFungus, opts: { count: ['four', 'one'], color: keys(CAPCOL) }, mount: 'wall', many: true },
  { id: 'reeds', cat: 'plants', name: 'Reed bed', ...from('basin', ['reeds']), center: { xz: true } },
  { id: 'fairyring', cat: 'plants', name: 'Fairy ring', ...from('glowcap', ['fairyring']) },
  // crystals and charms
  { id: 'crystal', cat: 'charms', name: 'Crystal cluster', build: crystals, opts: { color: keys(CRYSTAL), size: ['medium', 'small', 'large'] }, many: true },
  { id: 'moonstone', cat: 'charms', name: 'Moonstones', build: moonstones, opts: { count: ['seven', 'one'] }, many: true },
  { id: 'moonbowl', cat: 'charms', name: 'Bowl of moonstones', ...from('moon', ['moonbowl']), center: { xz: true, y: 'min' } },
  { id: 'bottle', cat: 'charms', name: 'Potion bottle', build: bottle, opts: { color: keys(BOTTLE), size: ['medium', 'small', 'large'] }, many: true },
  { id: 'bottles', cat: 'charms', name: 'Three bottles', ...from('glowcap', ['bottles']), center: { xz: true, y: 'min' } },
  { id: 'dyecups', cat: 'charms', name: 'Dye cups', ...from('loom', ['dyecups']), center: { xz: true, y: 'min' } },
  { id: 'roundel', cat: 'charms', name: 'Enamel roundel', build: roundel, opts: { emblem: keys(EMBLEMS), size: ['medium', 'small', 'large'] }, mount: 'wall', many: true },
  { id: 'staff', cat: 'charms', name: 'Witch staff', build: staffCharm, opts: { top: ['crescent', 'star', 'galaxy'] } },
  { id: 'shards', cat: 'charms', name: 'Splintered shards', ...from('stump', ['shards']), center: { xz: true, y: 'min' } },
  // cloth and paintings
  { id: 'runner', cat: 'cloth', name: 'Table runner', build: clothRunner, opts: { color: keys(CLOTHS), width: ['medium', 'narrow', 'wide'] }, mount: 'cloth' },
  { id: 'board', cat: 'cloth', name: 'Painted board', build: paintedBoard, opts: { painting: keys(PAINTINGS), shape: ['gable', 'arch', 'round', 'oct'], size: ['medium', 'small', 'large'], frame: ['gold', 'silver', 'wood'] } },
  { id: 'banner', cat: 'cloth', name: 'Banner', build: banner, opts: { color: keys(CLOTHS) } },
  { id: 'banners', cat: 'cloth', name: 'Tattered banners', ...from('thorn', ['banners']), center: { xz: true } },
  // whole altars, as one piece each
  ...[['moon', 'Moon Circle'], ['root', 'Rootcradle'], ['stump', 'Hollow Stump'], ['glowcap', 'Glowcap'], ['thorn', 'Thornroot'], ['votive', 'Borrowed Flame'], ['bell', 'Briar Bell'], ['basin', 'Glasswater'], ['loom', "Weaver's"], ['orrery', 'Star Orrery'], ['graft', 'Alderroot']]
    .map(([k, n]) => ({ id: 'whole_' + k, cat: 'ready', name: n + ' altar', altar: k, secs: null, big: true })),
  // the level-up pieces (levelpieces.js); they show in the free workshop too
  ...LEVEL_PIECES,
  // the places' looks for the same kinds (Mirrormere's lily-pad jar, Bogmire's rush-light, ...)
  ...LOOK_PIECES,
];
export const BY_ID = Object.fromEntries(PIECES.map(p => [p.id, p]));
// the options a piece starts with: the first value of each list
export function defaultOpts(def) { const o = {}; for (const [k, v] of Object.entries(def.opts || {})) o[k] = v[0]; return o; }
// the function that builds it, given its options
export function builderFor(def) {
  if (def.build) return def.build;
  const fn = KINDS[def.altar]; return A => fn(A);
}
