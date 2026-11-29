// The creature modelling kit (bake time, runs in Node).
// A creature is a skeleton plus a list of parts. Every part is a smooth surface addressed by (u, v):
//   u runs round it, v runs along it. The same (u, v) addresses both models:
//   - the game model: a light grid of the plain surface, skinned to the bones
//   - the source model: a very fine grid (millions of triangles) with the sculpted detail pushed out along the normal
// so the bake can carry the source model's surface into the game model's texture without any guessing.
import { clamp, sst } from './noise.js';
const { sqrt, abs, min, max, sin, cos, PI, ceil, round, floor } = Math;

// ---------------------------------------------------------------- small vector helpers (arrays)
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const rotY = (p, a) => [p[0] * cos(a) + p[2] * sin(a), p[1], -p[0] * sin(a) + p[2] * cos(a)];
export const rotX = (p, a) => [p[0], p[1] * cos(a) - p[2] * sin(a), p[1] * sin(a) + p[2] * cos(a)];
export const rotZ = (p, a) => [p[0] * cos(a) - p[1] * sin(a), p[0] * sin(a) + p[1] * cos(a), p[2]];
export const flipX = p => [-p[0], p[1], p[2]];

// ---------------------------------------------------------------- skeleton
// B(name, parent, [x, y, z]) in creature space: +z forward, +y up, metres. Rest rotations are zero.
export const B = (name, parent, head) => ({ name, parent, head });
// add right-side copies of every bone whose name starts with 'l_' (x mirrored)
export function mirrorBones(list) {
  const out = [...list];
  for (const b of list) if (b.name.startsWith('l_')) out.push({ name: 'r_' + b.name.slice(2), parent: b.parent && b.parent.startsWith('l_') ? 'r_' + b.parent.slice(2) : b.parent, head: flipX(b.head) });
  return out;
}
// a chain of bones along a list of points: names base0, base1, ...
export function chain(base, parent, pts) { return pts.map((p, i) => B(base + i, i ? base + (i - 1) : parent, p)); }

// ---------------------------------------------------------------- paths (centripetal Catmull-Rom, arc-length addressed)
export class Path {
  constructor(pts, n = 480) {
    if (pts.length < 2) throw new Error('path needs 2 points');
    const P = pts.map(p => [...p]), m = P.length;
    const ext0 = sub(mul(P[0], 2), P[1]), ext1 = sub(mul(P[m - 1], 2), P[m - 2]);
    const Q = [ext0, ...P, ext1];
    const seg = (i, t) => { // between Q[i+1] and Q[i+2]
      const p0 = Q[i], p1 = Q[i + 1], p2 = Q[i + 2], p3 = Q[i + 3];
      const t0 = 0, t1 = t0 + Math.pow(len(sub(p1, p0)) || 1e-6, 0.5), t2 = t1 + Math.pow(len(sub(p2, p1)) || 1e-6, 0.5), t3 = t2 + Math.pow(len(sub(p3, p2)) || 1e-6, 0.5);
      const tt = t1 + (t2 - t1) * t;
      const L = (a, b, ta, tb) => lerp3(a, b, (tt - ta) / (tb - ta || 1e-9));
      const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
      const B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
      return L(B1, B2, t1, t2);
    };
    const S = [];
    const per = Math.max(8, Math.ceil(n / (m - 1)));
    for (let i = 0; i < m - 1; i++) for (let k = 0; k < per; k++) S.push(seg(i, k / per));
    S.push([...P[m - 1]]);
    const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + len(sub(S[i], S[i - 1])));
    this.S = S; this.L = L; this.length = L[L.length - 1];
  }
  // position and unit tangent at v in [0, 1] (by length)
  at(v) {
    const S = this.S, L = this.L, s = clamp(v) * this.length;
    let lo = 0, hi = L.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] <= s) lo = m; else hi = m; }
    const t = (s - L[lo]) / (L[hi] - L[lo] || 1);
    const p = lerp3(S[lo], S[hi], t);
    const a = S[Math.max(0, lo - 1)], b = S[Math.min(S.length - 1, hi + 1)];
    return { p, t: norm(sub(b, a)) };
  }
}

