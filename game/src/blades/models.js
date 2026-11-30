// The witches' ritual blades, built the same way as the witches themselves (wkit.js):
// every part is a parametric surface, so one piece of code builds the light game model
// (LOD.k = 1) and the very detailed source model the bake reads from (LOD.k > 1, LOD.hi = true,
// with hammer marks, grind lines, bone grain, thread wraps and stitching sculpted in).
// All blades share one UV atlas, so one normal map and one colour sheet serve them all.
//
//   herbknife  Io's Crescent Herb Knife: a moon-crescent blade (edge on the outer curve), bone grip
//              bound in red thread, brass bolster with the ten-pointed star, a brass crescent pommel
//   sheath     the belt sheath for Io's knives: tooled leather shaped to the crescent, brass throat and chape
//   sickle     Kore's Moon Sickle: a blackened hook blade (edge on the inner curve) with a silver edge,
//              a gold spine line and a new-moon inlay; leather grip crossed with red and gold thread; a brass
//              ring with two little bells. It grows: haft segments are added level by level (see grow())
//   segment    one haft segment of the Moon Sickle (wrapped wood with a brass collar), stacked as she grows
//   scythe     the Ossuary Scythe, Kore's first scythe: a long black blade on a bone-bound snath, a horned
//              bone collar where blade meets snath, a bone grip peg, red thread lashings with bells
//   hook       Kore's back hook: a brass crescent hook on a ten-pointed star plate, on a leather strap
//
// Colours are taken from Chris's lore art (docs/reference/art/, sampled by blades/palette.md) and the
// witches' own palette in chars.js.
import * as THREE from 'three';
import { LOD, TAU, V3, clamp, lerp, sst, seeded, pw, noise, fbm, surf, Atlas, WRig, star, moon } from '../wkit.js';
import { MORE } from './more.js';
import { WOVEN } from './woven.js';
import { PAL, SW, CH, lathe, bar, curveBar, FACE, bladeSurf, grind, brassRound, cells, hammer, grindLines, grain, helix, crossWrap, stitches, pits, sum, band, hbase, steelFace, paintBlade, paintBone, paintBrass, paintLeather, threadBand } from './bladekit.js';
const PI = Math.PI;

// ------------------------------------------------------------------ the models
// Every builder: (rig, A, root) -> { grip, tip, base, ...sockets } (Object3D markers in the model's frame).
// Frame: the grip (where the hand closes) is at the origin, the handle runs along +Y toward the blade,
// the blade lies in the x-y plane and the cutting edge faces +X. A hand bone holds it with the model's +Y
// along the hand's +Z (see fit.js).

