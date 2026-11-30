// The gear that shows on the witches besides their blades: bangles at the wrist and charms at the belt.
// Built the way the blades are (../blades/bladekit.js, on the witches' kit ../wkit.js): every part is a parametric
// surface, so one piece of code makes the light game model (LOD.k = 1) and the very detailed source model the bake
// reads from (LOD.k > 1, LOD.hi = true, with grain, wraps, pits and carving sculpted in). All share one UV atlas.
//
// Bangles: ONE wrist model (a D-section band with a bezel and a domed setting on its outer face). Each look is the same
//   geometry with its own paint and its own sculpted detail: ember, bone, pearl-shell, eel-skin cord, root, antler,
//   wheat-plait, barnacle, rime, turquoise, astrolabe, ten-root (docs/assets.md 3, docs/lore/4-things-to-find.md).
//   Frame: the arm runs along Y through the ring's centre; the setting faces +Z (the back of the wrist).
// Charms: twelve small pieces, each hung on a short red thread from a brass belt ring: moon locket, rabbit's tooth,
//   drowned moon coin, lamp-hook, belfry clapper, owl-eye, hagstone, lens shard, hoarfrost bell, clay whistle,
//   hourglass, heart ember. Frame: the belt ring at the origin, the charm hanging down -Y, its face toward +Z.
// Colours: Chris's lore art (docs/reference/art/), measured in ./palette.md, and the blades' palette.
import * as THREE from 'three';
import { LOD, TAU, V3, clamp, lerp, sst, pw, noise, fbm, surf, Atlas, WRig, star, moon, PAL, SW, CH, lathe, bar, curveBar, cells, hammer, grain, helix, crossWrap, pits, sum, band, hbase, paintBrass, paintBone, paintLeather, threadBand } from '../blades/bladekit.js';
import { tube, ell } from '../wkit.js';
const PI = Math.PI;

// ---- colours measured from the lore art (palette.md) and those the blades already use
export const GPAL = {
  ...PAL,
  flame: '#fdfcf7', flameD: '#c89e8f', ember: '#ff7a2a', emberD: '#8a2a12',            // the candle flame
  wax: '#50364a', waxL: '#9f6d90', waxD: '#24161c',                                    // purple candle wax
  stone: '#3a3030', stoneL: '#634d44', stoneD: '#0c0b0e',                              // the star stone
  water: '#88a4a0', waterL: '#e2f2ee', waterD: '#405455',                              // the scrying bowl
  glass: '#5f5765', glassL: '#b2a0a1', glassD: '#15151e',                              // the black glass jar
  lilac: '#745476', lilacL: '#ca9ebe',                                                 // wisteria
  moonC: '#4c5369', moonL: '#7b7d8e',                                                  // the moon
  bead: '#382625', beadL: '#895d4c', beadD: '#150d0f',                                 // Io's bracelet beads
  bronze: '#91583e', bronzeL: '#d59c72', bronzeD: '#613529',                           // the bell Kore rings
  root: '#211a1f', rootL: '#513c45',                                                   // the roots under the stone
  pearl: '#e4dde6', pearlP: '#efd2de', pearlB: '#b8c6de', pearlG: '#cfe2d4',           // the Tide Crescent's shell
  turq: '#3ab0a8', turqD: '#1d6a66', antler: '#a8927a', antlerD: '#4e3c2c', antlerL: '#f4ecdc', amber: '#e08a26',
  straw: '#c8a45a', strawL: '#ecd89a', strawD: '#7a5a2a', eel: '#2a3026', eelL: '#5a6a4a', rime: '#c8d8e8', rimeL: '#f4fbff',
  copper: '#6a3a2a', copperL: '#b8704a', iron: '#2e2a2c', ironL: '#6a6268', clay: '#a8644a', clayL: '#d89878', clayD: '#5a2e22',
};

// ------------------------------------------------------------------ shapes
// a torus around Y (in the x-z plane): R ring radius, r(v) section radius; u around the ring, v round the section
// (v = 0 on top, 0.25 outside, 0.5 underneath, 0.75 inside). o.warp(p, a, b) bends it.
export function ringY(R, r, nu, nv, o = {}) {
  const rf = typeof r === 'function' ? r : () => r;
  return surf((u, v, p) => { const a = u * TAU, b = v * TAU, q = rf(u, v), rr = R + q * Math.sin(b); p.set(Math.sin(a) * rr, q * Math.cos(b), Math.cos(a) * rr); if (o.warp) o.warp(p, a, b, u, v); }, nu, nv, { wrap: true, ...o });
}
// a torus around Z (in the x-y plane, like a ring you hang things on), centred at c
export function ringZ(c, R, r, nu, nv, o = {}) {
  return surf((u, v, p) => { const a = u * TAU, b = v * TAU, rr = R + r * Math.sin(b); p.set(c[0] + Math.sin(a) * rr, c[1] + Math.cos(a) * rr, c[2] + r * Math.cos(b)); }, nu, nv, { wrap: true, flip: true, ...o });
}
// square -> disc (so a face can be painted like a flat picture)
const sq2disc = (u, v) => { const s = 2 * u - 1, t = 2 * v - 1; return [s * Math.sqrt(1 - t * t / 2), t * Math.sqrt(1 - s * s / 2)]; };
// A coin-like piece facing +Z, centred at c: front face, back face and rim. R radius, h half thickness, dome bulge.
// sp: { front, back, rim } chart specs; micro: { front, back, rim }; shape(x, y) -> radius scale (for non-round)
export function coin(rig, root, c, R, h, dome, sp, micro = {}, o = {}) {
  const sh = o.shape || (() => 1), rimW = o.rimW ?? 0.18;
  for (const side of [1, -1]) {
    rig.add(root, surf((u, v, p) => {
      const [x, y] = sq2disc(side > 0 ? u : 1 - u, v), d = Math.min(1, Math.hypot(x, y)), k = sh(x, y);
      const lip = sst(1 - rimW, 1, d); // the face rolls over into the rim
      p.set(c[0] + x * R * k, c[1] + y * R * k, c[2] + side * (h * (1 - lip * 0.6) + dome * (1 - d * d) * (1 - lip)));
    }, o.nf || 14, o.nf || 14, { flip: true, micro: side > 0 ? micro.front : micro.back }), side > 0 ? sp.front : (sp.back || sp.front));
  }
  rig.add(root, surf((u, v, p) => { // the rim: u round the edge, v from back to front
    const a = u * TAU, x = Math.sin(a), y = Math.cos(a), k = sh(x, y), b = (v - 0.5) * PI, rr = R * k * (1 - 0.06 * (1 - Math.cos(b)));
    p.set(c[0] + x * rr, c[1] + y * rr, c[2] + Math.sin(b) * h * 0.4);
  }, o.nr || 40, 4, { wrap: true, micro: micro.rim }), sp.rim || sp.front);
}
// a short thread from the belt ring (at the origin) down to y1, bound by a knot; returns nothing
function hanger(rig, A, root, y1, o = {}) {
  // brass belt ring (round the belt edge, in the y-z plane) and a small bead
  const cR = A.chart(96, 24, (P, w, h) => { paintBrass(P, w, h); P.mottle(PAL.gold, 10, 10, 0.4); });
  rig.add(root, surf((u, v, p) => { const a = u * TAU, b = v * TAU, rr = 0.0052 + 0.0011 * Math.sin(b); p.set(0.0011 * Math.cos(b), 0.0005 + Math.cos(a) * rr, Math.sin(a) * rr - 0.0025); }, 22, 7, { wrap: true, micro: pits(18, 6, 0.00005) }), CH(cR, 0.35, 0.3));
  const cT = A.chart(24, 96, (P, w, h) => { hbase(P, w, h); P.base(o.cord || PAL.thread).mottle(PAL.threadL, 8, 10, 0.2); P.ink(PAL.threadD, 0.4, k => { k.globalAlpha = 0.5; k.lineWidth = 1; for (let y = 0; y < h; y += 4) { k.beginPath(); k.moveTo(0, y); k.lineTo(w, y + 4); k.stroke(); } }); });
  rig.add(root, tube([V3(0, -0.005, 0), V3(0.0006, (y1 - 0.005) * 0.5, 0.0005), V3(0, y1, 0)], 0.00085, 6, 10, { micro: helix(26, 0.00012) }), CH(cT, 0.85, 0));
  rig.add(root, ell(0.0021, 0.0026, 0.0021, 10, 8, { micro: pits(8, 8, 0.00004) }).translate(0, y1 * 0.45, 0), CH(A.chart(24, 24, (P, w, h) => { hbase(P, w, h); P.base(o.bead || GPAL.bead).mottle(GPAL.beadL, 6, 8, 0.4); }), 0.3, 0.2));
}
// an emissive look (0..1) for glowing parts
const glow = (c, e, r = 0.5) => CH(c, r, 0, undefined, e);

