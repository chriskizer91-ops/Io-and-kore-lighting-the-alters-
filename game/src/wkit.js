// Witch modelling kit (v3). Every surface is a function of (u, v), so the same code
// can build the light in-game model (LOD.k = 1) and the high-detail "truth" model
// (LOD.k > 1, LOD.hi = true, with sculpted micro detail) that the bake reads from.
// Both share one UV atlas, so detail can be transferred texel for texel.
import * as THREE from 'three';

export const LOD = { k: 1, hi: false };
export const TAU = Math.PI * 2;
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _p = new THREE.Vector3(), _E = new THREE.Euler(), _Q = new THREE.Quaternion(), _M = new THREE.Matrix4(), _S = new THREE.Vector3(), _P = new THREE.Vector3();
export const seg = n => Math.max(3, Math.round(n * LOD.k));
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const tri = x => { x -= Math.floor(x); return 1 - Math.abs(x * 2 - 1); }; // 0..1..0, peak at .5
export function seeded(seed) { let s = seed | 0 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
// piecewise-linear profile through [t, a, b...] rows -> function of t
export function pw(rows) {
  return t => {
    let i = 0; while (i < rows.length - 2 && t > rows[i + 1][0]) i++;
    const A = rows[i], B = rows[i + 1], k = clamp((t - A[0]) / (B[0] - A[0] || 1));
    const s = k * k * (3 - 2 * k) * 0.5 + k * 0.5; // half smooth
    const out = []; for (let j = 1; j < A.length; j++) out.push(A[j] + (B[j] - A[j]) * s); return out;
  };
}
// cheap value noise
function h2(x, y) { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(x, y, o = 3) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += (noise(x, y) * 2 - 1) * a; n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.3; } return s / n; }

export function T(g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  if (typeof s === 'number') s = [s, s, s];
  _M.compose(_P.set(...p), _Q.setFromEuler(_E.set(...r)), _S.set(...s));
  g.applyMatrix4(_M);
  if (s[0] * s[1] * s[2] < 0) flipWinding(g);
  return g;
}
function flipWinding(g) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }

function gridNormals(pos, W, H, wrap, idx) {
  const n = W * H, nrm = new Float32Array(n * 3);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const e1x = pos[b] - pos[a], e1y = pos[b + 1] - pos[a + 1], e1z = pos[b + 2] - pos[a + 2];
    const e2x = pos[c] - pos[a], e2y = pos[c + 1] - pos[a + 1], e2z = pos[c + 2] - pos[a + 2];
    const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    for (const k of [a, b, c]) { nrm[k] += nx; nrm[k + 1] += ny; nrm[k + 2] += nz; }
  }
  if (wrap) for (let j = 0; j < H; j++) { const a = j * W * 3, b = (j * W + W - 1) * 3; for (let k = 0; k < 3; k++) { const s = nrm[a + k] + nrm[b + k]; nrm[a + k] = s; nrm[b + k] = s; } }
  for (const j of [0, H - 1]) { // poles: a whole row collapsed to a point
    const a = j * W * 3, m = (j * W + (W >> 1)) * 3;
    if (Math.abs(pos[a] - pos[m]) + Math.abs(pos[a + 1] - pos[m + 1]) + Math.abs(pos[a + 2] - pos[m + 2]) < 1e-7) {
      let sx = 0, sy = 0, sz = 0; for (let i = 0; i < W; i++) { const q = (j * W + i) * 3; sx += nrm[q]; sy += nrm[q + 1]; sz += nrm[q + 2]; }
      for (let i = 0; i < W; i++) { const q = (j * W + i) * 3; nrm[q] = sx; nrm[q + 1] = sy; nrm[q + 2] = sz; }
    }
  }
  for (let i = 0; i < n; i++) { const q = i * 3, l = Math.hypot(nrm[q], nrm[q + 1], nrm[q + 2]) || 1; nrm[q] /= l; nrm[q + 1] /= l; nrm[q + 2] /= l; }
  return nrm;
}
// Parametric surface: fn(u, v, out) fills a point for u, v in 0..1. Normal = dP/dv x dP/du.
// o.wrap: seam at u=0/1 is closed. o.micro(u, v): extra height (metres) sculpted only into the high model.
export function surf(fn, nu, nv, o = {}) {
  nu = Math.max(o.minU || 3, Math.round(nu * LOD.k)); nv = Math.max(1, Math.round(nv * LOD.k));
  const W = nu + 1, H = nv + 1, n = W * H, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let j = 0, q = 0; j < H; j++) for (let i = 0; i < W; i++, q++) {
    const u = i / nu, v = j / nv; fn(u, v, _p); pos[q * 3] = _p.x; pos[q * 3 + 1] = _p.y; pos[q * 3 + 2] = _p.z; uv[q * 2] = u; uv[q * 2 + 1] = v;
  }
  const idx = new Uint32Array(nu * nv * 6);
  for (let j = 0, t = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * W + i, b = a + W, c = a + 1, d = b + 1;
    if (o.flip) { idx[t++] = a; idx[t++] = c; idx[t++] = b; idx[t++] = b; idx[t++] = c; idx[t++] = d; }
    else { idx[t++] = a; idx[t++] = b; idx[t++] = c; idx[t++] = b; idx[t++] = d; idx[t++] = c; }
  }
  let nrm = gridNormals(pos, W, H, o.wrap, idx);
  if (LOD.hi && o.micro) {
    for (let j = 0, q = 0; j < H; j++) for (let i = 0; i < W; i++, q++) { const h = o.micro(i / nu, j / nv); pos[q * 3] += nrm[q * 3] * h; pos[q * 3 + 1] += nrm[q * 3 + 1] * h; pos[q * 3 + 2] += nrm[q * 3 + 2] * h; }
    nrm = gridNormals(pos, W, H, o.wrap, idx);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
// ellipsoid: u around (0 = +Z, toward +X), v from the top pole down
export function ell(rx, ry, rz, nu = 24, nv = 16, o = {}) {
  const w = o.warp;
  return surf((u, v, p) => { const a = u * TAU, f = v * Math.PI, s = Math.sin(f); p.set(s * Math.sin(a) * rx, Math.cos(f) * ry, s * Math.cos(a) * rz); if (w) w(p, a, v); }, nu, nv, { wrap: true, ...o });
}
// tube along a point list. rad(v, th) -> radius (or [rn, rb] for a flattened section). u goes around, v along.
export function tube(points, rad, nAround = 10, nAlong = 20, o = {}) {
  const curve = points instanceof THREE.Curve ? points : new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const N = 96, fr = curve.computeFrenetFrames(N, false), c = V3(), a = V3(), b = V3();
  const rf = typeof rad === 'function' ? rad : () => rad;
  const g = surf((u, v, p) => {
    curve.getPointAt(v, c);
    const f = v * N, i = Math.min(N - 1, Math.floor(f)), t = f - i;
    a.copy(fr.normals[i]).lerp(fr.normals[i + 1], t).normalize(); b.copy(fr.binormals[i]).lerp(fr.binormals[i + 1], t).normalize();
    const th = u * TAU + (o.twist || 0) * v, r = rf(v, th), rn = r.length ? r[0] : r, rb = r.length ? r[1] : r;
    p.copy(c).addScaledVector(a, Math.cos(th) * rn).addScaledVector(b, -Math.sin(th) * rb);
  }, nAround, nAlong, { wrap: true, ...o });
  g.userData.curve = curve; return g;
}
// lathe-like cloth around Y. prof(v) -> [r, y]; folds [[k, amp, phase, shear]]; hem(a, u) -> extra y at the hem
export function cloth(o, nu, nv, so = {}) {
  const { a0 = 0, a1 = TAU, prof, sx = 1, sz = 1, off = [0, 0], folds = [], hem = null, hemP = 1.6, post = null, grow = null } = o;
  return surf((u, v, p) => {
    const a = o.amap ? o.amap(u, v) : a0 + (a1 - a0) * u; let [r, y] = prof(v), f = 0;
    for (const F of folds) { const th = a * F[0] + F[2] + (F[3] || 0) * v; f += F[1] * (Math.sin(th) + 0.3 * Math.sin(2 * th + 1.3)); }
    r *= 1 + f * (grow ? grow(v, a) : v);
    if (hem) y += hem(a, u) * Math.pow(v, hemP);
    p.set(Math.sin(a) * r * sx + off[0], y, Math.cos(a) * r * sz + off[1]);
    if (post) post(p, a, v, u);
  }, nu, nv, { wrap: Math.abs(a1 - a0 - TAU) < 1e-6, ...so });
}
// wrap any three.js geometry so the rig can take it (indexed, uv present)
export function G(g) {
  if (!g.index) { const n = g.attributes.position.count, ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
  else if (!(g.index.array instanceof Uint32Array)) g.setIndex(new THREE.BufferAttribute(new Uint32Array(g.index.array), 1));
  return g;
}
export const box = (w, h, d) => G(new THREE.BoxGeometry(w, h, d));
export const torus = (R, r, ns = 8, nt = 24, arc = TAU) => G(new THREE.TorusGeometry(R, r, Math.max(4, Math.round(ns * Math.min(LOD.k, 2))), Math.max(6, Math.round(nt * Math.min(LOD.k, 2))), arc));
export const cyl = (r0, r1, h, n = 12, open = false) => G(new THREE.CylinderGeometry(r0, r1, h, Math.max(5, Math.round(n * Math.min(LOD.k, 2))), 1, open));
export const ball = (r, n = 10) => ell(r, r, r, n, Math.max(4, n >> 1));

// ------------------------------------------------------------------ atlas
export class Atlas {
  // cs scales every chart (paint code keeps working in nominal pixels)
  constructor(size = 2048, cs = 1) { this.S = size; this.cs = cs; this.charts = []; this.sw = new Map(); this.swRows = 2; this.cell = 16; this.packed = false; }
  chart(w, h, paint) { const c = { x: 0, y: 0, w: Math.round(w * this.cs), h: Math.round(h * this.cs), nw: w, nh: h, paint }; this.charts.push(c); return c; }
  // shelf-pack, tallest first (called once, before UVs are written)
  pack() {
    if (this.packed) return; this.packed = true;
    const G = 6, order = this.charts.map((c, i) => [c, i]).sort((a, b) => b[0].h - a[0].h || a[1] - b[1]);
    let x = 4, y = 4, rowH = 0;
    for (const [c] of order) { if (x + c.w + G > this.S) { x = 4; y += rowH + G; rowH = 0; } c.x = x; c.y = y; x += c.w + G; rowH = Math.max(rowH, c.h); }
    this.usedH = y + rowH;
    if (this.usedH > this.S - this.swRows * this.cell - 4) console.warn('witch atlas full', this.usedH, this.cs);
  }
  swatch(col) {
    if (!this.sw.has(col)) this.sw.set(col, this.sw.size);
    const i = this.sw.get(col), per = Math.floor(this.S / this.cell), cx = i % per, cy = Math.floor(i / per);
    return [(cx + 0.5) * this.cell / this.S, (cy + 0.5) * this.cell / this.S];
  }
  // draws every chart; ctx is the colour canvas, hctx (bake only) receives relief heights in grey
  paint(ctx, hctx) {
    const S = this.S; this.pack();
    ctx.fillStyle = '#404040'; ctx.fillRect(0, 0, S, S);
    if (hctx) { hctx.fillStyle = '#000'; hctx.fillRect(0, 0, S, S); }
    for (const c of this.charts) {
      for (const k of [ctx, hctx]) if (k) { k.save(); k.translate(c.x, c.y); k.scale(c.w / c.nw, c.h / c.nh); }
      if (c.paint) c.paint(new Painter(ctx, hctx, c.nw, c.nh), c.nw, c.nh);
      for (const k of [ctx, hctx]) if (k) k.restore();
    }
    const per = Math.floor(S / this.cell);
    for (const [col, i] of this.sw) { ctx.fillStyle = col; ctx.fillRect((i % per) * this.cell, S - (Math.floor(i / per) + 1) * this.cell, this.cell, this.cell); }
  }
}
// Draws the same strokes into the colour canvas and (when baking) the relief canvas.
export class Painter {
  constructor(c, h, w, hh) { this.c = c; this.h = h; this.w = w; this.hh = hh; this.R = seeded(w * 7 + hh); }
  base(col, g = 5) { this.c.fillStyle = col; this.c.fillRect(-g, -g, this.w + 2 * g, this.hh + 2 * g); return this; }
  // soft painterly blotches (colour only)
  mottle(col, n = 40, rad = 60, alpha = 0.12) {
    const c = this.c; c.save(); c.beginPath(); c.rect(-5, -5, this.w + 10, this.hh + 10); c.clip();
    for (let i = 0; i < n; i++) { const x = this.R() * this.w, y = this.R() * this.hh, r = rad * (0.5 + this.R()); const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = alpha * (0.5 + this.R()); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    c.restore(); return this;
  }
  // run fn(ctx) on both canvases; colour gets `col`, relief gets grey level `hv` (0..1)
  ink(col, hv, fn, lw = 2) {
    for (const [k, st] of [[this.c, col], [this.h, hv == null ? null : `rgb(${hv * 255 | 0},${hv * 255 | 0},${hv * 255 | 0})`]]) {
      if (!k || st == null) continue; k.save(); k.beginPath(); k.rect(-5, -5, this.w + 10, this.hh + 10); k.clip();
      k.fillStyle = st; k.strokeStyle = st; k.lineWidth = lw; k.lineCap = 'round'; k.lineJoin = 'round'; fn(k); k.restore();
    }
    return this;
  }
  // cut holes (alpha) out of the colour canvas, e.g. scalloped lace hems
  cut(fn) { const c = this.c; c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.strokeStyle = '#000'; fn(c); c.restore(); return this; }
}
export function moon(k, x, y, r, rot = 0) { // crescent, opening toward `rot`
  k.save(); k.translate(x, y); k.rotate(rot); k.beginPath(); k.arc(0, 0, r, 0, TAU); k.arc(r * 0.42, -r * 0.12, r * 0.8, 0, TAU, true); k.fill('evenodd'); k.restore();
}
export function star(k, x, y, r, n = 4, inner = 0.38, rot = 0) {
  k.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r * inner : r; k[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * q, y - Math.cos(a) * q); } k.closePath(); k.fill();
}

// ------------------------------------------------------------------ rig
// spec: { c: chart, uv: [u0, v0, u1, v1] (inside the chart), sw: '#colour' (flat swatch), m: 'o' | 's', r: roughness, mt: metalness, e: emissive, t: tint }
export class WRig {
  constructor(atlas) { this.bins = new Map(); this.A = atlas; this.order = []; }
  add(bone, g, sp) {
    G(g);
    const n = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    const wa = new Float32Array(n * 4), ro = sp.r ?? 0.8, mt = sp.mt ?? 0, ti = sp.t ?? 1, em = sp.e ?? 0;
    for (let i = 0; i < n; i++) { wa[i * 4] = ro; wa[i * 4 + 1] = mt; wa[i * 4 + 2] = ti; wa[i * 4 + 3] = em; }
    const key = sp.m || 'o';
    if (!this.bins.has(bone)) { this.bins.set(bone, new Map()); }
    const b = this.bins.get(bone); if (!b.has(key)) b.set(key, []);
    b.get(key).push({ pos: g.attributes.position.array, nrm: g.attributes.normal.array, uv0: g.attributes.uv ? g.attributes.uv.array : null, sp, wa, idx: g.index.array, n });
    return g;
  }
  // atlas UVs are written once every chart is known and packed
  uvs(p) {
    const n = p.n, S = this.A.S, out = new Float32Array(n * 2), sp = p.sp, uv = p.uv0;
    if (sp.c && uv) {
      const c = sp.c, r = sp.uv || [0, 0, 1, 1];
      for (let i = 0; i < n; i++) { const u = uv[i * 2], v = uv[i * 2 + 1]; out[i * 2] = (c.x + (r[0] + (r[2] - r[0]) * u) * c.w) / S; out[i * 2 + 1] = 1 - (c.y + (r[1] + (r[3] - r[1]) * v) * c.h) / S; }
    } else { const s = this.A.swatch(sp.sw || '#ff00ff'); for (let i = 0; i < n; i++) { out[i * 2] = s[0]; out[i * 2 + 1] = s[1]; } }
    return out;
  }
  finish(mats) {
    let tris = 0; const meshes = []; this.A.pack();
    for (const [bone, b] of this.bins) for (const [key, parts] of b) {
      let nv = 0, ni = 0; for (const p of parts) { nv += p.n; ni += p.idx.length; }
      const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), wa = new Float32Array(nv * 4), idx = new Uint32Array(ni), ao = new Uint8Array(nv).fill(255);
      let vo = 0, io = 0;
      for (const p of parts) { pos.set(p.pos, vo * 3); nrm.set(p.nrm, vo * 3); uv.set(this.uvs(p), vo * 2); wa.set(p.wa, vo * 4); for (let i = 0; i < p.idx.length; i++) idx[io + i] = p.idx[i] + vo; vo += p.n; io += p.idx.length; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('wa', new THREE.BufferAttribute(wa, 4)); g.setAttribute('ao', new THREE.BufferAttribute(ao, 1, true));
      g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mats ? mats[key] : undefined); m.frustumCulled = false; m.userData.key = key; if (key === 's') m.renderOrder = 2;
      bone.add(m); meshes.push(m); tris += ni / 3;
    }
    this.tris = tris; this.meshes = meshes; return tris;
  }
}
