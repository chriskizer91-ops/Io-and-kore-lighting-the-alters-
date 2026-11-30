// The rest of the witches' blades (docs/lore/4-things-to-find.md, docs/assets.md section 4).
// Built from three patterns, each made the same way as the first blades (one code, a light game model and a
// detailed source model for the bake):
//   knife(o)    Io's knives: a blade on a centre arc (or straight), bolster, grip, pommel, and any extra parts
//   sickle(o)   a sickle head and its grip, for Kore's sickles (they grow with the same haft segments)
//   scythe(o)   Kore's scythes: an S-curved snath with bindings, a grip peg, a collar and a long blade
// Home Isle:      moonsilver (Io), cinder (Io, woven), briar + briargrip (Kore)
// Regions 2 to 6: heronbill, bogoak, acorn (Io), wolftooth, reaper (Kore)
// Regions 7 to 11: seaglass, sunbronze, glass, firstcrescent (Io), frost, hollow (Kore)
// (the three woven blades the lore proposes, tide, antler and noon, are in woven.js and use these same patterns)
// Glow: a chart's emissive share (CH's last number) lights its painted colour, so dark steel stays dark and only the
// bright parts painted on it (ember cracks, star specks, ice, the Heartfire) shine.
import { THREE, LOD, TAU, V3, lerp, sst, pw, noise, fbm, surf, star, moon, PI, PAL, CH, lathe, bar, curveBar, FACE, bladeSurf, grind, brassRound,
  hammer, grindLines, grain, helix, crossWrap, stitches, pits, sum, band, hbase, paintBlade, paintBone, paintBrass, paintLeather, threadBand } from './bladekit.js';

const mk = (root, x, y, z = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); root.add(o); return o; };
const knifeMicro = (n = 22) => sum(band(hammer(5, n, 0.00022), 0, 0.9), (u, v) => (u > FACE * 0.55 && u < FACE * 1.45 ? grindLines(260, 0.00005)(u, v) : 0));

// ------------------------------------------------------------------ paints for the new materials
const C2 = (P, w, h, base, a, b, c) => { hbase(P, w, h); P.base(base); if (a) P.mottle(a, 34, 34, 0.22); if (b) P.mottle(b, 34, 40, 0.2); if (c) P.mottle(c, 20, 20, 0.15); };
const paint = {
  copper: (P, w, h) => C2(P, w, h, '#a8563a', '#d8875e', '#5a2a1e', '#3f6a58'),
  bronze: (P, w, h) => C2(P, w, h, '#b07a3a', '#e0b060', '#5e3a18'),
  silver: (P, w, h) => C2(P, w, h, '#c8ccd8', '#f0f2f8', '#7c8296'),
  iron: (P, w, h) => C2(P, w, h, '#3c383c', '#5e5860', '#1c1a1e', '#5a3a2a'),
  pearl: (P, w, h) => { C2(P, w, h, '#e8e2ea', '#ffffff', '#c8c0d8', '#f0d8e0'); },
  moonstone: (P, w, h) => { C2(P, w, h, '#d8e0f0', '#ffffff', '#a8b8e0'); P.ink('#c8d8ff', 0.5, k => { k.globalAlpha = 0.5; for (let i = 0; i < 6; i++) { k.beginPath(); k.arc(P.R() * w, P.R() * h, 6 + P.R() * 8, 0, TAU); k.fill(); } }); },
  enamel: (P, w, h) => { C2(P, w, h, '#24408a', '#3a5cb0', '#14204a'); P.ink('#d8dceb', 0.75, k => { k.lineWidth = 1.4; const p = h / 7; for (let i = -1; i < 8; i++) { k.beginPath(); k.moveTo(-5, i * p); k.lineTo(w + 5, i * p + p); k.stroke(); } }); },
  turquoise: (P, w, h) => { C2(P, w, h, '#3aa8a0', '#7ad8c8', '#1a6a68'); P.ink('#2a2420', 0.2, k => { k.globalAlpha = 0.6; for (let i = 0; i < 14; i++) { k.beginPath(); k.moveTo(P.R() * w, P.R() * h); k.lineTo(P.R() * w, P.R() * h); k.stroke(); } }, 0.8); },
  bogoak: (P, w, h) => { hbase(P, w, h); P.base('#141012').mottle('#2a2224', 30, 40, 0.25).mottle('#060406', 30, 40, 0.3); P.ink('#3a3034', 0.25, k => { k.globalAlpha = 0.6; for (let i = 0; i < 26; i++) { const x = P.R() * w; k.beginPath(); k.moveTo(x, 0); k.bezierCurveTo(x + 5, h * 0.3, x - 5, h * 0.6, x + 3, h); k.stroke(); } }, 0.7); },
  oak: (P, w, h) => { hbase(P, w, h); P.base('#6a4a2c').mottle('#8a6a40', 30, 40, 0.25).mottle('#3a2616', 30, 40, 0.25); P.ink('#3a2616', 0.25, k => { k.globalAlpha = 0.6; for (let i = 0; i < 22; i++) { const x = P.R() * w; k.beginPath(); k.moveTo(x, 0); k.bezierCurveTo(x + 4, h * 0.3, x - 4, h * 0.6, x + 2, h); k.stroke(); } }, 0.8); },
  thornwood: (P, w, h) => { hbase(P, w, h); P.base('#3a3020').mottle('#5a4a2a', 30, 40, 0.22).mottle('#1e180e', 30, 40, 0.3).mottle('#3a4a26', 20, 30, 0.2); P.ink('#1e180e', 0.2, k => { k.globalAlpha = 0.6; for (let i = 0; i < 18; i++) { const x = P.R() * w; k.beginPath(); k.moveTo(x, 0); k.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.6, x + 3, h); k.stroke(); } }, 0.8); },
  driftwood: (P, w, h) => { hbase(P, w, h); P.base('#9a9088').mottle('#c8beb2', 30, 40, 0.25).mottle('#5a524c', 30, 40, 0.22); P.ink('#4a4440', 0.2, k => { k.globalAlpha = 0.6; for (let i = 0; i < 24; i++) { const x = P.R() * w; k.beginPath(); k.moveTo(x, 0); k.bezierCurveTo(x + 7, h * 0.3, x - 7, h * 0.6, x + 4, h); k.stroke(); } }, 0.8); },
  ash: (P, w, h) => { hbase(P, w, h); P.base('#b89a70').mottle('#d8bc90', 40, 40, 0.25).mottle('#7a6040', 40, 40, 0.2); P.ink('#7a6040', 0.25, k => { k.globalAlpha = 0.5; for (let i = 0; i < 22; i++) { const x = P.R() * w; k.beginPath(); k.moveTo(x, 0); for (let y = 0; y < h; y += 30) k.lineTo(x + Math.sin(y * 0.02 + i) * 3, y); k.stroke(); } }, 0.8); },
  charred: (P, w, h) => { hbase(P, w, h); P.base('#1a1616').mottle('#2e2826', 40, 40, 0.3).mottle('#080606', 40, 40, 0.3); P.ink('#3a2a24', 0.2, k => { k.globalAlpha = 0.7; for (let i = 0; i < 160; i++) { const x = P.R() * w, y = P.R() * h; k.fillRect(x, y, 3 + P.R() * 6, 1.2); } }, 0.6); },
  birch: (P, w, h) => { hbase(P, w, h); P.base('#e4e0da').mottle('#ffffff', 40, 40, 0.25).mottle('#b8b4b0', 40, 40, 0.2); P.ink('#2a2624', 0.25, k => { for (let i = 0; i < 50; i++) { k.globalAlpha = 0.5 + P.R() * 0.4; k.fillRect(P.R() * w, P.R() * h, 4 + P.R() * 14, 1.5 + P.R() * 2); } }, 0.5); },
  rootwood: (P, w, h) => { hbase(P, w, h); P.base('#d8ccb8').mottle('#f0e8d8', 40, 40, 0.25).mottle('#a89880', 40, 40, 0.2); P.ink('#8a7a68', 0.25, k => { k.globalAlpha = 0.5; for (let i = 0; i < 20; i++) { const x = P.R() * w; k.beginPath(); k.moveTo(x, 0); for (let y = 0; y < h; y += 24) k.lineTo(x + Math.sin(y * 0.03 + i * 2) * 5, y); k.stroke(); } }, 0.8); },
  straw: (P, w, h) => { hbase(P, w, h); P.base('#d8b058').mottle('#f0d080', 30, 30, 0.25).mottle('#9a7430', 30, 30, 0.25); P.ink('#a87e34', 0.3, k => { k.lineWidth = 1.6; const p = h / 10; for (let i = -1; i < 11; i++) { k.beginPath(); k.moveTo(-5, i * p); k.lineTo(w / 2, i * p + p * 0.5); k.lineTo(w + 5, i * p); k.stroke(); } }, 0.8); },
  rope: (P, w, h) => { hbase(P, w, h); P.base('#8a7454').mottle('#b09a70', 30, 30, 0.25).mottle('#4a3c28', 30, 30, 0.25); P.ink('#3a3020', 0.25, k => { k.lineWidth = 1.5; const p = h / 12; for (let i = -1; i < 13; i++) { k.beginPath(); k.moveTo(-5, i * p); k.lineTo(w + 5, i * p + p); k.stroke(); } }, 0.8); },
  sand: (P, w, h) => { hbase(P, w, h); P.base('#c8a878').mottle('#e8cca0', 30, 30, 0.25).mottle('#8a7050', 30, 30, 0.25); P.ink('#6a5034', 0.25, k => { k.lineWidth = 1.4; const p = h / 9; for (let i = -1; i < 10; i++) { k.beginPath(); k.moveTo(-5, i * p); k.lineTo(w + 5, i * p + p * 0.8); k.stroke(); } }, 0.8); },
  redLeather: (P, w, h) => { paintLeather(P, w, h, '#7a3024'); },
  ice: (P, w, h) => { C2(P, w, h, '#a8d0f0', '#e8f8ff', '#5a90c8'); P.ink('#ffffff', 0.7, k => { k.globalAlpha = 0.7; k.lineWidth = 0.8; for (let i = 0; i < 30; i++) { const x = P.R() * w, y = P.R() * h, r = 3 + P.R() * 6; for (let j = 0; j < 3; j++) { const a = j * PI / 3; k.beginPath(); k.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); k.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); k.stroke(); } } }); },
  bone: (P, w, h) => paintBone(P, w, h),
  brass: (P, w, h) => paintBrass(P, w, h),
  leather: (P, w, h) => paintLeather(P, w, h, PAL.leatherK),
};
// a band of wrap (thread, wire, rope) painted over part of a grip chart
const wrapBand = (col, colL, turns, cross) => (P, w, h, y0, y1) => threadBand(P, -5, w + 5, y0 * h, y1 * h, turns, col, colL, cross);

