// Source model of the altar skull (a horned ram/goat skull), in plain maths so the same code runs in
// node (the bake, see skullbake.mjs) and in a browser page (the clay viewer, see src/skullview.js).
// The game itself never runs this file: it loads the finished in-game mesh and maps from src/skullbake.js.
//
// The bone is described as a solid (a signed distance field built from ellipsoids, a lofted muzzle,
// rings for the eye-socket rims and carved-out hollows). A grid of rays shot inward from a line down
// the middle of the skull finds its surface, so every surface point has a (u, v) address. A coarse
// grid gives the shape, a 1280 x 1024 grid with sutures, pores, cracks and the carved star sculpted in
// gives the detailed source model, and because both share (u, v) the detail can be baked texel for texel.
//
// Skull space: +Z toward the nose, +Y up through the forehead, X to the sides. One unit = skull length.

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
const sq = Math.sqrt, abs = Math.abs, min = Math.min, max = Math.max, sin = Math.sin, cos = Math.cos;

// ---------------------------------------------------------------- noise
function h3(x, y, z) { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1440662683)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const a = h3(xi, yi, zi), b = h3(xi + 1, yi, zi), c = h3(xi, yi + 1, zi), d = h3(xi + 1, yi + 1, zi);
  const e = h3(xi, yi, zi + 1), f = h3(xi + 1, yi, zi + 1), g = h3(xi, yi + 1, zi + 1), h = h3(xi + 1, yi + 1, zi + 1);
  const p = a + (b - a) * fx, q = c + (d - c) * fx, r = e + (f - e) * fx, s = g + (h - g) * fx;
  const m = p + (q - p) * fy, n = r + (s - r) * fy;
  return (m + (n - m) * fz) * 2 - 1;
}
export function fbm3(x, y, z, o = 4) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += noise3(x, y, z) * a; n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.3; z = z * 2.03 + 4.7; } return s / n; }
// cellular "pores": 0 at a pore centre, 1 away from it
function pores(x, y, z, dens) {
  x *= dens; y *= dens; z *= dens; const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let best = 9;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
    const cx = xi + dx, cy = yi + dy, cz = zi + dz; if (h3(cx + 91, cy, cz) > 0.45) continue;
    const px = cx + h3(cx, cy, cz) - x, py = cy + h3(cx, cy + 57, cz) - y, pz = cz + h3(cx, cy, cz + 113) - z, d = px * px + py * py + pz * pz; if (d < best) best = d;
  }
  return min(1, sq(best) * 2.6);
}

// ---------------------------------------------------------------- distance field pieces
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; };
function sdEll(x, y, z, cx, cy, cz, rx, ry, rz) {
  const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz, k0 = sq(px * px + py * py + pz * pz);
  if (k0 < 1e-7) return -min(rx, ry, rz);
  const qx = px / rx, qy = py / ry, qz = pz / rz; return k0 * (k0 - 1) / sq(qx * qx + qy * qy + qz * qz);
}
function sdCap(x, y, z, ax, ay, az, bx, by, bz, r1, r2) {
  const bax = bx - ax, bay = by - ay, baz = bz - az, pax = x - ax, pay = y - ay, paz = z - az;
  const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz));
  const dx = pax - bax * h, dy = pay - bay * h, dz = paz - baz * h; return sq(dx * dx + dy * dy + dz * dz) - (r1 + (r2 - r1) * h);
}
function sdTorus(x, y, z, cx, cy, cz, nx, ny, nz, R, r, squash = 1) {
  const px = x - cx, py = y - cy, pz = z - cz, h = px * nx + py * ny + pz * nz, q = sq(max(0, px * px + py * py + pz * pz - h * h)) - R; return sq(q * q + h * h * squash) - r;
}
function sdBox(x, y, z, cx, cy, cz, hx, hy, hz, r) {
  const qx = abs(x - cx) - hx + r, qy = abs(y - cy) - hy + r, qz = abs(z - cz) - hz + r;
  const ox = max(qx, 0), oy = max(qy, 0), oz = max(qz, 0); return sq(ox * ox + oy * oy + oz * oz) + min(max(qx, max(qy, qz)), 0) - r;
}
// smooth table lookup (cubic Hermite through the rows): rows [z, a, b, ...]
function table(rows) {
  const n = rows.length, m = rows[0].length - 1, out = new Float64Array(m);
  const tan = rows.map((r, i) => { const A = rows[Math.max(0, i - 1)], B = rows[Math.min(n - 1, i + 1)]; return r.slice(1).map((_, j) => (B[j + 1] - A[j + 1]) / (B[0] - A[0])); });
  return z => {
    let i = 0; while (i < n - 2 && z > rows[i + 1][0]) i++;
    const A = rows[i], B = rows[i + 1], h = B[0] - A[0], k = clamp((z - A[0]) / h), k2 = k * k, k3 = k2 * k;
    const a = 2 * k3 - 3 * k2 + 1, b = k3 - 2 * k2 + k, c = -2 * k3 + 3 * k2, d = k3 - k2;
    for (let j = 0; j < m; j++) out[j] = a * A[j + 1] + b * h * tan[i][j] + c * B[j + 1] + d * h * tan[i + 1][j]; return out;
  };
}

