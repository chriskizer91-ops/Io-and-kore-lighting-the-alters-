// Shared pieces for building the blades: the palette (from Chris's lore art, see palette.md), surface shapes
// (lathe, bar, curveBar, bladeSurf), sculpted detail for the source models, and paint brushes for the atlas.
// models.js (the first blades) and more.js (the rest) both build from these.
import * as THREE from 'three';
import { LOD, TAU, V3, clamp, lerp, sst, seeded, pw, noise, fbm, surf, Atlas, WRig, star, moon } from '../wkit.js';
export { LOD, TAU, V3, clamp, lerp, sst, seeded, pw, noise, fbm, surf, Atlas, WRig, star, moon, THREE };

export const PI = Math.PI;
// ---- palette (from the lore art; see palette.md)
export const PAL = {
  steel: '#b7bccb', steelL: '#dde1ea', steelD: '#6f7488', steelB: '#5b6176',        // moon silver
  black: '#2c2730', blackL: '#4a4352', hornD: '#39333d',                            // Kore's blackened steel (the horned skull's horn)
  brass: '#b08655', brassL: '#cda696', brassD: '#5a3e2c', gold: '#d8a64c',            // bells and hat crescents
  bone: '#cfb6a8', boneL: '#e6cfc4', boneD: '#8a6f70', boneC: '#6a555d',             // the horned skull
  thread: '#7a2f3e', threadL: '#a94a5c', threadD: '#481d28',                          // the red thread spool
  leather: '#4a2824', leatherL: '#743530', leatherD: '#241112', leatherK: '#2f1d1e',  // the witches' belts
  wood: '#2a1c1c', woodL: '#4a302a', inlay: '#3a3550',
};
export const SW = (sw, r = 0.8, mt = 0, e = 0) => ({ sw, r, mt, e });
export const CH = (c, r = 0.8, mt = 0, uv, e = 0) => ({ c, r, mt, uv, e });

// ------------------------------------------------------------------ surface helpers
// lathe around Y. prof(v) -> [r, y]; o.micro(u, v) adds sculpted height in the source model only
export function lathe(prof, nu, nv, o = {}) {
  return surf((u, v, p) => { const a = u * TAU, [r, y] = prof(v); p.set(Math.sin(a) * r * (o.sx || 1), y, Math.cos(a) * r * (o.sz || 1)); }, nu, nv, { wrap: true, flip: true, ...o });
}
// a straight bar along +Y from y0 to y1 with an oval section: rad(v, a) -> [rx, rz]
export function bar(y0, y1, rad, nu, nv, o = {}) {
  return surf((u, v, p) => { const a = u * TAU, [rx, rz] = rad(v, a); p.set(Math.sin(a) * rx, lerp(y0, y1, v), Math.cos(a) * rz); }, nu, nv, { wrap: true, flip: true, ...o });
}
// a bar along any curve: the curve must lie in the x-y plane (z = 0); the section is [rx (in plane), rz]
export function curveBar(curve, rad, nu, nv, o = {}) {
  const c = V3(), t = V3(), n = V3();
  return surf((u, v, p) => {
    curve.getPointAt(v, c); curve.getTangentAt(v, t); n.set(-t.y, t.x, 0).normalize();
    const a = u * TAU, [rx, rz] = rad(v, a); p.set(c.x + n.x * Math.sin(a) * rx, c.y + n.y * Math.sin(a) * rx, Math.cos(a) * rz);
  }, nu, nv, { wrap: true, ...o });
}
// A blade (or any flat crescent piece) in the x-y plane, faces toward +z and -z.
// spine(v), edge(v) -> [x, y]; half(s, v) -> half thickness at s (0 spine .. 1 edge).
// u runs: 0 .. F  the +z face spine -> edge, F .. 2F the -z face edge -> spine, 2F .. 1 the rounded spine.
// o.roundEdge: the edge gets a rounded cap too (for brass pieces rather than cutting edges).
export const FACE = 0.46;
export function bladeSurf(spine, edge, half, nu, nv, o = {}) {
  const S = [0, 0], E = [0, 0];
  return surf((u, v, p) => {
    const sp = spine(v), ed = edge(v); S[0] = sp[0]; S[1] = sp[1]; E[0] = ed[0]; E[1] = ed[1];
    const dx = E[0] - S[0], dy = E[1] - S[1], L = Math.hypot(dx, dy) || 1e-6, nx = dx / L, ny = dy / L;
    let s, z;
    if (u <= FACE) { s = u / FACE; z = half(s, v); }
    else if (u <= 2 * FACE) { s = 1 - (u - FACE) / FACE; z = -half(s, v); }
    else { // round spine cap from -z over the back to +z
      const a = -PI / 2 + (u - 2 * FACE) / (1 - 2 * FACE) * PI, H = half(0, v);
      p.set(S[0] - nx * Math.cos(a) * H * 0.9, S[1] - ny * Math.cos(a) * H * 0.9, Math.sin(a) * H); return;
    }
    if (o.roundEdge) { const H = half(1, v), k = sst(0.86, 1, s); // swell the last bit into a round edge
      p.set(lerp(S[0], E[0], s) + nx * Math.sin(k * PI / 2) * H * 0.9 * k, lerp(S[1], E[1], s) + ny * Math.sin(k * PI / 2) * H * 0.9 * k, z); return; }
    p.set(lerp(S[0], E[0], s), lerp(S[1], E[1], s), z);
  }, nu, nv, { wrap: true, flip: true, ...o });
}
// grind profile: flat to `flat`, then a straight bevel to a fine edge
export const grind = (H, flat = 0.55, edgeH = 0.06) => (s, v) => { const h = H(v); return s < flat ? h * (1 - 0.18 * s / flat) : h * lerp(0.82, edgeH, (s - flat) / (1 - flat)); };
export const brassRound = H => (s, v) => H(v) * (0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(s * 2 - 1), 4))));