// ------------------------------------------------------------------ the bangle (one wrist model, many looks)
// Sizes in metres. The band's inner radius fits Io's forearm (fit.js scales it for each witch).
export const BANGLE = { Ri: 0.0335, t: 0.0042, hh: 0.0062, sx: 1.0, sz: 0.86 };
function bangle(look) {
  return (rig, A, root) => {
    const { Ri, t, hh, sx, sz } = BANGLE, rc = Ri + t * 0.5;
    const f = x => Math.sign(x) * Math.pow(Math.abs(x), 0.55);
    // the band: a D section (flat inside, rounded outside), a slightly oval ring (wrists are flatter front to back)
    const cBand = A.chart(512, 48, (P, w, h) => look.band(P, w, h));
    rig.add(root, lathe(v => { const a = v * TAU, c = Math.cos(a), s = Math.sin(a); return [rc + t * 0.5 * f(c) * (c > 0 ? 1.25 : 0.55), hh * f(s) * (1 - 0.15 * Math.max(0, c))]; }, 96, 14, { sx, sz, micro: look.bandMicro }), CH(cBand, look.r ?? 0.5, look.mt ?? 0, undefined, look.e || 0));
    // the setting on the outer face (+Z): a bezel ring and a domed stone/boss
    const zO = (Ri + t * 1.05) * sz, bR = 0.0072;
    const cBez = A.chart(160, 24, (P, w, h) => (look.bezel || look.band)(P, w, h));
    rig.add(root, surf((u, v, p) => { const a = u * TAU, b = v * TAU, rr = bR + 0.0012 * Math.sin(b); p.set(Math.sin(a) * rr * 1.0, Math.cos(a) * rr * 0.92, zO + 0.0012 + 0.0011 * Math.cos(b)); }, 40, 8, { wrap: true, flip: true, micro: look.bezelMicro || pits(30, 6, 0.00004) }), CH(cBez, look.bezR ?? look.r ?? 0.4, look.bezMt ?? look.mt ?? 0.6));
    const cBoss = A.chart(128, 128, (P, w, h) => look.boss(P, w, h));
    rig.add(root, surf((u, v, p) => { const [x, y] = sq2disc(u, v), d = Math.min(1, Math.hypot(x, y)); p.set(x * bR * 0.94, y * bR * 0.86, zO + 0.0008 + (look.dome ?? 0.0034) * Math.pow(Math.max(0, 1 - d * d), 0.7)); }, 16, 16, { flip: true, micro: look.bossMicro }), CH(cBoss, look.bossR ?? 0.35, look.bossMt ?? 0, undefined, look.bossE || 0));
    const mk = (x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); root.add(o); return o; };
    return { face: mk(0, 0, zO + 0.004), centre: mk(0, 0, 0) };
  };
}
// paint helpers for the band chart (u: round the ring, v: round the D section; the outer face is the middle half of v)
const bandBase = (P, w, h, base, light, dark) => { hbase(P, w, h); P.base(base).mottle(light, 50, 30, 0.22).mottle(dark, 50, 30, 0.2); };
// v near 0 (and 1) is the middle of the outer face in the lathe's loop: fn draws centred on h / 2, shown at both ends
function onOuter(P, h, fn) { for (const y0 of [-h * 0.5, h * 0.5]) { P.c.save(); P.c.translate(0, y0); fn(y0); P.c.restore(); } }