// ---------------------------------------------------------------- the skull
// Face loft: for each z, the top (nose bridge) line, the bottom (palate) line and the half width.
const LOFT = table([
  //  z      top     bottom  halfW   roof taper
  [-0.16, 0.150, -0.108, 0.165, 0.10],
  [-0.06, 0.153, -0.124, 0.172, 0.12],
  [0.03, 0.142, -0.134, 0.150, 0.22],
  [0.12, 0.122, -0.137, 0.124, 0.34],
  [0.22, 0.096, -0.135, 0.102, 0.42],
  [0.32, 0.067, -0.130, 0.086, 0.46],
  [0.42, 0.036, -0.124, 0.074, 0.44],
  [0.52, -0.020, -0.119, 0.058, 0.34],
  [0.60, -0.076, -0.115, 0.036, 0.22],
]);
// final proportions: the solid above is authored long and low, then squashed a little shorter and made deeper
export const SC = [1.06, 1.2, 0.9];
const ORB = { c: [0.140, 0.032, -0.03], n: [0.78, 0.24, 0.578], R: 0.076, r: 0.021 };
{ const l = Math.hypot(...ORB.n); ORB.n = ORB.n.map(v => v / l); }
export const HORN_BASE = [0.094, 0.135, -0.165]; // before SC

const NOSE = (ax, y, z) => sdEll(ax * (1 + max(0, z - 0.5) * 2.2), y + (z - 0.5) * 0.36, z, 0, -0.03, 0.492, 0.045, 0.06, 0.099);
const SOCKET = (ax, y, z) => { const c = ORB.c, n = ORB.n; return sdCap(ax, y, z, c[0] + n[0] * 0.05, c[1] + n[1] * 0.05, c[2] + n[2] * 0.05, c[0] - n[0] * 0.04, c[1] - n[1] * 0.04, c[2] - n[2] * 0.04, ORB.R - 0.004, 0.028); };
// 0 on open bone .. 1 deep inside an eye socket or the nose (final-space point)
export function hollow(x, y, z) { const ax = abs(x) / SC[0]; y /= SC[1]; z /= SC[2]; return max(sst(0.011, -0.004, SOCKET(ax, y, z)), sst(0.006, -0.012, NOSE(ax, y, z)) * sst(0.36, 0.42, z)); }

