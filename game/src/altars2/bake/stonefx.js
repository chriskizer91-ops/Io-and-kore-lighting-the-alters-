// What stone looks like, close up (node only): the carving and colour fields the charts call per texel.
// Every function adds to f = { d (how deep, metres, inward), tone (0 dark .. 1 light, before the region's colours),
// metal (inlaid gold or brass), moss, glow (lines that light up when the altar is lit), ink (small shadows) }.
import { noise, fbm, ridge, cells, clamp, sst } from './noise.js';
const { sqrt, abs, min, max, hypot, cos, sin, atan2, PI, floor } = Math;
const TAU = PI * 2;

// distance from p to segment ab (2D)
export function segD(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-12, u = clamp(((px - ax) * dx + (py - ay) * dy) / L); return hypot(px - ax - u * dx, py - ay - u * dy); }
// signed distance to a polygon (negative inside)
export function polyD(px, py, P) {
  let d = 1e9, inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j]; d = min(d, segD(px, py, xj, yj, xi, yi));
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside ? -d : d;
}
// an n-pointed star polygon around (cx, cy): outer radius R, inner radius r, first point at angle a0 (from +y)
export function starPoly(cx, cy, R, r, n = 10, a0 = 0) { const P = []; for (let i = 0; i < n * 2; i++) { const a = a0 + i * PI / n, k = i % 2 ? r : R; P.push([cx + sin(a) * k, cy + cos(a) * k]); } return P; }
// signed distance to a star, quick: by symmetry, into one sector
export function starD(px, py, R, r, n = 10, a0 = 0) {
  let a = atan2(px, py) - a0; const sec = PI / n; a = ((a % (2 * sec)) + 2 * sec) % (2 * sec); if (a > sec) a = 2 * sec - a;
  const L = hypot(px, py), x = sin(a) * L, y = cos(a) * L; // now in the sector between a point (angle 0) and an inner corner (angle sec)
  const ax = 0, ay = R, bx = sin(sec) * r, by = cos(sec) * r, d = segD(x, y, ax, ay, bx, by);
  const side = (bx - ax) * (y - ay) - (by - ay) * (x - ax); return side < 0 ? -d : d;
}