const LOOKS = {
  ember: { label: 'Ember Bangle', r: 0.45, mt: 0.7,
    band: (P, w, h) => { bandBase(P, w, h, GPAL.copper, GPAL.copperL, '#2a140e');
      P.ink(GPAL.ember, 0.35, k => { k.globalAlpha = 0.9; k.lineWidth = 1.2; for (let i = 0; i < 26; i++) { let x = P.R() * w, y = h * (P.R() < 0.5 ? 0.05 + P.R() * 0.15 : 0.8 + P.R() * 0.15); k.beginPath(); k.moveTo(x, y); for (let j = 0; j < 4; j++) { x += 4 + P.R() * 8; y += (P.R() - 0.5) * 6; k.lineTo(x, y); } k.stroke(); } }); },
    bandMicro: sum(hammer(40, 3, 0.00018), pits(60, 6, 0.00008)),
    bezel: (P, w, h) => { bandBase(P, w, h, GPAL.copper, GPAL.copperL, '#2a140e'); },
    boss: (P, w, h) => { hbase(P, w, h); P.base('#2a0e08').mottle('#5a1a0a', 20, 30, 0.5); P.ink(GPAL.ember, 0.3, k => { k.lineWidth = 2.4; for (let i = 0; i < 9; i++) { let x = w / 2, y = h / 2; k.beginPath(); k.moveTo(x, y); const a = i / 9 * TAU + P.R(); for (let j = 0; j < 5; j++) { x += Math.cos(a + (P.R() - 0.5)) * 12; y += Math.sin(a + (P.R() - 0.5)) * 12; k.lineTo(x, y); } k.stroke(); } }); P.ink('#ffd070', null, k => { const g = k.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.3); g.addColorStop(0, 'rgba(255,220,140,0.9)'); g.addColorStop(1, 'rgba(255,120,40,0)'); k.fillStyle = g; k.fillRect(0, 0, w, h); }); },
    bossMicro: (u, v) => fbm(u * 6, v * 6, 4) * 0.0003 - Math.max(0, 0.5 - cells(u * 5, v * 5)) * 0.0004, bossE: 0.55, bossR: 0.8 },
  bone: { label: 'Bone Bangle', r: 0.6, mt: 0,
    band: (P, w, h) => { paintBone(P, w, h); onOuter(P, h, () => P.ink(PAL.boneC, 0.25, k => { k.lineWidth = 1.4; for (let i = 0; i < 24; i++) { const x = (i + 0.5) * w / 24; k.beginPath(); k.moveTo(x - 4, h * 0.3); k.quadraticCurveTo(x, h * 0.5, x - 4, h * 0.7); k.stroke(); } })); },
    bandMicro: sum(grain(40, 4, 0.00012), (u, v) => -Math.pow(Math.max(0, Math.sin(u * 24 * PI)), 30) * 0.0003 * sst(0.2, 0.3, Math.abs(v - 0.5) < 0.25 ? 0 : 1)),
    bezel: (P, w, h) => paintBone(P, w, h), bezR: 0.6, bezMt: 0,
    boss: (P, w, h) => { paintBone(P, w, h); P.ink(PAL.boneC, 0.25, k => { k.lineWidth = 3; k.beginPath(); k.arc(w / 2, h / 2, w * 0.26, 0, TAU); k.stroke(); k.beginPath(); k.moveTo(w * 0.28, h * 0.28); k.lineTo(w * 0.72, h * 0.72); k.moveTo(w * 0.72, h * 0.28); k.lineTo(w * 0.28, h * 0.72); k.stroke(); }); },
    bossMicro: (u, v) => { const d = Math.hypot(u - 0.5, v - 0.5); return -Math.max(0, 0.02 - Math.abs(d - 0.26)) * 0.03 + grain(8, 8, 0.0001)(u, v); }, bossR: 0.55, dome: 0.0026 },
  pearl: { label: 'Pearl-Shell Bangle', r: 0.2, mt: 0.1,
    band: (P, w, h) => { hbase(P, w, h); P.base(GPAL.pearl).mottle(GPAL.pearlP, 40, 30, 0.35).mottle(GPAL.pearlB, 40, 30, 0.3).mottle(GPAL.pearlG, 30, 30, 0.25);
      P.ink('#ffffff', 0.6, k => { k.globalAlpha = 0.35; k.lineWidth = 1; for (let i = 0; i < 64; i++) { const x = (i + 0.5) * w / 64; k.beginPath(); k.moveTo(x, 0); k.lineTo(x + 3, h); k.stroke(); } }); },
    bandMicro: (u, v) => Math.pow(Math.abs(Math.sin(u * 64 * PI)), 4) * 0.00012 + fbm(u * 40, v * 4, 2) * 0.00004,
    bezel: (P, w, h) => { hbase(P, w, h); P.base('#dfe2ea').mottle('#ffffff', 10, 10, 0.4).mottle('#8a8fa0', 10, 10, 0.3); }, bezR: 0.25, bezMt: 0.85,
    boss: (P, w, h) => { hbase(P, w, h); const g = P.c.createRadialGradient(w * 0.38, h * 0.36, 2, w / 2, h / 2, w * 0.6); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#f2ece8'); g.addColorStop(0.75, '#e4d2dc'); g.addColorStop(1, '#a8a0b8'); P.c.fillStyle = g; P.c.fillRect(0, 0, w, h); P.mottle(GPAL.pearlB, 8, 20, 0.15); },
    bossMicro: (u, v) => fbm(u * 3, v * 3, 2) * 0.00003, bossR: 0.12, bossMt: 0.15, dome: 0.0052 },
  eel: { label: 'Eel-Skin Cord', r: 0.35, mt: 0,
    band: (P, w, h) => { hbase(P, w, h); P.base(GPAL.eel).mottle(GPAL.eelL, 40, 20, 0.3).mottle('#0e120c', 40, 20, 0.35); P.ink('#0e120c', 0.35, k => { k.globalAlpha = 0.7; k.lineWidth = 1.5; for (let i = -20; i < 80; i++) { const x = i * w / 60; k.beginPath(); k.moveTo(x, 0); k.lineTo(x + h, h); k.stroke(); k.beginPath(); k.moveTo(x + h, 0); k.lineTo(x, h); k.stroke(); } }); },
    bandMicro: sum(crossWrap(60, 0.00035), pits(120, 10, 0.00004)),
    bezel: (P, w, h) => { hbase(P, w, h); P.base(PAL.thread).mottle(PAL.threadL, 8, 10, 0.3); }, bezR: 0.8, bezMt: 0, bezelMicro: helix(40, 0.0002),
    boss: (P, w, h) => { paintBone(P, w, h); P.ink(PAL.boneC, 0.2, k => { k.lineWidth = 2; k.beginPath(); k.moveTo(w * 0.2, h / 2); k.lineTo(w * 0.8, h / 2); k.stroke(); }); },
    bossMicro: grain(4, 10, 0.0001), bossR: 0.5, dome: 0.003 },
  root: { label: 'Root Bangle', r: 0.85, mt: 0,
    band: (P, w, h) => { hbase(P, w, h); P.base(GPAL.root).mottle(GPAL.rootL, 50, 20, 0.35).mottle('#3a2a22', 40, 30, 0.3); P.ink('#6a5040', 0.6, k => { k.globalAlpha = 0.4; k.lineWidth = 1; for (let i = 0; i < 40; i++) { const y = P.R() * h; k.beginPath(); k.moveTo(0, y); k.bezierCurveTo(w * 0.3, y + 6, w * 0.6, y - 6, w, y); k.stroke(); } }); P.ink('#5a7a3a', null, k => { k.globalAlpha = 0.5; for (let i = 0; i < 30; i++) { k.beginPath(); k.arc(P.R() * w, P.R() * h, 2 + P.R() * 3, 0, TAU); k.fill(); } }); },
    bandMicro: sum(helix(5, 0.0011), grain(30, 6, 0.0002)),
    boss: (P, w, h) => { hbase(P, w, h); P.base('#3a5a2a').mottle('#7a9a4a', 20, 20, 0.5).mottle('#1a2a12', 20, 20, 0.4); },
    bossMicro: (u, v) => fbm(u * 8, v * 8, 4) * 0.0004, bossR: 0.9, dome: 0.004 },
  antler: { label: 'Antler Bangle', r: 0.6, mt: 0,
    band: (P, w, h) => { hbase(P, w, h); P.base(GPAL.antler).mottle(GPAL.antlerL, 40, 20, 0.35).mottle(GPAL.antlerD, 50, 20, 0.35); P.ink(GPAL.antlerD, 0.3, k => { k.globalAlpha = 0.6; k.lineWidth = 1.2; for (let i = 0; i < 60; i++) { const y = P.R() * h, x = P.R() * w; k.beginPath(); k.moveTo(x, y); k.lineTo(x + 20 + P.R() * 30, y + (P.R() - 0.5) * 3); k.stroke(); } }); },
    bandMicro: sum((u, v) => (noise(u * 30, v * 60) - 0.5) * 0.0004, pits(80, 8, 0.00012)),
    boss: (P, w, h) => { hbase(P, w, h); P.base(GPAL.antlerL).mottle(GPAL.antler, 20, 30, 0.5).mottle(GPAL.antlerD, 30, 10, 0.4); },
    bossMicro: (u, v) => Math.max(0, noise(u * 12, v * 12) - 0.45) * 0.0012, bossR: 0.55, dome: 0.0036 },
  wheat: { label: 'Wheat-Plait Bangle', r: 0.7, mt: 0,
    band: (P, w, h) => { hbase(P, w, h); P.base(GPAL.straw).mottle(GPAL.strawL, 40, 20, 0.4).mottle(GPAL.strawD, 40, 20, 0.3); P.ink(GPAL.strawD, 0.3, k => { k.globalAlpha = 0.8; k.lineWidth = 1.2; for (let i = -10; i < 90; i++) { const x = i * w / 80; k.beginPath(); k.moveTo(x, 0); k.lineTo(x + h * 0.5, h * 0.5); k.lineTo(x, h); k.stroke(); } }); },
    bandMicro: sum((u, v) => { const x = u * 80 + Math.abs(v - 0.5) * 6; return Math.pow(Math.abs(Math.sin(x * PI)), 0.6) * 0.0005 - 0.00025; }, grain(80, 4, 0.00006)),
    boss: (P, w, h) => { hbase(P, w, h); P.base(GPAL.strawD); P.ink(GPAL.strawL, 0.8, k => { for (let i = 0; i < 7; i++) { k.save(); k.translate(w / 2, h * (0.18 + i * 0.11)); k.beginPath(); k.ellipse(-8, 0, 9, 5, -0.5, 0, TAU); k.fill(); k.beginPath(); k.ellipse(8, 0, 9, 5, 0.5, 0, TAU); k.fill(); k.restore(); } }); },
    bossMicro: (u, v) => { const y = v * 9; return Math.pow(Math.abs(Math.sin(y * PI)), 0.8) * 0.0004; }, bossR: 0.7, dome: 0.003 },
  barnacle: { label: 'Barnacle Bangle', r: 0.6, mt: 0.45,
    band: (P, w, h) => { bandBase(P, w, h, '#4a5458', '#8a969a', '#1a2224'); P.ink('#d8d0c0', 0.8, k => { for (let i = 0; i < 70; i++) { const x = P.R() * w, y = h * (0.75 + P.R() * 0.25) % h, r = 1.5 + P.R() * 3; k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill(); } }); },
    bandMicro: (u, v) => { const d = cells(u * 70, v * 7) / 0.3, out = Math.abs(v - 0.5) > 0.25 ? 1 : 0; // little volcano shells, open at the top
      return (d < 1 ? Math.sqrt(1 - d * d) * 0.0008 - (d < 0.35 ? 0.0007 * (1 - d / 0.35) : 0) : 0) * out + pits(40, 6, 0.0001)(u, v); },
    boss: (P, w, h) => { hbase(P, w, h); P.base('#c8bca8'); P.ink('#7a6a58', 0.2, k => { k.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.beginPath(); k.moveTo(w / 2, h / 2); k.lineTo(w / 2 + Math.cos(a) * w * 0.45, h / 2 + Math.sin(a) * h * 0.45); k.stroke(); } }); P.ink('#3a3028', 0.0, k => { k.beginPath(); k.ellipse(w / 2, h / 2, 8, 5, 0.4, 0, TAU); k.fill(); }); },
    bossMicro: (u, v) => { const d = Math.hypot(u - 0.5, v - 0.5), a = Math.atan2(v - 0.5, u - 0.5); return Math.pow(Math.abs(Math.sin(a * 3)), 6) * 0.0003 - (d < 0.08 ? 0.0012 : 0); }, bossR: 0.7, bossMt: 0, dome: 0.0045 },
  rime: { label: 'Rime Bangle', r: 0.2, mt: 0.75,
    band: (P, w, h) => { bandBase(P, w, h, '#a8b4c4', GPAL.rimeL, '#5a6a80'); P.ink('#ffffff', 0.7, k => { k.globalAlpha = 0.6; k.lineWidth = 0.8; for (let i = 0; i < 40; i++) { const x = P.R() * w, y = P.R() * h; for (let j = 0; j < 3; j++) { const a = j * PI / 3; k.beginPath(); k.moveTo(x - Math.cos(a) * 4, y - Math.sin(a) * 4); k.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); k.stroke(); } } }); },
    bandMicro: sum(pits(120, 10, 0.00008), (u, v) => Math.max(0, noise(u * 200, v * 20) - 0.7) * 0.0006),
    boss: (P, w, h) => { hbase(P, w, h); P.base('#cfe6f6'); P.ink('#ffffff', 0.8, k => { k.lineWidth = 2; for (let j = 0; j < 3; j++) { const a = j * PI / 3; k.beginPath(); k.moveTo(w / 2 - Math.cos(a) * w * 0.42, h / 2 - Math.sin(a) * h * 0.42); k.lineTo(w / 2 + Math.cos(a) * w * 0.42, h / 2 + Math.sin(a) * h * 0.42); k.stroke(); } }); P.mottle('#7aa0c8', 10, 20, 0.3); },
    bossMicro: (u, v) => { const a = Math.atan2(v - 0.5, u - 0.5); return Math.abs(Math.cos(a * 3)) * 0.0006; }, bossR: 0.05, bossMt: 0.1, bossE: 0.12, dome: 0.004 },
  turquoise: { label: 'Turquoise Bangle', r: 0.3, mt: 0.85,
    band: (P, w, h) => { bandBase(P, w, h, PAL.steel, PAL.steelL, PAL.steelD); onOuter(P, h, () => P.ink(GPAL.turq, 0.55, k => { for (let i = 0; i < 16; i++) { const x = (i + 0.5) * w / 16; k.beginPath(); k.ellipse(x, h * 0.5, 7, h * 0.16, 0, 0, TAU); k.fill(); } })); },
    bandMicro: sum(hammer(30, 2, 0.00012), (u, v) => { const x = (u * 16) % 1 - 0.5, y = (Math.abs(v - 0.5) < 0.25 ? 0 : 1); return y * (Math.abs(x) < 0.2 ? 0.0002 : 0); }),
    boss: (P, w, h) => { hbase(P, w, h); P.base(GPAL.turq).mottle('#6ad0c8', 20, 30, 0.4).mottle(GPAL.turqD, 20, 30, 0.4); P.ink('#2a2018', 0.35, k => { k.lineWidth = 1.4; k.globalAlpha = 0.8; for (let i = 0; i < 14; i++) { let x = P.R() * w, y = P.R() * h; k.beginPath(); k.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (P.R() - 0.5) * 22; y += (P.R() - 0.5) * 22; k.lineTo(x, y); } k.stroke(); } }); },
    bossMicro: (u, v) => fbm(u * 5, v * 5, 3) * 0.00015, bossR: 0.4, bossMt: 0, dome: 0.004 },
  astrolabe: { label: 'Astrolabe Bangle', r: 0.35, mt: 0.85,
    band: (P, w, h) => { paintBrass(P, w, h); onOuter(P, h, () => P.ink(PAL.brassD, 0.3, k => { k.lineWidth = 0.9; for (let i = 0; i < 120; i++) { const x = i * w / 120; k.beginPath(); k.moveTo(x, h * 0.36); k.lineTo(x, h * (i % 10 ? 0.44 : 0.52)); k.stroke(); } k.beginPath(); k.moveTo(0, h * 0.6); k.lineTo(w, h * 0.6); k.stroke(); k.fillStyle = PAL.gold; for (let i = 0; i < 12; i++) star(k, (i + 0.5) * w / 12, h * 0.68, 3, 4, 0.4); })); },
    bandMicro: sum(pits(80, 8, 0.00006), (u, v) => (Math.abs(v - 0.5) > 0.25 && (u * 120) % 1 < 0.15 ? -0.00012 : 0)),
    boss: (P, w, h) => { paintBrass(P, w, h); P.ink(PAL.brassD, 0.25, k => { k.lineWidth = 1.5; for (const r of [0.44, 0.3, 0.16]) { k.beginPath(); k.arc(w / 2, h / 2, w * r, 0, TAU); k.stroke(); } for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; k.beginPath(); k.moveTo(w / 2 + Math.cos(a) * w * 0.4, h / 2 + Math.sin(a) * h * 0.4); k.lineTo(w / 2 + Math.cos(a) * w * 0.46, h / 2 + Math.sin(a) * h * 0.46); k.stroke(); } }); P.ink(PAL.gold, 0.8, k => star(k, w / 2, h / 2, w * 0.28, 10, 0.5)); },
    bossMicro: (u, v) => { const d = Math.hypot(u - 0.5, v - 0.5); return [0.44, 0.3, 0.16].some(r => Math.abs(d - r) < 0.008) ? -0.0001 : 0; }, bossR: 0.3, bossMt: 0.85, dome: 0.0012 },
  tenroot: { label: 'Ten-Root Bangle', r: 0.7, mt: 0,
    band: (P, w, h) => { hbase(P, w, h); P.base('#1c1214').mottle('#3a2420', 40, 30, 0.35); P.ink('#4a3028', 0.6, k => { k.globalAlpha = 0.4; for (let i = 0; i < 30; i++) { const y = P.R() * h; k.beginPath(); k.moveTo(0, y); k.lineTo(w, y + (P.R() - 0.5) * 4); k.stroke(); } }); onOuter(P, h, () => P.ink(PAL.gold, 0.8, k => { for (let i = 0; i < 10; i++) star(k, (i + 0.5) * w / 10, h * 0.5, 7, 5, 0.45); })); },
    bandMicro: sum(grain(30, 5, 0.00018), (u, v) => (Math.abs(v - 0.5) > 0.25 && Math.abs(((u * 10) % 1) - 0.5) < 0.06 ? 0.0002 : 0)),
    boss: (P, w, h) => { hbase(P, w, h); P.base('#1c1214'); P.ink(PAL.gold, 0.85, k => star(k, w / 2, h / 2, w * 0.45, 10, 0.5)); P.ink('#fff0c0', null, k => { k.globalAlpha = 0.4; star(k, w / 2, h / 2, w * 0.18, 10, 0.5); }); },
    bossMicro: (u, v) => { const a = Math.atan2(v - 0.5, u - 0.5), d = Math.hypot(u - 0.5, v - 0.5), rS = 0.45 * (0.5 + 0.5 * Math.pow(Math.abs(Math.cos(a * 5)), 3)); return d < rS ? 0.0002 : 0; }, bossR: 0.4, bossMt: 0.8, bossE: 0.08, dome: 0.0016 },
};