export function sdSkull(x, y, z) {
  const ax = abs(x);
  // braincase, kept small and tucked in behind the horns
  let d = sdEll(ax, y, z, 0, 0.012, -0.25, 0.118, 0.106, 0.132);
  // forehead plate, broad and only slightly domed
  d = smin(d, sdEll(ax, y, z, 0, 0.02, -0.075, 0.176, 0.136, 0.19), 0.05);
  // face and muzzle loft
  {
    const L = LOFT(z), top = L[0], bot = L[1], w = L[2], tp = L[3], cy = (top + bot) * 0.5, hy = (top - bot) * 0.5;
    const ty = clamp((y - bot) / (top - bot)), we = w * (1 - tp * ty * ty), qx = ax / we, qy = abs(y - cy) / hy;
    const e = 2.6, k = Math.pow(Math.pow(qx, e) + Math.pow(qy, e), 1 / e);
    let dl = (k - 1) * min(we, hy) * 0.9;
    dl = smax(dl, z - 0.6, 0.02); dl = smax(dl, -0.16 - z, 0.05);
    d = smin(d, dl, 0.035);
  }
  // the forehead between the eyes is a flat plate (this is where the star is carved)
  d = smax(d, (y - 0.139) * 0.985 + (z + 0.04) * 0.17, 0.03);
  // horn cores swelling out of the top back corners, and the ridge between them
  d = smin(d, sdEll(ax, y, z, HORN_BASE[0], HORN_BASE[1] - 0.025, HORN_BASE[2], 0.082, 0.07, 0.082), 0.05);
  d = smin(d, sdEll(ax, y, z, 0, 0.112, -0.185, 0.10, 0.04, 0.045), 0.04);
  // back of the skull: nuchal crest, the two condyles that sat on the neck
  d = smin(d, sdEll(ax, y, z, 0, 0.03, -0.372, 0.075, 0.05, 0.026), 0.04);
  d = smin(d, sdEll(ax, y, z, 0.034, -0.078, -0.355, 0.022, 0.02, 0.03), 0.03);
  // cheek: zygomatic arch running back from under the eye, and the facial crest running forward
  d = smin(d, sdCap(ax, y, z, 0.178, -0.05, -0.02, 0.150, -0.04, -0.235, 0.017, 0.016), 0.022);
  d = smin(d, sdCap(ax, y, z, 0.178, -0.05, -0.02, 0.115, -0.075, 0.15, 0.022, 0.011), 0.035);
  // hollow behind the eye, between the arch and the braincase
  d = smax(d, -sdEll(ax, y, z, 0.166, 0.02, -0.165, 0.034, 0.05, 0.058), 0.03);
  // shallow pit in front of the eye, and the small nerve hole above the teeth
  d = smax(d, -sdEll(ax, y, z, 0.162, 0.03, 0.095, 0.03, 0.045, 0.06), 0.045);
  d = smax(d, -sdCap(ax, y, z, 0.112, -0.052, 0.205, 0.090, -0.050, 0.245, 0.0085, 0.006), 0.012);
  // eye-socket: a raised bony ring, then the hollow cut into it
  d = smin(d, sdTorus(ax, y, z, ORB.c[0], ORB.c[1], ORB.c[2], ORB.n[0], ORB.n[1], ORB.n[2], ORB.R, ORB.r), 0.045);
  d = smax(d, -SOCKET(ax, y, z), 0.02);
  // nose opening: the front of the upper jaw is a thin-walled scoop, open on top, running forward from under
  // the tip of the nasal bones
  d = smax(d, -NOSE(ax, y, z), 0.01);
  d = smin(d, sdEll(ax * (1 + max(0, z - 0.4) * 9), y + (z - 0.4) * 0.32, z, 0, 0.04, 0.405, 0.03, 0.01, 0.07), 0.012);
  // palate hollow between the tooth rows
  d = smax(d, -sdEll(ax, y, z, 0, -0.146, 0.16, 0.05, 0.02, 0.2), 0.03);
  // cheek teeth: a tight row a side, six crowns with two lobes each
  {
    const zc = clamp(z, 0.03, 0.275), xr = 0.116 - (zc - 0.03) * 0.13, k = clamp((zc - 0.03) / 0.245), ph = Math.pow(1 - k, 0.85) * 6;
    const hx = 0.019 - k * 0.006, hy = 0.016 - k * 0.003;
    let dt = sdBox(ax, y, z, xr, -0.147, 0.1525, hx, hy, 0.1225, 0.007);
    if (dt < 0.03) { const gap = Math.pow(abs(sin(ph * Math.PI)), 0.4), lobe = abs(sin(ph * TAU)); dt += 0.0075 * (1 - gap) + 0.003 * (1 - lobe) * clamp((ax - xr) / hx + 0.5) + 0.004 * (1 - lobe) * sst(-0.006, -0.02, y + 0.147); }
    d = smin(d, dt, 0.008);
  }
  return d;
}

