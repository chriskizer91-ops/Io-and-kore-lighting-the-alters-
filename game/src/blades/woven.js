// The woven blades the lore proposes (docs/lore/4-things-to-find.md, "Weaving": two fully learned pieces laid on an
// altar make a new one). Built from the same patterns as more.js, so each is one piece of code that makes the light
// game model and the detail model of over a million triangles the bake reads from.
//   tide    Tide Crescent (Io, woven: the Heron-Bill Knife and the Pearl-Shell Bangle). The heron's long grey-blue steel
//           bent into a crescent, a rolling tide line along its bevel, the heron's pearls on the spine and a moon over
//           three waves at the root; the bangle's shell becomes a fluted mother-of-pearl guard and the grip's nacre
//           scales; a pearl rests in the silver crescent pommel.
//   antler  Antler Scythe (Kore, woven: the Wolf's-Tooth Scythe and the Antler Bangle, the Bare Crown's elk antler).
//           The wolf's-tooth blade in smoke-dark steel engraved with antler branches; a snath of Northwood's black pine
//           with amber resin that glows; antler rings and a crown of seven antler points round the collar (the Bare
//           Crown's ring, made small); the wolf's tooth and an antler tine hang together from the collar.
//   noon    Noon Crescent (Io, woven: the Sun-Bronze Knife and the Glass Knife). A full bronze crescent with a band of
//           clear desert glass fused on as its cutting edge, a high sun whose rays run out into the glass, turquoise on
//           the spine; red leather and sand cord on the grip; the rayed sun-disc pommel with a glass bead at its heart.
import { THREE, TAU, V3, lerp, sst, pw, noise, fbm, surf, star, moon, PI, CH, lathe, FACE, hammer, grain, helix, pits, sum, band,
  hbase, paintBone, threadBand } from './bladekit.js';
import { knife, scythe, paint, C2, charm, plate, knifeMicro, ringProf } from './more.js';

// across one face of a blade (bladeSurf's u): 0 at the spine, 1 at the edge; -1 on the rounded spine cap
const sOf = u => u <= FACE ? u / FACE : u <= 2 * FACE ? 1 - (u - FACE) / FACE : -1;
const frac = x => x - Math.floor(x);

// ------------------------------------------------------------------ paints
// mother-of-pearl: cream with soft pink, blue and green sheen in long lenses
const nacre = (P, w, h) => {
  C2(P, w, h, '#e4dde6', '#ffffff', '#b8c6de', '#efd2de');
  P.ink('#bcd8ee', null, k => { k.globalAlpha = 0.35; for (let i = 0; i < 18; i++) { k.beginPath(); k.ellipse(P.R() * w, P.R() * h, 8 + P.R() * 14, 3 + P.R() * 5, P.R() * PI, 0, TAU); k.fill(); } });
  P.ink('#d8f0dc', null, k => { k.globalAlpha = 0.22; for (let i = 0; i < 10; i++) { k.beginPath(); k.ellipse(P.R() * w, P.R() * h, 6 + P.R() * 10, 2 + P.R() * 4, P.R() * PI, 0, TAU); k.fill(); } });
};
// shed elk antler: pale grey-brown with darker grooves running its length, polished paler toward the tips (chart bottom)
const antlerPaint = (tip = 0) => (P, w, h) => {
  hbase(P, w, h); P.base('#a8927a').mottle('#e0d2bc', 30, 40, 0.28).mottle('#5e4a38', 30, 40, 0.22).mottle('#86705a', 20, 20, 0.2);
  P.ink('#4e3c2c', 0.35, k => { k.globalAlpha = 0.55; k.lineWidth = 1; for (let i = 0; i < 30; i++) { const x = P.R() * w; k.beginPath(); k.moveTo(x, 0); for (let y = 0; y <= h; y += 16) k.lineTo(x + Math.sin(y * 0.05 + i) * 2.5, y); k.stroke(); } }, 0.8);
  if (tip) { const g = P.c.createLinearGradient(0, h * (1 - tip), 0, h); g.addColorStop(0, 'rgba(244,236,220,0)'); g.addColorStop(1, 'rgba(246,240,228,0.95)'); P.c.fillStyle = g; P.c.fillRect(-5, h * (1 - tip), w + 10, h * tip + 5); }
};
// Northwood's black pine, its cracks run with amber resin (the resin glows a little: the snath's chart has some emissive)
const blackPine = (P, w, h) => {
  hbase(P, w, h); P.base('#171214').mottle('#2c2224', 40, 40, 0.26).mottle('#060405', 40, 40, 0.3);
  P.ink('#3a2c28', 0.25, k => { k.globalAlpha = 0.6; for (let i = 0; i < 22; i++) { const x = P.R() * w; k.beginPath(); k.moveTo(x, 0); for (let y = 0; y < h; y += 30) k.lineTo(x + Math.sin(y * 0.02 + i) * 3, y); k.stroke(); } }, 0.8);
  P.ink('#e08a26', 0.42, k => { for (let i = 0; i < 26; i++) { const x = P.R() * w, y = P.R() * h, L = 12 + P.R() * 46; k.globalAlpha = 0.55 + P.R() * 0.4; k.lineWidth = 1 + P.R() * 1.8; k.beginPath(); k.moveTo(x, y); k.bezierCurveTo(x + 2, y + L * 0.3, x - 2, y + L * 0.7, x + 1, y + L); k.stroke(); } }, 1.2);
  P.ink('#ffc060', null, k => { for (let i = 0; i < 14; i++) { k.globalAlpha = 0.8; k.beginPath(); k.ellipse(P.R() * w, P.R() * h, 1.5 + P.R() * 2, 3 + P.R() * 4, 0, 0, TAU); k.fill(); } });
};
const glassPaint = (P, w, h) => C2(P, w, h, '#b8c8d8', '#f4faff', '#6a7888');