// ------------------------------------------------------------------ knife(o): Io's knives
// o.blade: len, th (total turn; 0 = straight), dir (+1 curves back over the spine, the herb knife's crescent;
//   -1 curves forward), width [[v, w]...], spineK (share of the width behind the centre line), h0/h1 (thickness),
//   paint (paintBlade colours + engrave), r/mt/e, micro, edgeFn(v)/spineFn(v) (extra metres out: teeth, lobes, thorns),
//   cw/ch (chart size), nu/nv
// o.bolster / o.ferrule: { prof [[v, r, y]...], sz, paint, r, mt, e } ; o.grip: { y0, y1, R [[v, r]...], ratio, paint, micro, r, mt }
// o.pommel: { type 'ball' | 'acorn' | 'ring' | 'crescent' | 'disc', at (y of its top), size, paint, r, mt, e }
// o.extra(rig, A, root, K): more parts. Marks: grip, base, tip, mid; the blade is on its own group (bladeG).
export function knife(o) {
  return (rig, A, root) => {
    const B = o.blade, bg = new THREE.Group(); bg.name = 'mk_bladeG'; root.add(bg);
    const yB = B.yB ?? 0.052, v0 = 0.05, yN = yB - 0.009, L = B.len, th = B.th || 0, dir = B.dir ?? 1, R = th > 1e-3 ? L / th : 0;
    const C = v => { if (v < v0) return [0, lerp(yN, yB, v / v0)]; const s = (v - v0) / (1 - v0); if (!R) return [0, yB + s * L]; const a = s * th; return [-dir * (R - R * Math.cos(a)), yB + R * Math.sin(a)]; };
    const En = v => { if (!R) return [1, 0]; const a = Math.max(0, v - v0) / (1 - v0) * th; return [Math.cos(a), dir * Math.sin(a)]; };
    const Wd = pw(B.width), kS = B.spineK ?? 0.36, eF = B.edgeFn || (() => 0), sF = B.spineFn || (() => 0);
    const spine = v => { const c = C(v), n = En(v), d = Wd(v)[0] * kS + sF(v); return [c[0] - n[0] * d, c[1] - n[1] * d]; };
    const edge = v => { const c = C(v), n = En(v), d = Wd(v)[0] * (1 - kS) + eF(v); return [c[0] + n[0] * d, c[1] + n[1] * d]; };
    const H = v => lerp(B.h0 ?? 0.0024, B.h1 ?? 0.0007, Math.pow(v, 0.8));
    const cB = A.chart(B.cw ?? 200, B.ch ?? 540, (P, w, h) => paintBlade(P, w, h, B.paint));
    rig.add(bg, bladeSurf(spine, edge, B.half ? B.half(H) : grind(H, B.paint.flat ?? 0.55, 0.05), B.nu ?? 22, B.nv ?? 28, { micro: B.micro || knifeMicro() }), CH(cB, B.r ?? 0.28, B.mt ?? 0.9, undefined, B.e ?? 0));
    const lp = (q, def) => { if (q === null) return; q = q || def; const c = A.chart(q.cw ?? 160, q.ch ?? 56, q.paint || paint.brass); rig.add(root, lathe(pw(q.prof), q.nu ?? 22, q.nv ?? 8, { sz: q.sz ?? 0.8, micro: q.micro || pits(20, 8, 0.0001) }), CH(c, q.r ?? 0.32, q.mt ?? 0.75, undefined, q.e ?? 0)); };
    lp(o.bolster, { prof: [[0, 0.0001, yB - 0.016], [0.1, 0.0108, yB - 0.016], [0.35, 0.0118, yB - 0.011], [0.6, 0.0098, yB - 0.005], [0.85, 0.0085, yB], [1, 0.0001, yB + 0.001]], sz: 0.78 });
    const G = o.grip, gR = pw(G.R), gc = A.chart(G.cw ?? 180, G.ch ?? 280, G.paint);
    rig.add(root, bar(G.y0 ?? -0.058, G.y1 ?? (yB - 0.016), (v, a) => { const r = gR(v)[0]; return [r, r * (G.ratio ?? 0.8)]; }, G.nu ?? 20, G.nv ?? 22, { micro: G.micro || grain(6, 30, 0.00012) }), CH(gc, G.r ?? 0.6, G.mt ?? 0, undefined, G.e ?? 0));
    lp(o.ferrule, { prof: [[0, 0.0001, (G.y0 ?? -0.058) - 0.011], [0.2, 0.0094, (G.y0 ?? -0.058) - 0.01], [0.5, 0.0108, (G.y0 ?? -0.058) - 0.006], [0.8, 0.0104, (G.y0 ?? -0.058) - 0.001], [1, 0.0001, (G.y0 ?? -0.058) + 0.0005]] });
    if (o.pommel) pommel(rig, A, root, o.pommel, (G.y0 ?? -0.058) - 0.011);
    const K = { C, En, spine, edge, yB };
    if (o.extra) o.extra(rig, A, root, K);
    return { grip: mk(root, 0, 0), base: mk(root, ...C(0.12)), tip: mk(root, ...C(1)), mid: mk(root, ...C(0.5)), len: (G.y1 ?? yB) - (G.y0 ?? -0.058) + L + 0.03 };
  };
}
function pommel(rig, A, root, q, top) {
  const c = A.chart(q.cw ?? 120, q.ch ?? 120, q.paint || paint.brass), s = q.size ?? 0.012, at = q.at ?? top, sp = CH(c, q.r ?? 0.3, q.mt ?? 0.75, undefined, q.e ?? 0);
  if (q.type === 'ball') rig.add(root, lathe(v => [Math.max(0.0001, s * Math.sin(PI * v)), at - s - s * Math.cos(PI * v)], 20, 14, { sz: q.sz ?? 1, micro: q.micro || pits(14, 10, 0.00008) }), sp);
  else if (q.type === 'acorn') { // the nut below, its scaly cap on top
    rig.add(root, lathe(v => [Math.max(0.0001, s * 0.85 * Math.pow(Math.sin(PI * v * 0.5 + 0.0001), 0.7) * (v < 0.15 ? v / 0.15 : 1)), at - s * 2.1 + v * s * 1.5], 18, 12, { micro: grain(8, 6, 0.0001) }), CH(c, 0.5, 0, [0, 0, 1, 0.55]));
    rig.add(root, lathe(v => [Math.max(0.0001, s * (0.95 + 0.1 * Math.sin(v * PI)) * Math.sin(Math.min(1, v * 1.15) * PI * 0.5 + PI * 0.5 * (v > 0.87 ? (v - 0.87) / 0.13 : 0))), at - s * 0.9 + v * s * 0.9], 18, 10, { micro: (u, v) => -Math.pow(Math.abs(Math.sin(u * PI * 14 + v * 9)) * Math.abs(Math.sin(v * PI * 6)), 3) * 0.0004 }), CH(c, 0.7, 0, [0, 0.55, 1, 1]));
  } else if (q.type === 'ring') rig.add(root, surf((u, v, p) => { const a = u * TAU, b = v * TAU, R = s, t = s * 0.24; p.set((R + Math.cos(a) * t) * Math.cos(b), at - R - t + (R + Math.cos(a) * t) * Math.sin(b), Math.sin(a) * t); }, 10, 36, { wrap: true, micro: pits(10, 40, 0.00008) }), sp);
  else if (q.type === 'disc') plate(rig, root, [0, at - s], s, q.th ?? 0.004, q.rays || 0, q.inner ?? 0.72, CH(c, q.r ?? 0.3, q.mt ?? 0.75, [0, 0, 0.5, 1], q.e ?? 0), CH(c, q.r ?? 0.3, q.mt ?? 0.75, [0.5, 0, 1, 1], q.e ?? 0));
  else if (q.type === 'crescent') { const pr = s, pc = [0, at - pr * 0.55];
    rig.add(root, bladeSurf(v => { const a = -0.15 * PI + v * 1.3 * PI; return [pc[0] + Math.cos(a + PI / 2) * pr, pc[1] + Math.sin(a + PI / 2) * pr * 0.9]; },
      v => { const a = -0.15 * PI + v * 1.3 * PI, k = Math.sin(v * PI); return [pc[0] + Math.cos(a + PI / 2) * pr * (1 - 0.45 * k), pc[1] + 0.004 * k + Math.sin(a + PI / 2) * pr * 0.9 * (1 - 0.45 * k)]; },
      brassRound(v => 0.0034 * (0.4 + 0.6 * Math.sin(v * PI))), 14, 20, { roundEdge: true, flip: false, micro: pits(10, 30, 0.00008) }), sp); }
}
// a flat plate whose rim follows `rays` points (10 = the ten-pointed star, 12 = a sun), domed on both faces; spF and spB
// are the two faces' patches (one half of the chart each, so the bake never mixes them)
function plate(rig, g, at, s, th, rays, inner, spF, spB, z = 0) {
  const R = (a, v) => s * (rays ? lerp(inner, 1, Math.pow(0.5 + 0.5 * Math.cos(a * rays), 1.6)) : 1) * Math.sin(v * PI / 2 + 0.0001);
  rig.add(g, surf((u, v, p) => { const a = u * TAU, r = R(a, v); p.set(at[0] + Math.sin(a) * r, at[1] + Math.cos(a) * r, z + th * Math.cos(v * PI / 2)); }, Math.max(32, rays * 8), 6, { wrap: true, micro: pits(30, 8, 0.0001), flip: true }), spF);
  rig.add(g, surf((u, v, p) => { const a = u * TAU, r = R(a, v); p.set(at[0] + Math.sin(a) * r, at[1] + Math.cos(a) * r, z - th * Math.cos(v * PI / 2)); }, Math.max(32, rays * 8), 6, { wrap: true, micro: pits(30, 8, 0.0001) }), spB);
}