// ---------------------------------------------------------------- the carved star
// {7/3} heptagram in a ring, lying on a plane across the forehead.
export const STAR = { c: [0, 0, -0.036], n: [0, 1, 0], R: 0.074, ring: 1.17 };
{ // find the forehead surface under the star's centre and its slope there (final space)
  const top = z => { let a = 0, b = 0.4; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (sdSkull(0, m / SC[1], z / SC[2]) < 0) a = m; else b = m; } return a; };
  const z0 = STAR.c[2], y0 = top(z0), dy = (top(z0 + 0.04) - top(z0 - 0.04)) / 0.08, l = Math.hypot(1, dy);
  STAR.c[1] = y0; STAR.n = [0, 1 / l, -dy / l];
}
const SP = [...Array(7)].map((_, i) => { const a = i / 7 * TAU; return [sin(a) * STAR.R, cos(a) * STAR.R]; }); // point 0 toward the back of the head
// distance (in skull units) from p to the nearest stroke of the star, measured in the star's plane
export function starDist(x, y, z) {
  const n = STAR.n, px = x - STAR.c[0], py = y - STAR.c[1], pz = z - STAR.c[2], h = px * n[0] + py * n[1] + pz * n[2];
  if (h < -0.05) return 9;
  // in-plane axes: sx = X, sy = direction toward the back of the head
  const sx = px, sy = -(pz * n[1] - py * n[2]);
  const r = sq(sx * sx + sy * sy); if (r > STAR.R * 1.5) return 9;
  let d = abs(r - STAR.R * STAR.ring);
  for (let i = 0; i < 7; i++) {
    const a = SP[i], b = SP[(i + 3) % 7], bx = b[0] - a[0], by = b[1] - a[1], qx = sx - a[0], qy = sy - a[1];
    const t = clamp((qx * bx + qy * by) / (bx * bx + by * by)), ex = qx - bx * t, ey = qy - by * t; d = min(d, sq(ex * ex + ey * ey));
  }
  return d;
}

// ---------------------------------------------------------------- sculpted fine detail (source model only)
// wandering suture lines, drawn in the top view (x, z) or the side view (y, z)
const zig = (t, s) => 0.0022 * sin(t * 260 + s) + 0.0018 * sin(t * 610 + s * 2.1) + 0.0011 * sin(t * 1400 + s * 3.3);
function sutureDist(x, y, z, ny) {
  const ax = abs(x); let d = 9;
  if (ny > 0.45) {
    // midline, from the crest between the horns down the nose bridge
    if (z > -0.3 && z < 0.44) d = min(d, abs(x - zig(z, 1.3) * sst(-0.3, -0.2, z)));
    // forehead meets the nasal bones: a shallow W across the bridge
    { const zz = 0.075 + 0.03 * abs(sin(ax * 30)) - ax * 0.2; if (ax < 0.125) d = min(d, abs(z - zz - zig(ax, 0.7) * 0.8)); }
    // edge of each nasal bone
    if (z > 0.09 && z < 0.4) { const xx = 0.05 - (z - 0.09) * 0.07; d = min(d, abs(ax - xx - zig(z, 4.1) * 0.6)); }
    // across the back of the head, behind the horns
    if (ax < 0.13) d = min(d, abs(z + 0.262 + ax * 0.2 - zig(ax, 2.2)));
  }
  // lacrimal bone in front of the eye
  if (ax > 0.08 && z > 0.02 && z < 0.2 && y > -0.07) { const yy = -0.02 + (z - 0.02) * 0.18; d = min(d, sq((y - yy - zig(z, 5.5) * 0.7) ** 2 + max(0, z - 0.19) ** 2)); }
  return d;
}
function crackDist(x, y, z, ny) {
  let d = 9; if (ny < 0.5) return d;
  // one long crack running from the right eye toward the nose, one short one on the left brow
  { const t = clamp((z - 0.03) / 0.3), xx = 0.118 - t * 0.062 + 0.006 * sin(t * 19) + 0.003 * sin(t * 53); if (x > 0 && z > 0.03 && z < 0.33) d = min(d, abs(x - xx) + (1 - sst(0, 0.12, t) * (1 - sst(0.8, 1, t))) * 0.004); }
  { const t = clamp((z + 0.14) / 0.1), xx = -0.125 + t * 0.02 + 0.004 * sin(t * 31); if (x < 0 && z > -0.14 && z < -0.04) d = min(d, abs(x - xx) + (1 - sst(0, 0.2, t) * (1 - sst(0.7, 1, t))) * 0.004); }
  return d;
}
// height to add along the normal, and the "ink" (0 = dark line, 1 = clean bone) used for the cavity plane
const _mh = { h: 0, ink: 1, glow: 0 };
export function microSkull(x, y, z, ny = 1) {
  let h = 0, ink = 1;
  // weathered bone: broad soft lumps, fine grain, scattered pores
  h += 0.0016 * fbm3(x * 26, y * 26, z * 26, 3) + 0.0007 * fbm3(x * 110, y * 110, z * 110, 3);
  const po = pores(x, y, z, 95); h -= 0.0018 * (1 - po) ** 2; ink *= 0.8 + 0.2 * po;
  // growth lines streaming down the muzzle
  if (z > 0.1) { const s = sst(0.1, 0.25, z) * sst(0.5, 0.4, z), a = Math.atan2(x, y + 0.2); h += 0.00055 * s * (0.4 + 0.6 * noise3(a * 9, z * 14, 2.5)) * sin(a * 120 + 5 * noise3(x * 22, y * 22, z * 6)); }
  const sd = sutureDist(x, y, z, ny); if (sd < 0.01) { const k = 1 - sst(0.0006, 0.003, sd); h -= 0.003 * k; h += 0.0008 * (1 - sst(0.003, 0.009, sd)) * (1 - k); ink *= 1 - 0.36 * (1 - sst(0.0005, 0.0026, sd)); }
  const cd = crackDist(x, y, z, ny); if (cd < 0.01) { const k = 1 - sst(0.0004, 0.0026, cd); h -= 0.004 * k; ink *= 1 - 0.7 * (1 - sst(0.0003, 0.0022, cd)); }
  // the star: a polished disc with a clean V-groove cut into it and a faint raised lip
  const st = starDist(x, y, z); let glow = 0;
  if (st < 0.03) {
    const disc = sst(0.03, 0.012, st); h *= 1 - 0.85 * disc; ink = lerp(ink, 1, disc);
    const k = 1 - sst(0.0012, 0.0056, st); h = h * (1 - k) - 0.007 * k + 0.001 * (1 - sst(0.0056, 0.012, st)) * (1 - k); glow = 1 - sst(0.002, 0.0052, st);
  }
  _mh.h = h; _mh.ink = ink; _mh.glow = glow; return _mh;
}