// ---- Io's Crescent Herb Knife
function herbKnife(rig, A, root) {
  const yB = 0.052; // where the blade leaves the bolster
  // the crescent: centre arc of radius R curving back toward -x, widest a third of the way, a needle tip
  const R = 0.092, th1 = 1.55, v0 = 0.05, yN = 0.043; // v0: a short straight neck that sits inside the bolster
  const C = v => { if (v < v0) return [0, lerp(yN, yB, v / v0)]; const t = (v - v0) / (1 - v0) * th1; return [-R + R * Math.cos(t), yB + R * Math.sin(t)]; }, N = v => { const t = Math.max(0, v - v0) / (1 - v0) * th1; return [Math.cos(t), Math.sin(t)]; };
  const Wd = pw([[0, 0.02], [0.15, 0.029], [0.42, 0.036], [0.72, 0.026], [0.92, 0.011], [1, 0.0005]]);
  const spine = v => { const c = C(v), n = N(v), w = Wd(v)[0]; return [c[0] - n[0] * w * 0.36, c[1] - n[1] * w * 0.36]; };
  const edge = v => { const c = C(v), n = N(v), w = Wd(v)[0]; return [c[0] + n[0] * w * 0.64, c[1] + n[1] * w * 0.64]; };
  const H = v => lerp(0.0024, 0.0007, Math.pow(v, 0.8));
  const cBlade = A.chart(200, 560, (P, w, h) => paintBlade(P, w, h, {
    base: PAL.steel, light: PAL.steelL, dark: PAL.steelD, bevel: '#cfd3de', edge: '#f2f4f8', flat: 0.55, spine: PAL.steelD,
    engrave: (P, at, F, hh, flip) => {
      // a crescent moon and the ten-pointed star near the bolster, a line of tiny stars along the spine, gold inlay
      const [mx, my] = at(0.34, 0.16), [sx, sy] = at(0.32, 0.3);
      P.ink(PAL.inlay, 0.0, k => { k.lineWidth = 1.2; k.beginPath(); k.arc(mx, my, 9, 0, TAU); k.stroke(); });
      P.ink(PAL.gold, 0.0, k => { moon(k, mx, my, 7.5, flip ? PI : 0); star(k, sx, sy, 8, 10, 0.52, 0); });
      P.ink(PAL.gold, 0.0, k => { for (let i = 0; i < 7; i++) { const [x, y] = at(0.16, 0.42 + i * 0.07); star(k, x, y, 2.2 - i * 0.18, 4, 0.4); } });
      P.ink(PAL.inlay, 0.0, k => { k.lineWidth = 0.8; k.globalAlpha = 0.8; k.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = at(0.1, 0.08 + i / 40 * 0.8); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke(); });
    },
  }));
  rig.add(root, bladeSurf(spine, edge, grind(H, 0.56, 0.05), 22, 26, { micro: sum(band(hammer(5, 22, 0.00022), 0, 0.9), (u, v) => (u > FACE * 0.55 && u < FACE * 1.45 ? grindLines(260, 0.00005)(u, v) : 0)) }), CH(cBlade, 0.28, 0.9));
  // brass bolster: a short lathe with a lip, and a small oval guard plate
  const cBol = A.chart(160, 64, (P, w, h) => { paintBrass(P, w, h); P.ink(PAL.gold, 0.85, k => { for (let i = 0; i < 10; i++) star(k, (i + 0.5) * w / 10, h * 0.55, 4, 10, 0.5); }); });
  rig.add(root, lathe(pw([[0, 0.0001, 0.036], [0.08, 0.0108, 0.036], [0.3, 0.0118, 0.041], [0.55, 0.0098, 0.047], [0.8, 0.0085, 0.052], [1, 0.0001, 0.053]]), 22, 8, { sz: 0.78, micro: pits(20, 8, 0.0001) }), CH(cBol, 0.32, 0.75));
  const cGuard = A.chart(128, 48, (P, w, h) => { paintBrass(P, w, h); P.ink(PAL.brassD, 0.4, k => { k.lineWidth = 1; k.strokeRect(3, 3, w - 6, h - 6); }); });
  rig.add(root, lathe(pw([[0, 0.0001, 0.039], [0.2, 0.017, 0.039], [0.5, 0.0185, 0.0415], [0.8, 0.017, 0.044], [1, 0.0001, 0.044]]), 28, 6, { sz: 0.62, micro: pits(24, 6, 0.00008) }), CH(cGuard, 0.3, 0.75));
  // the bone grip: swelling oval bar, red thread bound at both ends
  const cGrip = A.chart(180, 280, (P, w, h) => { paintBone(P, w, h); threadBand(P, -5, w + 5, 0, h * 0.2, 9); threadBand(P, -5, w + 5, h * 0.8, h, 9); });
  const gripR = pw([[0, 0.0098], [0.2, 0.0104], [0.5, 0.0116], [0.8, 0.0106], [1, 0.0096]]);
  rig.add(root, bar(-0.058, 0.036, (v, a) => { const r = gripR(v)[0] + (v < 0.2 || v > 0.8 ? 0.0006 : 0); return [r, r * 0.8]; }, 20, 22,
    { micro: sum(band(grain(6, 30, 0.00012), 0.2, 0.8), band(helix(9 / 0.2 * 0.2 * 5, 0.00045), 0, 0.2, 0.004), band(helix(9 / 0.2 * 0.2 * 5, 0.00045), 0.8, 1, 0.004)) }), CH(cGrip, 0.6, 0));
  // brass ferrule and the crescent-moon pommel
  const cFer = A.chart(160, 48, (P, w, h) => paintBrass(P, w, h));
  rig.add(root, lathe(pw([[0, 0.0001, -0.069], [0.2, 0.0094, -0.068], [0.5, 0.0108, -0.064], [0.8, 0.0104, -0.059], [1, 0.0001, -0.0575]]), 22, 6, { sz: 0.8, micro: pits(20, 6, 0.0001) }), CH(cFer, 0.32, 0.75));
  const pr = 0.0135, pc = [0, -0.069 - pr * 0.55];
  const cPom = A.chart(96, 160, (P, w, h) => { paintBrass(P, w, h); });
  rig.add(root, bladeSurf(v => { const a = -0.15 * PI + v * 1.3 * PI; return [pc[0] + Math.cos(a + PI / 2) * pr, pc[1] + Math.sin(a + PI / 2) * pr * 0.9]; },
    v => { const a = -0.15 * PI + v * 1.3 * PI, k = Math.sin(v * PI); return [pc[0] + Math.cos(a + PI / 2) * pr * (1 - 0.45 * k), pc[1] + 0.004 * k + Math.sin(a + PI / 2) * pr * 0.9 * (1 - 0.45 * k)]; },
    brassRound(v => 0.0034 * (0.4 + 0.6 * Math.sin(v * PI))), 14, 20, { roundEdge: true, flip: false, micro: pits(10, 30, 0.00008) }), CH(cPom, 0.3, 0.75));
  const mk = (x, y, z = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); root.add(o); return o; };
  return { grip: mk(0, 0), base: mk(0, yB + 0.01), tip: mk(...C(1)), mid: mk(...C(0.5)), len: 0.27 };
}