// ---- sculpted detail (source model only, heights in metres)
export const cells = (x, y) => { // soft hammer dimples: distance to a jittered grid point
  const xi = Math.floor(x), yi = Math.floor(y); let d = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = xi + i + noise(xi + i + 0.5, yi + j + 7.5) , cy = yi + j + noise(xi + i + 3.5, yi + j + 1.5); d = Math.min(d, Math.hypot(x - cx, y - cy)); }
  return d;
};
export const hammer = (su, sv, a) => (u, v) => -Math.max(0, 0.55 - cells(u * su, v * sv)) * a + fbm(u * su * 3, v * sv * 3, 2) * a * 0.12;
export const grindLines = (n, a) => (u, v) => (noise(v * n, u * 4) - 0.5) * a + (noise(v * n * 3.1, u * 9) - 0.5) * a * 0.4;
export const grain = (su, sv, a) => (u, v) => fbm(u * su, v * sv, 4) * a + (Math.pow(Math.abs(Math.sin(v * sv * 0.7 + fbm(u * su * 0.3, v * sv * 0.2, 3) * 5)), 18) - 0.05) * -a * 0.8;
export const helix = (turns, a, phase = 0) => (u, v) => { const f = v * turns - u + phase; const x = f - Math.floor(f); return Math.pow(Math.sin(x * PI), 0.6) * a - a * 0.6; };
export const crossWrap = (turns, a) => (u, v) => { const f1 = v * turns - u, f2 = v * turns + u; const r = x => Math.pow(Math.sin((x - Math.floor(x)) * PI), 0.7); return Math.max(r(f1), r(f2)) * a - a * 0.7; };
export const stitches = (n, a, at = 0.5, w = 0.02) => (u, v) => { const d = Math.abs(u - at); if (d > w) return 0; const x = v * n; return -a * Math.pow(Math.sin((x - Math.floor(x)) * PI), 3) * (1 - d / w); };
export const pits = (su, sv, a) => (u, v) => -Math.pow(Math.max(0, noise(u * su, v * sv) - 0.72) / 0.28, 2) * a + fbm(u * su * 2.3, v * sv * 2.3, 3) * a * 0.25;
export const sum = (...f) => (u, v) => { let s = 0; for (const g of f) s += g(u, v); return s; };
export const band = (fn, v0, v1, f = 0.01) => (u, v) => fn(u, v) * sst(v0 - f, v0, v) * (1 - sst(v1, v1 + f, v));