// ------------------------------------------------------------------ sickle(o): Kore's sickles (head + grip)
// head(o) -> builder of the hook blade and collar; grip(o) -> builder of the handle, ring and charms. Same frames as the
// Moon Sickle (models.js): head y = 0 sits on the haft, the hand holds the grip at y = 0.
export function sickleHead(o) {
  return (rig, A, root) => {
    const Rc = o.Rc ?? 0.088, O = [Rc + 0.004, 0.05], th1 = o.th1 ?? 2.35, v0 = 0.12, yN = -0.012;
    const C = v => { if (v < v0) return [O[0] - Rc, lerp(yN, O[1], v / v0)]; const t = (v - v0) / (1 - v0) * th1; return [O[0] - Rc * Math.cos(t), O[1] + Rc * Math.sin(t)]; }, In = v => { const t = Math.max(0, v - v0) / (1 - v0) * th1; return [Math.cos(t), -Math.sin(t)]; };
    const Wd = pw(o.width || [[0, 0.022], [0.12, 0.026], [0.25, 0.034], [0.5, 0.036], [0.75, 0.026], [0.92, 0.011], [1, 0.0006]]), sF = o.spineFn || (() => 0);
    const spine = v => { const c = C(v), n = In(v), w = Wd(v)[0] * 0.42 + sF(v); return [c[0] - n[0] * w, c[1] - n[1] * w]; };
    const edge = v => { const c = C(v), n = In(v), w = Wd(v)[0] * 0.58; return [c[0] + n[0] * w, c[1] + n[1] * w]; };
    const H = v => lerp(0.0028, 0.0008, Math.pow(v, 0.7));
    const cB = A.chart(200, 620, (P, w, h) => paintBlade(P, w, h, o.paint));
    rig.add(root, bladeSurf(spine, edge, grind(H, o.paint.flat ?? 0.6, 0.05), 22, o.nv ?? 32, { micro: o.micro || sum(band(hammer(5, 28, 0.00025), 0.05, 0.95), (u, v) => (u > FACE * 0.6 && u < FACE * 1.4 ? grindLines(300, 0.00005)(u, v) : 0)) }), CH(cB, o.r ?? 0.34, o.mt ?? 0.9, undefined, o.e ?? 0));
    const cC = A.chart(200, 64, o.collarPaint || paint.brass);
    rig.add(root, lathe(pw([[0, 0.0001, -0.03], [0.1, 0.0138, -0.03], [0.4, 0.0152, -0.012], [0.6, 0.0148, 0.004], [0.85, 0.0128, 0.014], [1, 0.0001, 0.016]]), 30, 10, { micro: o.collarMicro || pits(30, 10, 0.0001) }), CH(cC, 0.4, o.collarMt ?? 0.6));
    if (o.extra) o.extra(rig, A, root, { C, In, spine, edge });
    return { base: mk(root, 0.012, 0.03), tip: mk(root, ...C(1)), mid: mk(root, ...C(0.55)), hookAt: mk(root, ...C(0.5)), len: 0.3 };
  };
}
export function sickleGrip(o) {
  return (rig, A, root) => {
    const cG = A.chart(180, 300, o.paint), r = pw([[0, 0.0118], [0.15, 0.0124], [0.5, 0.0128], [0.85, 0.0124], [1, 0.0132]]);
    rig.add(root, bar(-0.075, 0.075, (v, a) => { const q = r(v)[0]; return [q, q * 0.92]; }, 20, 24, { micro: o.micro || grain(5, 20, 0.0001) }), CH(cG, o.r ?? 0.8, 0));
    const cB = A.chart(160, 48, o.capPaint || paint.brass);
    rig.add(root, lathe(pw([[0, 0.0001, 0.073], [0.25, 0.0138, 0.074], [0.75, 0.0138, 0.084], [1, 0.0001, 0.086]]), 24, 6, { micro: pits(24, 6, 0.0001) }), CH(cB, 0.4, 0.6, [0, 0, 0.5, 1]));
    rig.add(root, lathe(pw([[0, 0.0001, -0.09], [0.3, 0.0122, -0.088], [0.7, 0.0138, -0.08], [1, 0.0001, -0.074]]), 24, 6, { micro: pits(24, 6, 0.0001) }), CH(cB, 0.4, 0.6, [0.5, 0, 1, 1]));
    const cR = A.chart(160, 40, o.capPaint || paint.brass);
    rig.add(root, surf((u, v, p) => { const a = u * TAU, b = v * TAU, R = 0.016, q = 0.0034; p.set((R + Math.cos(a) * q) * Math.cos(b), -0.104 + (R + Math.cos(a) * q) * Math.sin(b), Math.sin(a) * q); }, 10, 36, { wrap: true, micro: pits(10, 40, 0.00008) }), CH(cR, 0.35, 0.6));
    const K = {}; if (o.extra) o.extra(rig, A, root, K);
    return { top: mk(root, 0, 0.086), ...(K.marks || {}) };
  };
}