// ---- the belt sheath for Io's knives (fits the crescent)
function sheath(rig, A, root) {
  const yB = 0.04, R = 0.097, th1 = 1.5;
  const C = v => { const t = v * th1; return [-R + R * Math.cos(t), yB + R * Math.sin(t)]; }, N = v => { const t = v * th1; return [Math.cos(t), Math.sin(t)]; };
  const Wd = pw([[0, 0.034], [0.4, 0.045], [0.75, 0.034], [0.95, 0.018], [1, 0.006]]);
  const spine = v => { const c = C(v), n = N(v), w = Wd(v)[0]; return [c[0] - n[0] * w * 0.4, c[1] - n[1] * w * 0.4]; };
  const edge = v => { const c = C(v), n = N(v), w = Wd(v)[0]; return [c[0] + n[0] * w * 0.6, c[1] + n[1] * w * 0.6]; };
  const cSh = A.chart(220, 420, (P, w, h) => {
    paintLeather(P, w, h);
    const F = FACE * w;
    // tooled border and stitching along the edge seam, a crescent stamp
    P.ink(PAL.leatherD, 0.0, k => { k.lineWidth = 1.4; k.globalAlpha = 0.7; for (const x of [F * 0.08, F * 0.92, F * 1.08, F * 1.92]) { k.beginPath(); k.moveTo(x, h * 0.04); k.lineTo(x, h * 0.96); k.stroke(); } });
    P.ink('#c9a77a', 0.9, k => { k.setLineDash([3, 3]); k.lineWidth = 1.2; for (const x of [F * 0.97, F * 1.03]) { k.beginPath(); k.moveTo(x, h * 0.03); k.lineTo(x, h * 0.98); k.stroke(); } });
    P.ink(PAL.leatherD, 0.0, k => { moon(k, F * 0.45, h * 0.32, 13, 0.3); moon(k, F * 1.55, h * 0.32, 13, PI - 0.3); });
    P.ink(PAL.leatherL, 1, k => { k.globalAlpha = 0.5; k.lineWidth = 0.8; for (const cx of [F * 0.45, F * 1.55]) { k.beginPath(); k.arc(cx, h * 0.32, 17, 0, TAU); k.stroke(); } });
  });
  rig.add(root, bladeSurf(spine, edge, (s, v) => lerp(0.0062, 0.0028, v) * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - Math.pow(s * 2 - 1, 2)))) , 22, 24,
    { roundEdge: true, micro: sum(grain(8, 18, 0.0001), stitches(60, 0.00045, FACE, 0.012), stitches(60, 0.00045, 0.0, 0.012), stitches(60, 0.00045, 1, 0.012)) }), CH(cSh, 0.72, 0));
  // brass throat band and chape
  const cB = A.chart(160, 48, (P, w, h) => { paintBrass(P, w, h); P.ink(PAL.gold, 0.85, k => { for (let i = 0; i < 6; i++) star(k, (i + 0.5) * w / 6, h / 2, 5, 10, 0.5); }); });
  const band2 = (v0, v1, gr) => bladeSurf(v => { const s = spine(lerp(v0, v1, v)); return s; }, v => edge(lerp(v0, v1, v)), (s, v) => lerp(0.0062, 0.0028, lerp(v0, v1, v)) * gr * (0.6 + 0.4 * Math.sqrt(Math.max(0, 1 - Math.pow(s * 2 - 1, 2)))), 22, 4, { roundEdge: true, micro: pits(30, 6, 0.0001) });
  rig.add(root, band2(0, 0.07, 1.25), CH(cB, 0.32, 0.75, [0, 0, 1, 0.5]));
  rig.add(root, band2(0.86, 1, 1.22), CH(cB, 0.32, 0.75, [0, 0.5, 1, 1]));
  // the belt loop
  const cL = A.chart(64, 96, (P, w, h) => { paintLeather(P, w, h, PAL.leatherK); P.ink('#c9a77a', 0.9, k => { k.setLineDash([2, 3]); k.beginPath(); k.moveTo(6, 4); k.lineTo(6, h - 4); k.moveTo(w - 6, 4); k.lineTo(w - 6, h - 4); k.stroke(); }); });
  rig.add(root, surf((u, v, p) => { const a = u * TAU; p.set(-0.012 + Math.sin(a) * 0.011, lerp(0.02, 0.08, v), Math.cos(a) * 0.0105); }, 14, 6, { wrap: true, flip: true, micro: grain(4, 6, 0.00008) }), CH(cL, 0.75, 0));
  const mk = (x, y, z = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); root.add(o); return o; };
  return { mouth: mk(0, yB), hang: mk(-0.012, 0.075) };
}