// ---------------------------------------------------------------- shrink-wrap grid
const AX_A = [0, 0.0, -0.275], AX_B = [0, -0.092, 0.385];
// grid density: finer around the eye sockets (sides) and from the brow to the nose tip
function remap(t, knots) { // monotone piecewise-linear map through [in, out] knots, smoothed
  let i = 0; while (i < knots.length - 2 && t > knots[i + 1][0]) i++;
  const A = knots[i], B = knots[i + 1]; return A[1] + (B[1] - A[1]) * (t - A[0]) / (B[0] - A[0]);
}
const VMAP = [[0, 0], [0.16, 0.2], [0.36, 0.38], [0.62, 0.56], [0.86, 0.8], [1, 1]];
export function skullRay(u, v, out) {
  const th = u * TAU, ph = remap(v, VMAP) * Math.PI, s = 0.5 - 0.5 * cos(ph), sp = sin(ph);
  out[0] = 0; out[1] = AX_A[1] + (AX_B[1] - AX_A[1]) * s; out[2] = AX_A[2] + (AX_B[2] - AX_A[2]) * s;
  out[3] = sp * sin(th); out[4] = -sp * cos(th); out[5] = -cos(ph);
}
const _r = new Float64Array(6);
// distance along the ray (from the axis outward) of the outermost bone surface
export function castSkull(u, v, tHint = 0.62) {
  skullRay(u, v, _r); const ox = _r[0], oy = _r[1], oz = _r[2], dx = _r[3], dy = _r[4], dz = _r[5];
  let t = tHint, d = 0, i = 0;
  for (; i < 200; i++) { d = sdSkull(ox + dx * t, oy + dy * t, oz + dz * t); if (d < 0.00004) break; t -= max(d * 0.55, 0.0002); if (t < 0.004) return 0.004; }
  if (d < 0) { let a = t, b = t + 0.004; for (let k = 0; k < 14; k++) { const m = (a + b) * 0.5; if (sdSkull(ox + dx * m, oy + dy * m, oz + dz * m) < 0) a = m; else b = m; } t = (a + b) * 0.5; }
  return t;
}