// ------------------------------------------------------------------ scythe(o): Kore's scythes
// o.snath: { pts, r0, r1, paint, r } ; o.rings: { at [t...], paint, prof(big) -> pw points, micro, cw } ; o.lash: { at [t...], paint }
// o.nib: { paint } ; o.collar: { paint, prof, micro, mt } ; o.blade: { len, lift, droop, width, teethFn, spineFn, paint, h0, h1, r, mt, e }
// o.extra(rig, A, root, K) ; the hand holds the grip peg at the origin.
export function scythe(o) {
  return (rig, A, root) => {
    const S = o.snath, snath = new THREE.CatmullRomCurve3((S.pts || [[0, -0.56], [-0.012, -0.25], [-0.004, 0.1], [0.016, 0.5], [0.006, 0.97]]).map(([x, y]) => V3(x, y, 0)), false, 'centripetal');
    const cSn = A.chart(96, 900, S.paint);
    rig.add(root, curveBar(snath, v => { const r = lerp(S.r0 ?? 0.0172, S.r1 ?? 0.0145, v); return [r, r * 0.92]; }, 14, 64, { micro: S.micro || grain(4, 120, 0.00014) }), CH(cSn, S.r ?? 0.78, 0, undefined, S.e ?? 0));
    const ring = (q, list, sp0) => { const n = list.length, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), c = A.chart(q.cw ?? 300, q.ch ?? 300, q.paint);
      list.forEach((t, i) => { const p = snath.getPointAt(t), tg = snath.getTangentAt(t), g = new THREE.Group(); g.position.copy(p); g.quaternion.setFromUnitVectors(V3(0, 1, 0), tg); root.add(g);
        const sub = [(i % cols) / cols, Math.floor(i / cols) / rows, (i % cols + 1) / cols, (Math.floor(i / cols) + 1) / rows];
        rig.add(g, q.geo ? q.geo(i) : lathe(pw(q.prof(i)), q.nu ?? 20, q.nv ?? 8, { micro: q.micro }), CH(c, q.r ?? 0.6, q.mt ?? 0, sub, q.e ?? 0)); }); };
    if (o.rings) ring(o.rings, o.rings.at);
    if (o.lash) ring({ ...o.lash, geo: () => bar(-0.026, 0.026, () => [0.018, 0.0168], 18, 10, { micro: o.lash.micro || helix(14, 0.0006) }), r: 0.85 }, o.lash.at);
    // the grip peg, sticking out forward (+x) at the hand
    { const N = o.nib || {}, c = A.chart(120, 200, N.paint || paint.bone), g = new THREE.Group(); g.position.set(-0.002, 0, 0); g.rotation.z = -PI / 2 + 0.25; root.add(g);
      rig.add(g, bar(-0.005, 0.12, v => { const r = lerp(0.0125, 0.0105, v) + Math.sin(v * PI) * 0.0012; return [r, r * 0.9]; }, 18, 14, { micro: N.micro || grain(5, 10, 0.0002) }), CH(c, 0.6, N.mt ?? 0, [0, 0, 1, 0.75]));
      rig.add(g, lathe(pw([[0, 0.0001, 0.115], [0.3, 0.0145, 0.118], [0.7, 0.0135, 0.13], [1, 0.0001, 0.133]]), 18, 6, { micro: pits(12, 6, 0.0002) }), CH(c, 0.6, N.mt ?? 0, [0, 0.75, 1, 1])); }
    const top = snath.getPointAt(1), Co = o.collar || {}, cC = A.chart(220, 120, Co.paint || paint.iron);
    rig.add(root, lathe(pw(Co.prof ? Co.prof(top.y) : [[0, 0.0001, top.y - 0.07], [0.1, 0.019, top.y - 0.068], [0.35, 0.024, top.y - 0.04], [0.6, 0.025, top.y - 0.01], [0.85, 0.022, top.y + 0.02], [1, 0.0001, top.y + 0.03]]), 26, 12, { sx: 1.1, micro: Co.micro || pits(14, 10, 0.0003) }), CH(cC, Co.r ?? 0.5, Co.mt ?? 0.4, undefined, Co.e ?? 0));
    // the blade, edge on the inside, sweeping forward (+x) from the collar and down
    const Bl = o.blade, b0 = [top.x + 0.01, top.y - 0.02];
    const Cb = v => [b0[0] + Math.sin(v * 1.25) * (Bl.len ?? 0.78), b0[1] + Math.sin(v * PI * 0.9) * (Bl.lift ?? 0.07) - Math.pow(v, 2.2) * (Bl.droop ?? 0.27)];
    const tan = v => { const a = Cb(Math.max(0, v - 0.01)), b = Cb(Math.min(1, v + 0.01)), L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
    const Wd = pw(Bl.width || [[0, 0.055], [0.08, 0.082], [0.3, 0.088], [0.65, 0.068], [0.88, 0.032], [1, 0.0008]]), tF = Bl.teethFn || (() => 0), sF = Bl.spineFn || (() => 0);
    const spine = v => { const c = Cb(v), t = tan(v), w = Wd(v)[0] * 0.3 + sF(v); return [c[0] - t[1] * w, c[1] + t[0] * w]; };
    const edge = v => { const c = Cb(v), t = tan(v), w = Wd(v)[0] * 0.7 + tF(v); return [c[0] + t[1] * w, c[1] - t[0] * w]; };
    const H = v => lerp(Bl.h0 ?? 0.0036, Bl.h1 ?? 0.0009, Math.pow(v, 0.8));
    const cBl = A.chart(220, 900, (P, w, h) => paintBlade(P, w, h, Bl.paint));
    rig.add(root, bladeSurf(spine, edge, Bl.half ? Bl.half(H) : grind(H, Bl.paint.flat ?? 0.62, 0.05), 24, Bl.nv ?? 64, { micro: Bl.micro || sum(band(hammer(6, 60, 0.0003), 0.02, 0.96), (u, v) => (u > FACE * 0.62 && u < FACE * 1.38 ? grindLines(500, 0.00006)(u, v) : 0)) }), CH(cBl, Bl.r ?? 0.34, Bl.mt ?? 0.9, undefined, Bl.e ?? 0));
    const K = { snath, top, Cb, tan, spine, edge }; if (o.extra) o.extra(rig, A, root, K);
    return { grip: mk(root, 0, 0), base: mk(root, ...Cb(0.05)), tip: mk(root, ...Cb(1)), mid: mk(root, ...Cb(0.55)), butt: mk(root, 0, -0.55), head: mk(root, top.x, top.y), len: 1.6 };
  };
}
const ringProf = (rr = 0.0195, hl = 0.016) => [[0, 0.0001, -hl], [0.08, 0.0178, -hl * 0.97], [0.22, rr, -hl * 0.56], [0.5, rr * 0.92, 0], [0.78, rr, hl * 0.56], [0.92, 0.0178, hl * 0.97], [1, 0.0001, hl]];
// a small charm hanging on a thread from point p (a tooth, an icicle, a poppy, a bead): lathe profile prof (top at 0, hanging down)
function charm(rig, A, root, p, prof, paintFn, o = {}) {
  const g = new THREE.Group(); g.position.set(p[0], p[1], p[2] ?? 0.02); g.rotation.z = o.rot ?? 0; root.add(g);
  const c = A.chart(o.cw ?? 100, o.ch ?? 120, paintFn);
  rig.add(g, lathe(pw(prof), o.nu ?? 16, o.nv ?? 12, { flip: false, micro: o.micro || pits(12, 12, 0.00008), sz: o.sz ?? 1 }), CH(c, o.r ?? 0.4, o.mt ?? 0, undefined, o.e ?? 0));
  const ct = A.chart(24, 64, P => P.base(o.thread || PAL.thread));
  rig.add(root, surf((u, v, q) => { const a = u * TAU; q.set(p[0] + Math.sin(a) * 0.0011, lerp(p[1] + (o.hang ?? 0.07), p[1], v), (p[2] ?? 0.02) + Math.cos(a) * 0.0011); }, 6, 8, { wrap: true }), CH(ct, 0.85, 0));
  return g;
}

