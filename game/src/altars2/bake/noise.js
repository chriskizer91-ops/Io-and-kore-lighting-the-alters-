// Noise for the stone bakes (node only): gradient noise, fbm, ridged lines and cell pits.
// Deterministic: the same seed always carves the same stone.
const P = new Uint8Array(512);
{
  let s = 1337; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
}
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;
function grad(h, x, y, z) { const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); }
// gradient noise, about -1..1
export function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
  const xi = X & 255, yi = Y & 255, zi = Z & 255, u = fade(x), v = fade(y), w = fade(z);
  const A = P[xi] + yi, AA = P[A] + zi, AB = P[A + 1] + zi, B = P[xi + 1] + yi, BA = P[B] + zi, BB = P[B + 1] + zi;
  return lerp(lerp(lerp(grad(P[AA] & 15, x, y, z), grad(P[BA] & 15, x - 1, y, z), u), lerp(grad(P[AB] & 15, x, y - 1, z), grad(P[BB] & 15, x - 1, y - 1, z), u), v),
    lerp(lerp(grad(P[AA + 1] & 15, x, y, z - 1), grad(P[BA + 1] & 15, x - 1, y, z - 1), u), lerp(grad(P[AB + 1] & 15, x, y - 1, z - 1), grad(P[BB + 1] & 15, x - 1, y - 1, z - 1), u), v), w) * 1.05;
}
export function fbm(x, y, z, oct = 4, lac = 2.03, gain = 0.5) {
  let a = 1, s = 0, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(x, y, z); n += a; a *= gain; x = x * lac + 17.1; y = y * lac + 3.7; z = z * lac + 9.3; }
  return s / n;
}
// thin wandering lines (cracks, veins): 1 on the line, falling to 0 at `width` away (in noise units)
export function ridge(x, y, z, width = 0.03) { const n = Math.abs(noise(x, y, z)); return n < width ? 1 - n / width : 0; }
// cells: distance to the nearest scattered point (pits, grains). Returns [nearest, second nearest] distances
function h3(x, y, z) { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1440662683)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
export const hash3 = h3;
const CELL = [0, 0];
export function cells(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let d1 = 9, d2 = 9;
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = X + i, cy = Y + j, cz = Z + k, px = cx + h3(cx, cy, cz), py = cy + h3(cx + 31, cy, cz), pz = cz + h3(cx, cy + 57, cz);
    const d = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2;
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  CELL[0] = Math.sqrt(d1); CELL[1] = Math.sqrt(d2); return CELL;
}
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