// ------------------------------------------------------------------ the charms
// Each builder: (rig, A, root) -> marks. The thread hangs from the belt ring (origin) to 'top' (y), the charm below.
const CHARMS = {
  // a round silver locket with a crescent moon in relief, hinged at the top
  moonLocket: { label: 'Moon Locket', build: (rig, A, root) => {
    const top = -0.022, R = 0.0105, c = [0, top - 0.0035 - R, 0];
    hanger(rig, A, root, top);
    rig.add(root, ringZ([0, top - 0.0015, 0], 0.0024, 0.0008, 18, 6, { micro: pits(10, 4, 0.00003) }), SW(PAL.steelL, 0.3, 0.85));
    const cF = A.chart(128, 128, (P, w, h) => { hbase(P, w, h); P.base(PAL.steel).mottle(PAL.steelL, 20, 30, 0.3).mottle(PAL.steelD, 20, 30, 0.25); P.ink('#e8eef8', 0.85, k => moon(k, w / 2, h / 2, w * 0.3, -0.6)); P.ink(PAL.gold, 0.7, k => { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; star(k, w / 2 + Math.cos(a) * w * 0.4, h / 2 + Math.sin(a) * h * 0.4, 3, 4, 0.4); } }); });
    const cB = A.chart(128, 128, (P, w, h) => { hbase(P, w, h); P.base(PAL.steel).mottle(PAL.steelD, 30, 30, 0.3); P.ink(PAL.steelD, 0.35, k => { k.lineWidth = 1.2; for (let i = 0; i < 9; i++) { k.beginPath(); k.arc(w / 2, h / 2, 6 + i * 6, 0, TAU); k.stroke(); } }); });
    const cR = A.chart(256, 24, (P, w, h) => { hbase(P, w, h); P.base(PAL.steelL).mottle(PAL.steelD, 20, 10, 0.3); P.ink(PAL.steelD, 0.3, k => { k.lineWidth = 1; k.beginPath(); k.moveTo(0, h / 2); k.lineTo(w, h / 2); k.stroke(); }); });
    coin(rig, root, c, R, 0.0022, 0.0016, { front: CH(cF, 0.28, 0.85), back: CH(cB, 0.35, 0.85), rim: CH(cR, 0.3, 0.85) },
      { front: (u, v) => { const x = u - 0.5, y = v - 0.5, d = Math.hypot(x, y), d2 = Math.hypot(x - 0.126 * Math.cos(-0.6) , y - 0.126 * Math.sin(-0.6)); return (d < 0.3 && d2 > 0.24 ? 0.0004 : 0) + pits(20, 20, 0.00004)(u, v); }, back: pits(30, 30, 0.00006), rim: (u, v) => Math.abs(v - 0.5) < 0.06 ? -0.00012 : 0 });
    return { charm: mk(root, c) };
  } },
  // two long rabbit incisors, bound together at the root with red thread
  rabbitTooth: { label: "Rabbit's Tooth", build: (rig, A, root) => {
    const top = -0.02; hanger(rig, A, root, top);
    const cT = A.chart(64, 200, (P, w, h) => { hbase(P, w, h); P.base('#efe2c8').mottle('#d8b88a', 20, 30, 0.4).mottle('#fff8ea', 20, 20, 0.4); const g = P.c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(160,110,60,0.5)'); g.addColorStop(0.3, 'rgba(160,110,60,0)'); P.c.fillStyle = g; P.c.fillRect(0, 0, w, h); P.ink('#c89a4a', null, k => { k.globalAlpha = 0.6; k.fillRect(w * 0.4, h * 0.3, w * 0.2, h * 0.7); }); });
    for (const s of [-1, 1]) {
      const curve = new THREE.QuadraticBezierCurve3(V3(s * 0.0022, top - 0.002, 0), V3(s * 0.0026, top - 0.016, 0.004), V3(s * 0.0016, top - 0.03, 0.0015));
      rig.add(root, tube(curve, v => [0.0024 * (1 - v * 0.35), 0.0017 * (1 - v * 0.5) * (v > 0.9 ? (1 - v) * 10 * 0.8 + 0.2 : 1)], 12, 18, { micro: sum(grain(3, 20, 0.00006), (u, v) => (Math.cos(u * TAU) > 0.8 ? -0.00012 : 0)) }), CH(cT, 0.4, 0));
    }
    const cW = A.chart(96, 40, (P, w, h) => threadBand(P, -5, w + 5, 0, h, 7));
    rig.add(root, ell(0.0046, 0.0026, 0.0028, 20, 10, { micro: helix(14, 0.00018) }).translate(0, top - 0.0035, 0.0002), CH(cW, 0.85, 0));
    return { charm: mk(root, [0, top - 0.015, 0]) };
  } },
  // a worn old coin from under Mirrormere's great altar: green-grey patina, a moon stamped, a hole punched for the thread
  drownedCoin: { label: 'Drowned Moon Coin', build: (rig, A, root) => {
    const top = -0.02, R = 0.0115, c = [0, top - R + 0.0022, 0]; hanger(rig, A, root, top, { cord: '#3a4a40' });
    const face = (P, w, h, back) => { hbase(P, w, h); P.base('#7a8a6a').mottle('#a8b490', 30, 30, 0.4).mottle('#3a4a3a', 40, 30, 0.4).mottle(GPAL.bronze, 20, 20, 0.3);
      P.ink('#4a5440', 0.35, k => { k.lineWidth = 1.4; k.beginPath(); k.arc(w / 2, h / 2, w * 0.42, 0, TAU); k.stroke(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; k.fillRect(w / 2 + Math.cos(a) * w * 0.38 - 1, h / 2 + Math.sin(a) * h * 0.38 - 1, 2, 2); } });
      P.ink(back ? '#5a6a50' : '#c8c8a0', back ? 0.4 : 0.7, k => back ? star(k, w / 2, h / 2, w * 0.25, 10, 0.5) : moon(k, w / 2, h * 0.55, w * 0.22, 0.3)); };
    const cF = A.chart(128, 128, (P, w, h) => face(P, w, h, false)), cB = A.chart(128, 128, (P, w, h) => face(P, w, h, true));
    const cR = A.chart(256, 20, (P, w, h) => { hbase(P, w, h); P.base('#6a7a5a').mottle(GPAL.bronze, 20, 10, 0.4); });
    const worn = (u, v) => fbm(u * 6, v * 6, 4) * 0.00012 + pits(14, 14, 0.00012)(u, v);
    coin(rig, root, c, R, 0.0011, 0.0004, { front: CH(cF, 0.55, 0.5), back: CH(cB, 0.6, 0.5), rim: CH(cR, 0.6, 0.5) },
      { front: (u, v) => worn(u, v) + (Math.hypot(u - 0.5, v - 0.45) < 0.22 && Math.hypot(u - 0.58, v - 0.5) > 0.18 ? 0.0002 : 0), back: worn, rim: pits(60, 3, 0.0001) },
      { shape: (x, y) => 1 + 0.04 * Math.sin(Math.atan2(y, x) * 3 + 1) });
    // the punched hole is painted dark; a little bronze ring holds the thread through it
    rig.add(root, ringZ([0, top - 0.0004, 0], 0.0018, 0.0006, 14, 6), SW(GPAL.bronzeL, 0.4, 0.8));
    return { charm: mk(root, c) };
  } },
  // a small iron lamp-hook from the Bogmire, with a glass bead lamp that still glows a little
  lampHook: { label: 'Lamp-Hook Charm', build: (rig, A, root) => {
    const top = -0.016; hanger(rig, A, root, top);
    const cI = A.chart(48, 200, (P, w, h) => { hbase(P, w, h); P.base(GPAL.iron).mottle(GPAL.ironL, 20, 20, 0.3).mottle('#5a3020', 20, 20, 0.3); });
    const hook = new THREE.CatmullRomCurve3([V3(0, top, 0), V3(0, top - 0.012, 0), V3(0.002, top - 0.024, 0), V3(0.009, top - 0.03, 0), V3(0.012, top - 0.022, 0), V3(0.009, top - 0.017, 0)]);
    rig.add(root, tube(hook, v => 0.0012 * (1 - v * 0.3), 8, 30, { micro: sum(pits(6, 60, 0.00008), (u, v) => fbm(u * 3, v * 40, 3) * 0.00006) }), CH(cI, 0.75, 0.35));
    rig.add(root, ringZ([0, top - 0.0005, 0], 0.0016, 0.0006, 14, 6), SW(GPAL.iron, 0.7, 0.4));
    // the lamp: a little cage-capped glass bead hanging from the hook's tip
    const cG = A.chart(96, 96, (P, w, h) => { hbase(P, w, h); const g = P.c.createRadialGradient(w / 2, h * 0.55, 1, w / 2, h / 2, w * 0.55); g.addColorStop(0, '#fff8d0'); g.addColorStop(0.35, '#f0b860'); g.addColorStop(1, '#6a3a20'); P.c.fillStyle = g; P.c.fillRect(0, 0, w, h); });
    const lp = [0.0062, top - 0.03, 0];
    rig.add(root, ell(0.0042, 0.0055, 0.0042, 18, 12, { micro: (u, v) => fbm(u * 6, v * 6, 2) * 0.00003 }).translate(...lp), glow(cG, 0.7, 0.08));
    rig.add(root, lathe(pw([[0, 0.0001, 0.0042], [0.4, 0.0032, 0.0034], [1, 0.0041, 0.0022]]), 16, 4, { micro: pits(12, 4, 0.00005) }).translate(lp[0], lp[1], lp[2]), CH(cI, 0.7, 0.4));
    return { charm: mk(root, lp), glow: mk(root, lp) };
  } },
  // the clapper of a cracked church bell (the Knell's), worn on a thong
  belfryClapper: { label: 'Belfry Clapper', build: (rig, A, root) => {
    const top = -0.014; hanger(rig, A, root, top, { cord: PAL.leather });
    const cB = A.chart(96, 200, (P, w, h) => { hbase(P, w, h); P.base(GPAL.iron).mottle(GPAL.bronzeD, 20, 30, 0.3).mottle(GPAL.ironL, 20, 20, 0.3); P.ink('#7a4a2a', null, k => { k.globalAlpha = 0.4; for (let i = 0; i < 30; i++) k.fillRect(P.R() * w, P.R() * h, 4, 2); }); });
    rig.add(root, lathe(pw([[0, 0.0001, top - 0.037], [0.12, 0.0055, top - 0.036], [0.25, 0.0062, top - 0.032], [0.38, 0.0045, top - 0.027], [0.5, 0.0018, top - 0.021], [0.72, 0.0015, top - 0.009], [0.82, 0.0024, top - 0.006], [0.92, 0.0024, top - 0.003], [1, 0.0001, top - 0.002]]), 20, 22, { micro: sum(pits(16, 20, 0.0001), (u, v) => fbm(u * 4, v * 12, 3) * 0.00008) }), CH(cB, 0.65, 0.55));
    rig.add(root, ringZ([0, top - 0.0008, 0], 0.0018, 0.0007, 14, 6, { micro: pits(8, 4, 0.00004) }), SW(GPAL.iron, 0.6, 0.5));
    return { charm: mk(root, [0, top - 0.03, 0]) };
  } },
  // a round of amber glass with a slit pupil, set in brass like an owl's eye (Nightwing's roost)
  owlEye: { label: 'Owl-Eye Charm', build: (rig, A, root) => {
    const top = -0.02, R = 0.0095, c = [0, top - R - 0.0016, 0]; hanger(rig, A, root, top);
    const cE = A.chart(128, 128, (P, w, h) => { hbase(P, w, h); const g = P.c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.5); g.addColorStop(0, '#ffe080'); g.addColorStop(0.55, '#e08a26'); g.addColorStop(1, '#5a2a08'); P.c.fillStyle = g; P.c.fillRect(0, 0, w, h);
      P.ink('#2a1406', 0.5, k => { k.globalAlpha = 0.35; k.lineWidth = 1; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; k.beginPath(); k.moveTo(w / 2 + Math.cos(a) * w * 0.14, h / 2 + Math.sin(a) * h * 0.14); k.lineTo(w / 2 + Math.cos(a) * w * 0.44, h / 2 + Math.sin(a) * h * 0.44); k.stroke(); } });
      P.ink('#080404', 0.5, k => { k.beginPath(); k.ellipse(w / 2, h / 2, w * 0.06, h * 0.3, 0, 0, TAU); k.fill(); }); P.ink('#ffffff', null, k => { k.globalAlpha = 0.7; k.beginPath(); k.arc(w * 0.38, h * 0.34, 6, 0, TAU); k.fill(); }); });
    const cB = A.chart(128, 128, (P, w, h) => { paintBrass(P, w, h); P.ink(PAL.brassD, 0.3, k => { k.lineWidth = 1.5; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; k.beginPath(); k.moveTo(w / 2 + Math.cos(a) * w * 0.1, h / 2 + Math.sin(a) * h * 0.1); k.quadraticCurveTo(w / 2 + Math.cos(a + 0.3) * w * 0.3, h / 2 + Math.sin(a + 0.3) * h * 0.3, w / 2 + Math.cos(a) * w * 0.45, h / 2 + Math.sin(a) * h * 0.45); k.stroke(); } }); });
    const cR = A.chart(256, 24, (P, w, h) => { paintBrass(P, w, h); P.ink(PAL.brassD, 0.3, k => { for (let i = 0; i < 40; i++) { k.beginPath(); k.moveTo(i * w / 40, 0); k.lineTo(i * w / 40 + 4, h); k.stroke(); } }); });
    coin(rig, root, c, R, 0.0019, 0.0024, { front: CH(cE, 0.08, 0.05, undefined, 0.18), back: CH(cB, 0.35, 0.85), rim: CH(cR, 0.35, 0.85) }, { front: (u, v) => fbm(u * 3, v * 3, 2) * 0.00002, back: (u, v) => { const a = Math.atan2(v - 0.5, u - 0.5); return Math.pow(Math.abs(Math.sin(a * 8)), 8) * 0.00015; }, rim: (u, v) => Math.pow(Math.abs(Math.sin(u * 40 * PI)), 4) * 0.00018 });
    // the brass bezel ring proud of the glass, with two little feather tufts (owl's ears)
    rig.add(root, surf((u, v, p) => { const a = u * TAU, b = v * TAU, rr = R * 1.02 + 0.0009 * Math.sin(b); p.set(c[0] + Math.sin(a) * rr, c[1] + Math.cos(a) * rr, c[2] + 0.0022 + 0.0009 * Math.cos(b)); }, 48, 8, { wrap: true, flip: true, micro: (u, v) => Math.pow(Math.abs(Math.sin(u * 40 * PI)), 4) * 0.0001 }), CH(cR, 0.3, 0.85));
    const cFe = A.chart(48, 96, (P, w, h) => { hbase(P, w, h); P.base('#8a6a48').mottle('#d8c0a0', 10, 10, 0.5); P.ink('#3a2a1a', 0.3, k => { k.lineWidth = 1; for (let i = 0; i < 12; i++) { k.beginPath(); k.moveTo(w / 2, i * h / 12); k.lineTo(i % 2 ? w : 0, i * h / 12 + 6); k.stroke(); } }); });
    for (const s of [-1, 1]) rig.add(root, surf((u, v, p) => { const x = (u - 0.5) * 0.0042 * (1 - v * 0.8), y = v * 0.0055; p.set(c[0] + s * (R * 0.62 + y * 0.45) + x, c[1] + R * 0.72 + y, c[2] - 0.0006 + Math.cos((u - 0.5) * PI) * 0.0006); }, 6, 10, { flip: s < 0, micro: (u, v) => Math.pow(Math.abs(Math.sin(u * 7 * PI)), 2) * 0.00008 }), CH(cFe, 0.9, 0));
    return { charm: mk(root, c) };
  } },
  // a stone with a hole worn right through it (looked through, it shows what hides)
  hagstone: { label: 'Hagstone', build: (rig, A, root) => {
    const top = -0.02, c = [0, top - 0.011, 0]; hanger(rig, A, root, top + 0.002, { cord: '#3a2a22' });
    const cS = A.chart(256, 96, (P, w, h) => { hbase(P, w, h); P.base('#8a8278').mottle('#c8beb0', 40, 30, 0.35).mottle(GPAL.stoneD, 40, 30, 0.3).mottle('#6a7a8a', 20, 30, 0.15); P.ink('#f0e8dc', null, k => { k.globalAlpha = 0.3; for (let i = 0; i < 200; i++) k.fillRect(P.R() * w, P.R() * h, 1, 1); }); });
    rig.add(root, surf((u, v, p) => { const a = u * TAU, b = v * TAU, n = noise(Math.cos(a) * 1.6 + 3, Math.sin(a) * 1.6 + 1), R = 0.0074 * (0.85 + 0.35 * n), r = 0.0048 * (0.8 + 0.5 * noise(Math.cos(a) * 2 + 7, Math.sin(b) + 2)), rr = R + r * Math.sin(b);
      p.set(c[0] + Math.sin(a) * rr * 1.1, c[1] + Math.cos(a) * rr, c[2] + r * Math.cos(b) * 0.8); }, 40, 20, { wrap: true, flip: true, micro: (u, v) => fbm(u * 18, v * 9, 4) * 0.00025 + pits(30, 15, 0.00015)(u, v) }), CH(cS, 0.75, 0));
    return { charm: mk(root, c) };
  } },
  // a shard of a lighthouse lens (the Wrecklight's), its curved ribs still on it, held in a brass corner clip
  lensShard: { label: 'Lens Shard', build: (rig, A, root) => {
    const top = -0.016; hanger(rig, A, root, top);
    const cG = A.chart(128, 160, (P, w, h) => { hbase(P, w, h); P.base('#a8c8d8'); const g = P.c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,0.7)'); g.addColorStop(0.5, 'rgba(160,200,220,0.1)'); g.addColorStop(1, 'rgba(60,90,110,0.5)'); P.c.fillStyle = g; P.c.fillRect(0, 0, w, h); P.ink('#ffffff', 0.7, k => { k.globalAlpha = 0.5; k.lineWidth = 1.5; for (let i = 0; i < 6; i++) { k.beginPath(); k.arc(-w * 0.6, h / 2, w * (0.9 + i * 0.18), -0.6, 0.6); k.stroke(); } }); });
    // a flat triangle of glass, thicker at its ribbed side
    const T3 = [[-0.0062, top - 0.006], [0.0072, top - 0.0045], [0.0005, top - 0.036]];
    for (const side of [1, -1]) rig.add(root, surf((u, v, p) => { const a = T3[0], b = T3[1], cc = T3[2], x = lerp(lerp(a[0], b[0], u), cc[0], v), y = lerp(lerp(a[1], b[1], u), cc[1], v), th = 0.0012 + 0.0016 * (1 - u) * (1 - v); p.set(x, y, side * th * (1 + 0.15 * Math.sin((u * 6 + v * 2) * PI))); }, 12, 16, { flip: side > 0, micro: (u, v) => Math.pow(Math.abs(Math.sin((u * 6 + v * 2) * PI)), 2) * 0.0001 + fbm(u * 20, v * 20, 2) * 0.00002 }), CH(cG, 0.05, 0.1, undefined, 0.1));
    // its broken edges, as a thin strip all round
    rig.add(root, surf((u, v, p) => { const e = Math.min(2, Math.floor(u * 3)), t = u * 3 - e, a = T3[e], b = T3[(e + 1) % 3], x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), j = (noise(u * 40, 3) - 0.5) * 0.0009; p.set(x + j, y + j, (v - 0.5) * 0.0026); }, 60, 2, { wrap: true, micro: (u, v) => fbm(u * 80, v * 3, 3) * 0.00012 }), CH(cG, 0.2, 0.1));
    const cB = A.chart(96, 48, (P, w, h) => paintBrass(P, w, h));
    rig.add(root, surf((u, v, p) => { const a = u * TAU, b = v * TAU; p.set(Math.sin(a) * 0.0034 * (1 + 0.15 * Math.sin(b)), top - 0.0055 + Math.cos(a) * 0.002, 0.0024 * Math.cos(b)); }, 24, 10, { wrap: true, flip: true, micro: pits(12, 6, 0.00006) }), CH(cB, 0.3, 0.85));
    return { charm: mk(root, [0, top - 0.018, 0]) };
  } },
  // a little silver bell furred with frost (the Rime Orrery's)
  hoarfrostBell: { label: 'Hoarfrost Bell', build: (rig, A, root) => {
    const top = -0.016; hanger(rig, A, root, top, { cord: '#3a4a6a' });
    const cB = A.chart(160, 160, (P, w, h) => { hbase(P, w, h); P.base('#b8c4d4').mottle(GPAL.rimeL, 30, 30, 0.5).mottle('#6a7a90', 30, 30, 0.3); P.ink('#ffffff', 0.8, k => { k.globalAlpha = 0.7; k.lineWidth = 0.8; for (let i = 0; i < 60; i++) { const x = P.R() * w, y = P.R() * h * 0.5 + h * 0.45; for (let j = 0; j < 3; j++) { const a = j * PI / 3; k.beginPath(); k.moveTo(x - Math.cos(a) * 3, y - Math.sin(a) * 3); k.lineTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3); k.stroke(); } } }); });
    rig.add(root, lathe(pw([[0, 0.0001, top - 0.003], [0.06, 0.002, top - 0.0035], [0.2, 0.0042, top - 0.0065], [0.45, 0.0054, top - 0.013], [0.72, 0.0068, top - 0.019], [0.86, 0.0086, top - 0.0225], [0.94, 0.0088, top - 0.0236], [1, 0.0074, top - 0.0234]]), 28, 20, { flip: false, micro: sum(pits(30, 20, 0.00006), (u, v) => v > 0.45 ? Math.max(0, noise(u * 120, v * 60) - 0.55) * 0.0008 : 0) }), CH(cB, 0.22, 0.75, undefined, 0.05));
    rig.add(root, lathe(pw([[0, 0.0001, top - 0.0234], [0.3, 0.0072, top - 0.0232], [0.7, 0.0068, top - 0.0214], [1, 0.0001, top - 0.0206]]), 28, 4), CH(cB, 0.5, 0.6));
    rig.add(root, ell(0.0022, 0.0022, 0.0022, 12, 8).translate(0, top - 0.0225, 0), SW('#9aa8bc', 0.3, 0.8));
    rig.add(root, ringZ([0, top - 0.0016, 0], 0.0016, 0.0006, 14, 6), SW(PAL.steelL, 0.3, 0.85));
    return { charm: mk(root, [0, top - 0.014, 0]) };
  } },
  // a bird-shaped clay whistle from the Red Mesas, glazed on its back, its finger holes along the side
  clayWhistle: { label: 'Clay Whistle', build: (rig, A, root) => {
    const top = -0.016, c = [0, top - 0.012, 0]; hanger(rig, A, root, top, { cord: '#6a4a2a', bead: GPAL.turq });
    const cC = A.chart(256, 128, (P, w, h) => { hbase(P, w, h); P.base(GPAL.clay).mottle(GPAL.clayL, 40, 30, 0.35).mottle(GPAL.clayD, 40, 30, 0.3); P.ink(GPAL.turq, 0.55, k => { k.globalAlpha = 0.9; k.fillRect(0, 0, w, h * 0.32); }); P.ink('#f4e8d0', 0.4, k => { k.lineWidth = 2; for (let i = 0; i < 8; i++) { k.beginPath(); k.moveTo(i * w / 8, h * 0.4); k.lineTo(i * w / 8 + w / 16, h * 0.5); k.lineTo(i * w / 8 + w / 8, h * 0.4); k.stroke(); } }); P.ink('#1a0c08', 0.0, k => { for (const x of [0.3, 0.42, 0.7, 0.82]) { k.beginPath(); k.arc(x * w, h * 0.62, 4, 0, TAU); k.fill(); } }); });
    // a little bird: an egg body, a round head and beak at +x, a flat fanned tail at -x; the glaze runs over its back
    const hole = (u, v) => { for (const x of [0.3, 0.42, 0.7, 0.82]) if (Math.hypot((u - x) * 3, v - 0.62) < 0.035) return -0.0006; return 0; };
    rig.add(root, ell(0.0092, 0.0066, 0.0062, 32, 18, { warp: p => { if (p.y < -0.0045) p.y = -0.0045 + (p.y + 0.0045) * 0.4; p.y += p.x * p.x * 12; p.add(V3(...c)); }, micro: sum((u, v) => fbm(u * 14, v * 8, 4) * 0.0001, hole) }), CH(cC, 0.55, 0));
    rig.add(root, ell(0.0047, 0.0045, 0.0045, 20, 12, { warp: p => p.add(V3(c[0] + 0.0082, c[1] + 0.0052, c[2])), micro: (u, v) => fbm(u * 10, v * 6, 3) * 0.00008 }), CH(cC, 0.55, 0, [0, 0, 0.5, 0.35]));
    rig.add(root, lathe(pw([[0, 0.0016, 0], [0.6, 0.0009, 0.0026], [1, 0.0001, 0.0042]]), 12, 4).rotateZ(-PI / 2).translate(c[0] + 0.0118, c[1] + 0.0052, c[2]), CH(cC, 0.6, 0, [0.6, 0.6, 0.7, 0.7]));
    rig.add(root, surf((u, v, p) => { const sp = (u - 0.5) * (0.004 + v * 0.007); p.set(c[0] - 0.007 - v * 0.0085, c[1] + 0.0012 + v * 0.0055 + Math.abs(sp) * 0.2, c[2] + sp); }, 10, 8, { micro: (u, v) => Math.pow(Math.abs(Math.sin(u * 6 * PI)), 3) * 0.0002 }), CH(cC, 0.55, 0, [0, 0, 1, 0.3]));
    rig.add(root, surf((u, v, p) => { const sp = (u - 0.5) * (0.004 + v * 0.007); p.set(c[0] - 0.007 - v * 0.0085, c[1] + 0.0002 + v * 0.0055, c[2] + sp); }, 10, 8, { flip: true }), CH(cC, 0.55, 0, [0, 0.4, 1, 0.6]));
    return { charm: mk(root, c) };
  } },
  // a tiny hourglass (the Hourglass's own): two glass bulbs, red sand, dark wood ends and three brass posts
  hourglass: { label: 'Hourglass Charm', build: (rig, A, root) => {
    const top = -0.014, y0 = top - 0.003, H = 0.024, yc = y0 - H / 2; hanger(rig, A, root, top);
    const cW = A.chart(128, 32, (P, w, h) => { hbase(P, w, h); P.base(PAL.wood).mottle(PAL.woodL, 20, 10, 0.4); });
    const cG = A.chart(96, 160, (P, w, h) => { hbase(P, w, h); P.base('#c8d8e0'); P.mottle('#ffffff', 10, 30, 0.4); });
    const cS = A.chart(64, 64, (P, w, h) => { hbase(P, w, h); P.base('#b8502a').mottle('#e08a4a', 20, 10, 0.4); });
    for (const s of [1, -1]) rig.add(root, lathe(v => { const r = Math.sin(v * PI) * 0.0045 * (0.3 + 0.7 * Math.sin(v * PI / 2 + 0.2)); return [Math.max(0.0005, r), yc + s * lerp(0.0003, H / 2 - 0.0018, v)]; }, 20, 14, { flip: s > 0 }), CH(cG, 0.05, 0.1, undefined, 0.05));
    rig.add(root, lathe(v => [Math.max(0.0001, Math.sin(v * PI) * 0.0032), yc - 0.0018 - v * 0.007], 16, 8, { flip: false, micro: (u, v) => fbm(u * 20, v * 10, 2) * 0.00005 }), CH(cS, 0.9, 0));
    for (const s of [1, -1]) rig.add(root, lathe(v => { const a = v * TAU; return [0.0039 + 0.0024 * Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.6), yc + s * (H / 2 - 0.0008) + 0.0009 * Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.6)]; }, 28, 10, { micro: grain(12, 4, 0.00008) }), CH(cW, 0.7, 0));
    const cB = A.chart(24, 96, (P, w, h) => paintBrass(P, w, h));
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.3; rig.add(root, bar(yc - H / 2 + 0.0008, yc + H / 2 - 0.0008, (v) => { const r = 0.00055 * (1 + 0.35 * Math.pow(Math.sin(v * 6 * PI), 2)); return [r, r]; }, 8, 14, { micro: pits(6, 20, 0.00003) }).translate(Math.sin(a) * 0.0054, 0, Math.cos(a) * 0.0054), CH(cB, 0.3, 0.85)); }
    return { charm: mk(root, [0, yc, 0]) };
  } },
  // the Heartfire's last ember, given by the eleventh altar: a glowing coal in a little cage of gold
  heartEmber: { label: 'Heart Ember', build: (rig, A, root) => {
    const top = -0.016, c = [0, top - 0.012, 0]; hanger(rig, A, root, top);
    const cE = A.chart(160, 96, (P, w, h) => { hbase(P, w, h); P.base('#1a0604').mottle('#5a1608', 30, 20, 0.5); P.ink(GPAL.ember, 0.3, k => { k.lineWidth = 2.2; for (let i = 0; i < 30; i++) { let x = P.R() * w, y = P.R() * h; k.beginPath(); k.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (P.R() - 0.5) * 20; y += (P.R() - 0.5) * 14; k.lineTo(x, y); } k.stroke(); } }); P.ink('#fff0a0', null, k => { k.globalAlpha = 0.6; k.lineWidth = 0.8; for (let i = 0; i < 20; i++) { let x = P.R() * w, y = P.R() * h; k.beginPath(); k.moveTo(x, y); k.lineTo(x + (P.R() - 0.5) * 14, y + (P.R() - 0.5) * 10); k.stroke(); } }); });
    rig.add(root, ell(0.0068, 0.0082, 0.0062, 26, 18, { warp: (p, a, v) => { const n = noise(Math.cos(a) * 1.3 + 2, v * 3) * 0.35 + 0.8; p.multiplyScalar(n); p.add(V3(...c)); }, micro: (u, v) => { const d = cells(u * 10, v * 6); return -Math.max(0, 0.12 - d) * 0.004 + fbm(u * 20, v * 12, 3) * 0.00012; } }), glow(cE, 0.85, 0.9));
    // the cage: six gold bars bowed round it, joined top and bottom
    const cG = A.chart(24, 128, (P, w, h) => { hbase(P, w, h); P.base(PAL.gold).mottle('#fff0c0', 10, 10, 0.4).mottle(PAL.brassD, 10, 10, 0.3); });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, cu = new THREE.CatmullRomCurve3([V3(c[0], c[1] + 0.0098, c[2]), V3(c[0] + Math.sin(a) * 0.0068, c[1] + 0.0055, c[2] + Math.cos(a) * 0.0064), V3(c[0] + Math.sin(a) * 0.0082, c[1], c[2] + Math.cos(a) * 0.0076), V3(c[0] + Math.sin(a) * 0.0066, c[1] - 0.0058, c[2] + Math.cos(a) * 0.0062), V3(c[0], c[1] - 0.0104, c[2])]);
      rig.add(root, tube(cu, 0.00058, 8, 24, { micro: (u, v) => Math.pow(Math.abs(Math.sin(v * 18 * PI)), 6) * 0.00012 }), CH(cG, 0.25, 0.9)); }
    rig.add(root, ell(0.0016, 0.0012, 0.0016, 12, 8).translate(c[0], c[1] + 0.0102, c[2]), CH(cG, 0.25, 0.9));
    rig.add(root, ell(0.0014, 0.0011, 0.0014, 12, 8).translate(c[0], c[1] - 0.0106, c[2]), CH(cG, 0.25, 0.9));
    return { charm: mk(root, c), glow: mk(root, c) };
  } },
};
function mk(root, p) { const o = new THREE.Object3D(); o.position.set(...p); root.add(o); return o; }