// ---------------------------------------------------------------- parts
// loft: a surface swept along a path. rad(v) -> [rx, ry] (half widths along the side and up axes of the frame).
//   side: reference for the frame's side axis (default +x); the frame's up = tangent x side.
//   shape(v, th) -> radial factor; off(v, th) -> [side, up, along] offset; twist(v) -> roll angle.
//   th = angle round the section: 0 = side (+S), PI/2 = up (+U), seam at the belly (3PI/2).
//   bind: 'bone' (rigid) | [[bone, v], ...] (a chain along v) | { near: [bones] } (nearest bone segments)
//   detail(c) -> height in metres (source model only); paint(c) -> [r, g, b]; veins(c), glow(c), wet(c) -> 0..1
//   mat: 'skin' | 'wet' | 'eye' | 'metal' | 'glass' | 'horn' (each becomes its own draw in the game)
export function loft(o) {
  const path = new Path(o.path);
  const side = o.side || [1, 0, 0];
  const radF0 = typeof o.rad === 'number' ? (() => [o.rad, o.rad]) : o.rad.length === 2 && typeof o.rad[0] === 'number' ? (() => o.rad) : (v => { const r = o.rad(v); return typeof r === 'number' ? [r, r] : r; });
  // ends: [a, b] rounds the two ends closed over the first a and last b of the length (open tubes can show their inside)
  // (a 0 leaves that end open: it is hidden inside another part)
  const radF = o.ends ? (v => { const r = radF0(v), k = (o.ends[0] ? Math.sqrt(sst(0, o.ends[0], v)) : 1) * (o.ends[1] ? Math.sqrt(sst(1, 1 - o.ends[1], v)) : 1); return [r[0] * k, r[1] * k]; }) : radF0;
  const part = { kind: 'loft', ...o, path, length: path.length };
  // frames, precomputed densely
  const NF = 400, F = [];
  let prevS = null;
  for (let i = 0; i <= NF; i++) {
    const v = i / NF, { p, t } = path.at(v);
    let s = sub(side, mul(t, dot(side, t)));
    if (len(s) < 1e-4) s = prevS || [0, 0, 1]; s = norm(s);
    if (prevS && dot(s, prevS) < 0) s = mul(s, -1); // keep the side axis continuous
    prevS = s;
    let u = cross(t, s);
    if (o.twist) { const a = o.twist(v), c = cos(a), sn = sin(a); const s2 = add(mul(s, c), mul(u, sn)), u2 = add(mul(u, c), mul(s, -sn)); s = s2; u = u2; }
    F.push({ p, t, s, u });
  }
  part.frame = v => { const x = clamp(v) * NF, i = Math.min(NF - 1, floor(x)), f = x - i, a = F[i], b = F[i + 1]; return { p: lerp3(a.p, b.p, f), t: norm(lerp3(a.t, b.t, f)), s: norm(lerp3(a.s, b.s, f)), u: norm(lerp3(a.u, b.u, f)) }; };
  part.radAt = radF;
  // base surface point at (u, v)
  part.eval = (u, v) => {
    const fr = part.frame(v), th = (o.seam ?? 1.5 * PI) + 2 * PI * u, [rx, ry] = radF(v), k = o.shape ? o.shape(v, th) : 1;
    const c = cos(th), s = sin(th);
    let P = add(fr.p, add(mul(fr.s, c * rx * k), mul(fr.u, s * ry * k)));
    if (o.off) { const d = o.off(v, th); P = add(P, add(add(mul(fr.s, d[0]), mul(fr.u, d[1])), mul(fr.t, d[2] || 0))); }
    return { P, fr, th, rx, ry };
  };
  // mean circumference, for sizing the texture chart
  let C = 0; for (let k = 0; k <= 16; k++) { const [rx, ry] = radF(k / 16); C += PI * (3 * (rx + ry) - sqrt((3 * rx + ry) * (rx + 3 * ry))); } part.circ = Math.max(1e-3, C / 17);
  return part;
}
// an ellipsoid blob: centre, radii [rx, ry, rz] along the frame of a short straight path along `axis`
export function blob(o) {
  const c = o.c, ax = norm(o.axis || [0, 0, 1]), r = o.r, a = add(c, mul(ax, -r[2])), b = add(c, mul(ax, r[2]));
  const pw = o.pow ?? 0.5;
  return loft({ ...o, path: [a, lerp3(a, b, 0.5), b], rad: v => { const k = Math.pow(Math.max(0, sin(PI * v)), pw); const e = o.rad ? o.rad(v) : [1, 1]; return [r[0] * k * e[0], r[1] * k * e[1]]; } });
}
// profile helpers for rad(v)
export const cap = (v, a = 0.08, b = 0.08) => Math.sqrt(sst(0, a, v) * sst(1, 1 - b, v)); // rounded both ends
export const capA = (v, a = 0.08) => Math.sqrt(sst(0, a, v)); // rounded start, open end
export const capB = (v, b = 0.08) => Math.sqrt(sst(1, 1 - b, v)); // open start, rounded end
// piecewise-linear table of [v, value] or [v, rx, ry]
export const table = rows => v => {
  if (v <= rows[0][0]) return rows[0].length > 2 ? [rows[0][1], rows[0][2]] : rows[0][1];
  for (let i = 1; i < rows.length; i++) if (v <= rows[i][0]) {
    const a = rows[i - 1], b = rows[i], t = (v - a[0]) / (b[0] - a[0] || 1), s = t * t * (3 - 2 * t);
    return a.length > 2 ? [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s] : a[1] + (b[1] - a[1]) * s;
  }
  const l = rows[rows.length - 1]; return l.length > 2 ? [l[1], l[2]] : l[1];
};
// mirror a part to the other side (x -> -x); fn(sign) builds the part
export const pair = fn => [fn(1), fn(-1)];