// ---- Kore's Moon Sickle: the head (blade, collar) and the grip (pommel ring, bells); haft segments stack between
const SEG = 0.115; // one haft segment
function sickle(rig, A, root) {
  const yB = 0.0; // the head's own frame: y = 0 is where the head sits on the haft
  // hook blade: centre arc around O, sweeping up and forward, edge on the inside of the curve
  const Rc = 0.088, O = [Rc + 0.004, yB + 0.05], th1 = 2.35;
  const v0 = 0.12, yN = -0.012; // a straight neck down into the collar
  const C = v => { if (v < v0) return [O[0] - Rc, lerp(yN, O[1], v / v0)]; const t = (v - v0) / (1 - v0) * th1; return [O[0] - Rc * Math.cos(t), O[1] + Rc * Math.sin(t)]; }, In = v => { const t = Math.max(0, v - v0) / (1 - v0) * th1; return [Math.cos(t), -Math.sin(t)]; };
  const Wd = pw([[0, 0.022], [0.12, 0.026], [0.25, 0.034], [0.5, 0.036], [0.75, 0.026], [0.92, 0.011], [1, 0.0006]]);
  const spine = v => { const c = C(v), n = In(v), w = Wd(v)[0]; return [c[0] - n[0] * w * 0.42, c[1] - n[1] * w * 0.42]; };
  const edge = v => { const c = C(v), n = In(v), w = Wd(v)[0]; return [c[0] + n[0] * w * 0.58, c[1] + n[1] * w * 0.58]; };
  const H = v => lerp(0.0028, 0.0008, Math.pow(v, 0.7));
  const cBlade = A.chart(200, 620, (P, w, h) => paintBlade(P, w, h, {
    base: PAL.black, light: PAL.blackL, dark: '#16121a', bevel: '#8d93a6', edge: '#eef0f6', flat: 0.6, spine: '#16121a',
    engrave: (P, at, F, hh, flip) => {
      // a gold line along the spine, and the new moon (a black disc in a gold ring) near the collar: Sealed Fate's moon
      P.ink(PAL.gold, 0.0, k => { k.lineWidth = 1.6; k.beginPath(); for (let i = 0; i <= 60; i++) { const [x, y] = at(0.1, 0.06 + i / 60 * 0.86); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke(); });
      const [mx, my] = at(0.36, 0.13);
      P.ink(PAL.gold, 0.0, k => { k.lineWidth = 1.8; k.beginPath(); k.arc(mx, my, 10, 0, TAU); k.stroke(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.beginPath(); k.moveTo(mx + Math.cos(a) * 12, my + Math.sin(a) * 12); k.lineTo(mx + Math.cos(a) * 15, my + Math.sin(a) * 15); k.stroke(); } });
      P.ink('#0a080c', 0.0, k => { k.beginPath(); k.arc(mx, my, 8, 0, TAU); k.fill(); });
      P.ink(PAL.gold, 0.0, k => { for (let i = 0; i < 5; i++) { const [x, y] = at(0.24, 0.3 + i * 0.12); star(k, x, y, 2.6, 4, 0.4); } });
    },
  }));
  rig.add(root, bladeSurf(spine, edge, grind(H, 0.6, 0.05), 22, 32,
    { micro: sum(band(hammer(5, 28, 0.00025), 0.05, 0.95), (u, v) => (u > FACE * 0.6 && u < FACE * 1.4 ? grindLines(300, 0.00005)(u, v) : 0)) }), CH(cBlade, 0.34, 0.9));
  // brass collar where blade meets haft (a ten-sided ring with a star stamp)
  const cCol = A.chart(200, 64, (P, w, h) => { paintBrass(P, w, h); P.ink(PAL.gold, 0.85, k => { for (let i = 0; i < 10; i++) star(k, (i + 0.5) * w / 10, h * 0.5, 4.5, 10, 0.5); }); P.ink(PAL.brassD, 0.3, k => { for (let i = 0; i <= 10; i++) { k.beginPath(); k.moveTo(i * w / 10, 0); k.lineTo(i * w / 10, h); k.stroke(); } }, 1); });
  rig.add(root, lathe(pw([[0, 0.0001, -0.03], [0.1, 0.0138, -0.03], [0.4, 0.0152, -0.012], [0.6, 0.0148, 0.004], [0.85, 0.0128, 0.014], [1, 0.0001, 0.016]]), 30, 10, { micro: (u, v) => -Math.pow(Math.abs(Math.cos(u * PI * 10)), 30) * 0.0003 + pits(30, 10, 0.0001)(u, v) }), CH(cCol, 0.3, 0.75));
  const mk = (x, y, z = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); root.add(o); return o; };
  return { base: mk(0.012, 0.03), tip: mk(...C(1)), mid: mk(...C(0.55)), hookAt: mk(...C(0.5)), len: 0.3 };
}
// the grip: leather with red and gold thread crossed over it, a brass ring and two bells under it. The hand holds y = 0.
function sickleGrip(rig, A, root) {
  const cG = A.chart(180, 300, (P, w, h) => {
    paintLeather(P, w, h, PAL.leatherK);
    threadBand(P, -5, w + 5, 0, h, 7, PAL.thread, PAL.threadL, true);
    P.ink(PAL.gold, 1, k => { k.globalAlpha = 0.85; k.lineWidth = 1.4; const pitch = h / 7; for (let i = -1; i < 8; i++) { const y = i * pitch; k.beginPath(); k.moveTo(-5, y); k.lineTo(w + 5, y + pitch); k.stroke(); } });
  });
  const r = pw([[0, 0.0118], [0.15, 0.0124], [0.5, 0.0128], [0.85, 0.0124], [1, 0.0132]]);
  rig.add(root, bar(-0.075, 0.075, (v, a) => { const q = r(v)[0]; return [q, q * 0.92]; }, 20, 24, { micro: sum(crossWrap(7, 0.0006), grain(5, 20, 0.00006)) }), CH(cG, 0.8, 0));
  const cB = A.chart(160, 48, (P, w, h) => { paintBrass(P, w, h); });
  // brass end caps
  rig.add(root, lathe(pw([[0, 0.0001, 0.073], [0.25, 0.0138, 0.074], [0.75, 0.0138, 0.084], [1, 0.0001, 0.086]]), 24, 6, { micro: pits(24, 6, 0.0001) }), CH(cB, 0.32, 0.75, [0, 0, 0.5, 1]));
  rig.add(root, lathe(pw([[0, 0.0001, -0.09], [0.3, 0.0122, -0.088], [0.7, 0.0138, -0.08], [1, 0.0001, -0.074]]), 24, 6, { micro: pits(24, 6, 0.0001) }), CH(cB, 0.32, 0.75, [0.5, 0, 1, 1]));
  // pommel ring and two bells on red thread
  const cR = A.chart(160, 40, (P, w, h) => paintBrass(P, w, h));
  rig.add(root, surf((u, v, p) => { const a = u * TAU, b = v * TAU, R = 0.016, q = 0.0034; p.set((R + Math.cos(a) * q) * Math.cos(b), -0.104 + (R + Math.cos(a) * q) * Math.sin(b), Math.sin(a) * q); }, 10, 36, { wrap: true, micro: pits(10, 40, 0.00008) }), CH(cR, 0.3, 0.75));
  const cBell = A.chart(120, 120, (P, w, h) => { paintBrass(P, w, h); P.ink(PAL.brassD, 0.2, k => { k.lineWidth = 1.2; for (const y of [0.3, 0.72]) { k.beginPath(); k.moveTo(0, y * h); k.lineTo(w, y * h); k.stroke(); } }); });
  const bells = [];
  [[-0.008, -0.128], [0.009, -0.134]].forEach(([x, y], i) => {
    const g = new THREE.Group(); g.position.set(x, y, 0); root.add(g); bells.push(g);
    rig.add(g, lathe(pw([[0, 0.0001, 0.0068], [0.15, 0.0034, 0.0062], [0.35, 0.0054, 0.0028], [0.6, 0.0063, -0.0022], [0.85, 0.0075, -0.0078], [1, 0.006, -0.0082]]), 18, 10, { flip: false, micro: pits(20, 10, 0.00006) }), CH(cBell, 0.32, 0.75, [i * 0.5, 0, i * 0.5 + 0.5, 1]));
  });
  const mk = (x, y, z = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); root.add(o); return o; };
  return { top: mk(0, 0.086), bells };
}
// one haft segment (a wrapped wood section with a brass collar on top)
function haftSegment(rig, A, root) {
  const cW = A.chart(140, 220, (P, w, h) => { hbase(P, w, h); P.base(PAL.wood).mottle(PAL.woodL, 30, 30, 0.2).mottle('#120a0a', 30, 30, 0.25); P.ink('#5a3a30', 0.2, k => { k.globalAlpha = 0.5; for (let i = 0; i < 14; i++) { const x = P.R() * w; k.beginPath(); k.moveTo(x, 0); k.bezierCurveTo(x + 4, h * 0.3, x - 4, h * 0.6, x + 2, h); k.stroke(); } }, 0.8); threadBand(P, -5, w + 5, h * 0.36, h * 0.64, 6, PAL.thread, PAL.threadL, true); });
  rig.add(root, bar(0, SEG - 0.012, (v, a) => { const r = 0.0118 + (v > 0.36 && v < 0.64 ? 0.0006 : 0); return [r, r * 0.94]; }, 18, 16, { micro: sum(grain(4, 24, 0.00012), band(crossWrap(6 / 0.28 * 0.28 * 3.6, 0.0005), 0.36, 0.64, 0.01)) }), CH(cW, 0.8, 0));
  const cB = A.chart(140, 36, (P, w, h) => paintBrass(P, w, h));
  rig.add(root, lathe(pw([[0, 0.0001, SEG - 0.014], [0.25, 0.0134, SEG - 0.013], [0.75, 0.0134, SEG - 0.001], [1, 0.0001, SEG]]), 22, 6, { micro: pits(22, 6, 0.0001) }), CH(cB, 0.32, 0.75));
  return {};
}