// ------------------------------------------------------------------ painting
// relief for the bake: every chart starts at mid height, so lines can be cut in (darker) or raised (lighter)
export const hbase = (P, w, h) => P.ink(null, 0.5, k => k.fillRect(-5, -5, w + 10, h + 10));
export function steelFace(P, w, h, base, light, dark, o = {}) {
  P.base(base).mottle(light, 40, 50, 0.16).mottle(dark, 30, 60, 0.12);
  // grind lines along the bevel (the right part of each face in u)
  P.ink(light, null, k => { k.globalAlpha = 0.25; for (let i = 0; i < 160; i++) { const y = P.R() * h, x0 = (o.bevel0 ?? 0.6) * w * (0.5 + 0.5 * P.R()); k.beginPath(); k.moveTo(x0, y); k.lineTo(x0 + w * 0.05 * P.R(), y + 2); k.stroke(); } }, 0.6);
}
export function paintBlade(P, w, h, o) {
  // the canvas holds both faces side by side in u (0..F +z face, F..2F -z face) and the spine strip
  const F = FACE * w;
  P.base(o.base); hbase(P, w, h);
  for (const [x0, flip] of [[0, false], [F, true]]) {
    P.c.save(); P.c.beginPath(); P.c.rect(x0, -5, F, h + 10); P.c.clip();
    // body of the face
    P.mottle(o.light, 30, 40, 0.14).mottle(o.dark, 24, 50, 0.12);
    // bevel: brighter, ground toward the edge
    const bx = s => flip ? x0 + (1 - s) * F : x0 + s * F;
    const g = P.c.createLinearGradient(bx(o.flat), 0, bx(1), 0); g.addColorStop(0, o.base); g.addColorStop(0.2, o.bevel); g.addColorStop(1, o.edge);
    P.c.fillStyle = g; P.c.globalAlpha = 0.9; const xa = bx(o.flat), xb = bx(1); P.c.fillRect(Math.min(xa, xb), -5, Math.abs(xb - xa), h + 10); P.c.globalAlpha = 1;
    P.c.strokeStyle = o.edge; P.c.globalAlpha = 0.22; P.c.lineWidth = 0.6;
    for (let i = 0; i < 220; i++) { const y = P.R() * h, s = o.flat + P.R() * (1 - o.flat); P.c.beginPath(); P.c.moveTo(bx(s), y); P.c.lineTo(bx(Math.min(1, s + 0.08)), y + 1.5); P.c.stroke(); }
    P.c.globalAlpha = 1;
    // engraving (painted relief): drawn in face coordinates (s across, v along)
    if (o.engrave) o.engrave(P, (s, v) => [bx(s), v * h], F, h, flip);
    P.c.restore();
  }
  // spine strip
  P.ink(o.spine || o.dark, null, k => { k.fillRect(2 * F - 1, -5, w - 2 * F + 6, h + 10); });
}
export function paintBone(P, w, h, o = {}) {
  hbase(P, w, h); P.base(o.base || PAL.bone).mottle(PAL.boneL, 40, 30, 0.25).mottle(PAL.boneD, 40, 40, 0.18).mottle('#b89a8c', 30, 20, 0.2);
  // long grain and hairline cracks
  P.ink(PAL.boneC, 0.12, k => { k.globalAlpha = 0.35; for (let i = 0; i < 26; i++) { let x = P.R() * w, y = P.R() * h; k.beginPath(); k.moveTo(x, y); for (let j = 0; j < 8; j++) { x += (P.R() - 0.5) * 5; y += 4 + P.R() * 10; k.lineTo(x, y); } k.stroke(); } }, 0.7);
  P.ink('#f4e2d8', null, k => { k.globalAlpha = 0.18; for (let i = 0; i < 40; i++) { k.beginPath(); k.moveTo(P.R() * w, P.R() * h); k.lineTo(P.R() * w, P.R() * h); k.stroke(); } }, 0.5);
}
export function paintBrass(P, w, h) {
  hbase(P, w, h); P.base(PAL.brass).mottle(PAL.brassL, 30, 30, 0.22).mottle(PAL.brassD, 30, 30, 0.2).mottle('#6a5a3a', 14, 20, 0.12);
}
export function paintLeather(P, w, h, base = PAL.leather, o = {}) {
  hbase(P, w, h); P.base(base).mottle(PAL.leatherL, 40, 40, 0.18).mottle(PAL.leatherD, 40, 50, 0.22);
  P.ink(PAL.leatherD, null, k => { k.globalAlpha = 0.25; for (let i = 0; i < 300; i++) { k.fillRect(P.R() * w, P.R() * h, 1, 1); } });
}
export function threadBand(P, x0, x1, y0, y1, turns, col = PAL.thread, colL = PAL.threadL, cross = false) {
  // painted thread wrap, matching the sculpted helix: diagonal stripes
  P.ink(col, 0.5, k => { k.fillRect(x0, y0, x1 - x0, y1 - y0); });
  P.ink(colL, null, k => {
    k.save(); k.beginPath(); k.rect(x0, y0, x1 - x0, y1 - y0); k.clip(); k.globalAlpha = 0.75; k.lineWidth = Math.max(0.8, (y1 - y0) / turns * 0.28);
    const pitch = (y1 - y0) / turns, W = x1 - x0;
    for (let i = -2; i < turns + 2; i++) { const y = y0 + i * pitch; k.beginPath(); k.moveTo(x0, y); k.lineTo(x1, y + pitch); k.stroke(); if (cross) { k.beginPath(); k.moveTo(x1, y); k.lineTo(x0, y + pitch); k.stroke(); } }
    k.restore();
  });
  P.ink(PAL.threadD, null, k => { k.save(); k.beginPath(); k.rect(x0, y0, x1 - x0, y1 - y0); k.clip(); k.globalAlpha = 0.5; k.lineWidth = 0.7; const pitch = (y1 - y0) / turns; for (let i = -2; i < turns + 2; i++) { const y = y0 + i * pitch + pitch * 0.5; k.beginPath(); k.moveTo(x0, y); k.lineTo(x1, y + pitch); k.stroke(); } k.restore(); });
}