// Builds a (nu+1) x (nv+1) grid of surface points. Returns { nu, nv, pos, nrm }.
// u goes around (0 = underside midline, 0.5 = forehead midline), v from the back of the head to the nose.
export function skullGrid(nu, nv, micro = false, progress = null) {
  const W = nu + 1, H = nv + 1, pos = new Float32Array(W * H * 3);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < nu; i++) {
      const u = i / nu, v = j / nv, t = castSkull(u, v), q = (j * W + i) * 3; skullRay(u, v, _r);
      pos[q] = (_r[0] + _r[3] * t) * SC[0]; pos[q + 1] = (_r[1] + _r[4] * t) * SC[1]; pos[q + 2] = (_r[2] + _r[5] * t) * SC[2];
    }
    const a = j * W * 3, b = (j * W + nu) * 3; pos[b] = pos[a]; pos[b + 1] = pos[a + 1]; pos[b + 2] = pos[a + 2];
    if (progress && j % 64 === 0) progress(j / H);
  }
  let nrm = gridNormals(pos, W, H);
  let ink = null, glow = null, hgt = null;
  if (micro) {
    ink = new Float32Array(W * H); glow = new Float32Array(W * H); hgt = new Float32Array(W * H);
    for (let q = 0; q < W * H; q++) {
      const m = microSkull(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2], nrm[q * 3 + 1]); hgt[q] = m.h; ink[q] = m.ink; glow[q] = m.glow;
    }
    for (let j = 0; j < H; j++) { const a = j * W, b = j * W + nu; hgt[b] = hgt[a]; ink[b] = ink[a]; glow[b] = glow[a]; }
    for (let q = 0; q < W * H; q++) { const h = hgt[q]; pos[q * 3] += nrm[q * 3] * h; pos[q * 3 + 1] += nrm[q * 3 + 1] * h; pos[q * 3 + 2] += nrm[q * 3 + 2] * h; }
    nrm = gridNormals(pos, W, H);
  }
  return { nu, nv, W, H, pos, nrm, ink, glow, hgt };
}

// smooth normals of a wrapped grid with a collapsed first and last row (poles)
export function gridNormals(pos, W, H, poles = true) {
  const nrm = new Float32Array(W * H * 3), nu = W - 1;
  const P = (i, j, k) => pos[(j * W + i) * 3 + k];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const i0 = i === 0 ? nu - 1 : i - 1, i1 = i === nu ? 1 : i + 1, j0 = max(0, j - 1), j1 = min(H - 1, j + 1);
    const ux = P(i1, j, 0) - P(i0, j, 0), uy = P(i1, j, 1) - P(i0, j, 1), uz = P(i1, j, 2) - P(i0, j, 2);
    const vx = P(i, j1, 0) - P(i, j0, 0), vy = P(i, j1, 1) - P(i, j0, 1), vz = P(i, j1, 2) - P(i, j0, 2);
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = sq(nx * nx + ny * ny + nz * nz) || 1;
    const q = (j * W + i) * 3; nrm[q] = nx / l; nrm[q + 1] = ny / l; nrm[q + 2] = nz / l;
  }
  if (poles) for (const j of [0, H - 1]) { // a pole row shares the average of the ring next to it
    const jn = j === 0 ? 1 : H - 2; let sx = 0, sy = 0, sz = 0;
    for (let i = 0; i < nu; i++) { const q = (jn * W + i) * 3; sx += nrm[q]; sy += nrm[q + 1]; sz += nrm[q + 2]; }
    const l = sq(sx * sx + sy * sy + sz * sz) || 1; for (let i = 0; i < W; i++) { const q = (j * W + i) * 3; nrm[q] = sx / l; nrm[q + 1] = sy / l; nrm[q + 2] = sz / l; }
  }
  return nrm;
}