// ---------------------------------------------------------------- building the grids
// level: { hiK } texels -> source-model vertices per texel. Returns everything the bake needs.
export function buildCreature(def) {
  const bones = def.bones, byName = Object.fromEntries(bones.map((b, i) => [b.name, i]));
  for (const p of def.parts) { const bs = p.bind; const names = typeof bs === 'string' ? [bs] : Array.isArray(bs) ? bs.map(x => x[0]) : bs && bs.near ? bs.near : []; for (const n of names) if (!(n in byName)) throw new Error(`${def.key}: part ${p.name} binds to missing bone ${n}`); }
  const parts = def.parts;
  // ---- texture layout: each part gets a chart whose size follows its surface (circumference x length)
  const [AW, AH] = def.atlas, pad = def.pad ?? 6;
  const area = parts.reduce((s, p) => s + p.circ * p.length * (p.texK || 1) ** 2, 0);
  let dens = Math.sqrt((AW * AH) / area), placed = null;
  if (def.fullChart) { placed = [{ x: 0, y: 0, w: AW, h: AH }]; dens = AW / parts[0].circ; }
  for (let tries = 0; tries < 200 && !placed; tries++) { placed = pack(parts.map(p => [Math.max(8, round(p.circ * dens * (p.texK || 1))), Math.max(8, round(p.length * dens * (p.texK || 1)))]), AW, AH, pad); if (!placed) dens *= 0.975; }
  if (!placed) throw new Error(def.key + ': atlas packing failed');
  parts.forEach((p, i) => { p.chart = placed[i]; });
  const texels = placed.reduce((s, c) => s + c.w * c.h, 0);
  // ---- source-model density: enough for the hi target (default 1.2 million triangles)
  const target = def.hiTris || 1.2e6;
  const hiK = Math.max(1, Math.sqrt(target / (2 * texels)));
  // ---- game-model density: one edge every `edge` metres (part may override with lo: [nu, nv])
  const edge = def.edge || 0.05;
  const out = { key: def.key, bones, byName, atlas: [AW, AH], parts: [], dens, hiK };
  for (const p of parts) {
    const nu = p.lo ? p.lo[0] : Math.max(p.minU || 6, round(p.circ / edge)), nv = p.lo ? p.lo[1] : Math.max(p.minV || 3, round(p.length / edge));
    const NU = Math.max(nu, ceil(p.chart.w * hiK)), NV = Math.max(nv, ceil(p.chart.h * hiK));
    const lo = grid(p, nu, nv, false), hi = grid(p, NU, NV, true);
    lo.skin = skinWeights(p, lo, bones, byName);
    out.parts.push({ part: p, lo, hi, nu, nv, NU, NV });
  }
  out.loTris = out.parts.reduce((s, q) => s + q.lo.tris, 0);
  out.hiTris = out.parts.reduce((s, q) => s + q.hi.tris, 0);
  return out;
}