// ================================================================== the blades
// ---- Home Isle -----------------------------------------------------------------------------------
// Moonsilver Knife (Io): found at the Starfall Observatory when the Star breaks. Star-metal: bright silver with a
// rippled starfall pattern and tiny star specks that catch the light; a lapis-blue enamel grip under silver wire;
// a moonstone pommel that glows faintly.
const moonsilver = knife({
  blade: { len: 0.165, th: 1.25, dir: 1, width: [[0, 0.019], [0.15, 0.026], [0.45, 0.032], [0.75, 0.024], [0.93, 0.01], [1, 0.0005]], e: 0.12, r: 0.2, mt: 0.92,
    paint: { base: '#cdd2e0', light: '#f4f6fc', dark: '#8a92aa', bevel: '#e6e9f2', edge: '#ffffff', flat: 0.55, spine: '#8a92aa',
      engrave: (P, at, F, h, flip) => {
        // the starfall ripples (wavy lines like folded star-metal) and star specks
        P.ink('#a8b0c8', 0.35, k => { k.globalAlpha = 0.55; k.lineWidth = 0.9; for (let j = 0; j < 9; j++) { k.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = at(0.08 + j * 0.06 + Math.sin(i * 0.6 + j) * 0.02, 0.05 + i / 40 * 0.9); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke(); } });
        P.ink('#ffffff', 0.6, k => { for (let i = 0; i < 26; i++) { const [x, y] = at(0.1 + P.R() * 0.5, 0.06 + P.R() * 0.85); star(k, x, y, 1.2 + P.R() * 1.6, 4, 0.35, P.R()); } });
        for (let i = 0; i < 5; i++) { const [x, y] = at(0.3, 0.18 + i * 0.14); P.ink('#2a3a7a', 0.0, k => { k.lineWidth = 1.2; k.beginPath(); k.arc(x, y, 6, 0, TAU); k.stroke(); }); P.ink('#e8ecff', 0.0, k => moon(k, x, y, 5, (flip ? PI : 0) + i * 0.6)); }
      } } },
  bolster: { prof: [[0, 0.0001, 0.036], [0.1, 0.0112, 0.036], [0.35, 0.0124, 0.042], [0.6, 0.0104, 0.047], [0.85, 0.009, 0.052], [1, 0.0001, 0.053]], sz: 0.78, paint: (P, w, h) => { paint.silver(P, w, h); P.ink('#2a3a7a', 0.2, k => { for (let i = 0; i < 10; i++) { k.beginPath(); k.arc((i + 0.5) * w / 10, h * 0.55, 3.2, 0, TAU); k.fill(); } }); }, r: 0.22, mt: 0.9 },
  grip: { R: [[0, 0.0098], [0.2, 0.0106], [0.5, 0.0114], [0.8, 0.0104], [1, 0.0096]], paint: paint.enamel, micro: sum(helix(7 / 1 * 1, 0.00028), grain(4, 20, 0.00004)), r: 0.25, mt: 0.15 },
  ferrule: { prof: [[0, 0.0001, -0.069], [0.2, 0.0096, -0.068], [0.5, 0.011, -0.064], [0.8, 0.0104, -0.059], [1, 0.0001, -0.0575]], paint: paint.silver, r: 0.22, mt: 0.9 },
  pommel: { type: 'ball', size: 0.0095, paint: paint.moonstone, r: 0.15, mt: 0.1, e: 0.35 },
});
// Cinder Crescent (Io, woven: the herb knife and the Ember Bangle). The herb knife's crescent reforged in the Heartfire's
// little cousin: blackened steel with ember cracks that glow, its bone grip charred, the copper Ember Bangle coiled
// round the grip.
const cinder = knife({
  blade: { len: 0.15, th: 1.5, dir: 1, width: [[0, 0.02], [0.15, 0.029], [0.42, 0.036], [0.72, 0.026], [0.92, 0.011], [1, 0.0005]], e: 0.55, r: 0.45, mt: 0.6,
    micro: sum(knifeMicro(), (u, v) => -Math.pow(Math.max(0, 0.06 - Math.abs(fbm(u * 6, v * 20, 3) - 0.5)) / 0.06, 2) * 0.0003),
    paint: { base: '#2a2224', light: '#3e3436', dark: '#140e10', bevel: '#5a4a48', edge: '#d0b8a8', flat: 0.56, spine: '#140e10',
      engrave: (P, at, F, h, flip) => {
        // branching ember cracks: dark steel stays dark, the cracks glow (the blade's glow lights only bright paint)
        P.ink('#ff7a1e', 0.2, k => { k.lineCap = 'round'; for (let i = 0; i < 16; i++) { let s = 0.15 + P.R() * 0.6, v = P.R() * 0.85 + 0.05; k.lineWidth = 1.6; k.beginPath(); let [x, y] = at(s, v); k.moveTo(x, y);
          for (let j = 0; j < 7; j++) { s += (P.R() - 0.5) * 0.12; v += (P.R() - 0.3) * 0.05; [x, y] = at(Math.min(0.95, Math.max(0.05, s)), Math.min(0.98, Math.max(0.02, v))); k.lineTo(x, y); } k.stroke(); } });
        P.ink('#ffd070', 0.2, k => { k.lineWidth = 0.6; k.globalAlpha = 0.9; for (let i = 0; i < 10; i++) { const [x, y] = at(0.2 + P.R() * 0.5, 0.1 + P.R() * 0.8); k.beginPath(); k.arc(x, y, 1.2, 0, TAU); k.fill(); } });
        const [mx, my] = at(0.34, 0.16); P.ink('#ff9a3a', 0.0, k => moon(k, mx, my, 7, flip ? PI : 0));
      } } },
  grip: { R: [[0, 0.0098], [0.2, 0.0104], [0.5, 0.0116], [0.8, 0.0106], [1, 0.0096]], paint: (P, w, h) => { paintBone(P, w, h, { base: '#4a3a34' }); P.ink('#1a1210', 0.3, k => { k.globalAlpha = 0.7; for (let i = 0; i < 60; i++) { k.beginPath(); k.arc(P.R() * w, P.R() * h, 2 + P.R() * 6, 0, TAU); k.fill(); } }); }, micro: grain(6, 30, 0.00012) },
  ferrule: { prof: [[0, 0.0001, -0.069], [0.2, 0.0094, -0.068], [0.5, 0.0108, -0.064], [0.8, 0.0104, -0.059], [1, 0.0001, -0.0575]], paint: paint.copper },
  pommel: { type: 'crescent', size: 0.0135, paint: paint.copper, e: 0.05 },
  bolster: { prof: [[0, 0.0001, 0.036], [0.08, 0.0108, 0.036], [0.3, 0.0118, 0.041], [0.55, 0.0098, 0.047], [0.8, 0.0085, 0.052], [1, 0.0001, 0.053]], sz: 0.78, paint: paint.copper },
  extra: (rig, A, root) => { // the Ember Bangle, coiled three times round the grip, an ember bead set in it
    const c = A.chart(220, 40, (P, w, h) => { paint.copper(P, w, h); P.ink('#ff8a2a', 0.8, k => { k.beginPath(); k.arc(w * 0.5, h * 0.5, 6, 0, TAU); k.fill(); }); });
    rig.add(root, surf((u, v, p) => { const a = u * TAU, b = v * TAU * 3, R = 0.0128, t = 0.0022; const y = -0.04 + v * 0.05; p.set((R + Math.cos(a) * t) * Math.cos(b), y + Math.sin(a) * t, (R * 0.82 + Math.cos(a) * t) * Math.sin(b)); }, 8, 90, { wrap: true, flip: true, micro: pits(8, 90, 0.00008) }), CH(c, 0.3, 0.75, undefined, 0.08));
  },
});
// Briar Sickle (Kore): found under the Thornroot Altar's arch. Green-black steel with thorn barbs along the spine,
// a thornwood grip grown with real thorns, and a rose hip hanging from the ring.
const thornFn = (n, a, v0 = 0.16, v1 = 0.9) => v => { if (v < v0 || v > v1) return 0; const x = (v - v0) / (v1 - v0) * n; const f = x - Math.floor(x); return a * Math.pow(Math.max(0, 1 - f * 1.6), 1.5) * Math.sin(Math.min(1, (v - v0) / 0.05) * PI / 2); };
const briar = sickleHead({
  spineFn: thornFn(7, 0.011), nv: 64,
  paint: { base: '#26302a', light: '#3e4c40', dark: '#101612', bevel: '#8a9a90', edge: '#eef4ee', flat: 0.6, spine: '#101612',
    engrave: (P, at, F, h, flip) => {
      P.ink('#5a7a3a', 0.15, k => { k.lineWidth = 1.4; k.globalAlpha = 0.8; k.beginPath(); for (let i = 0; i <= 60; i++) { const [x, y] = at(0.2 + Math.sin(i * 0.4) * 0.06, 0.08 + i / 60 * 0.82); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke(); });
      P.ink('#8a2a34', 0.2, k => { for (let i = 0; i < 5; i++) { const [x, y] = at(0.28, 0.2 + i * 0.14); k.beginPath(); k.arc(x, y, 3, 0, TAU); k.fill(); } });
    } },
  collarPaint: paint.thornwood, collarMt: 0,
});
const briarGrip = sickleGrip({
  paint: (P, w, h) => { paint.thornwood(P, w, h); P.ink('#7a2a30', 0.6, k => { k.lineWidth = 1.2; const p = h / 5; for (let i = -1; i < 6; i++) { k.beginPath(); k.moveTo(-5, i * p); k.lineTo(w + 5, i * p + p); k.stroke(); } }); },
  micro: sum(grain(4, 20, 0.0002), (u, v) => -Math.pow(Math.abs(Math.sin(u * PI * 3 + v * 9)), 30) * 0.0004),
  capPaint: paint.thornwood,
  extra: (rig, A, root, K) => {
    // eight thorns grown out of the grip, each its own patch of the thorn sheet
    const c = A.chart(200, 100, (P, w, h) => { hbase(P, w, h); P.base('#4a3a22').mottle('#7a6a3a', 20, 20, 0.3).mottle('#2a1e10', 20, 20, 0.3); });
    for (let i = 0; i < 8; i++) { const y = -0.06 + i * 0.017, a = i * 2.4, g = new THREE.Group(); g.position.set(Math.sin(a) * 0.012, y, Math.cos(a) * 0.011); g.rotation.set(Math.cos(a) * 1.3, 0, -Math.sin(a) * 1.3); root.add(g);
      rig.add(g, lathe(v => [Math.max(0.0001, 0.003 * Math.pow(1 - v, 1.3)), v * 0.009], 10, 6, {}), CH(c, 0.7, 0, [(i % 4) / 4, Math.floor(i / 4) / 2, (i % 4 + 1) / 4, (Math.floor(i / 4) + 1) / 2])); }
    // a rose hip on a red thread from the ring
    charm(rig, A, root, [0.0, -0.128, 0.0], [[0, 0.0001, 0.0], [0.15, 0.0035, -0.002], [0.5, 0.0058, -0.008], [0.85, 0.0045, -0.0135], [1, 0.0001, -0.0155]], (P, w, h) => { hbase(P, w, h); P.base('#b0283a').mottle('#e05060', 20, 20, 0.3).mottle('#601018', 20, 20, 0.3); }, { hang: 0.012, r: 0.35 });
  },
});

// ---- Regions 2 to 6 ------------------------------------------------------------------------------
// Heron-Bill Knife (Io, Mirrormere: the Heron Queen's nest). Long and slender like a heron's bill, nearly straight,
// grey-blue steel with a line of pearl inlay; a pale reed-wrapped grip; a pearl pommel.
const heronbill = knife({
  blade: { len: 0.17, th: 0.32, dir: -1, spineK: 0.45, width: [[0, 0.018], [0.2, 0.02], [0.55, 0.016], [0.85, 0.008], [1, 0.0004]], h0: 0.0026, h1: 0.0008, r: 0.24, mt: 0.9,
    paint: { base: '#8a98a8', light: '#b8c4d0', dark: '#4a5664', bevel: '#c8d2dc', edge: '#f4f8fc', flat: 0.5, spine: '#4a5664',
      engrave: (P, at, F, h, flip) => { P.ink('#3a4654', 0.0, k => { k.lineWidth = 1; k.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = at(0.32, 0.05 + i / 40 * 0.8); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke(); });
        P.ink('#f4eef4', 0.7, k => { for (let i = 0; i < 7; i++) { const [x, y] = at(0.32, 0.1 + i * 0.1); k.beginPath(); k.arc(x, y, 2.6, 0, TAU); k.fill(); } }); } } },
  bolster: { prof: [[0, 0.0001, 0.036], [0.1, 0.0104, 0.036], [0.4, 0.0112, 0.043], [0.8, 0.0088, 0.052], [1, 0.0001, 0.053]], sz: 0.8, paint: paint.silver, r: 0.25, mt: 0.85 },
  grip: { R: [[0, 0.0094], [0.5, 0.0108], [1, 0.0094]], paint: (P, w, h) => { hbase(P, w, h); P.base('#c8c0a0').mottle('#e0d8b8', 20, 30, 0.25).mottle('#8a8060', 20, 30, 0.2); P.ink('#7a7050', 0.3, k => { k.lineWidth = 1.2; const p = h / 14; for (let i = 0; i < 15; i++) { k.beginPath(); k.moveTo(-5, i * p); k.lineTo(w + 5, i * p + 1); k.stroke(); } }, 0.7); },
    micro: (u, v) => Math.pow(Math.abs(Math.sin(v * PI * 14)), 0.5) * 0.00035, r: 0.7 },
  ferrule: { prof: [[0, 0.0001, -0.069], [0.2, 0.0092, -0.068], [0.5, 0.0104, -0.064], [0.8, 0.01, -0.059], [1, 0.0001, -0.0575]], paint: paint.silver, r: 0.25, mt: 0.85 },
  pommel: { type: 'ball', size: 0.0085, paint: paint.pearl, r: 0.12, mt: 0.25, e: 0.08 },
});
// Bog Oak Knife (Io, Bogmire: the peat cutters' huts). A broad, short peat-cutter's crescent of dark iron with a brown
// patina, a grip of black bog oak; a bronze lamp-hook ring for a pommel.
const bogoak = knife({
  blade: { len: 0.12, th: 1.0, dir: 1, width: [[0, 0.028], [0.2, 0.04], [0.5, 0.044], [0.8, 0.032], [0.95, 0.014], [1, 0.001]], h0: 0.003, h1: 0.0009, r: 0.5, mt: 0.7,
    paint: { base: '#4a4440', light: '#6a605a', dark: '#2a2422', bevel: '#8a8078', edge: '#d8d0c8', flat: 0.58, spine: '#2a2422',
      engrave: (P, at, F, h, flip) => { P.ink('#6a4a2a', null, k => { k.globalAlpha = 0.6; for (let i = 0; i < 30; i++) { const [x, y] = at(0.1 + P.R() * 0.5, P.R()); k.beginPath(); k.arc(x, y, 2 + P.R() * 7, 0, TAU); k.fill(); } });
        const [x, y] = at(0.3, 0.3); P.ink('#c8a060', 0.0, k => { k.lineWidth = 1.2; k.beginPath(); k.arc(x, y, 7, 0, TAU); k.stroke(); k.beginPath(); k.moveTo(x, y - 7); k.lineTo(x, y + 7); k.stroke(); }); } } },
  bolster: { prof: [[0, 0.0001, 0.036], [0.15, 0.0112, 0.036], [0.5, 0.0118, 0.044], [0.85, 0.01, 0.052], [1, 0.0001, 0.053]], sz: 0.75, paint: paint.iron, r: 0.55, mt: 0.6 },
  grip: { R: [[0, 0.0104], [0.3, 0.0112], [0.6, 0.0116], [1, 0.0102]], paint: paint.bogoak, micro: grain(6, 30, 0.00016), r: 0.35 },
  ferrule: { prof: [[0, 0.0001, -0.069], [0.2, 0.0098, -0.068], [0.5, 0.011, -0.064], [0.8, 0.0106, -0.059], [1, 0.0001, -0.0575]], paint: paint.iron, r: 0.55, mt: 0.6 },
  pommel: { type: 'ring', size: 0.011, paint: paint.bronze },
});
// Acorn Knife (Io, Heartwood: inside the hollow giant). An oak-leaf blade with a gently lobed edge and engraved veins,
// a warm oak grip bound in green thread, an acorn pommel.
const acorn = knife({
  blade: { len: 0.14, th: 0.55, dir: 1, spineK: 0.42, width: [[0, 0.018], [0.2, 0.032], [0.5, 0.038], [0.8, 0.026], [0.95, 0.01], [1, 0.0005]],
    edgeFn: v => v < 0.12 || v > 0.92 ? 0 : 0.0032 * Math.sin((v - 0.12) / 0.8 * PI * 4) * Math.sin((v - 0.12) / 0.8 * PI), r: 0.32, mt: 0.85,
    paint: { base: '#9a9070', light: '#c8bc90', dark: '#5a5038', bevel: '#d8d0b0', edge: '#f4f0e0', flat: 0.55, spine: '#5a5038',
      engrave: (P, at, F, h, flip) => { P.ink('#5a4a28', 0.0, k => { k.lineWidth = 1.3; k.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = at(0.42, 0.04 + i / 40 * 0.9); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke();
        k.lineWidth = 0.9; for (let j = 0; j < 6; j++) { const v = 0.15 + j * 0.13; let [x, y] = at(0.42, v); k.beginPath(); k.moveTo(x, y); [x, y] = at(0.78, v + 0.07); k.lineTo(x, y); k.stroke(); [x, y] = at(0.42, v); k.beginPath(); k.moveTo(x, y); [x, y] = at(0.12, v + 0.06); k.lineTo(x, y); k.stroke(); } }); } } },
  bolster: { prof: [[0, 0.0001, 0.036], [0.1, 0.0108, 0.036], [0.4, 0.0116, 0.043], [0.8, 0.009, 0.052], [1, 0.0001, 0.053]], sz: 0.78, paint: paint.bronze },
  grip: { R: [[0, 0.0098], [0.3, 0.0108], [0.6, 0.0114], [1, 0.01]], paint: (P, w, h) => { paint.oak(P, w, h); threadBand(P, -5, w + 5, 0, h * 0.18, 7, '#3a5a2a', '#6a8a3a'); threadBand(P, -5, w + 5, h * 0.82, h, 7, '#3a5a2a', '#6a8a3a'); },
    micro: sum(band(grain(6, 30, 0.00014), 0.18, 0.82), band(helix(30, 0.00045), 0, 0.18, 0.004), band(helix(30, 0.00045), 0.82, 1, 0.004)) },
  ferrule: { prof: [[0, 0.0001, -0.069], [0.2, 0.0094, -0.068], [0.5, 0.0106, -0.064], [0.8, 0.0102, -0.059], [1, 0.0001, -0.0575]], paint: paint.bronze },
  pommel: { type: 'acorn', size: 0.0105, paint: (P, w, h) => { hbase(P, w, h); P.base('#8a5a2a'); P.c.fillStyle = '#b07a3a'; P.c.fillRect(0, 0, w, h * 0.55); P.mottle('#5a3a1a', 20, 20, 0.25); P.c.fillStyle = '#6a5a38'; P.c.globalAlpha = 0.9; P.c.fillRect(0, h * 0.55, w, h * 0.45); P.c.globalAlpha = 1; } },
});
// Wolf's-Tooth Scythe (Kore, Northwood: the charcoal clearing). Charcoal-blackened blade with wolf-tooth serrations
// along its inner edge, a charred pine snath bound in iron rings, a big shed wolf's tooth hanging from the collar.
const wolftooth = scythe({
  snath: { paint: paint.charred, r: 0.85 },
  rings: { at: [0.1, 0.2, 0.5, 0.62, 0.86, 0.93], paint: paint.iron, prof: () => ringProf(0.0185, 0.011), micro: pits(14, 6, 0.00025), r: 0.5, mt: 0.6 },
  lash: { at: [0.36, 0.75], paint: (P, w, h) => threadBand(P, -5, w + 5, 0, h, 10, '#3a3634', '#6a6460') },
  nib: { paint: paint.charred },
  collar: { paint: paint.iron, mt: 0.6 },
  blade: { len: 0.76, droop: 0.26, teethFn: v => v < 0.12 || v > 0.9 ? 0 : 0.012 * Math.pow(Math.max(0, 1 - (((v - 0.12) * 14) % 1) * 1.5), 1.6), nv: 120, r: 0.5, mt: 0.75,
    paint: { base: '#222024', light: '#383438', dark: '#0e0c10', bevel: '#7a7880', edge: '#e8e8ee', flat: 0.6, spine: '#0e0c10',
      engrave: (P, at, F, h, flip) => { P.ink('#5a5a60', 0.0, k => { k.lineWidth = 1.2; for (let i = 0; i < 7; i++) { const [x, y] = at(0.25, 0.12 + i * 0.1); k.beginPath(); k.moveTo(x - 5, y - 4); k.lineTo(x, y + 4); k.lineTo(x + 5, y - 4); k.stroke(); } }); } } },
  extra: (rig, A, root, K) => charm(rig, A, root, [K.top.x - 0.004, K.top.y - 0.11, 0.022], [[0, 0.0001, 0.0], [0.1, 0.0045, -0.002], [0.4, 0.006, -0.012], [0.75, 0.0042, -0.026], [1, 0.0001, -0.038]], (P, w, h) => paintBone(P, w, h, { base: '#e8dcc8' }), { hang: 0.03, r: 0.45, rot: 0.15 }),
});
// Reaper's Scythe (Kore, Harvest Downs: the uncut field). The great harvest scythe: a long clean blade, a pale ash snath
// bound with wheat plaits, a red poppy ribbon, an iron collar.
const reaper = scythe({
  snath: { paint: paint.ash, r: 0.7, pts: [[0, -0.6], [-0.016, -0.28], [-0.006, 0.12], [0.02, 0.54], [0.008, 1.04]] },
  rings: { at: [0.14, 0.24, 0.58, 0.7], paint: paint.straw, geo: () => bar(-0.022, 0.022, (v, a) => [0.0195 + 0.0012 * Math.sin(v * PI), 0.0185], 18, 10, { micro: (u, v) => -Math.abs(Math.sin(u * PI * 12 + v * 6)) * 0.0005 }), r: 0.85 },
  lash: { at: [0.4, 0.84], paint: (P, w, h) => threadBand(P, -5, w + 5, 0, h, 9, '#a01a1a', '#e04030') },
  nib: { paint: paint.ash },
  collar: { paint: paint.iron, mt: 0.6 },
  blade: { len: 0.9, droop: 0.3, lift: 0.08, width: [[0, 0.05], [0.08, 0.075], [0.3, 0.08], [0.7, 0.06], [0.9, 0.028], [1, 0.0008]], nv: 72, r: 0.3, mt: 0.9,
    paint: { base: '#9aa0a8', light: '#c8ccd4', dark: '#5a6068', bevel: '#d0d4dc', edge: '#ffffff', flat: 0.62, spine: '#4a5058',
      engrave: (P, at, F, h, flip) => { P.ink('#c8a040', 0.0, k => { for (let i = 0; i < 9; i++) { const [x, y] = at(0.2, 0.1 + i * 0.09); k.beginPath(); k.ellipse(x, y, 2, 5, flip ? -0.6 : 0.6, 0, TAU); k.fill(); } }); } } },
  extra: (rig, A, root, K) => charm(rig, A, root, [K.top.x - 0.004, K.top.y - 0.1, 0.022], [[0, 0.0001, 0.0], [0.2, 0.008, -0.002], [0.55, 0.0095, -0.006], [0.85, 0.006, -0.01], [1, 0.0001, -0.012]], (P, w, h) => { hbase(P, w, h); P.base('#c81e1e').mottle('#ff4a3a', 20, 20, 0.3).mottle('#601010', 20, 20, 0.25); P.ink('#1a1010', 0.4, k => { k.beginPath(); k.arc(w / 2, h * 0.15, 6, 0, TAU); k.fill(); }); }, { hang: 0.05, r: 0.6, sz: 0.4 }),
});

// ---- Regions 7 to 11 -----------------------------------------------------------------------------
// Sea-Glass Knife (Io, the Stormwall: the wreck on the rocks). A blade of frosted green sea glass that holds a little
// light, a driftwood grip wrapped in tarred rope, a brass pommel crusted like a barnacle.
const seaglass = knife({
  blade: { len: 0.14, th: 0.9, dir: 1, width: [[0, 0.02], [0.2, 0.03], [0.5, 0.034], [0.8, 0.024], [0.95, 0.01], [1, 0.0006]], h0: 0.0034, h1: 0.0012, r: 0.12, mt: 0.85, e: 0.3,
    micro: sum((u, v) => fbm(u * 30, v * 60, 3) * 0.00012, (u, v) => -Math.pow(Math.max(0, noise(u * 20, v * 40) - 0.7) / 0.3, 2) * 0.0003),
    paint: { base: '#5aa890', light: '#a8e8d0', dark: '#2a6a5a', bevel: '#8ad0b8', edge: '#e0fff4', flat: 0.5, spine: '#2a6a5a',
      engrave: (P, at) => { P.ink('#d8fff0', null, k => { k.globalAlpha = 0.35; for (let i = 0; i < 40; i++) { const [x, y] = at(P.R(), P.R()); k.beginPath(); k.arc(x, y, 1 + P.R() * 4, 0, TAU); k.fill(); } }); } } },
  bolster: { prof: [[0, 0.0001, 0.036], [0.1, 0.0112, 0.036], [0.5, 0.012, 0.044], [0.85, 0.0094, 0.052], [1, 0.0001, 0.053]], sz: 0.8, paint: paint.rope, r: 0.85, mt: 0, micro: helix(10, 0.0005) },
  grip: { R: [[0, 0.01], [0.5, 0.0114], [1, 0.0098]], paint: (P, w, h) => { paint.driftwood(P, w, h); threadBand(P, -5, w + 5, h * 0.35, h * 0.65, 6, '#3a2e22', '#6a5a44'); }, micro: sum(grain(5, 20, 0.0002), band(helix(20, 0.0005), 0.35, 0.65, 0.01)), r: 0.75 },
  ferrule: null,
  pommel: { type: 'ball', size: 0.011, sz: 0.9, paint: (P, w, h) => { paintBrass(P, w, h); P.ink('#e0dccc', 0.8, k => { for (let i = 0; i < 18; i++) { k.beginPath(); k.arc(P.R() * w, P.R() * h, 3 + P.R() * 4, 0, TAU); k.fill(); } }); }, micro: (u, v) => Math.pow(Math.max(0, noise(u * 10, v * 8) - 0.5), 1) * 0.0015, r: 0.55, mt: 0.4 },
});
// Sun-Bronze Knife (Io, Red Mesas: the sun temple). A bronze crescent with a sunburst cut into it and turquoise set
// along the spine, a red leather grip with turquoise beads, a rayed sun-disc pommel.
const sunbronze = knife({
  blade: { len: 0.155, th: 1.35, dir: 1, width: [[0, 0.021], [0.15, 0.03], [0.45, 0.037], [0.75, 0.027], [0.93, 0.011], [1, 0.0005]], r: 0.26, mt: 0.9, e: 0.06,
    paint: { base: '#c08a40', light: '#f0c070', dark: '#7a5020', bevel: '#e8b868', edge: '#fff0c8', flat: 0.55, spine: '#7a5020',
      engrave: (P, at, F, h, flip) => { const [x, y] = at(0.36, 0.2);
        P.ink('#6a3a10', 0.0, k => { k.lineWidth = 1.2; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; k.beginPath(); k.moveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); k.lineTo(x + Math.cos(a) * (i % 2 ? 11 : 15), y + Math.sin(a) * (i % 2 ? 11 : 15)); k.stroke(); } k.beginPath(); k.arc(x, y, 5, 0, TAU); k.stroke(); });
        P.ink('#3ab0a8', 0.75, k => { for (let i = 0; i < 6; i++) { const [a, b] = at(0.14, 0.38 + i * 0.09); k.beginPath(); k.arc(a, b, 2.6, 0, TAU); k.fill(); } }); } } },
  bolster: { prof: [[0, 0.0001, 0.036], [0.1, 0.0112, 0.036], [0.35, 0.0124, 0.041], [0.6, 0.0102, 0.047], [0.85, 0.0088, 0.052], [1, 0.0001, 0.053]], sz: 0.78, paint: paint.bronze },
  grip: { R: [[0, 0.0098], [0.2, 0.0106], [0.5, 0.0116], [0.8, 0.0106], [1, 0.0096]], paint: (P, w, h) => { paint.redLeather(P, w, h); P.ink('#3ab0a8', 0.85, k => { for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { k.beginPath(); k.arc((i + 0.5) * w / 6, h * (0.2 + j * 0.3), 4, 0, TAU); k.fill(); } }); },
    micro: (u, v) => { const x = u * 6, y = v * 3 + 0.2 / 0.3; const d = Math.hypot(x - Math.floor(x) - 0.5, (v * 3.333 - 0.667) - Math.round(v * 3.333 - 0.667)); return d < 0.22 ? 0.0008 * Math.sqrt(1 - (d / 0.22) ** 2) : grain(5, 20, 0.0001)(u, v); } },
  ferrule: { prof: [[0, 0.0001, -0.069], [0.2, 0.0094, -0.068], [0.5, 0.0108, -0.064], [0.8, 0.0104, -0.059], [1, 0.0001, -0.0575]], paint: paint.bronze },
  pommel: { type: 'disc', size: 0.015, rays: 12, th: 0.0035, paint: (P, w, h) => { paint.bronze(P, w, h); P.ink('#3ab0a8', 0.8, k => { k.beginPath(); k.arc(w / 2, h / 2, w * 0.18, 0, TAU); k.fill(); }); }, e: 0.05 },
});
// Glass Knife (Io, Glass Desert: the Old Burn). Knapped from the desert's own glass: smoky and clear, its faces rippled
// with conchoidal flakes; a sand-coloured cord grip; a small glass bead for a pommel.
const glass = knife({
  blade: { len: 0.15, th: 0.55, dir: 1, spineK: 0.45, width: [[0, 0.02], [0.2, 0.032], [0.5, 0.036], [0.8, 0.024], [0.95, 0.009], [1, 0.0005]], h0: 0.0036, h1: 0.0012, r: 0.08, mt: 0.9, e: 0.22,
    half: H => (s, v) => H(v) * (1 - Math.pow(Math.abs(s * 2 - 1), 1.6) * 0.95 - (s < 0.5 ? 0.25 * (0.5 - s) : 0)),
    micro: (u, v) => { const f = fbm(u * 8, v * 18, 2) * 6; const x = f - Math.floor(f); return -Math.pow(x, 2.4) * 0.0005; },
    paint: { base: '#8a909a', light: '#d8e0ea', dark: '#3a3e48', bevel: '#c8d0dc', edge: '#ffffff', flat: 0.4, spine: '#3a3e48',
      engrave: (P, at) => { P.ink('#f0f4ff', null, k => { k.globalAlpha = 0.25; k.lineWidth = 1; for (let i = 0; i < 26; i++) { const [x, y] = at(P.R(), P.R()); k.beginPath(); k.arc(x, y, 5 + P.R() * 10, 0, PI * 0.7); k.stroke(); } }); } } },
  bolster: { prof: [[0, 0.0001, 0.036], [0.1, 0.0114, 0.036], [0.5, 0.0122, 0.044], [0.85, 0.0096, 0.052], [1, 0.0001, 0.053]], sz: 0.8, paint: paint.sand, r: 0.85, mt: 0, micro: helix(11, 0.0005) },
  grip: { R: [[0, 0.0102], [0.5, 0.0112], [1, 0.01]], paint: paint.sand, micro: helix(22, 0.0005), r: 0.85 },
  ferrule: null,
  pommel: { type: 'ball', size: 0.0085, paint: (P, w, h) => C2(P, w, h, '#a8b8c8', '#f0f8ff', '#5a6878'), r: 0.08, mt: 0.85, e: 0.2 },
});
// Frost Scythe (Kore, Frostcrown: Frostmere's frozen shore). Blue-white steel furred with frost, ice spikes grown along
// its spine, a white birch snath glazed with ice rings, an icicle hanging from the collar. It holds a pale cold light.
const frost = scythe({
  snath: { paint: paint.birch, r: 0.6 },
  rings: { at: [0.12, 0.22, 0.52, 0.64, 0.88], paint: paint.ice, prof: i => ringProf(0.02 + (i % 2) * 0.002, 0.018), micro: (u, v) => fbm(u * 12, v * 6, 3) * 0.0004, r: 0.1, mt: 0.8, e: 0.2 },
  nib: { paint: paint.birch },
  collar: { paint: paint.ice, mt: 0.8, e: 0.2, micro: (u, v) => fbm(u * 14, v * 8, 3) * 0.0005 },
  blade: { len: 0.8, droop: 0.27, spineFn: v => v < 0.08 || v > 0.85 ? 0 : 0.016 * Math.pow(Math.max(0, 1 - (((v - 0.08) * 9) % 1) * 1.8), 2.2), nv: 110, r: 0.18, mt: 0.85, e: 0.28,
    micro: sum((u, v) => fbm(u * 40, v * 160, 3) * 0.00018, band(hammer(6, 60, 0.0002), 0.02, 0.96)),
    paint: { base: '#a8c8e8', light: '#e8f6ff', dark: '#5a80b0', bevel: '#d8ecff', edge: '#ffffff', flat: 0.6, spine: '#7aa8d8',
      engrave: (P, at) => { P.ink('#ffffff', 0.7, k => { k.globalAlpha = 0.8; k.lineWidth = 0.8; for (let i = 0; i < 40; i++) { const [x, y] = at(0.05 + P.R() * 0.55, P.R()); const r = 2 + P.R() * 5; for (let j = 0; j < 3; j++) { const a = j * PI / 3; k.beginPath(); k.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); k.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); k.stroke(); } } }); } } },
  extra: (rig, A, root, K) => charm(rig, A, root, [K.top.x - 0.004, K.top.y - 0.1, 0.022], [[0, 0.0001, 0.0], [0.1, 0.005, -0.002], [0.4, 0.0042, -0.02], [0.8, 0.0018, -0.05], [1, 0.0001, -0.062]], paint.ice, { hang: 0.03, r: 0.1, mt: 0.6, e: 0.3, micro: (u, v) => fbm(u * 8, v * 10, 2) * 0.0003 }),
});
// The First Crescent (Io's last blade, the Heartisle: the hall of hats and veils). The knife the first witch carried: a
// great double crescent of pale starlight gold, the Heartfire burning along its edge, a white grip under gold wire,
// the ten-pointed star for a pommel.
const firstcrescent = knife({
  blade: { len: 0.19, th: 1.7, dir: 1, width: [[0, 0.022], [0.12, 0.032], [0.4, 0.04], [0.7, 0.03], [0.9, 0.013], [1, 0.0005]], h0: 0.0026, r: 0.18, mt: 0.95, e: 0.35,
    paint: { base: '#e0c890', light: '#fff4d8', dark: '#a8884a', bevel: '#fff0c0', edge: '#ffb040', flat: 0.55, spine: '#a8884a',
      engrave: (P, at, F, h, flip) => {
        // the eleven altars as eleven small stars along the spine, and a great ten-pointed star near the grip
        P.ink('#fffaf0', 0.8, k => { for (let i = 0; i < 11; i++) { const [x, y] = at(0.16, 0.12 + i * 0.075); star(k, x, y, 2.6, 10, 0.5); } });
        const [x, y] = at(0.4, 0.2); P.ink('#8a6a2a', 0.0, k => { star(k, x, y, 11, 10, 0.5); }); P.ink('#fff8e8', 0.9, k => { star(k, x, y, 7, 10, 0.5); });
        P.ink('#ff8a2a', 0.5, k => { k.globalAlpha = 0.85; k.lineWidth = 2.2; k.beginPath(); for (let i = 0; i <= 50; i++) { const [a, b] = at(0.86, 0.06 + i / 50 * 0.9); i ? k.lineTo(a, b) : k.moveTo(a, b); } k.stroke(); });
      } } },
  bolster: { prof: [[0, 0.0001, 0.034], [0.1, 0.0122, 0.034], [0.35, 0.0136, 0.04], [0.6, 0.0112, 0.047], [0.85, 0.0094, 0.052], [1, 0.0001, 0.053]], sz: 0.8, paint: (P, w, h) => { C2(P, w, h, '#d8a64c', '#ffe0a0', '#8a6020'); P.ink('#fff4d8', 0.9, k => { for (let i = 0; i < 10; i++) star(k, (i + 0.5) * w / 10, h * 0.55, 4, 10, 0.5); }); }, r: 0.2, mt: 0.9, e: 0.08 },
  grip: { R: [[0, 0.0098], [0.2, 0.0106], [0.5, 0.0118], [0.8, 0.0106], [1, 0.0096]], paint: (P, w, h) => { hbase(P, w, h); P.base('#f4eee4').mottle('#ffffff', 30, 30, 0.3).mottle('#d8d0c0', 30, 30, 0.2); P.ink('#d8a64c', 0.75, k => { k.lineWidth = 1.6; const p = h / 9; for (let i = -1; i < 10; i++) { k.beginPath(); k.moveTo(-5, i * p); k.lineTo(w + 5, i * p + p); k.stroke(); } }); },
    micro: sum(helix(9, 0.0003), grain(5, 20, 0.00005)), r: 0.35 },
  ferrule: { prof: [[0, 0.0001, -0.069], [0.2, 0.0096, -0.068], [0.5, 0.011, -0.064], [0.8, 0.0106, -0.059], [1, 0.0001, -0.0575]], paint: (P, w, h) => C2(P, w, h, '#d8a64c', '#ffe0a0', '#8a6020'), r: 0.2, mt: 0.9 },
  extra: (rig, A, root) => { // the ten-pointed star pommel, gold both sides, with a pale light at its heart
    const c = A.chart(160, 160, (P, w, h) => { C2(P, w, h, '#d8a64c', '#ffe0a0', '#8a6020'); P.ink('#fffae8', 0.85, k => star(k, w / 2, h / 2, w * 0.2, 10, 0.5)); });
    plate(rig, root, [0, -0.069 - 0.017], 0.018, 0.0045, 10, 0.5, CH(c, 0.22, 0.9, [0, 0, 0.5, 1], 0.12), CH(c, 0.22, 0.9, [0.5, 0, 1, 1], 0.12));
  },
});
// The Hollow Scythe (Kore's last blade, the Heartisle: the root under the keep). Its blade is hollow night: black as
// Sealed Fate's hole, with stars inside it and a rim of violet light; the snath is pale root bound by ten rings,
// and the ten-pointed star sits in its collar.
const hollow = scythe({
  snath: { paint: paint.rootwood, r: 0.6 },
  rings: { at: [0.08, 0.15, 0.22, 0.29, 0.45, 0.52, 0.59, 0.78, 0.85, 0.92], paint: (P, w, h) => { C2(P, w, h, '#2a1e3a', '#4a3a6a', '#140e20'); P.ink('#c070ff', 0.8, k => { for (let i = 0; i < 20; i++) { k.beginPath(); k.arc(P.R() * w, P.R() * h, 1.6, 0, TAU); k.fill(); } }); },
    prof: () => ringProf(0.0186, 0.008), micro: pits(14, 6, 0.0002), r: 0.3, mt: 0.7, e: 0.25 },
  nib: { paint: paint.rootwood },
  collar: { paint: (P, w, h) => { C2(P, w, h, '#d8a64c', '#ffe0a0', '#8a6020'); P.ink('#fff4d8', 0.9, k => { for (let i = 0; i < 10; i++) star(k, (i + 0.5) * w / 10, h * 0.5, 6, 10, 0.5); }); }, mt: 0.9, r: 0.25, e: 0.06 },
  blade: { len: 0.86, droop: 0.3, lift: 0.09, nv: 72, r: 0.05, mt: 0.3, e: 0.9,
    width: [[0, 0.06], [0.08, 0.09], [0.3, 0.096], [0.65, 0.074], [0.88, 0.034], [1, 0.0008]],
    micro: (u, v) => fbm(u * 10, v * 40, 2) * 0.00008,
    paint: { base: '#050308', light: '#0a0610', dark: '#000000', bevel: '#2a0a40', edge: '#d070ff', flat: 0.8, spine: '#7a30c0',
      engrave: (P, at) => {
        P.ink('#ffffff', 0.5, k => { for (let i = 0; i < 70; i++) { const [x, y] = at(0.05 + P.R() * 0.75, P.R()); k.globalAlpha = 0.4 + P.R() * 0.6; k.beginPath(); k.arc(x, y, 0.5 + P.R() * 1.3, 0, TAU); k.fill(); } });
        P.ink('#c890ff', 0.5, k => { for (let i = 0; i < 8; i++) { const [x, y] = at(0.1 + P.R() * 0.6, P.R()); star(k, x, y, 2.5 + P.R() * 2, 4, 0.3, P.R()); } });
      } } },
});

// the patterns and paints, for the woven blades (woven.js)
export { paint, C2, charm, plate, knifeMicro, ringProf };

// name -> builder, and which atlas sheet it is painted on
export const MORE = {
  moonsilver: [moonsilver, 'home'], cinder: [cinder, 'home'], briar: [briar, 'home'], briargrip: [briarGrip, 'home'],
  heronbill: [heronbill, 'mid'], bogoak: [bogoak, 'mid'], acorn: [acorn, 'mid'], wolftooth: [wolftooth, 'mid'], reaper: [reaper, 'mid'],
  seaglass: [seaglass, 'far'], sunbronze: [sunbronze, 'far'], glass: [glass, 'far'], firstcrescent: [firstcrescent, 'far'], frost: [frost, 'far'], hollow: [hollow, 'far'],
};