// ---- the Ossuary Scythe
function scythe(rig, A, root) {
  // the snath: an S-curve in the x-y plane from the butt (y = -0.55) to the head (y = 0.95); the hand holds the peg at y = 0
  const snath = new THREE.CatmullRomCurve3([V3(0.0, -0.56, 0), V3(-0.012, -0.25, 0), V3(-0.004, 0.1, 0), V3(0.016, 0.5, 0), V3(0.006, 0.97, 0)], false, 'centripetal');
  const cSn = A.chart(96, 900, (P, w, h) => { hbase(P, w, h); P.base('#1c1316').mottle('#3a2a2a', 60, 40, 0.18).mottle('#0a0608', 50, 50, 0.25); P.ink('#4a3430', 0.2, k => { k.globalAlpha = 0.5; for (let i = 0; i < 22; i++) { const x = P.R() * w; k.beginPath(); k.moveTo(x, 0); for (let y = 0; y < h; y += 30) k.lineTo(x + Math.sin(y * 0.02 + i) * 3, y); k.stroke(); } }, 0.8); });
  rig.add(root, curveBar(snath, (v, a) => { const r = lerp(0.0172, 0.0145, v); return [r, r * 0.92]; }, 14, 64, { micro: grain(4, 120, 0.00014) }), CH(cSn, 0.78, 0));
  // bone bindings: vertebra rings along the snath, each with its own patch of the bone sheet
  const NR = 9, cBo = A.chart(360, 360, (P, w, h) => { paintBone(P, w, h); P.ink(PAL.boneC, 0.1, k => { k.globalAlpha = 0.5; for (let i = 0; i <= 3; i++) { k.beginPath(); k.moveTo(0, i * h / 3); k.lineTo(w, i * h / 3); k.stroke(); } }, 1.2); });
  const ringAt = [0.08, 0.16, 0.24, 0.48, 0.56, 0.64, 0.8, 0.86, 0.92];
  ringAt.forEach((t, i) => {
    const c = snath.getPointAt(t), tg = snath.getTangentAt(t), g = new THREE.Group(); g.position.copy(c); g.quaternion.setFromUnitVectors(V3(0, 1, 0), tg); root.add(g);
    const big = i % 3 === 1 ? 1.12 : 1, sub = [(i % 3) / 3, Math.floor(i / 3) / 3, (i % 3 + 1) / 3, (Math.floor(i / 3) + 1) / 3];
    rig.add(g, lathe(pw([[0, 0.0001, -0.016 * big], [0.08, 0.0178, -0.0155 * big], [0.22, 0.0215 * big, -0.009 * big], [0.5, 0.0196 * big, 0], [0.78, 0.0215 * big, 0.009 * big], [0.92, 0.0178, 0.0155 * big], [1, 0.0001, 0.016 * big]]), 20, 9,
      { sx: 1.05, sz: 0.95, micro: (u, v) => sum(grain(5, 3, 0.00025), pits(12, 6, 0.00035))(u, v) - Math.pow(Math.abs(Math.cos(u * PI * 3 + i)), 14) * 0.0012 * Math.sin(v * PI) }), CH(cBo, 0.62, 0, sub));
  });
  // red thread lashings between the rings
  const cT = A.chart(120, 120, (P, w, h) => threadBand(P, -5, w + 5, 0, h, 8));
  [0.32, 0.72].forEach((t, i) => {
    const c = snath.getPointAt(t), tg = snath.getTangentAt(t), g = new THREE.Group(); g.position.copy(c); g.quaternion.setFromUnitVectors(V3(0, 1, 0), tg); root.add(g);
    rig.add(g, bar(-0.03, 0.03, () => [0.0175, 0.0163], 18, 12, { micro: helix(14, 0.0006) }), CH(cT, 0.85, 0, [i * 0.5, 0, i * 0.5 + 0.5, 1]));
  });
  // the grip peg (the nib), bone, sticking out forward (+x) at the hand
  const cN = A.chart(120, 200, (P, w, h) => { paintBone(P, w, h); threadBand(P, -5, w + 5, h * 0.6, h * 0.75, 4); });
  { const g = new THREE.Group(); g.position.set(-0.002, 0.0, 0); g.rotation.z = -PI / 2 + 0.25; root.add(g);
    rig.add(g, bar(-0.005, 0.12, (v) => { const r = lerp(0.0125, 0.0105, v) + Math.sin(v * PI) * 0.0012; return [r, r * 0.9]; }, 18, 14, { micro: sum(grain(5, 10, 0.0002), band(helix(4 / 0.2 * 0.2 * 5, 0.0005), 0.8, 1, 0.01)) }), CH(cN, 0.6, 0, [0, 0, 1, 0.75]));
    rig.add(g, lathe(pw([[0, 0.0001, 0.115], [0.3, 0.0145, 0.118], [0.7, 0.0135, 0.13], [1, 0.0001, 0.133]]), 18, 6, { micro: pits(12, 6, 0.0002) }), CH(cN, 0.6, 0, [0, 0.75, 1, 1]));
  }
  // the head: a horned bone collar (two curling horns, like the horned skull on the altar) around the snath top
  const top = snath.getPointAt(1), cHo = A.chart(200, 320, (P, w, h) => { hbase(P, w, h); P.base('#2e282f').mottle('#4a4048', 30, 40, 0.2).mottle('#151216', 30, 40, 0.3); P.ink('#5a5058', 0.2, k => { k.globalAlpha = 0.6; for (let i = 1; i < 26; i++) { const y = i / 26 * h; k.beginPath(); k.moveTo(0, y); k.lineTo(w, y + 3); k.stroke(); } }, 1.4); P.ink(PAL.boneL, 1, k => { k.globalAlpha = 0.5; k.fillRect(0, h * 0.86, w, h * 0.14); }); });
  const cCo = A.chart(220, 120, (P, w, h) => { paintBone(P, w, h); P.ink(PAL.boneC, 0.0, k => { k.globalAlpha = 0.7; for (let i = 0; i < 10; i++) { k.beginPath(); k.arc((i + 0.5) * w / 10, h * 0.5, 4, 0, TAU); k.fill(); } }); });
  rig.add(root, lathe(pw([[0, 0.0001, top.y - 0.07], [0.1, 0.019, top.y - 0.068], [0.35, 0.026, top.y - 0.04], [0.6, 0.028, top.y - 0.01], [0.85, 0.024, top.y + 0.02], [1, 0.0001, top.y + 0.03]]), 26, 12, { sx: 1.1, micro: sum(grain(6, 6, 0.0003), pits(14, 10, 0.0004)) }), CH(cCo, 0.62, 0));
  for (const s of [-1, 1]) {
    const pts = [V3(top.x, top.y - 0.02, 0.018 * s), V3(top.x - 0.03, top.y + 0.0, 0.05 * s), V3(top.x - 0.07, top.y - 0.04, 0.07 * s), V3(top.x - 0.075, top.y - 0.1, 0.055 * s), V3(top.x - 0.045, top.y - 0.12, 0.035 * s), V3(top.x - 0.03, top.y - 0.095, 0.03 * s)];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), fr = curve.computeFrenetFrames(64, false), c = V3(), na = V3(), nb = V3();
    rig.add(root, surf((u, v, p) => { curve.getPointAt(v, c); const f = v * 64, i = Math.min(63, Math.floor(f)); na.copy(fr.normals[i]); nb.copy(fr.binormals[i]); const r = lerp(0.014, 0.0015, Math.pow(v, 0.9)), a = u * TAU; p.copy(c).addScaledVector(na, Math.cos(a) * r).addScaledVector(nb, Math.sin(a) * r); },
      12, 30, { wrap: true, flip: true, micro: (u, v) => -Math.pow(Math.abs(Math.sin(v * PI * 22)), 10) * 0.0009 * (1 - v) + fbm(u * 6, v * 30, 2) * 0.0002 }), CH(cHo, 0.55, 0, s > 0 ? [0, 0, 0.5, 1] : [0.5, 0, 1, 1]));
  }
  // the long blade, edge on the inside, sweeping forward (+x) from the collar and down
  const b0 = [top.x + 0.01, top.y - 0.02];
  const Cb = v => { const t = v; return [b0[0] + Math.sin(t * 1.25) * 0.78, b0[1] + Math.sin(t * PI * 0.9) * 0.07 - Math.pow(t, 2.2) * 0.27]; };
  const tan = v => { const a = Cb(Math.max(0, v - 0.01)), b = Cb(Math.min(1, v + 0.01)), L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  const Wd = pw([[0, 0.055], [0.08, 0.082], [0.3, 0.088], [0.65, 0.068], [0.88, 0.032], [1, 0.0008]]);
  const spine = v => { const c = Cb(v), t = tan(v), w = Wd(v)[0]; return [c[0] - t[1] * w * 0.3, c[1] + t[0] * w * 0.3]; };
  const edge = v => { const c = Cb(v), t = tan(v), w = Wd(v)[0]; return [c[0] + t[1] * w * 0.7, c[1] - t[0] * w * 0.7]; };
  const H = v => lerp(0.0036, 0.0009, Math.pow(v, 0.8));
  const cBl = A.chart(220, 900, (P, w, h) => paintBlade(P, w, h, {
    base: PAL.black, light: PAL.blackL, dark: '#130f16', bevel: '#8d93a6', edge: '#f0f2f8', flat: 0.62, spine: '#130f16',
    engrave: (P, at, F, hh, flip) => {
      P.ink(PAL.gold, 0.0, k => { k.lineWidth = 1.8; k.beginPath(); for (let i = 0; i <= 80; i++) { const [x, y] = at(0.08, 0.04 + i / 80 * 0.9); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke(); });
      // a row of the moon's phases, new moon last (Sealed Fate's moon), and bone-white tally marks
      for (let i = 0; i < 6; i++) { const [x, y] = at(0.3, 0.1 + i * 0.075); P.ink(PAL.gold, 0, k => { k.lineWidth = 1.3; k.beginPath(); k.arc(x, y, 7, 0, TAU); k.stroke(); }); P.ink(i === 5 ? '#060408' : '#d9c9b8', 0, k => { if (i === 5) { k.beginPath(); k.arc(x, y, 5.6, 0, TAU); k.fill(); } else moon(k, x, y, 5.6, (flip ? PI : 0) + i * 0.5); }); }
      P.ink(PAL.boneL, 0, k => { k.globalAlpha = 0.7; k.lineWidth = 1.2; for (let i = 0; i < 9; i++) { const [x, y] = at(0.2, 0.62 + i * 0.022); k.beginPath(); k.moveTo(x - 4, y); k.lineTo(x + 4, y); k.stroke(); } });
    },
  }));
  rig.add(root, bladeSurf(spine, edge, grind(H, 0.62, 0.05), 24, 64, { micro: sum(band(hammer(6, 60, 0.0003), 0.02, 0.96), (u, v) => (u > FACE * 0.62 && u < FACE * 1.38 ? grindLines(500, 0.00006)(u, v) : 0)) }), CH(cBl, 0.34, 0.9));
  // a bell on red thread hanging from the collar
  const cBell = A.chart(100, 100, (P, w, h) => { paintBrass(P, w, h); P.ink(PAL.brassD, 0.2, k => { k.beginPath(); k.moveTo(0, h * 0.7); k.lineTo(w, h * 0.7); k.stroke(); }); });
  const bell = new THREE.Group(); bell.position.set(top.x - 0.004, top.y - 0.12, 0.02); root.add(bell);
  rig.add(bell, lathe(pw([[0, 0.0001, 0.008], [0.12, 0.0034, 0.0075], [0.4, 0.0055, 0.0], [0.75, 0.008, -0.009], [0.9, 0.0094, -0.012], [1, 0.0078, -0.0123]]), 18, 10, { flip: false, micro: pits(20, 10, 0.00006) }), CH(cBell, 0.32, 0.75));
  rig.add(root, surf((u, v, p) => { const a = u * TAU; p.set(top.x - 0.004 + Math.sin(a) * 0.0011, lerp(top.y - 0.04, top.y - 0.112, v), 0.02 + Math.cos(a) * 0.0011); }, 6, 8, { wrap: true }), CH(A.chart(24, 64, (P, w, h) => P.base(PAL.thread)), 0.85, 0));
  const mk = (x, y, z = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); root.add(o); return o; };
  return { grip: mk(0, 0), base: mk(...Cb(0.05)), tip: mk(...Cb(1)), mid: mk(...Cb(0.55)), butt: mk(0, -0.55), head: mk(top.x, top.y), bell, len: 1.6 };
}