// ---------------------------------------------------------------- horns
// Centre line of the right horn (x > 0); the left one is its mirror with its own wear.
// Authored as it should look on the altar, where the skull is propped nose-down by SKULL_TILT; in skull space the
// horns therefore sweep back over the head by HORN_SWEEP, the way a goat's do.
export const SKULL_TILT = 0.72, HORN_SWEEP = 0.66;
const HORN_SEEN = [[0.092, 0.110, -0.150], [0.200, 0.235, -0.185], [0.370, 0.345, -0.215], [0.520, 0.500, -0.215], [0.595, 0.700, -0.180], [0.585, 0.900, -0.110], [0.510, 1.060, -0.020]];
const HORN_LEN = 0.8;
const HORN_PTS = HORN_SEEN.map(p => { const b = HORN_SEEN[0], x = (p[0] - b[0]) * HORN_LEN, y = (p[1] - b[1]) * HORN_LEN, z = (p[2] - b[2]) * HORN_LEN, c = cos(HORN_SWEEP), sn = sin(HORN_SWEEP); return [b[0] + x, b[1] + y * c + z * sn, b[2] + z * c - y * sn]; });
function catmull(pts, t, out) { // uniform Catmull-Rom through pts, t in 0..1
  const n = pts.length - 1, f = clamp(t) * n, i = min(n - 1, Math.floor(f)), k = f - i;
  const p0 = pts[max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[min(n, i + 2)], k2 = k * k, k3 = k2 * k;
  for (let a = 0; a < 3; a++) out[a] = 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * k + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * k2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * k3);
  return out;
}
// frames along the horn, carried forward without twisting
let HF = null;
function hornFrames() {
  if (HF) return HF; const N = 400, c = new Float64Array((N + 1) * 3), tn = new Float64Array((N + 1) * 3), nr = new Float64Array((N + 1) * 3), bn = new Float64Array((N + 1) * 3), len = new Float64Array(N + 1), p = [0, 0, 0], q = [0, 0, 0];
  for (let i = 0; i <= N; i++) { catmull(HORN_PTS, i / N, p); c.set(p, i * 3); if (i) len[i] = len[i - 1] + Math.hypot(p[0] - c[i * 3 - 3], p[1] - c[i * 3 - 2], p[2] - c[i * 3 - 1]); }
  for (let i = 0; i <= N; i++) { catmull(HORN_PTS, min(1, (i + 0.5) / N), p); catmull(HORN_PTS, max(0, (i - 0.5) / N), q); const l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); tn.set([(p[0] - q[0]) / l, (p[1] - q[1]) / l, (p[2] - q[2]) / l], i * 3); }
  let nx = 0, ny = 0, nz = 1; // start normal: forward
  for (let i = 0; i <= N; i++) {
    const tx = tn[i * 3], ty = tn[i * 3 + 1], tz = tn[i * 3 + 2], d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    nr.set([nx, ny, nz], i * 3); bn.set([ty * nz - tz * ny, tz * nx - tx * nz, tx * ny - ty * nx], i * 3);
  }
  return (HF = { N, c, tn, nr, bn, len, total: len[N] });
}
// growth rings: positions along the horn (0..1 of its length), crowded near the base
const RINGS = []; { let s = 0.035, k = 0; while (s < 0.93) { RINGS.push([s, 0.75 + 0.5 * h3(k, 7, 3), h3(k, 1, 9) * TAU]); s += (0.026 + 0.04 * s) * (0.75 + 0.5 * h3(k, 3, 5)); k++; } }
function hornRadius(v, th, micro, seed) {
  // v: 0 base .. 1 tip, th: around (0 = front keel)
  const base = 0.086 * Math.pow(1 - v, 0.86) * (1 - 0.1 * v) + 0.0006;
  // cross-section: a rounded triangle, keel to the front
  let r = base * (1 + 0.1 * cos(th) + 0.05 * cos(2 * th) + 0.035 * cos(3 * th));
  // flare where the horn sheath meets the skull
  r *= 1 + 0.16 * sst(0.045, 0.0, v);
  let ring = 0;
  for (let i = 0; i < RINGS.length; i++) {
    const R = RINGS[i], dv = v - R[0] - 0.004 * sin(th * 2 + R[2]); if (dv < -0.03 || dv > 0.012) continue;
    // saw-tooth step: sharp on the tip side, long slope toward the base
    const k = dv > 0 ? 1 - sst(0, 0.006, dv) : 1 - sst(0, 0.026, -dv); ring = max(ring, k * R[1] * (0.7 + 0.3 * cos(th - 0.4)));
  }
  r += base * 0.15 * ring * (1 - 0.5 * v);
  let ink = 1 - 0.5 * ring * 0;
  if (micro) {
    const hx = cos(th) * 3 + seed, hy = sin(th) * 3, hv = v * 40;
    r += base * (0.022 * sin(th * 46 + 3 * noise3(hx, hy, hv * 0.5)) * (0.6 + 0.4 * noise3(hx * 3, hy * 3, hv)) + 0.03 * fbm3(hx * 2.2, hy * 2.2, hv * 2, 3) + 0.016 * sin(v * 620 + 2.5 * noise3(hx, hy, hv)));
    // nicks and chips
    const ch = noise3(hx * 4 + 9, hy * 4, hv * 1.6); if (ch > 0.55) r -= base * 0.12 * sst(0.55, 0.8, ch) * sst(0.08, 0.3, v);
  }
  return r;
}
// side: +1 right horn, -1 left horn. Returns grid like skullGrid; u around, v from base to tip.
export function hornGrid(side, nu, nv, micro = false) {
  const F = hornFrames(), W = nu + 1, H = nv + 1, pos = new Float32Array(W * H * 3), seed = side > 0 ? 3.7 : 11.2;
  for (let j = 0; j < H; j++) {
    const v = j / nv, f = v * F.N, i0 = min(F.N - 1, Math.floor(f)), k = f - i0, a = i0 * 3, b = a + 3;
    const L = (o, arr) => arr[a + o] + (arr[b + o] - arr[a + o]) * k;
    for (let i = 0; i < W; i++) {
      // right horn: centre + normal*cos + binormal*sin; the left horn is its mirror, wound the other way so it still faces out
      const th = (i % nu) / nu * TAU, r = hornRadius(v, th, micro, seed), cs = cos(th) * r, s2 = sin(th) * r * side, q = (j * W + i) * 3;
      pos[q] = side * (L(0, F.c) + L(0, F.nr) * cs + L(0, F.bn) * s2); pos[q + 1] = L(1, F.c) + L(1, F.nr) * cs + L(1, F.bn) * s2; pos[q + 2] = L(2, F.c) + L(2, F.nr) * cs + L(2, F.bn) * s2;
    }
  }
  const nrm = gridNormals(pos, W, H, false);
  { // tip pole
    const j = H - 1, jn = H - 2; let sx = 0, sy = 0, sz = 0; for (let i = 0; i < nu; i++) { const q = (jn * W + i) * 3; sx += nrm[q]; sy += nrm[q + 1]; sz += nrm[q + 2]; }
    const l = sq(sx * sx + sy * sy + sz * sz) || 1; for (let i = 0; i < W; i++) { const q = (j * W + i) * 3; nrm[q] = sx / l; nrm[q + 1] = sy / l; nrm[q + 2] = sz / l; }
  }
  return { nu, nv, W, H, pos, nrm };
}
export function hornPoint(side, v, out = [0, 0, 0]) { catmull(HORN_PTS, v, out); out[0] *= side; return out; }
// rough solid of both horns, only used so they shade the skull in the occlusion pass
export function sdHorns(x, y, z) {
  const ax = abs(x); let d = 9;
  for (let i = 0; i < HORN_PTS.length - 1; i++) { const a = HORN_PTS[i], b = HORN_PTS[i + 1], n = HORN_PTS.length - 1; d = min(d, sdCap(ax, y, z, a[0], a[1], a[2], b[0], b[1], b[2], 0.089 * Math.pow(1 - i / n, 0.86), 0.089 * Math.pow(1 - (i + 1) / n, 0.86) + 0.001)); }
  return d;
}

// triangles of a grid as an index array (winding: counter-clockwise seen from outside, and in (u, v))
export function gridIndex(nu, nv) {
  const W = nu + 1, idx = new Uint32Array(nu * nv * 6); let t = 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx[t++] = a; idx[t++] = b; idx[t++] = d; idx[t++] = a; idx[t++] = d; idx[t++] = c; }
  return idx;
}
