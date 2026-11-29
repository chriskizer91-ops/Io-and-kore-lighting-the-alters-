// Noise and shaping helpers for the creature bake (runs in Node and in the browser; no three.js needed).
const { floor, sqrt, abs, min, max, sin, cos, PI } = Math;

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const fract = x => x - floor(x);
export const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h); };

// integer hash -> [0,1)
export function h3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function h2(x, y) { return h3(x, y, 1013); }
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);

// gradient noise, about -1..1
const G = new Float32Array(256 * 3);
for (let i = 0; i < 256; i++) { const a = h2(i, 7) * PI * 2, z = h2(i, 11) * 2 - 1, r = sqrt(1 - z * z); G[i * 3] = r * cos(a); G[i * 3 + 1] = r * sin(a); G[i * 3 + 2] = z; }
const P = new Uint8Array(512); { const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = floor(h2(i, 3) * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
function gd(ix, iy, iz, x, y, z) { const g = P[(P[(P[ix & 255] + iy) & 255] + iz) & 255] * 3; return G[g] * x + G[g + 1] * y + G[g + 2] * z; }
export function n3(x, y, z) {
  const ix = floor(x), iy = floor(y), iz = floor(z), fx = x - ix, fy = y - iy, fz = z - iz, u = fade(fx), v = fade(fy), w = fade(fz);
  const a = mix(gd(ix, iy, iz, fx, fy, fz), gd(ix + 1, iy, iz, fx - 1, fy, fz), u), b = mix(gd(ix, iy + 1, iz, fx, fy - 1, fz), gd(ix + 1, iy + 1, iz, fx - 1, fy - 1, fz), u);
  const c = mix(gd(ix, iy, iz + 1, fx, fy, fz - 1), gd(ix + 1, iy, iz + 1, fx - 1, fy, fz - 1), u), d = mix(gd(ix, iy + 1, iz + 1, fx, fy - 1, fz - 1), gd(ix + 1, iy + 1, iz + 1, fx - 1, fy - 1, fz - 1), u);
  return mix(mix(a, b, v), mix(c, d, v), w) * 1.6;
}
export function fbm(x, y, z, oct = 4, lac = 2.03, g = 0.5) { let s = 0, a = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * n3(x, y, z); n += a; a *= g; x *= lac; y *= lac; z *= lac; } return s / n; }
export function ridge(x, y, z, oct = 4) { let s = 0, a = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * (1 - abs(n3(x, y, z))); n += a; a *= 0.5; x *= 2.07; y *= 2.07; z *= 2.07; } return s / n; }
// cellular: distance to nearest and second-nearest feature point (2D, on a plane of arbitrary coordinates)
export function cell2(x, y, jit = 0.85) {
  const ix = floor(x), iy = floor(y); let d1 = 9, d2 = 9, id = 0, cx = 0, cy = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const X = ix + i, Y = iy + j, px = X + 0.5 + (h2(X, Y) - 0.5) * jit, py = Y + 0.5 + (h2(Y + 31, X - 17) - 0.5) * jit, d = (px - x) ** 2 + (py - y) ** 2;
    if (d < d1) { d2 = d1; d1 = d; id = h2(X * 7 + 3, Y * 13 + 5); cx = px; cy = py; } else if (d < d2) d2 = d;
  }
  return { d1: sqrt(d1), d2: sqrt(d2), id, cx, cy };
}
export function cell3(x, y, z) {
  const ix = floor(x), iy = floor(y), iz = floor(z); let d1 = 9, d2 = 9, id = 0;
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const X = ix + i, Y = iy + j, Z = iz + k, d = (X + h3(X, Y, Z) - x) ** 2 + (Y + h3(Y, Z, X) - y) ** 2 + (Z + h3(Z, X, Y) - z) ** 2;
    if (d < d1) { d2 = d1; d1 = d; id = h3(X + 9, Y + 9, Z + 9); } else if (d < d2) d2 = d;
  }
  return { d1: sqrt(d1), d2: sqrt(d2), id };
}

// colours: '#rrggbb' -> [r,g,b] 0..1 (sRGB), mixing in sRGB is fine for painting
export const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
export const cmix = (a, b, t) => { t = clamp(t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const cmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const cgrad = (stops, t) => { t = clamp(t); for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return cmix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0] || 1)); return stops[stops.length - 1][1]; };
export const lum = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
export { floor, sqrt, abs, min, max, sin, cos, PI };