// ------------------------------------------------------------------ plain stone
// o: { seed, tone, var (tone variation), grain, rough, pits (cells per metre), tool: { a (angle, radians in s-t), pitch, depth },
//      cracks, wear, joint (half-width), moss, wet, margin (drafted border width) }
export function stone(f, ctx, o) {
  const [x, y, z] = ctx.p, sd = (o.seed || 1) * 7.31, e = ctx.ed;
  const m1 = fbm(x * 0.7 + sd, y * 0.7, z * 0.7, 3), m2 = fbm(x * 3.1, y * 3.1 + sd, z * 3.1, 3), m3 = fbm(x * 11, y * 11, z * 11 + sd, 2);
  f.tone = (o.tone ?? 0.5) + (o.var ?? 1) * (0.2 * m1 + 0.1 * m2 + 0.05 * m3) + (o.stoneTone || 0);
  // pale mineral veins, here and there
  if (o.veins !== 0) { const vw = 0.45 * fbm(x * 0.9, y * 0.9 + sd, z * 0.9, 2), vr = ridge(x * 2.3 + vw + sd, y * 2.3 - vw, z * 2.3, 0.01) * sst(0.15, 0.4, fbm(x * 1.3 + 9, y * 1.3, z * 1.3 + sd, 2)); f.tone += 0.16 * vr * (o.veins || 1); }
  if (o.grain) { const g = noise(x * 230 + sd, y * 230, z * 230), g2 = noise(x * 90, y * 90 + sd, z * 90); f.tone += o.grain * (g > 0.42 ? 0.16 : g < -0.5 ? -0.12 : 0) + o.grain * 0.05 * g2; }
  // the stone's skin: a fine roughness, plus pits
  f.d = (o.rough ?? 0.0006) * (0.5 + 0.5 * fbm(x * 60 + sd, y * 60, z * 60, 3)) + (o.rough ?? 0.0006) * 0.8 * (0.5 + 0.5 * fbm(x * 14, y * 14 + sd, z * 14, 2));
  if (o.pits) { const c = cells(x * o.pits + sd, y * o.pits, z * o.pits); if (c[0] < 0.26) { const k = 1 - c[0] / 0.26; f.d += 0.0018 * k * k; f.tone -= 0.05 * k; } }
  // drafted margin: a smooth band round the face, the middle left pecked or tooled
  const inMargin = o.margin ? sst(o.margin, o.margin * 0.6, min(e.edge, e.seam + 0.004)) : 0;
  if (o.tool && inMargin < 1) {
    const a = o.tool.a ?? 0, ph = (ctx.s * cos(a) + ctx.t * sin(a)) / (o.tool.pitch || 0.012) + 0.7 * noise(x * 9 + sd, y * 9, z * 9);
    const g = Math.pow(0.5 + 0.5 * cos(ph * TAU), 3) * sst(-0.35, 0.1, noise(x * 4, y * 4 + sd, z * 4 + 3));
    f.d += (o.tool.depth || 0.0008) * g * (1 - inMargin);
  }
  if (o.margin) { f.d *= 1 - 0.6 * inMargin; f.tone += 0.03 * inMargin; }
  // cracks: thin wandering lines, deeper in the middle
  if (o.cracks) {
    const w = 0.6 * fbm(x * 1.1, y * 1.1 + sd, z * 1.1, 2), r1 = ridge(x * 1.6 + w + sd, y * 1.6 + w, z * 1.6, 0.014 * o.cracks), r2 = ridge(x * 4.2 + w, y * 4.2, z * 4.2 + sd, 0.012 * o.cracks) * sst(0.1, 0.4, fbm(x * 2, y * 2, z * 2 + sd, 2));
    const r = max(r1, r2 * 0.8) * sst(0.12, 0.32, fbm(x * 0.9 + 4, y * 0.9 + sd, z * 0.9, 2)); if (r > 0) { f.d += 0.0045 * r * r; f.ink *= 1 - 0.55 * r; f.tone -= 0.1 * r; f.moss = max(f.moss, 0.6 * r * (o.moss ? 1 : 0)); }
  }
  // worn outside corners: rounded, with chips knocked out, and a little lighter where the skin has worn away
  if (o.wear !== 0) {
    const W = o.wear || 1, re = (0.009 + 0.006 * (0.5 + 0.5 * noise(x * 7 + sd, y * 7, z * 7))) * W, de = e.edge;
    if (de < re) { const q = re - de; f.dw += re - sqrt(max(0, re * re - q * q)); f.tone += 0.06 * (q / re); }
    if (de < 0.06 * W) {
      const cn = fbm(x * 16 + sd, y * 16, z * 16, 3), k = 1 - de / (0.06 * W);
      if (cn > 0.28) { const c = clamp((cn - 0.28) * 7) * k; f.dw += 0.012 * W * c * c; f.tone += 0.07 * c; f.ink *= 1 - 0.15 * c; }
      f.tone += 0.05 * k * k;
    }
  }
  // joints where the stone meets the next stone
  if (o.joint) { const jw = o.joint, js = e.seam; if (js < jw * 2.2) { const k = sst(jw * 1.7, jw * 0.3, js); f.d += 0.0042 * k; f.ink *= 1 - 0.55 * k; f.tone -= 0.12 * k; if (o.moss) f.moss = max(f.moss, k * sst(-0.1, 0.4, fbm(x * 9, y * 9 + sd, z * 9, 2)) * o.moss); } }
  // inside corners: dark, and moss creeps out of them
  if (e.inner < 0.08) { const k = 1 - e.inner / 0.08; f.ink *= 1 - 0.35 * k * k; f.tone -= 0.08 * k; if (o.moss) f.moss = max(f.moss, o.moss * k * sst(-0.15, 0.35, fbm(x * 6 + sd, y * 6, z * 6, 3))); }
  // moss on the open face (more on top faces, set by the chart)
  if (o.moss && o.mossOpen) { const mn = fbm(x * 2.4 + sd, y * 2.4, z * 2.4, 3) + 0.35 * fbm(x * 11, y * 11, z * 11 + sd, 2); f.moss = max(f.moss, o.moss * o.mossOpen * sst(0.18, 0.5, mn)); }
  if (f.moss > 0) { f.d -= 0.0012 * f.moss * (0.6 + 0.4 * noise(x * 80, y * 80, z * 80)); }
}