// ---- Kore's back hook: a brass ten-pointed star plate with a crescent hook, on a short leather strap
function backHook(rig, A, root) {
  const cS = A.chart(300, 52, (P, w, h) => { paintLeather(P, w, h, PAL.leatherK); P.ink('#c9a77a', 0.9, k => { k.setLineDash([3, 3]); for (const y of [6, h - 6]) { k.beginPath(); k.moveTo(0, y); k.lineTo(w, y); k.stroke(); } }); });
  rig.add(root, surf((u, v, p) => { const x = lerp(-0.13, 0.13, u), y = -x * 0.55, z = -0.004 * Math.cos(u * PI) + (v - 0.5) * 0.0; p.set(x + (v - 0.5) * 0.02, y + (v - 0.5) * 0.034, z - Math.abs(v - 0.5) * 0.003); }, 24, 3, { micro: sum(grain(10, 2, 0.00012), stitches(70, 0.0004, 0.5, 0.01)), flip: true }), CH(cS, 0.75, 0));
  const cP = A.chart(160, 160, (P, w, h) => { paintBrass(P, w, h); P.ink(PAL.gold, 0.85, k => { star(k, w / 2, h / 2, w * 0.36, 10, 0.55); }); P.ink(PAL.brassD, 0.2, k => { k.beginPath(); k.arc(w / 2, h / 2, w * 0.12, 0, TAU); k.fill(); }); });
  // the plate: a ten-pointed star disc (radius follows the star)
  rig.add(root, surf((u, v, p) => { const a = u * TAU, k = 0.5 + 0.5 * Math.cos(a * 10), r = 0.032 * lerp(0.62, 1, Math.pow(k, 1.5)) * Math.sin(v * PI / 2 + 0.0001); p.set(Math.sin(a) * r, Math.cos(a) * r, 0.006 * Math.cos(v * PI / 2) - 0.002); }, 80, 6, { wrap: true, micro: pits(30, 8, 0.00012), flip: true }), CH(cP, 0.3, 0.75));
  // the crescent hook rising out of the plate, curving up and out (+z) with a ball tip
  const hook = new THREE.CatmullRomCurve3([V3(0, -0.006, 0.002), V3(0, -0.012, 0.018), V3(0, 0.0, 0.034), V3(0, 0.02, 0.036), V3(0, 0.03, 0.028)], false, 'centripetal');
  const fr = hook.computeFrenetFrames(40, false), c = V3(), na = V3(), nb = V3();
  rig.add(root, surf((u, v, p) => { hook.getPointAt(v, c); const i = Math.min(39, Math.floor(v * 40)); na.copy(fr.normals[i]); nb.copy(fr.binormals[i]); const r = 0.0042 * (1 + 0.35 * sst(0.85, 1, v)), a = u * TAU; p.copy(c).addScaledVector(na, Math.cos(a) * r).addScaledVector(nb, Math.sin(a) * r); }, 12, 20, { wrap: true, flip: true, micro: pits(10, 20, 0.0001) }), CH(A.chart(64, 96, (P, w, h) => paintBrass(P, w, h)), 0.3, 0.75));
  const mk = (x, y, z = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); root.add(o); return o; };
  return { hang: mk(0, 0.008, 0.03) };
}