// shelf packing of [w, h] boxes into W x H (tallest first)
function pack(sizes, W, H, pad) {
  const order = sizes.map((s, i) => i).sort((a, b) => sizes[b][1] - sizes[a][1]);
  const res = []; let x = pad, y = pad, rowH = 0;
  for (const i of order) {
    const [w, h] = sizes[i];
    if (w + 2 * pad > W) return null;
    if (x + w + pad > W) { x = pad; y += rowH + 2 * pad; rowH = 0; }
    if (y + h + pad > H) return null;
    res[i] = { x, y, w, h }; x += w + 2 * pad; rowH = max(rowH, h);
  }
  return res;
}

// a ((nu+1) x (nv+1)) grid: column nu repeats column 0 (u = 1) so the texture seam stays clean.
// hi = true adds the sculpted detail along the normal.
function grid(p, nu, nv, hi) {
  const W = nu + 1, H = nv + 1, n = W * H, pos = new Float32Array(n * 3), base = new Float32Array(n * 3), hh = hi ? new Float32Array(n) : null;
  const ring = new Float32Array(H); let rmax = 1e-6;
  for (let j = 0; j < H; j++) { const v = j / nv, [rx, ry] = p.radAt(v); ring[j] = (rx + ry) * 0.5; rmax = max(rmax, ring[j]); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const q = j * W + i, e = p.eval(i / nu, j / nv); base[q * 3] = e.P[0]; base[q * 3 + 1] = e.P[1]; base[q * 3 + 2] = e.P[2];
  }
  const N = fdNormals(base, W, H, p);
  let nrm = N;
  if (hi) {
    for (let j = 0; j < H; j++) {
      const v = j / nv, fadeE = sst(0, 0.22 * rmax, ring[j]);
      for (let i = 0; i < W; i++) {
        const q = j * W + i, u = i / nu, P = [base[q * 3], base[q * 3 + 1], base[q * 3 + 2]], Nn = [N[q * 3], N[q * 3 + 1], N[q * 3 + 2]];
        let h = p.detail ? p.detail(ctxAt(p, u, v, P, Nn)) : 0; h *= fadeE; hh[q] = h;
        pos[q * 3] = P[0] + Nn[0] * h; pos[q * 3 + 1] = P[1] + Nn[1] * h; pos[q * 3 + 2] = P[2] + Nn[2] * h;
      }
    }
    // keep the seam column identical to column 0
    for (let j = 0; j < H; j++) { const a = j * W, b = j * W + nu; for (let k = 0; k < 3; k++) pos[b * 3 + k] = pos[a * 3 + k]; hh[b] = hh[a]; }
    nrm = fdNormals(pos, W, H, p);
  } else { pos.set(base); }
  if (p.flip) for (let i = 0; i < nrm.length; i++) nrm[i] = -nrm[i]; // an inside surface (a bell's hollow)
  const idx = [];
  if (!hi) {
    const P3 = k => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
      const A = P3(a), Bq = P3(b), Cq = P3(c), D = P3(d);
      if (len(cross(sub(Bq, A), sub(Cq, A))) > 1e-12) p.flip ? idx.push(a, c, b) : idx.push(a, b, c);
      if (len(cross(sub(D, Bq), sub(Cq, Bq))) > 1e-12) p.flip ? idx.push(b, c, d) : idx.push(b, d, c);
    }
  }
  return { W, H, nu, nv, pos, nrm, h: hh, idx: hi ? null : idx, tris: hi ? nu * nv * 2 : idx.length / 3 };
}
// normals by central differences on the grid (u wraps through the seam column)
function fdNormals(P, W, H, part) {
  const N = new Float32Array(W * H * 3), nu = W - 1;
  const at = k => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const q = j * W + i, il = i > 0 ? i - 1 : nu - 1, ir = i < nu ? i + 1 : 1;
    const l = j * W + il, r = j * W + ir, dn = Math.max(0, j - 1) * W + i, up = Math.min(H - 1, j + 1) * W + i;
    const du = sub(at(r), at(l)), dv = sub(at(up), at(dn));
    let n = cross(du, dv);
    if (len(n) < 1e-14 * (1 + dot(dv, dv))) { // a pole: average the faces of the next ring, leaning along the path
      const fr = part.frame(j / (H - 1)), first = j < H / 2; let s = first ? mul(fr.t, -1) : [...fr.t];
      const jj = first ? 1 : H - 2, jn = first ? 2 : H - 3;
      if (jn >= 0 && jn < H) { let acc = [0, 0, 0]; for (let k = 0; k < nu; k++) { const a = jj * W + k, b = jj * W + k + 1, c = jn * W + k; const cc = cross(sub(at(b), at(a)), sub(at(c), at(a))); acc = add(acc, first ? cc : mul(cc, -1)); } if (len(acc) > 1e-14) s = add(norm(acc), mul(s, 0.3)); }
      n = s;
    }
    n = norm(n); N[q * 3] = n[0]; N[q * 3 + 1] = n[1]; N[q * 3 + 2] = n[2];
  }
  return N;
}
// everything a detail or paint function may want to know about a spot
export function ctxAt(p, u, v, P, N) {
  const fr = p.frame(v), th = (p.seam ?? 1.5 * PI) + 2 * PI * u, [rx, ry] = p.radAt(v);
  return { u, v, th, P, N, x: P[0], y: P[1], z: P[2], T: fr.t, S: fr.s, U: fr.u, rx, ry, cs: cos(th), sn: sin(th), a: u * p.circ, l: v * p.length, L: p.length, C: p.circ, part: p, mir: p.mir || 1 };
}