// ================================================================== Tide Crescent (Io)
const tideWave = v => 0.46 + 0.05 * Math.sin(v * 46) + 0.018 * Math.sin(v * 113);
const tide = knife({
  blade: { len: 0.165, th: 1.15, dir: 1, width: [[0, 0.018], [0.15, 0.025], [0.45, 0.03], [0.75, 0.022], [0.93, 0.009], [1, 0.0005]], h0: 0.0025, h1: 0.0007, r: 0.22, mt: 0.9, e: 0.1,
    // the tide line is also cut faintly into the steel, so it catches the light
    micro: sum(knifeMicro(), (u, v) => { const s = sOf(u); return s < 0.3 || s > 0.62 ? 0 : -Math.exp(-Math.pow((s - tideWave(v)) / 0.016, 2)) * 0.00012; }),
    paint: { base: '#7a8ea6', light: '#b4c8dc', dark: '#3c4e66', bevel: '#c4d8ea', edge: '#f2fbff', flat: 0.5, spine: '#3c4e66',
      engrave: (P, at, F, h, flip) => {
        // the tide line: a pale rolling wave along the top of the bevel, a small curl at every crest
        P.ink('#e2f2ff', 0.4, k => { k.globalAlpha = 0.85; k.lineWidth = 1.4; k.beginPath(); for (let i = 0; i <= 140; i++) { const v = 0.06 + i / 140 * 0.86, [x, y] = at(tideWave(v), v); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke();
          k.lineWidth = 1.1; for (let n = 1; n < 7; n++) { const v = (PI / 2 + n * TAU) / 46; if (v > 0.9) break; const [x, y] = at(tideWave(v) + 0.07, v); k.beginPath(); k.arc(x, y, 3.2, flip ? 0 : PI, flip ? PI * 1.6 : PI * 2.6); k.stroke(); } });
        // the heron's pearls along the spine
        P.ink('#f6f0f6', 0.75, k => { for (let i = 0; i < 7; i++) { const [x, y] = at(0.2, 0.32 + i * 0.085); k.beginPath(); k.arc(x, y, 2.4, 0, TAU); k.fill(); } });
        // the moon over three waves near the bolster (the tide follows the moon)
        const [mx, my] = at(0.32, 0.12);
        P.ink('#24344e', 0.0, k => { k.lineWidth = 1.1; k.beginPath(); k.arc(mx, my, 8, 0, TAU); k.stroke(); });
        P.ink('#e8f4ff', 0.0, k => moon(k, mx, my, 6.2, flip ? PI : 0));
        P.ink('#24344e', 0.0, k => { k.lineWidth = 1; for (let j = 0; j < 3; j++) { k.beginPath(); for (let i = 0; i <= 16; i++) { const [x, y] = at(0.14 + i / 16 * 0.34, 0.2 + j * 0.022 + 0.006 * Math.sin(i * 0.9)); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke(); } });
      } } },
  bolster: { prof: [[0, 0.0001, 0.036], [0.1, 0.0108, 0.036], [0.35, 0.0118, 0.041], [0.6, 0.0098, 0.047], [0.85, 0.0086, 0.052], [1, 0.0001, 0.053]], sz: 0.78,
    paint: (P, w, h) => { paint.silver(P, w, h); P.ink('#f4eef6', 0.8, k => { for (let i = 0; i < 12; i++) { k.beginPath(); k.arc((i + 0.5) * w / 12, h * 0.55, 2.6, 0, TAU); k.fill(); } }); }, r: 0.22, mt: 0.88 },
  // the grip: overlapping nacre scales (the bangle's shell), bound at both ends with sea-blue thread
  grip: { R: [[0, 0.0096], [0.2, 0.0104], [0.5, 0.0114], [0.8, 0.0104], [1, 0.0094]], r: 0.3, mt: 0.2,
    paint: (P, w, h) => { nacre(P, w, h);
      P.ink('#9aa8bc', null, k => { k.globalAlpha = 0.6; k.lineWidth = 0.9; for (let row = 0; row < 9; row++) for (let i = -1; i < 7; i++) { const cx = (i + 0.5 + (row % 2) * 0.5) * w / 6, cy = h * (0.2 + row * 0.6 / 9); k.beginPath(); k.arc(cx, cy, w / 12, 0.1 * PI, 0.9 * PI); k.stroke(); } });
      threadBand(P, -5, w + 5, 0, h * 0.2, 8, '#24466e', '#4a7aa8'); threadBand(P, -5, w + 5, h * 0.8, h, 8, '#24466e', '#4a7aa8'); },
    micro: sum(band((u, v) => { const t = (v - 0.2) / 0.6 * 9, row = Math.floor(t), x = frac(u * 6 + (row % 2) * 0.5) - 0.5; return frac(t + 1.6 * x * x) * 0.00028; }, 0.2, 0.8, 0.004),
      band(helix(8 / 0.2 * 0.2 * 5, 0.00045), 0, 0.2, 0.004), band(helix(8 / 0.2 * 0.2 * 5, 0.00045), 0.8, 1, 0.004)) },
  ferrule: { prof: [[0, 0.0001, -0.069], [0.2, 0.0094, -0.068], [0.5, 0.0108, -0.064], [0.8, 0.0104, -0.059], [1, 0.0001, -0.0575]], paint: paint.silver, r: 0.22, mt: 0.88 },
  pommel: { type: 'crescent', size: 0.0135, paint: paint.silver, r: 0.22, mt: 0.88 },
  extra: (rig, A, root) => {
    // the fluted shell guard: a scallop of mother-of-pearl round the top of the grip, ribs running out to a wavy rim
    const cG = A.chart(200, 64, (P, w, h) => { nacre(P, w, h); P.ink('#a8b4c8', 0.3, k => { k.globalAlpha = 0.7; k.lineWidth = 1; for (let i = 0; i < 14; i++) { const x = (i + 0.5) * w / 14; k.beginPath(); k.moveTo(x, 0); k.lineTo(x, h); k.stroke(); } }); });
    const gp = pw([[0, 0.0001, 0.0385], [0.2, 0.0178, 0.0388], [0.5, 0.0196, 0.0415], [0.8, 0.0178, 0.0442], [1, 0.0001, 0.0445]]);
    rig.add(root, surf((u, v, p) => { const a = u * TAU, [r0, y] = gp(v), r = r0 * (1 + 0.1 * Math.pow(Math.abs(Math.cos(a * 7)), 0.6)); p.set(Math.sin(a) * r, y, Math.cos(a) * r * 0.62); }, 84, 6,
      { wrap: true, flip: true, micro: sum((u, v) => Math.pow(Math.abs(Math.cos(u * TAU * 7)), 3) * 0.00028 * Math.sin(v * PI), pits(28, 6, 0.00006)) }), CH(cG, 0.25, 0.2, undefined, 0.04));
    // a pearl resting in the crescent of the pommel
    const g = new THREE.Group(); g.position.set(-0.0008, -0.0764, 0); root.add(g);
    const cP = A.chart(80, 80, paint.pearl), s = 0.0056;
    rig.add(g, lathe(v => [Math.max(0.0001, s * Math.sin(PI * v)), s * Math.cos(PI * v)], 18, 12, { micro: pits(10, 8, 0.00004) }), CH(cP, 0.12, 0.25, undefined, 0.1));
  },
});

// ================================================================== Antler Scythe (Kore)
const antler = scythe({
  snath: { paint: blackPine, r: 0.75, e: 0.16 },
  // antler slices for rings, knobbled with the pearling on an elk's beam
  rings: { at: [0.1, 0.2, 0.5, 0.62, 0.86, 0.93], paint: antlerPaint(0), prof: i => ringProf(0.0192 + (i % 2) * 0.0012, 0.012),
    micro: sum((u, v) => Math.pow(Math.max(0, noise(u * 26, v * 7) - 0.42) / 0.58, 1.4) * 0.0011, grain(6, 3, 0.0002)), r: 0.62 },
  lash: { at: [0.36, 0.75], paint: (P, w, h) => threadBand(P, -5, w + 5, 0, h, 9) },
  nib: { paint: antlerPaint(0.4) },
  collar: { paint: antlerPaint(0), mt: 0, r: 0.6, micro: sum((u, v) => Math.pow(Math.max(0, noise(u * 30, v * 9) - 0.45) / 0.55, 1.5) * 0.0012, grain(6, 6, 0.0002)) },
  blade: { len: 0.78, droop: 0.27, teethFn: v => v < 0.12 || v > 0.9 ? 0 : 0.0115 * Math.pow(Math.max(0, 1 - frac((v - 0.12) * 10) * 1.5), 1.6), nv: 120, r: 0.42, mt: 0.82,
    paint: { base: '#34303a', light: '#4e4852', dark: '#141218', bevel: '#9a96a0', edge: '#f2efe8', flat: 0.6, spine: '#141218',
      engrave: (P, at, F, h, flip) => {
        // antler branches cut along the blade in bone white: a main beam with tines reaching back toward the spine
        P.ink('#ddd0b6', 0.0, k => { k.globalAlpha = 0.9; k.lineWidth = 1.6; k.beginPath(); for (let i = 0; i <= 60; i++) { const v = 0.08 + i / 60 * 0.7, [x, y] = at(0.26 + 0.03 * Math.sin(v * 9), v); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke();
          k.lineWidth = 1.1; for (let j = 0; j < 6; j++) { const v = 0.14 + j * 0.105; let [x, y] = at(0.26 + 0.03 * Math.sin(v * 9), v); k.beginPath(); k.moveTo(x, y); const [x1, y1] = at(0.15, v + 0.03), [x2, y2] = at(0.07, v + 0.075); k.quadraticCurveTo(x1, y1, x2, y2); k.stroke(); } });
        // the Bare Crown's ring of points near the collar
        const [cx, cy] = at(0.3, 0.05);
        P.ink('#ddd0b6', 0.0, k => { k.lineWidth = 1.1; k.beginPath(); k.arc(cx, cy, 6, 0, TAU); k.stroke(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.beginPath(); k.moveTo(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7); k.lineTo(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11); k.stroke(); } });
        // and three of the wolf's-tooth chevrons near the tip, from the scythe it was woven from
        P.ink('#6a6670', 0.0, k => { k.lineWidth = 1.1; for (let i = 0; i < 3; i++) { const [x, y] = at(0.22, 0.83 + i * 0.04); k.beginPath(); k.moveTo(x - 4, y - 3); k.lineTo(x, y + 3); k.lineTo(x + 4, y - 3); k.stroke(); } });
      } } },
  extra: (rig, A, root, K) => {
    const top = K.top, cTi = A.chart(320, 220, antlerPaint(0.45)), cB = A.chart(220, 40, antlerPaint(0));
    // the burr: a knobbled ring where the crown grows out of the collar
    rig.add(root, surf((u, v, p) => { const a = u * TAU, b = v * TAU, R = 0.023, t = 0.0048; p.set(top.x + (R + Math.cos(b) * t) * Math.cos(a), top.y + 0.012 + Math.sin(b) * t * 0.8, (R + Math.cos(b) * t) * Math.sin(a)); }, 36, 8,
      { wrap: true, micro: sum((u, v) => Math.pow(Math.max(0, noise(u * 40, v * 6) - 0.35) / 0.65, 1.2) * 0.0016, grain(8, 4, 0.0002)) }), CH(cB, 0.6, 0));
    // the crown: seven antler points round the collar, long and short in turn, curving out and up, their tips turning in
    const N = 7;
    for (let i = 0; i < N; i++) {
      const a = (i + 0.5) / N * TAU + 0.2, L = i % 2 ? 0.72 : 1, ca = Math.cos(a), sa = Math.sin(a), at = (r, y, tw = 0) => V3(top.x + ca * r - sa * tw, top.y + y, sa * r + ca * tw);
      const curve = new THREE.CatmullRomCurve3([at(0.021, 0.012), at(0.036, 0.022, 0.002), at(0.05, 0.04 * L, 0.004), at(0.055, 0.058 * L, 0.004), at(0.049, 0.072 * L, 0.002)], false, 'centripetal');
      const fr = curve.computeFrenetFrames(48, false), c = V3(), na = V3(), nb = V3(), sub = [(i % 4) / 4, Math.floor(i / 4) / 2, (i % 4 + 1) / 4, (Math.floor(i / 4) + 1) / 2];
      rig.add(root, surf((u, v, p) => { curve.getPointAt(v, c); const j = Math.min(47, Math.floor(v * 48)); na.copy(fr.normals[j]); nb.copy(fr.binormals[j]); const r = lerp(0.0074, 0.0011, Math.pow(v, 0.75)), q = u * TAU; p.copy(c).addScaledVector(na, Math.cos(q) * r).addScaledVector(nb, Math.sin(q) * r * 0.86); },
        10, 20, { wrap: true, flip: true, micro: (u, v) => (-Math.pow(Math.abs(Math.sin(u * PI * 5 + v * 2)), 12) * 0.00045 + fbm(u * 6, v * 20, 2) * 0.00018 + Math.pow(Math.max(0, noise(u * 12, v * 30) - 0.5) / 0.5, 1.5) * 0.0006) * (1 - v * 0.8) }), CH(cTi, 0.55, 0, sub));
    }
    // the wolf's tooth, and beside it a shed antler tine, on red thread from the collar (Kindred: the two kept together)
    charm(rig, A, root, [top.x - 0.006, top.y - 0.11, 0.022], [[0, 0.0001, 0.0], [0.1, 0.0045, -0.002], [0.4, 0.006, -0.012], [0.75, 0.0042, -0.026], [1, 0.0001, -0.038]], (P, w, h) => paintBone(P, w, h, { base: '#e8dcc8' }), { hang: 0.03, r: 0.45, rot: 0.15 });
    charm(rig, A, root, [top.x + 0.01, top.y - 0.1, 0.03], [[0, 0.0001, 0.0], [0.08, 0.0036, -0.002], [0.45, 0.0028, -0.02], [0.85, 0.0012, -0.04], [1, 0.0001, -0.044]], antlerPaint(0.5), { hang: 0.024, r: 0.55, rot: -0.25 });
  },
});

// ================================================================== Noon Crescent (Io)
const noonMicro = (u, v) => {
  const s = sOf(u); if (s < 0) return 0;
  const bronze = band(hammer(5, 22, 0.0002), 0, 0.92)(u, v) * (1 - sst(0.44, 0.5, s));
  const seam = -Math.exp(-Math.pow((s - 0.5) / 0.012, 2)) * 0.00016;
  const f = fbm(u * 8, v * 18, 2) * 6, glassF = -Math.pow(frac(f), 2.4) * 0.0004 * sst(0.52, 0.58, s);
  return bronze + seam + glassF;
};
const noon = knife({
  blade: { len: 0.16, th: 1.5, dir: 1, width: [[0, 0.021], [0.15, 0.031], [0.45, 0.039], [0.75, 0.029], [0.93, 0.012], [1, 0.0005]], h0: 0.0028, h1: 0.0009, r: 0.16, mt: 0.9, e: 0.22,
    micro: noonMicro,
    paint: { base: '#c08a40', light: '#f0c070', dark: '#7a5020', bevel: '#dbe7f2', edge: '#ffffff', flat: 0.5, spine: '#7a5020',
      engrave: (P, at, F, h, flip) => {
        // the glass edge: noon light held inside it, flake ripples on its faces, a dark seam where it is fused to the bronze
        P.ink('#ffe6a8', null, k => { k.globalAlpha = 0.45; k.lineWidth = 3; k.beginPath(); for (let i = 0; i <= 50; i++) { const [x, y] = at(0.78, 0.06 + i / 50 * 0.88); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke(); });
        P.ink('#ffffff', null, k => { k.globalAlpha = 0.3; k.lineWidth = 1; for (let i = 0; i < 24; i++) { const [x, y] = at(0.56 + P.R() * 0.4, 0.04 + P.R() * 0.9); k.beginPath(); k.arc(x, y, 4 + P.R() * 7, 0, PI * 0.7); k.stroke(); } });
        P.ink('#4a2a10', 0.25, k => { k.lineWidth = 1.3; k.beginPath(); for (let i = 0; i <= 60; i++) { const [x, y] = at(0.5, 0.03 + i / 60 * 0.94); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke(); });
        // the high sun near the bolster, its rays running out across the bronze and into the glass
        const [sx, sy] = at(0.27, 0.19);
        P.ink('#6a3a10', 0.0, k => { k.lineWidth = 1.2; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, L = i % 2 ? 13 : 26; k.beginPath(); k.moveTo(sx + Math.cos(a) * 8, sy + Math.sin(a) * 8); k.lineTo(sx + Math.cos(a) * L, sy + Math.sin(a) * L); k.stroke(); } k.beginPath(); k.arc(sx, sy, 7, 0, TAU); k.stroke(); });
        P.ink('#fff0b8', 0.7, k => { k.beginPath(); k.arc(sx, sy, 5, 0, TAU); k.fill(); });
        // turquoise along the spine, from the sun temple
        P.ink('#3ab0a8', 0.75, k => { for (let i = 0; i < 6; i++) { const [a, b] = at(0.13, 0.38 + i * 0.09); k.beginPath(); k.arc(a, b, 2.5, 0, TAU); k.fill(); } });
      } } },
  bolster: { prof: [[0, 0.0001, 0.036], [0.1, 0.0114, 0.036], [0.35, 0.0126, 0.041], [0.6, 0.0104, 0.047], [0.85, 0.009, 0.052], [1, 0.0001, 0.053]], sz: 0.78,
    paint: (P, w, h) => { paint.bronze(P, w, h); P.ink('#ffe0a0', 0.85, k => { for (let i = 0; i < 12; i++) star(k, (i + 0.5) * w / 12, h * 0.55, 4, 12, 0.5); }); }, e: 0.04 },
  // red leather from the sun knife, a band of the glass knife's sand cord in the middle, turquoise beads at both ends
  grip: { R: [[0, 0.0098], [0.2, 0.0106], [0.35, 0.0112], [0.5, 0.0118], [0.65, 0.0112], [0.8, 0.0106], [1, 0.0096]],
    paint: (P, w, h) => { paint.redLeather(P, w, h); threadBand(P, -5, w + 5, h * 0.36, h * 0.64, 7, '#b8986a', '#e8cca0');
      P.ink('#3ab0a8', 0.85, k => { for (const y of [0.15, 0.85]) for (let i = 0; i < 6; i++) { k.beginPath(); k.arc((i + 0.5) * w / 6, h * y, 4, 0, TAU); k.fill(); } }); },
    micro: sum(band(helix(7 / 0.28 * 0.28 * 3.6, 0.0005), 0.36, 0.64, 0.006), (u, v) => { const d = Math.min(Math.hypot(frac(u * 6) - 0.5, (v - 0.15) * 5.4), Math.hypot(frac(u * 6) - 0.5, (v - 0.85) * 5.4)); return d < 0.22 ? 0.0008 * Math.sqrt(1 - (d / 0.22) ** 2) : grain(5, 20, 0.0001)(u, v); }) },
  ferrule: { prof: [[0, 0.0001, -0.069], [0.2, 0.0094, -0.068], [0.5, 0.0108, -0.064], [0.8, 0.0104, -0.059], [1, 0.0001, -0.0575]], paint: paint.bronze },
  pommel: { type: 'disc', size: 0.015, rays: 12, th: 0.0035, paint: paint.bronze, e: 0.05 },
  extra: (rig, A, root) => { // a bead of the desert's glass set through the heart of the sun disc
    const g = new THREE.Group(); g.position.set(0, -0.069 - 0.015, 0); root.add(g);
    const c = A.chart(80, 80, glassPaint), s = 0.0054;
    rig.add(g, lathe(v => [Math.max(0.0001, s * Math.sin(PI * v)), s * Math.cos(PI * v)], 18, 12, { micro: pits(10, 8, 0.00004) }), CH(c, 0.06, 0.85, undefined, 0.35));
  },
});

// name -> builder, and the atlas sheet it is painted on (with the blades it is woven from)
export const WOVEN = { tide: [tide, 'mid'], antler: [antler, 'mid'], noon: [noon, 'far'] };