// Every model, and the atlas sheet it is painted on. 'home': the first blades and the Home Isle's; 'mid': regions 2 to 6;
// 'far': regions 7 to 11. A sheet is only built, painted and loaded when a blade on it is first made (make.js).
const FIRST = { herbknife: herbKnife, sheath, sickle, grip: sickleGrip, segment: haftSegment, scythe, hook: backHook };
const REST = { ...MORE, ...WOVEN }; // more.js: every blade in the lore's tables; woven.js: the woven blades the lore proposes
export const MODELS = { ...FIRST, ...Object.fromEntries(Object.entries(REST).map(([k, [b]]) => [k, b])) };
export const SHEET = { ...Object.fromEntries(Object.keys(FIRST).map(k => [k, 'home'])), ...Object.fromEntries(Object.entries(REST).map(([k, [, s]]) => [k, s])) };
export const SHEETS = ['home', 'mid', 'far'];
export const SEGMENT = SEG;

// Build every blade of one sheet into its shared atlas. Returns { atlas, models: { name: { root, meshes, tris, marks } }, tris }
// kOf(name) -> [k, hi]: the detail level each model is built at (the bake builds one model in detail, the rest light).
// Every model is always built, so the atlas packs the same way whatever the detail.
export function buildBlades(kOf = null, sheet = 'home') {
  const A = new Atlas(2048, 1.0), out = {}, k0 = LOD.k, h0 = LOD.hi;
  const rigs = [];
  for (const n of Object.keys(MODELS)) {
    if (SHEET[n] !== sheet) continue;
    if (kOf) { const [k, hi] = kOf(n); LOD.k = k; LOD.hi = hi; }
    const rig = new WRig(A), root = new THREE.Group(); root.name = n;
    const marks = MODELS[n](rig, A, root);
    for (const [k, o] of Object.entries(marks)) { if (o && o.isObject3D) o.name = 'mk_' + k; else if (Array.isArray(o)) o.forEach((q, i) => { if (q.isObject3D) q.name = 'mk_' + k + i; }); }
    rigs.push([n, rig, root, marks]);
  }
  LOD.k = k0; LOD.hi = h0;
  let total = 0;
  for (const [n, rig, root, marks] of rigs) { const tris = rig.finish(null); total += tris; out[n] = { root, meshes: rig.meshes, tris, marks }; }
  return { atlas: A, models: out, tris: total };
}