// skin weights for the game grid: up to 4 bones per vertex
function skinWeights(p, g, bones, byName) {
  const n = g.W * g.H, ji = new Uint8Array(n * 4), jw = new Float32Array(n * 4), bs = p.bind;
  const set = (q, list) => { list.sort((a, b) => b[1] - a[1]); list = list.slice(0, 4); const s = list.reduce((t, x) => t + x[1], 0) || 1; list.forEach(([b, w], k) => { ji[q * 4 + k] = b; jw[q * 4 + k] = w / s; }); };
  const seg = bi => { const b = bones[bi], kids = bones.filter(c => c.parent === b.name); let tail; if (kids.length) tail = kids.reduce((s, c) => add(s, mul(c.head, 1 / kids.length)), [0, 0, 0]); else { const par = b.parent ? bones[byName[b.parent]].head : sub(b.head, [0, 0.05, 0]); tail = add(b.head, mul(sub(b.head, par), 0.4)); } return [b.head, tail]; };
  const dseg = (P, [a, b]) => { const ab = sub(b, a), t = clamp(dot(sub(P, a), ab) / (dot(ab, ab) || 1e-9)); return len(sub(P, add(a, mul(ab, t)))); };
  for (let j = 0; j < g.H; j++) for (let i = 0; i < g.W; i++) {
    const q = j * g.W + i, v = j / g.nv, P = [g.pos[q * 3], g.pos[q * 3 + 1], g.pos[q * 3 + 2]];
    if (typeof bs === 'string') set(q, [[byName[bs], 1]]);
    else if (Array.isArray(bs)) {
      const bw = p.blend ?? 0.1, list = [];
      for (let k = 0; k < bs.length; k++) {
        const v0 = k ? bs[k][1] : -9, v1 = k < bs.length - 1 ? bs[k + 1][1] : 9;
        const w = sst(v0 - bw, v0 + bw, v) * (1 - sst(v1 - bw, v1 + bw, v)); if (w > 1e-3) list.push([byName[bs[k][0]], w]);
      }
      set(q, list.length ? list : [[byName[bs[0][0]], 1]]);
    } else if (bs && bs.near) {
      const list = bs.near.map(nm => { const bi = byName[nm], d = dseg(P, seg(bi)); return [bi, 1 / Math.pow(d + 0.01, bs.pow || 6)]; });
      set(q, list);
    } else set(q, [[0, 1]]);
  }
  return { ji, jw };
}