// ------------------------------------------------------------------ the catalogue
export const BANGLE_LOOKS = Object.keys(LOOKS);
export const CHARM_NAMES = Object.keys(CHARMS);
// model name -> builder. Bangles are 'bangle:<look>' (all the same geometry), charms their own name.
export const MODELS = { ...Object.fromEntries(BANGLE_LOOKS.map(k => ['bangle:' + k, bangle(LOOKS[k])])), ...Object.fromEntries(CHARM_NAMES.map(k => ['charm:' + k, CHARMS[k].build])) };
export const LABEL = { ...Object.fromEntries(BANGLE_LOOKS.map(k => ['bangle:' + k, LOOKS[k].label])), ...Object.fromEntries(CHARM_NAMES.map(k => ['charm:' + k, CHARMS[k].label])) };
// The rules' gear (game/src/rules/data/gear.json) -> the model that shows. Gear the rules don't list yet keeps the
// model name (so 'bangle:rime' works as soon as a Rime Bangle is added to the tables with that id: rimeBangle).
export const GEAR_TRINKET = {
  emberBangle: 'bangle:ember', boneBangle: 'bangle:bone', pearlShellBangle: 'bangle:pearl', eelSkinCord: 'bangle:eel', rootBangle: 'bangle:root',
  antlerBangle: 'bangle:antler', wheatPlaitBangle: 'bangle:wheat', barnacleBangle: 'bangle:barnacle', rimeBangle: 'bangle:rime', turquoiseBangle: 'bangle:turquoise',
  astrolabeBangle: 'bangle:astrolabe', tenRootBangle: 'bangle:tenroot',
  moonLocket: 'charm:moonLocket', rabbitTooth: 'charm:rabbitTooth', drownedMoonCoin: 'charm:drownedCoin', lampHookCharm: 'charm:lampHook', belfryClapper: 'charm:belfryClapper',
  owlEyeCharm: 'charm:owlEye', hagstone: 'charm:hagstone', lensShard: 'charm:lensShard', hoarfrostBell: 'charm:hoarfrostBell', clayWhistle: 'charm:clayWhistle',
  hourglassCharm: 'charm:hourglass', heartEmber: 'charm:heartEmber',
};
export const trinketForGear = id => GEAR_TRINKET[id] || (MODELS[id] ? id : null);

// Build every model into one shared atlas. kOf(name) -> [k, hi] (the bake builds one model in detail, the rest light;
// every model is always built, so the atlas packs the same way whatever the detail).
export function buildTrinkets(kOf = null) {
  const A = new Atlas(2048, 1.0), out = {}, k0 = LOD.k, h0 = LOD.hi, rigs = [];
  for (const n of Object.keys(MODELS)) {
    if (kOf) { const [k, hi] = kOf(n); LOD.k = k; LOD.hi = hi; }
    const rig = new WRig(A), root = new THREE.Group(); root.name = n;
    const marks = MODELS[n](rig, A, root) || {};
    for (const [k, o] of Object.entries(marks)) if (o && o.isObject3D) o.name = 'mk_' + k;
    rigs.push([n, rig, root, marks]);
  }
  LOD.k = k0; LOD.hi = h0;
  let total = 0;
  for (const [n, rig, root, marks] of rigs) { const tris = rig.finish(null); total += tris; out[n] = { root, meshes: rig.meshes, tris, marks }; }
  return { atlas: A, models: out, tris: total };
}