// ------------------------------------------------------------------ inlay and engraving
// a metal strip along a distance field: dist (metres) to the strip's middle line, w its width
export function inlay(f, dist, w, glow = 1) {
  const h = w / 2;
  if (dist < h + 0.003) {
    const inside = sst(h + 0.0008, h - 0.0008, dist);
    // a fine groove where the metal meets the stone, the metal itself sits flush and a touch hammered
    const lip = sst(0.0022, 0, abs(dist - h)); f.d = f.d * (1 - inside) + inside * (0.0004 + 0.0003 * f.tone) + 0.0018 * lip; f.ink *= 1 - 0.4 * lip;
    f.metal = max(f.metal, inside); f.glow = max(f.glow, inside * glow);
  }
}
// a joint between two stones laid side by side: dist (metres) to the joint's line
export function joint(f, dist, jw = 0.004, moss = 0, p = [0, 0, 0]) {
  if (dist >= jw * 2.2) return;
  const k = sst(jw * 1.7, jw * 0.3, dist); f.d += 0.0042 * k; f.ink *= 1 - 0.55 * k; f.tone -= 0.12 * k;
  if (moss) f.moss = max(f.moss, k * moss * sst(-0.1, 0.4, fbm(p[0] * 9, p[1] * 9 + 2, p[2] * 9, 2)));
}
// an engraved line: a rounded groove `w` wide, `depth` deep. glow: lights up when the altar is lit
export function engrave(f, dist, w, depth = 0.0016, glow = 0, ink = 0.45) {
  const h = w / 2; if (dist >= h) return;
  const q = dist / h, k = sqrt(max(0, 1 - q * q));
  f.d += depth * k; f.ink *= 1 - ink * k; f.tone -= 0.06 * k; if (glow) f.glow = max(f.glow, glow * sst(1, 0.5, q));
}
// a recessed carving: sdf < 0 inside the shape. Flat floor `depth` deep with a 45-degree bevel
export function carve(f, sdf, depth = 0.004, ink = 0.5, glow = 0) {
  if (sdf >= 0) return;
  const k = clamp(-sdf / (depth * 1.2)); // the bevel: 0 at the rim, 1 once a depth's width inside
  f.d += depth * k; f.ink *= 1 - ink * k; f.tone -= 0.05 * k; if (glow) f.glow = max(f.glow, glow * sst(0, -0.0015, sdf));
}
// a raised relief: sdf < 0 inside; stands `h` proud, rounded edge
export function relief(f, sdf, h = 0.003) {
  if (sdf > 0.004) return;
  const k = sst(0.004, -0.004, sdf); f.d -= h * k; f.tone += 0.04 * k;
}
// moon phases and stars along a band (a frieze), in the band's own (u along, v up) metres
export function frieze(f, u, v, H, seed = 1, step = 0.24) {
  const i = floor(u / step), cu = (i + 0.5) * step, cv = H * 0.5, du = u - cu, dv = v - cv, kind = ((i % 6) + 6) % 6;
  const R = H * 0.3;
  let sdf;
  if (kind === 0 || kind === 3) sdf = hypot(du, dv) - R;                           // full / new moon
  else if (kind === 1 || kind === 5) sdf = max(hypot(du, dv) - R, -(hypot(du - R * 0.55 * (kind === 1 ? 1 : -1), dv) - R * 0.92)); // crescents
  else if (kind === 2) sdf = max(hypot(du, dv) - R, -(du - R * 0.05));             // half moon
  else sdf = starD(du, dv, R * 1.05, R * 0.45, 5, 0);                              // a star
  if (kind === 3) { engrave(f, abs(hypot(du, dv) - R), 0.006, 0.002, 0.35); }       // the new moon is only an outline
  else carve(f, sdf, 0.0035, 0.45, 0.3);
  // little stars between
  const su = u - (i + (seed % 2 ? 0.2 : 0.85)) * step, sv = v - H * (0.22 + 0.55 * ((i * 7 + seed) % 3) / 2);
  carve(f, starD(su, sv, H * 0.08, H * 0.035, 5, 0.3), 0.0018, 0.35, 0.5);
  // a ruled line above and below
  engrave(f, abs(v - H * 0.08), 0.005, 0.0012); engrave(f, abs(v - H * 0.92), 0.005, 0.0012);
}
// a row of runes (short straight strokes), in (u along, v up)
export function runes(f, u, v, y0, h, seed = 1, pitch = 0.085) {
  if (v < y0 - 0.01 || v > y0 + h + 0.01) return;
  const i = floor(u / pitch), cu = i * pitch + pitch * 0.5, lv = (v - y0) / h, lu = (u - cu) / h;
  const R = n => { const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return x - floor(x); };
  let d = 9; const strokes = 2 + floor(R(i) * 3);
  // a stave, then branches
  d = min(d, segD(lu, lv, 0, 0, 0, 1));
  for (let k = 0; k < strokes; k++) { const a = R(i * 5 + k), b = R(i * 7 + k + 9), c = R(i * 3 + k + 4); d = min(d, segD(lu, lv, 0, 0.25 + 0.6 * a, (b - 0.5) * 0.9, 0.25 + 0.6 * c)); }
  engrave(f, d * h, 0.0055, 0.0018, 0.35);
}
export { noise, fbm, ridge, cells, clamp, sst };
