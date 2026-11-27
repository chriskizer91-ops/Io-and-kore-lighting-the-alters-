// Io (red-hat witch) and Kore (jester witch), v3.
// Every piece is a parametric surface from wkit.js, merged per bone into one or two meshes.
// The same code builds the in-game model and a high-detail source model (see bake.js); the
// source model's fine detail comes back as a baked normal map + per-vertex ambient occlusion
// (witchbake.js). Colours are flat, sampled from Chris's reference sheets, with small painted
// motifs (gold trim, moons, stars) drawn onto the shared atlas. Forward is +Z.
import * as THREE from 'three';
import { LOD, TAU, V3, clamp, lerp, sst, tri, seeded, pw, fbm, noise, T, surf, ell, tube, cloth, box, torus, cyl, ball, Atlas, WRig, moon, star } from './wkit.js';
import { BAKE } from './witchbake.js';

const PI = Math.PI;
const grp = (parent, x = 0, y = 0, z = 0, name = '') => { const g = new THREE.Group(); g.position.set(x, y, z); g.name = name; parent.add(g); return g; };
const SW = (sw, r = 0.8, mt = 0, e = 0, t = 1) => ({ sw, r, mt, e, t });
const CH = (c, r = 0.85, uv, x) => ({ c, r, uv, ...x });
const GOLD = SW('#d8a64c', 0.36, 0.55, 0.1), GOLDC = '#e2b05a', GOLDD = '#b98a3c';
const SKIN = SW('#dba58c', 0.6), SKINC = '#dba58c';
// sculpted-only detail for the high model (metres)
const mCloth = (su, sv, a = 0.0022) => (u, v) => fbm(u * su, v * sv, 3) * a + fbm(u * su * 5, v * sv * 5, 2) * a * 0.3 + (v > 0.988 ? 0.0016 : 0) - Math.pow(Math.abs(Math.sin(u * su * 0.9 + fbm(u * 7, v * 5, 2) * 4)), 14) * a * 0.9 * v;
const mLace = (su, sv, a = 0.0012) => (u, v) => (Math.sin(u * su * TAU) * Math.sin(v * sv * TAU) > 0.2 ? a : 0) + fbm(u * su * 0.7, v * sv * 0.7, 2) * a;
const mHair = (n = 5, a = 0.0022) => (u, v) => (Math.abs(Math.sin(u * PI * n + Math.sin(v * 9) * 0.6)) - 0.6) * a + Math.sin(u * TAU * 11 + v * 5) * a * 0.25;
const mLeather = (su, sv, a = 0.0009) => (u, v) => fbm(u * su, v * sv, 3) * a - Math.pow(Math.abs(Math.sin(v * sv * 0.9 + fbm(u * 6, v * 3, 2) * 3)), 12) * a * 1.6;
const per = fn => (u, v) => { const w = sst(0.86, 1, u); return w > 0 ? fn(u, v) * (1 - w) + fn(u - 1, v) * w : fn(u, v); };
const mRib = (n, a = 0.002) => (u, v) => -Math.pow(Math.abs(Math.sin(v * n * PI)), 8) * a + noise(u * 60, v * 200) * a * 0.15;

// ------------------------------------------------------------------ shared body
const torsoProf = pw([[0, 0.046, 0.535], [0.07, 0.05, 0.49], [0.15, 0.118, 0.458], [0.24, 0.158, 0.42], [0.4, 0.15, 0.335], [0.55, 0.128, 0.25], [0.72, 0.112, 0.15], [0.88, 0.142, 0.05], [1, 0.156, -0.04]]);
function torsoGeo() {
  return surf((u, v, p) => {
    const a = (u - 0.5) * TAU, [r, y] = torsoProf(v); p.set(Math.sin(a) * r, y, Math.cos(a) * r * 0.7);
    if (p.z > 0) p.z += 0.034 * Math.exp(-(((y - 0.33) / 0.06) ** 2)) * Math.exp(-(((Math.abs(p.x) - 0.062) / 0.05) ** 2)); // bust
    if (p.z < 0 && y > 0.3) p.z *= 0.9;
  }, 56, 44, { wrap: true });
}
// torso-chart v for a torso-local height
const torsoV = y => { let lo = 0, hi = 1; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (torsoProf(m)[1] > y) lo = m; else hi = m; } return lo; };

function head(rig, H, lips) {
  rig.add(H, ell(0.098, 0.118, 0.105, 40, 30, { warp: p => { if (p.y < 0) { const t = -p.y / 0.118; p.x *= 1 - 0.3 * t * t; p.z = p.z * (1 - 0.08 * t) + (p.z > 0 ? 0.01 * t : 0); } } }), SKIN);
  rig.add(H, T(ell(0.012, 0.024, 0.016, 12, 10), [0, -0.012, 0.1], [0.35, 0, 0]), SKIN); // nose
  rig.add(H, T(ell(0.019, 0.0055, 0.008, 16, 8), [0, -0.052, 0.094]), SW(lips, 0.35));
  rig.add(H, T(ell(0.015, 0.006, 0.008, 16, 8), [0, -0.061, 0.091]), SW(lips, 0.35));
  rig.add(H, T(ell(0.022, 0.016, 0.014, 14, 10), [0, -0.097, 0.066]), SKIN); // chin
  for (const s of [-1, 1]) {
    rig.add(H, T(ell(0.016, 0.008, 0.007, 14, 8), [s * 0.037, 0.012, 0.089]), SW('#efe6dc', 0.4));
    rig.add(H, T(ell(0.0075, 0.0075, 0.004, 10, 6), [s * 0.037, 0.012, 0.0945]), SW('#3a2418', 0.25));
    rig.add(H, tube([V3(s * 0.054, 0.03, 0.086), V3(s * 0.037, 0.036, 0.095), V3(s * 0.02, 0.032, 0.098)], 0.003, 5, 8), SW('#3a241c'));
    rig.add(H, T(ell(0.01, 0.022, 0.012, 10, 8), [s * 0.097, 0.0, -0.005]), SKIN);
  }
}
function hand(rig, bone, s) {
  // palm faces the thigh, thumb forward
  rig.add(bone, T(ell(0.014, 0.042, 0.031, 14, 12), [0, -0.038, 0.002]), SKIN);
  for (let f = 0; f < 4; f++) {
    const z = 0.022 - f * 0.0145, L = [0.072, 0.08, 0.075, 0.06][f];
    rig.add(bone, tube([V3(0, -0.07, z), V3(-s * 0.002, -0.07 - L * 0.5, z * 1.05), V3(-s * 0.012, -0.07 - L * 0.85, z * 1.08), V3(-s * 0.022, -0.07 - L, z * 1.08)], v => 0.0072 - v * 0.002, 7, 8), SKIN);
  }
  rig.add(bone, tube([V3(0, -0.03, 0.026), V3(-s * 0.004, -0.055, 0.04), V3(-s * 0.012, -0.082, 0.044)], v => 0.0085 - v * 0.002, 7, 8), SKIN);
}
function limbs(rig, arms, legs, o) {
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1, A = arms[i], L = legs[i];
    rig.add(A.sh, tube([V3(0, 0.01, 0), V3(0, -0.13, 0), V3(0, -0.275, 0)], v => 0.044 - v * 0.01, 12, 10), o.arm || SKIN);
    rig.add(A.el, tube([V3(0, 0.01, 0), V3(0, -0.1, 0.004), V3(0, -0.245, 0)], v => 0.036 - v * 0.011 + Math.sin(v * PI) * 0.003, 12, 12), SKIN);
    hand(rig, A.hand, s);
    rig.add(L.hp, tube([V3(0, 0.03, 0), V3(0, -0.2, 0.008), V3(0, -0.43, 0)], v => 0.078 - v * 0.03 + Math.sin(v * PI) * 0.004, 16, 14), o.thigh(s));
    rig.add(L.kn, tube([V3(0, 0.012, 0), V3(0, -0.13, -0.012), V3(0, -0.36, 0)], v => 0.049 - v * 0.015 + Math.sin(v * 2.6) * 0.007, 14, 14), o.calf(s));
  }
}
// tall lace-up platform boot, on the knee bone (floor is at knee-local y = -0.48)
function boot(rig, kn, s, o) {
  const F = -0.48, P = o.plat, w = o.w || 1, top = o.top, L = CH(o.ch, o.r), zf = 0.012;
  rig.add(kn, tube([V3(0, top, 0), V3(0, (top + F + P) / 2, zf * 0.5), V3(0, F + P + 0.05, zf)], (v, th) => (0.061 - v * 0.006) * w * (1 + 0.035 * Math.cos(th * 2)), 22, 20, { micro: per(mLeather(18, 40)) }), { ...L, uv: [0, 0, 1, 0.5] });
  rig.add(kn, T(torus(0.06 * w, 0.006, 6, 24), [0, top, 0], [PI / 2, 0, 0]), SW(o.dark, o.r));
  rig.add(kn, T(ell(0.057 * w, 0.05, 0.122, 26, 16, { warp: p => { if (p.y < -0.03) p.y = -0.03 - (p.y + 0.03) * 0.15; if (p.z < 0) p.z *= 0.72; }, micro: per(mLeather(14, 22)) }), [0, F + P + 0.032, 0.046]), { ...L, uv: [0, 0.5, 1, 1] });
  rig.add(kn, T(ell(0.0555 * w, 0.03, 0.046, 20, 12, { warp: p => { if (p.y < -0.014) p.y = -0.014; } }), [0, F + P + 0.014, 0.122]), SW(o.cap, o.r * 0.8));
  // platform sole with lugs + welt
  const sx = 0.066 * w, sz = 0.152, cz = 0.05, out = (a, k = 1) => { const c = Math.cos(a), sn = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), 2.6) + Math.pow(Math.abs(sn), 2.6), -1 / 2.6); return [sn * q * sx * k, c * q * sz * k + cz]; };
  rig.add(kn, surf((u, v, p) => { const a = u * TAU, lug = v > 0.52 && Math.sin(a * 13) > 0.25 ? 0.93 : 1, [x, z] = out(a, lug * (v < 0.1 ? 1.03 : 1)); p.set(x, F + P * (1 - v), z); }, 104, 8, { wrap: true }), SW(o.sole, 0.7));
  rig.add(kn, surf((u, v, p) => { const [x, z] = out(u * TAU, v); p.set(x, F + P, z); }, 40, 2, { wrap: true, flip: true }), SW(o.welt, 0.7));
  rig.add(kn, surf((u, v, p) => { const [x, z] = out(u * TAU, v * 0.93); p.set(x, F, z); }, 40, 2, { wrap: true }), SW(o.sole, 0.9));
  // laces + eyelets up the front
  const n = o.laces, y0 = top - 0.025, y1 = F + P + 0.075;
  const fz = y => { const t = (top - y) / (top - (F + P + 0.05)); return 0.061 * w * 1.035 - t * 0.006 * w + zf * t; };
  for (let k = 0; k < n; k++) {
    const ya = lerp(y0, y1, k / (n - 1)), yb = lerp(y0, y1, (k + 1) / (n - 1));
    for (const e of [-1, 1]) {
      rig.add(kn, T(torus(0.0052, 0.0019, 5, 10), [e * 0.021, ya, fz(ya) - 0.004], [0, e * 0.35, 0]), o.eye);
      if (k < n - 1) rig.add(kn, tube([V3(e * 0.021, ya, fz(ya) - 0.002), V3(0, (ya + yb) / 2, fz((ya + yb) / 2) + 0.004), V3(-e * 0.021, yb, fz(yb) - 0.002)], 0.0026, 5, 6), SW(o.lace, 0.8));
    }
  }
  rig.add(kn, T(box(0.03, y0 - y1 + 0.03, 0.006), [0, (y0 + y1) / 2, fz((y0 + y1) / 2) - 0.008]), SW(o.dark, o.r));
  if (o.strap) { // buckled strap round the top
    rig.add(kn, T(cyl(0.0655 * w, 0.0655 * w, 0.026, 26, true), [0, top - 0.035, 0.001]), SW(o.dark, 0.5));
    rig.add(kn, T(box(0.03, 0.034, 0.008), [s * 0.04, top - 0.035, 0.052], [0, s * 0.65, 0]), GOLD);
    rig.add(kn, T(box(0.018, 0.022, 0.01), [s * 0.04, top - 0.035, 0.052], [0, s * 0.65, 0]), SW(o.dark, 0.5));
  }
}
// pointed "handkerchief" tier: partial cone of cloth with deep folds, each fold ending in a point
function tier(o) {
  const { a0 = 0, a1 = TAU, r0, y0, r1, y1, bell = 1, k = 9, depth = 0.1, amp = 0.1, seed = 1, szF = 1, szB = 1, sx = 1, cz = 0, nu = 150, nv = 14, micro, post, prof } = o;
  const q = (seed * 0.37) % 1, ph = TAU * q - PI / 2;
  const oT = o.openT, oB = o.openB ?? o.openT, lift = o.lift || 0;
  return cloth({
    a0, a1, amap: oT == null ? null : (u, v) => { const h = lerp(oT, oB, v) * PI; return h + u * (TAU - 2 * h); }, prof: prof || (v => [r0 + (r1 - r0) * (1 - Math.pow(1 - v, bell)), y0 + (y1 - y0) * v]),
    folds: [[k, amp, ph, 0], [k * 2.6, amp * 0.3, seed * 3.1, 0.6], [k * 0.43, amp * 0.35, seed * 1.7, 0]], grow: o.grow || (v => 0.1 + 0.9 * v),
    hem: (a, u) => -depth * (tri(a * k / TAU + q) * 0.72 + tri(a * k * 1.63 / TAU + seed * 0.71) * 0.28 - 0.35) + lift * (1 - sst(0, o.liftW || 0.22, Math.min(u, 1 - u))), hemP: o.hemP || (lift ? 1.3 : 2.2),
    post: (p, a, v, u) => { p.x *= sx; p.z = p.z * (p.z > 0 ? szF : szB) + cz; if (post) post(p, a, v, u); },
  }, nu, nv, { micro });
}
function ruffle(r0, y0, r1, y1, k, amp, seed = 0, nu = 96, nv = 5, a0 = 0, a1 = TAU, sz = 1) {
  nu = Math.max(nu, Math.round(k * 9 * (a1 - a0) / TAU)); nv = Math.max(nv, 6);
  return cloth({ a0, a1, prof: v => [r0 + (r1 - r0) * v, y0 + (y1 - y0) * v], post: (p, a, v) => { const w = Math.sin(a * k + seed) + 0.3 * Math.sin(a * k * 0.37 + seed * 2), e = v * Math.sqrt(v), f = 1 + amp * w * e; p.y += 0.006 * Math.cos(a * k * 2 + seed) * e; p.x *= f; p.z *= f * sz; } }, nu, nv);
}

// ------------------------------------------------------------------ painters
function velvet(P, base, light, dark) { return P.base(base).mottle(light, 70, 60, 0.1).mottle(dark, 70, 70, 0.16); }
function hemBand(P, w, y, bh, col = GOLDC, step = 22) { // double line + running scrolls just above y
  P.ink(col, 0.9, k => {
    k.lineWidth = 2; for (const yy of [y - 2, y - bh]) { k.beginPath(); k.moveTo(0, yy); k.lineTo(w, yy); k.stroke(); }
    k.lineWidth = 1.6;
    for (let x = step / 2; x < w; x += step) { k.beginPath(); k.arc(x, y - bh / 2, bh * 0.26, 0.3, PI * 1.6); k.stroke(); k.beginPath(); k.arc(x + step / 2, y - bh / 2 + 1, 1.5, 0, TAU); k.fill(); }
  });
}
function lacePattern(P, w, h, col, alpha = 0.55, cell = 22) {
  P.ink(col, 0.5, k => {
    k.globalAlpha = alpha; k.lineWidth = 1.3;
    for (let y = cell / 2, r = 0; y < h; y += cell * 0.86, r++) for (let x = (r % 2) * cell / 2; x < w + cell; x += cell) {
      k.beginPath(); k.arc(x, y, cell * 0.3, 0, TAU); k.stroke();
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + r; k.beginPath(); k.arc(x + Math.cos(a) * cell * 0.3, y + Math.sin(a) * cell * 0.3, 1.6, 0, TAU); k.fill(); }
    }
  });
}
function scallopCut(P, w, h, n, depth, dots = null) {
  const sw = w / n;
  P.cut(k => { k.beginPath(); k.moveTo(-6, h + 6); k.lineTo(-6, h - depth); for (let i = 0; i < n; i++) { k.lineTo(i * sw, h - depth); k.arc(i * sw + sw / 2, h - depth, sw / 2, PI, 0, true); } k.lineTo(w + 6, h - depth); k.lineTo(w + 6, h + 6); k.closePath(); k.fill(); });
  if (dots) P.ink(dots, 0.7, k => { for (let i = 0; i < n; i++) { k.beginPath(); k.arc(i * sw + sw / 2, h - depth - sw * 0.12, sw * 0.5, 0.15, PI - 0.15); k.stroke(); k.beginPath(); k.arc(i * sw + sw / 2, h - depth - sw * 0.75, 1.8, 0, TAU); k.fill(); } }, 1.5);
}

// ------------------------------------------------------------------ Io
const IO = { red: '#8b2433', redL: '#b23a48', redD: '#4f141f', hat: '#912c42', hatL: '#b4445a', hatD: '#581a2c', lace: '#34221f', laceL: '#735040', hair: '#5d3626', leather: '#49302c', boot: '#33211f' };
const ioCloakProf = pw([[0, 0.14, 0.0], [0.08, 0.185, -0.07], [0.3, 0.24, -0.36], [0.65, 0.315, -0.8], [1, 0.38, -1.21]]);
const IO_A0 = 0.17 * PI, IO_A1 = 1.83 * PI;

function buildIo(rig, A, B) {
  const { hips, torso, H, arms, legs, skirt, cloak } = B;
  // ---- charts
  const dA = IO_A1 - IO_A0;
  const cCloak = A.chart(1100, 620, (P, w, h) => {
    velvet(P, IO.red, IO.redL, IO.redD);
    const bw = v => 0.05 / (ioCloakProf(v)[0] * dA) * w;
    P.ink(GOLDC, 0.9, k => {
      for (const side of [0, 1]) {
        const X = x => side ? w - x : x;
        for (const f of [0.1, 0.2, 0.95]) { k.lineWidth = f === 0.2 ? 1.2 : 2.2; k.beginPath(); for (let y = 0; y <= h; y += 6) k.lineTo(X(bw(y / h) * f), y); k.stroke(); }
        k.lineWidth = 2; k.beginPath(); for (let y = 0; y <= h - 26; y += 3) k.lineTo(X(bw(y / h) * (0.57 + 0.2 * Math.sin(y * 0.12))), y); k.stroke();
        for (let y = 20, i = 0; y < h - 40; y += 26, i++) {
          const b = bw(y / h), cx = X(b * (0.57 + 0.27 * (i % 2 ? 1 : -1)));
          k.lineWidth = 1.6; k.beginPath(); k.arc(cx, y, b * 0.1, i, i + 4.4); k.stroke();
          if (i % 3 === 0) star(k, X(b * 0.57), y + 13, 4.5, 4); else { k.beginPath(); k.arc(X(b * (0.57 - 0.25 * (i % 2 ? 1 : -1))), y + 12, 1.8, 0, TAU); k.fill(); }
        }
      }
    });
    hemBand(P, w, h - 3, 24);
    P.ink(GOLDC, 1, k => {
      for (const [x, r, rot] of [[bw(0.9) + 44, 19, -0.5], [w - bw(0.9) - 44, 19, PI + 0.5], [w / 2, 23, -PI / 2], [w * 0.27, 15, -0.9], [w * 0.73, 15, PI + 0.9]]) {
        moon(k, x, h - 66 - r * 0.4, r, rot); star(k, x + r * 1.5, h - 92 - r, 6, 4); star(k, x - r * 1.4, h - 100 - r, 4, 4); k.beginPath(); k.arc(x - r * 0.3, h - 112 - r, 2, 0, TAU); k.fill(); k.beginPath(); k.arc(x + r * 2.2, h - 64, 2, 0, TAU); k.fill();
      }
      for (let i = 0; i < 26; i++) { const x = 90 + P.R() * (w - 180), y = h - 60 - P.R() * 150; k.beginPath(); k.arc(x, y, 1.3, 0, TAU); k.fill(); }
    });
  });
  const cCrown = A.chart(400, 330, P => velvet(P, IO.hat, IO.hatL, IO.hatD).mottle('#c05a6c', 50, 26, 0.1));
  const cHair = A.chart(96, 512, (P, w, h) => {
    P.base(IO.hair);
    P.ink('#8d5c3f', 0.8, k => { for (let i = 0; i < 16; i++) { k.globalAlpha = 0.25 + P.R() * 0.3; k.lineWidth = 1.5 + P.R() * 3; const x = P.R() * w; k.beginPath(); k.moveTo(x, 0); k.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.6, x + 3, h); k.stroke(); } });
    P.ink('#2c1811', 0.1, k => { for (let i = 0; i < 12; i++) { k.globalAlpha = 0.3 + P.R() * 0.3; k.lineWidth = 1 + P.R() * 2.5; const x = P.R() * w; k.beginPath(); k.moveTo(x, 0); k.bezierCurveTo(x - 5, h * 0.3, x + 5, h * 0.6, x - 2, h); k.stroke(); } });
  });
  const cBod = A.chart(320, 280, (P, w, h) => {
    P.base(IO.lace); lacePattern(P, w, h, IO.laceL, 0.5, 20);
    P.ink('#1c1210', 0.2, k => { k.globalAlpha = 0.7; for (const u of [0.39, 0.45, 0.5, 0.55, 0.61]) { k.beginPath(); k.moveTo(u * w, h * 0.25); k.lineTo(u * w, h * 0.8); k.stroke(); } });
    const vN = torsoV(0.4) * h, vT = torsoV(0.47) * h; // square neckline with straps
    P.ink(SKINC, 0, k => { k.fillRect(-5, -5, w + 10, vT + 5); k.beginPath(); k.moveTo(w * 0.385, vT - 1); k.lineTo(w * 0.385, vN - 6); k.quadraticCurveTo(w * 0.5, vN + 8, w * 0.615, vN - 6); k.lineTo(w * 0.615, vT - 1); k.fill(); k.fillRect(-5, vT - 1, w * 0.3, vN + 14 - vT); k.fillRect(w * 0.7 + 5, vT - 1, w * 0.3, vN + 14 - vT); });
    P.ink(IO.laceL, 0.6, k => { for (let i = 0; i <= 8; i++) { const x = w * (0.385 + i * 0.23 / 8); k.beginPath(); k.arc(x, vN - 2 + Math.sin(i / 8 * PI) * 7, 5, 0, PI); k.stroke(); } }, 1.5);
  });
  const cSleeve = A.chart(300, 300, (P, w, h) => {
    velvet(P, IO.red, IO.redL, IO.redD); hemBand(P, w, h - 3, 20, GOLDC, 20);
    P.ink(GOLDC, 0.9, k => { k.lineWidth = 1.4; k.beginPath(); for (let x = 0; x <= w; x += 3) k.lineTo(x, h - 40 - 6 * Math.sin(x * 0.21)); k.stroke(); for (let x = 12; x < w; x += 30) { star(k, x, h - 56, 4.5, 4); k.beginPath(); k.arc(x + 15, h - 52, 1.6, 0, TAU); k.fill(); } });
  });
  const cSkirt = A.chart(380, 300, (P, w, h) => { P.base(IO.lace).mottle('#4a322c', 30, 50, 0.2); lacePattern(P, w, h, IO.laceL, 0.4, 16); });
  const cCape = A.chart(640, 200, (P, w, h) => {
    velvet(P, IO.red, IO.redL, IO.redD); hemBand(P, w, h - 3, 20, GOLDC, 20);
    P.ink(GOLDC, 1, k => {
      for (const side of [0, 1]) { const X = x => side ? w - x : x; k.lineWidth = 2; for (const x of [5, 16]) { k.beginPath(); k.moveTo(X(x), 0); k.lineTo(X(x), h); k.stroke(); } }
      for (const [u, r, rot] of [[0.085, 19, -0.6], [0.915, 19, PI + 0.6], [0.34, 15, -0.9], [0.66, 15, PI + 0.9]]) { const x = u * w, y = h * 0.56; moon(k, x, y, r, rot); star(k, x + r * 1.3, y - r * 1.5, 5, 4); star(k, x - r * 1.4, y - r * 1.1, 3.5, 4); k.beginPath(); k.arc(x - r * 0.2, y + r * 1.5, 1.8, 0, TAU); k.fill(); }
      k.lineWidth = 1.3; k.beginPath(); for (let x = 0; x <= w; x += 3) k.lineTo(x, h - 36 - 5 * Math.sin(x * 0.2)); k.stroke();
    });
  });
  const cBoot = A.chart(256, 256, (P, w, h) => { P.base(IO.boot).mottle('#5a3c34', 30, 40, 0.22).mottle('#150d0c', 30, 40, 0.25); P.ink('#6a4a3c', 0.3, k => { k.globalAlpha = 0.5; for (const y of [8, h / 2 + 8]) { k.setLineDash([4, 4]); k.beginPath(); k.moveTo(0, y); k.lineTo(w, y); k.stroke(); } }, 1.2); });
  const cShell = A.chart(200, 256, (P, w, h) => { P.base('#3a2018'); P.ink('#5d3626', 0.6, k => { for (let i = 0; i < 40; i++) { k.globalAlpha = 0.5; k.lineWidth = 2 + P.R() * 4; const x = P.R() * w; k.beginPath(); k.moveTo(x, 0); k.bezierCurveTo(x + 10, h * 0.3, x - 10, h * 0.6, x + 4, h); k.stroke(); } }); });
  const cBrim = A.chart(700, 170, (P, w, h) => {
    velvet(P, IO.hat, IO.hatL, IO.hatD); P.ink(IO.hatD, null, k => { k.globalAlpha = 0.55; k.fillRect(-5, h * 0.53, w + 10, h * 0.5); });
    P.ink(GOLDC, 1, k => { for (const y of [h * 0.415, h * 0.59]) for (let x = 3; x < w; x += 8) { k.beginPath(); k.ellipse(x, y, 2.4, 1.1, 0, 0, TAU); k.fill(); } });
  });
  const cTier = A.chart(760, 120, (P, w, h) => { P.base(IO.lace).mottle('#4d342d', 40, 40, 0.25); lacePattern(P, w, h - 12, IO.laceL, 0.42, 13); scallopCut(P, w, h, 60, 7, '#8a6248'); });
  const cBook = A.chart(128, 160, (P, w, h) => {
    P.base('#3a2626').mottle('#553a34', 14, 30, 0.3);
    P.ink(GOLDC, 1, k => { k.lineWidth = 2; k.strokeRect(7, 7, w - 14, h - 14); for (const [x, y] of [[7, 7], [w - 7, 7], [7, h - 7], [w - 7, h - 7]]) { k.beginPath(); k.moveTo(x, y); k.arc(x, y, 22, 0, TAU); k.fill(); } moon(k, w / 2, h / 2, 24, -0.4); k.lineWidth = 1.6; for (let i = 0; i < 16; i++) { const a = i * TAU / 16; k.beginPath(); k.ellipse(w / 2 + Math.cos(a) * 38, h / 2 + Math.sin(a) * 38, 6, 2.2, a + 1, 0, TAU); k.stroke(); } });
  });
  const cPouch = A.chart(128, 110, (P, w, h) => { P.base('#3d2823').mottle('#5a3d34', 12, 30, 0.3); P.ink(GOLDC, 1, k => { k.lineWidth = 1.6; for (let i = 0; i < 4; i++) { k.beginPath(); k.ellipse(w / 2, h * 0.52, 22, 9, i * PI / 4, 0, TAU); k.stroke(); } k.beginPath(); k.arc(w / 2, h * 0.52, 4, 0, TAU); k.fill(); k.setLineDash([3, 3]); k.strokeRect(6, 6, w - 12, h - 12); }); });
  const cHorn = A.chart(96, 128, (P, w, h) => { P.base('#efd9c0'); const g = P.c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#b98c6c'); g.addColorStop(0.35, '#ecd3b6'); g.addColorStop(1, '#fbf0e0'); P.c.fillStyle = g; P.c.fillRect(-5, -5, w + 10, h + 10); P.ink('#a57a5c', 0.1, k => { k.globalAlpha = 0.5; for (let y = 6; y < h * 0.8; y += 9) { k.beginPath(); k.moveTo(0, y); k.lineTo(w, y + 2); k.stroke(); } }, 1.4); });
  const cBand = A.chart(420, 40, (P, w, h) => {
    P.base('#30201f').mottle('#4a322e', 14, 24, 0.3);
    P.ink(GOLDC, 1, k => { for (let x = 4; x < w; x += 9) { k.beginPath(); k.ellipse(x, 9 + Math.sin(x * 0.045) * 2.5, 3.6, 2.2, 0, 0, TAU); k.lineWidth = 1.4; k.stroke(); } for (let x = 26; x < w; x += 42) { k.fillRect(x - 1.4, 12, 2.8, 20); k.fillRect(x - 6, 17, 12, 2.8); } });
    P.ink('#6a4a3c', 0.4, k => { k.setLineDash([3, 3]); k.beginPath(); k.moveTo(0, h - 4); k.lineTo(w, h - 4); k.stroke(); }, 1);
  });
  const cBelt = A.chart(400, 36, (P, w, h) => { P.base(IO.leather).mottle('#6a463c', 14, 24, 0.25); P.ink('#7a5a48', 0.4, k => { k.setLineDash([3, 3]); for (const y of [5, h - 5]) { k.beginPath(); k.moveTo(0, y); k.lineTo(w, y); k.stroke(); } }, 1); P.ink(GOLDC, 1, k => { for (let x = 20; x < w; x += 40) { k.beginPath(); k.arc(x, h / 2, 3, 0, TAU); k.fill(); } }); });

  const VEL = 0.88, mV = mCloth(60, 26);
  // ---- body
  rig.add(torso, torsoGeo(), CH(cBod, 0.8));
  rig.add(torso, tube([V3(0, 0.46, 0.0), V3(0, 0.56, 0.006), V3(0, 0.62, 0.012)], 0.044, 16, 6), SKIN);
  rig.add(hips, T(ell(0.152, 0.11, 0.112, 24, 14), [0, -0.03, 0]), SW(IO.lace));
  head(rig, H, '#8e2f3c');
  limbs(rig, arms, legs, { arm: SW(IO.red, VEL), thigh: () => SKIN, calf: () => SKIN });
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1;
    boot(rig, legs[i].kn, s, { top: -0.125, plat: 0.055, ch: cBoot, r: 0.42, dark: '#2a1a19', cap: '#2e1d1c', sole: '#1c1413', welt: '#4a3228', eye: GOLD, lace: '#1a1211', laces: 8, strap: true });
    rig.add(legs[i].kn, tube([V3(0, -0.085, 0), V3(0, -0.13, 0)], (v, th) => 0.056 * (1 + 0.04 * Math.sin(th * 14)), 28, 3), SW('#2a2022', 0.95)); // sock cuff
    // beaded bracelets
    for (let b = 0; b < 3; b++) for (let k = 0; k < 13; k++) { const a = k / 13 * TAU + b; rig.add(arms[i].el, T(ball(0.0078, 8), [Math.sin(a) * 0.031, -0.2 - b * 0.016 + Math.sin(a + b) * 0.003, Math.cos(a) * 0.031]), (k + b) % 3 ? SW('#1a1214', 0.3) : SW('#b8794c', 0.35, 0.3)); }
    // bell sleeve on the upper arm
    const sp = pw([[0, 0.058, -0.01], [0.25, 0.072, -0.09], [0.55, 0.088, -0.23], [0.82, 0.112, -0.34], [1, 0.132, -0.42]]);
    rig.add(arms[i].sh, cloth({ prof: sp, folds: [[6, 0.07, i * 2 + 0.5, 1.2], [13, 0.025, 1 + i, -1]], grow: v => 0.1 + v, hem: a => -0.05 * (0.5 - 0.5 * Math.cos(a)) + 0.012 * Math.sin(a * 5 + i), hemP: 2, post: (p, a, v) => { p.z -= 0.03 * v * v; p.x += s * 0.012 * v; } }, 72, 22, { micro: per(mV) }), CH(cSleeve, VEL));
    rig.add(arms[i].sh, T(ell(0.06, 0.055, 0.06, 16, 10), [0, -0.015, 0]), SW(IO.red, VEL));
  }
  // ---- bodice extras: necklaces, belt, pouch, book, crystal
  const zT = y => { const v = torsoV(y); return torsoProf(v)[0] * 0.7; };
  rig.add(torso, tube([V3(-0.05, 0.505, 0.03), V3(-0.03, 0.46, 0.085), V3(0, 0.425, 0.108), V3(0.03, 0.46, 0.085), V3(0.05, 0.505, 0.03)], 0.0018, 4, 20), SW('#c9c9d2', 0.3, 0.7));
  rig.add(torso, T(ell(0.008, 0.012, 0.004, 8, 6), [0, 0.412, 0.112]), SW('#d8d8e4', 0.2, 0.7, 0.15));
  rig.add(torso, tube([V3(-0.055, 0.5, 0.025), V3(-0.035, 0.42, 0.105), V3(0, 0.34, 0.152), V3(0.035, 0.42, 0.105), V3(0.055, 0.5, 0.025)], 0.0022, 4, 24), SW('#241816', 0.6));
  rig.add(torso, T(torus(0.02, 0.0058, 8, 22), [0, 0.318, 0.157], [-0.15, 0, 0]), GOLD);
  rig.add(torso, T(torus(0.013, 0.0045, 8, 18), [0, 0.282, 0.152], [-0.1, 0, 0]), GOLD);
  rig.add(torso, T(box(0.0055, 0.04, 0.004), [0, 0.245, 0.145]), GOLD); rig.add(torso, T(box(0.022, 0.0055, 0.004), [0, 0.252, 0.145]), GOLD);
  const beltY = 0.15, bx = 0.123, bz = 0.094;
  rig.add(torso, cloth({ prof: v => [1 + 0.03 * Math.sin(v * PI), beltY + 0.02 - v * 0.04], post: p => { p.x *= bx; p.z *= bz; } }, 64, 3), CH(cBelt, 0.5));
  rig.add(torso, cloth({ prof: v => [1.02 + 0.03 * Math.sin(v * PI), beltY - 0.012 - v * 0.022], post: (p, a) => { p.x *= bx * 1.05; p.z *= bz * 1.06; p.y -= 0.03 * Math.sin(a - 0.5); } }, 64, 2), CH(cBelt, 0.5));
  rig.add(torso, T(torus(0.026, 0.0055, 8, 24), [0, beltY, bz + 0.012]), GOLD);
  rig.add(torso, T(box(0.006, 0.05, 0.005), [0.004, beltY, bz + 0.014], [0, 0, 0.5]), GOLD);
  for (let k = 0; k < 9; k++) rig.add(torso, T(torus(0.0075, 0.002, 5, 10), [0.03 + k * 0.0012, beltY - 0.03 - k * 0.0125, bz + 0.018 + k * 0.0075], [0, (k % 2) * PI / 2, 0]), GOLD);
  const cy = beltY - 0.15, cz = bz + 0.085;
  rig.add(torso, T(cyl(0.012, 0.009, 0.014, 8), [0.041, cy + 0.006, cz]), GOLD);
  rig.add(torso, T(cyl(0.011, 0.013, 0.05, 6), [0.041, cy - 0.027, cz]), SW('#dfe6ff', 0.34, 0.1, 0.4));
  rig.add(torso, T(G6(), [0.041, cy - 0.066, cz]), SW('#dfe6ff', 0.34, 0.1, 0.4));
  // pouch on the belt, book hanging below it
  const PB = (g, x, y, z, ry) => T(g, [-x, y, z], [0.05, -ry, 0]);
  rig.add(torso, PB(ell(0.047, 0.04, 0.02, 16, 10, { warp: p => { if (p.y > 0.02) p.y = 0.02 + (p.y - 0.02) * 0.3; } }), 0.093, beltY - 0.06, 0.128, 0.6), SW('#3d2823', 0.55));
  rig.add(torso, PB(surf((u, v, p) => p.set((u - 0.5) * 0.074, (0.5 - v) * 0.062, 0.0215 - ((u - 0.5) ** 2 + (v - 0.5) ** 2) * 0.03), 8, 8, { flip: true }), 0.093, beltY - 0.06, 0.128, 0.6), CH(cPouch, 0.55));
  rig.add(torso, PB(box(0.012, 0.05, 0.004), 0.085, beltY - 0.02, 0.118, 0.6), SW(IO.leather, 0.5));
  for (const [g, sp2] of [[box(0.1, 0.132, 0.006), 'cover'], [box(0.092, 0.124, 0.026), 'pages']]) {
    if (sp2 === 'cover') { for (const dz of [-0.016, 0.016]) { const b = box(0.1, 0.132, 0.006); rig.add(torso, PB(T(b, [0, 0, dz]), 0.118, beltY - 0.175, 0.198, 0.55), CH(cBook, 0.5)); } }
    else rig.add(torso, PB(g, 0.118, beltY - 0.175, 0.198, 0.55), SW('#e6d8b8', 0.8));
  }
  rig.add(torso, PB(T(cyl(0.019, 0.019, 0.132, 8), [-0.05, 0, 0]), 0.118, beltY - 0.175, 0.198, 0.55), SW('#3a2626', 0.5));
  for (const dx of [-0.02, 0.025]) rig.add(torso, PB(box(0.007, 0.07, 0.003), 0.103 + dx, beltY - 0.085, 0.165 + dx * 0.3, 0.55), SW(IO.leather, 0.5));
  // ---- hat (on the head): crown, brim with real thickness, band, buckle, horns
  const R0 = 0.124, hatY = 0.04;
  const cl = new THREE.CatmullRomCurve3([V3(0, hatY, 0), V3(0, 0.13, -0.008), V3(-0.012, 0.222, -0.03), V3(-0.052, 0.292, -0.068), V3(-0.105, 0.325, -0.105), V3(-0.15, 0.31, -0.13), V3(-0.172, 0.27, -0.136), V3(-0.165, 0.238, -0.126)], false, 'centripetal');
  rig.add(H, tube(cl, (v, th) => (R0 * Math.pow(1 - v, 0.72) + 0.004) * (1 + 0.07 * Math.sin(th * 3 + v * 10) * Math.sin(v * PI) + 0.05 * Math.sin(th * 2 - v * 17) * sst(0.25, 0.6, v) * (1 - v) - 0.07 * Math.exp(-(((v - 0.42) / 0.05) ** 2)) * (0.5 + 0.5 * Math.cos(th + 1))), 56, 56, { micro: per(mCloth(30, 30, 0.002)) }), CH(cCrown, VEL));
  const brimR = a => 0.372 + 0.02 * Math.sin(a * 2 + 0.6) + 0.013 * Math.sin(a * 5 + 1.3);
  rig.add(H, surf((u, v, p) => {
    const a = u * TAU, top = v < 0.5, t = top ? clamp(v / 0.47) : clamp((1 - v) / 0.47), Rm = brimR(a), r = R0 - 0.004 + (Rm - R0) * t, ca = Math.cos(a);
    const droop = 0.05 + 0.055 * (1 - ca * ca) + (ca < 0 ? 0.035 * ca * ca : 0);
    let y = hatY - droop * Math.pow(t, 1.7) + t * t * (0.017 * Math.sin(a * 3 + 0.8) + 0.011 * Math.sin(a * 7 + 2)) * (0.35 + 0.65 * (1 - Math.max(0, ca))) + 0.014 * Math.sin(t * PI);
    const edge = clamp((v - 0.47) / 0.06); y -= 0.013 * (top ? 0 : 1) * (v < 0.53 ? edge : 1) * (0.4 + 0.6 * t);
    const lip = v > 0.47 && v < 0.53 ? Math.sin(edge * PI) * 0.006 : 0;
    p.set(Math.sin(a) * (r + lip), y, Math.cos(a) * (r + lip) * 1.02 - 0.004);
  }, 132, 30, { wrap: true, micro: per((u, v) => mCloth(70, 12, 0.0016)(u, Math.min(v, 0.9))) }), CH(cBrim, VEL));
  rig.add(H, cloth({ prof: v => [0.1385 - v * 0.0125, hatY + 0.002 + v * 0.04] }, 64, 3, { micro: per(mLeather(60, 6)) }), CH(cBand, 0.5));
  rig.add(H, T(torus(0.022, 0.0055, 8, 24), [0, hatY + 0.022, 0.1375], [-0.25, 0, 0]), GOLD);
  rig.add(H, T(box(0.0055, 0.046, 0.005), [0, hatY + 0.022, 0.1385], [-0.25, 0, 0]), GOLD); rig.add(H, T(box(0.046, 0.0055, 0.005), [0, hatY + 0.022, 0.1385], [-0.25, 0, 0]), GOLD);
  for (const s of [-1, 1]) {
    const pts = [V3(s * 0.118, 0.06, 0), V3(s * 0.158, 0.058, 0.004), V3(s * 0.192, 0.078, 0.007), V3(s * 0.206, 0.12, 0.006), V3(s * 0.192, 0.16, 0.001), V3(s * 0.166, 0.184, -0.004)];
    rig.add(H, tube(pts, v => 0.0225 * Math.pow(1 - v, 0.75) + 0.0012, 14, 26, { micro: per(mRib(11, 0.0012)) }), CH(cHorn, 0.4));
    rig.add(H, T(torus(0.0235, 0.006, 6, 18), [s * 0.132, 0.06, 0.001], [0, PI / 2, 0]), SW('#2a1a19', 0.5));
  }
  rig.add(H, T(ell(0.104, 0.11, 0.112, 24, 14), [0, 0.02, -0.012]), SW('#3a2018', 0.8)); // scalp under the hat
  // ---- hair: wavy locks from under the brim to the hips, on their own swaying group
  const hairG = B.x.hair = grp(torso, 0, 0.62, -0.03, 'hair'), hy = 0.73 - 0.62, hz = 0.03 + 0.01; // envelope is in depth-below-1.70 m
  const envB = pw([[0, 0.105, 0.115], [0.12, 0.118, 0.128], [0.22, 0.14, 0.15], [0.3, 0.215, 0.2], [0.45, 0.3, 0.255], [0.62, 0.275, 0.262], [0.8, 0.2, 0.272], [0.92, 0.13, 0.268]]);
  const envF = pw([[0, 0.105, 0.115], [0.12, 0.12, 0.125], [0.22, 0.14, 0.152], [0.32, 0.19, 0.245], [0.45, 0.205, 0.29], [0.6, 0.19, 0.285]]);
  const R = seeded(7), mH = mHair(5);
  const lock = (phi, d0, d1, env, off, amp, rad, tint) => {
    const pts = [], n = 26, f = 4.6 + R() * 2.6, ph = R() * 7, L = d1 - d0;
    for (let k = 0; k <= n; k++) {
      const t = k / n, d = d0 + L * t, [rx, rz] = env(d), wv = amp * Math.sin(t * L * f * 6 + ph) * sst(0, 0.2, t), wr = amp * 0.5 * Math.cos(t * L * f * 6 + ph);
      const sp = Math.sin(phi), cp = Math.cos(phi);
      pts.push(V3(sp * (rx + off + wr) + cp * wv, hy - d, -cp * (rz + off + wr) + sp * wv + hz));
    }
    rig.add(hairG, tube(pts, (v, th) => rad * (0.55 + 0.45 * Math.sin(Math.min(1, v * 5) * PI / 2)) * (1 - 0.6 * sst(0.8, 1, v)) * (1 + 0.25 * Math.cos(th * 2)), 7, Math.round(18 + L * 56), { micro: mH }), CH(cHair, 0.78, null, { t: tint }));
  };
  for (let i = 0; i < 46; i++) { const lay = i % 2, phi = (((i * 0.618) % 1) - 0.5) * 2 * 0.98 + (R() - 0.5) * 0.08; lock(phi, 0.03 + R() * 0.06, 0.74 + R() * 0.18 - Math.abs(phi) * 0.14, envB, 0.004 + lay * 0.02, 0.014 + R() * 0.01, 0.021 + R() * 0.006, 0.85 + R() * 0.4); }
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, phi = s * (1.0 + (i >> 1) * 0.13 + R() * 0.05); lock(phi, 0.04 + R() * 0.05, 0.34 + R() * 0.1, envB, 0.006 + R() * 0.012, 0.012, 0.02, 0.85 + R() * 0.4); }
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, phi = s * (1.78 + (i >> 1) * 0.11 + R() * 0.04); lock(phi, 0.05 + R() * 0.04, 0.44 + R() * 0.14, envF, 0.002 + R() * 0.014, 0.012 + R() * 0.006, 0.019, 0.85 + R() * 0.4); }
  rig.add(hairG, surf((u, v, p) => { const phi = (u - 0.5) * 2.5, d = 0.03 + v * 0.78, [rx, rz] = envB(d), k = 0.955 - 0.25 * sst(0.8, 1, v); p.set(Math.sin(phi) * rx * k, hy - d, -Math.cos(phi) * rz * k + hz); }, 40, 30, { flip: true, micro: mHair(14, 0.003) }), CH(cShell, 0.6));
  // ---- capelet with a rolled collar, on the torso
  rig.add(torso, cloth({
    a0: 0.1 * PI, a1: 1.9 * PI, prof: pw([[0, 0.075, 0.524], [0.14, 0.125, 0.512], [0.3, 0.195, 0.482], [0.48, 0.25, 0.432], [0.68, 0.29, 0.362], [0.85, 0.308, 0.298], [1, 0.318, 0.236]]),
    folds: [[7.3, 0.05, 0.4, 0], [17, 0.018, 2, 0]], grow: v => sst(0.35, 1, v), hem: (a, u) => -0.045 * Math.exp(-Math.min(u, 1 - u) * 16) + 0.012 * Math.sin(a * 5), hemP: 2,
    post: p => { p.z = p.z * (p.z > 0 ? 0.56 : 0.68) - 0.006; },
  }, 150, 18, { micro: mV }), CH(cCape, VEL));
  rig.add(torso, tube([V3(-0.085, 0.47, 0.085), V3(-0.125, 0.5, 0.0), V3(-0.075, 0.515, -0.085), V3(0, 0.52, -0.105), V3(0.075, 0.515, -0.085), V3(0.125, 0.5, 0.0), V3(0.085, 0.47, 0.085)], (v, th) => (0.012 + 0.024 * Math.sin(v * PI)) * (1 + 0.1 * Math.sin(th * 3 + v * 20)), 12, 40, { micro: mV }), SW(IO.red, VEL));
  for (const s of [-1, 1]) { rig.add(torso, T(cyl(0.021, 0.021, 0.007, 18), [s * 0.088, 0.435, 0.132], [PI / 2 - 0.3, 0, 0]), GOLD); rig.add(torso, T(torus(0.011, 0.0028, 6, 16), [s * 0.088, 0.436, 0.137], [-0.3, 0, 0]), SW('#f0c878', 0.3, 0.5, 0.15)); }
  // ---- cloak body: open at the front, deep folds, gold-trimmed edges and hem
  rig.add(cloak, cloth({
    a0: IO_A0, a1: IO_A1, prof: ioCloakProf, folds: [[11, 0.085, 0.6, 0.8], [23.5, 0.028, 2.1, -1.5], [4.6, 0.04, 1, 0]], grow: v => 0.12 + v * 0.95,
    hem: a => 0.03 * Math.sin(a * 3 + 0.5) + 0.018 * Math.sin(a * 7 + 2) - 0.02, hemP: 1.8,
    post: (p, a, v) => { p.z *= p.z > 0 ? lerp(0.7, 0.95, v) : 0.86; },
  }, 260, 64, { micro: mCloth(110, 34, 0.002) }), CH(cCloak, VEL));
  // ---- skirt: lace under-layer with a slit on her right-hand side of the picture, six slanted lace tiers
  const aS = 0.42, slit = v => 0.25 * sst(0.14, 0.8, v);
  const skProf = pw([[0, 0.118, 0.17], [0.12, 0.152, 0.08], [0.25, 0.182, -0.03], [0.6, 0.222, -0.42], [1, 0.255, -0.8]]);
  const amap = (u, v) => aS + slit(v) + u * (TAU - 2 * slit(v));
  rig.add(skirt, surf((u, v, p) => { const a = amap(u, v), [r, y] = skProf(v), f = 1 + (0.03 * Math.sin(a * 15 + 1) + 0.03 * Math.sin(a * 7 + 2)) * v; p.set(Math.sin(a) * r * f, y, Math.cos(a) * r * f * 0.86); }, 120, 30, { micro: mLace(60, 30) }), CH(cSkirt, 0.9));
  for (let t = 0; t < 6; t++) {
    const yT = 0.03 - t * 0.132, len = 0.2 + (t === 5 ? 0.05 : 0), k = 37 + t * 3;
    rig.add(skirt, surf((u, v, p) => {
      const tilt = 0.06 * Math.sin(aS + u * TAU + 0.25), y = yT - len * v + tilt, vs = clamp((0.17 - y) / 0.97), a = amap(u, clamp(vs + 0.04)), [r] = skProf(clamp((0.17 - (yT + tilt)) / 0.97 + v * 0.14));
      const w = Math.sin(a * k + t) + 0.5 * Math.sin(a * k * 0.37 + t * 2), rr = (r + 0.008 + 0.04 * v) * (1 + 0.06 * w * (0.2 + 0.8 * v));
      p.set(Math.sin(a) * rr, y + 0.012 * v * Math.sin(a * 9 + t * 1.7) - (t === 5 ? 0.035 * v * v * tri(a * 2.7 + 0.3) : 0), Math.cos(a) * rr * 0.86);
    }, 240, 7, { micro: mLace(110, 8) }), CH(cTier, 0.9));
  }
}
function G6() { return T(cyl(0.013, 0.0005, 0.03, 6), [0, 0, 0]); }

// ------------------------------------------------------------------ Kore
const KO = { cap: '#2c1e25', wine: '#7e2b4d', wineL: '#a2406a', wineD: '#4a1730', plum: '#5c2146', plumL: '#7c3460', olive: '#6e5a33', oliveL: '#8c7646', oliveD: '#3c3020', blk: '#261a1d', blkL: '#4a3438', purple: '#51306a', tights: '#84528f', starC: '#3a1e48', ribbon: '#8a2a44', boot: '#1d1417' };

function buildKore(rig, A, B) {
  const { hips, torso, H, arms, legs, skirt, cloak } = B;
  const sheer = (P, w, h, base, light, dark, o = {}) => {
    P.base(base).mottle(light, 60, 60, 0.12).mottle(dark, 60, 70, 0.18);
    const st = o.stripe || 46;
    P.ink(GOLDC, 0.8, k => { for (let x = st / 2; x < w; x += st) for (let y = 8; y < h - 26; y += 13) { k.globalAlpha = 0.85; k.beginPath(); k.arc(x + ((y / 13) % 2 ? 2 : -2), y, 1.5, 0, TAU); k.fill(); } });
    P.ink(dark, 0.2, k => { k.globalAlpha = 0.35; for (let x = st; x < w; x += st) { k.beginPath(); k.moveTo(x, 0); k.lineTo(x, h); k.stroke(); } }, 1.4);
    if (o.band) P.ink(KO.olive, 0.5, k => { k.globalAlpha = 0.6; k.fillRect(-5, h - o.band, w + 10, o.band); });
    if (o.band) P.ink(GOLDC, 1, k => { k.lineWidth = 1.5; for (let x = 8; x < w; x += 18) { k.beginPath(); k.moveTo(x - 6, h - 8); k.lineTo(x, h - o.band + 5); k.lineTo(x + 6, h - 8); k.stroke(); k.beginPath(); k.arc(x + 9, h - o.band / 2, 1.8, 0, TAU); k.fill(); } });
    P.ink(GOLDC, 1, k => { k.lineWidth = 2.6; k.beginPath(); k.moveTo(0, h - 3); k.lineTo(w, h - 3); k.stroke(); k.lineWidth = 1.2; k.beginPath(); k.moveTo(0, h - (o.band || 12) - 1); k.lineTo(w, h - (o.band || 12) - 1); k.stroke(); for (let x = 2; x < w; x += 6) { k.beginPath(); k.arc(x, h - 1, 1.6, 0, TAU); k.fill(); } });
  };
  const cWine = A.chart(760, 250, (P, w, h) => sheer(P, w, h, KO.wine, KO.wineL, KO.wineD));
  const cTrain = A.chart(520, 560, (P, w, h) => sheer(P, w, h, KO.wine, KO.wineL, KO.wineD, { stripe: 34 }));
  const cPlum = A.chart(760, 220, (P, w, h) => sheer(P, w, h, KO.plum, KO.plumL, KO.wineD, { band: 24 }));
  const cOlive = A.chart(700, 220, (P, w, h) => { P.base(KO.olive).mottle(KO.oliveL, 50, 50, 0.16).mottle(KO.oliveD, 60, 60, 0.25); lacePattern(P, w, h - 10, '#a58a52', 0.45, 24); P.ink(GOLDC, 1, k => { k.lineWidth = 2.2; k.beginPath(); k.moveTo(0, h - 3); k.lineTo(w, h - 3); k.stroke(); for (let x = 2; x < w; x += 6) { k.beginPath(); k.arc(x, h - 1, 1.5, 0, TAU); k.fill(); } }); });
  const cBlk = A.chart(700, 200, (P, w, h) => { P.base(KO.blk).mottle(KO.blkL, 40, 50, 0.16); lacePattern(P, w, h - 12, '#5a4246', 0.5, 22); scallopCut(P, w, h, 46, 7, '#6a4c50'); });
  const cRuf = A.chart(256, 64, (P, w, h) => { P.base(KO.blk).mottle(KO.blkL, 14, 30, 0.2); P.ink('#5a4246', 0.6, k => { k.beginPath(); k.moveTo(0, h - 5); k.lineTo(w, h - 5); k.stroke(); k.setLineDash([2, 4]); k.beginPath(); k.moveTo(0, h - 12); k.lineTo(w, h - 12); k.stroke(); }, 1.4); });
  const cBod = A.chart(320, 280, (P, w, h) => {
    P.base(KO.purple).mottle('#6d4689', 30, 40, 0.22).mottle('#2e183e', 30, 40, 0.25);
    P.ink('#7a549a', 0.5, k => { k.globalAlpha = 0.5; k.lineWidth = 1.3; for (let y = h * 0.3; y < h * 0.8; y += 22) for (let x = w * 0.3 + ((y / 22 | 0) % 2) * 11; x < w * 0.7; x += 22) { k.beginPath(); k.arc(x, y, 6, 0.4, 4.2); k.stroke(); } });
    P.ink('#2a1638', 0.15, k => { k.globalAlpha = 0.8; for (const u of [0.36, 0.43, 0.5, 0.57, 0.64]) { k.beginPath(); k.moveTo(u * w, h * 0.27); k.lineTo(u * w, h * 0.8); k.stroke(); } }, 1.6);
    const vN = torsoV(0.375) * h, vT = torsoV(0.47) * h; // sweetheart neckline
    P.ink(SKINC, 0, k => { k.fillRect(-5, -5, w + 10, vT + 5); k.beginPath(); k.moveTo(w * 0.33, vT - 1); k.lineTo(w * 0.36, vN - 16); k.quadraticCurveTo(w * 0.44, vN - 4, w * 0.5, vN + 10); k.quadraticCurveTo(w * 0.56, vN - 4, w * 0.64, vN - 16); k.lineTo(w * 0.67, vT - 1); k.fill(); });
    P.ink('#7a549a', 0.7, k => { k.beginPath(); k.moveTo(w * 0.36, vN - 16); k.quadraticCurveTo(w * 0.44, vN - 4, w * 0.5, vN + 10); k.quadraticCurveTo(w * 0.56, vN - 4, w * 0.64, vN - 16); k.stroke(); }, 2.5);
  });
  const cTights = A.chart(256, 512, (P, w, h) => {
    P.base(KO.tights).mottle('#9a68a6', 30, 50, 0.16).mottle('#5e3470', 30, 60, 0.16);
    P.ink(KO.starC, 0.25, k => { for (let r = 0, y = 26; y < h; y += 46, r++) for (let x = (r % 2 ? 0 : 32); x <= w; x += 64) { star(k, x, y, 15, 8, 0.45, r * 0.2); if ((r + x) % 3 === 0) star(k, x + 32, y + 23, 5, 4, 0.3); } });
  });
  const cSock = A.chart(64, 64, (P, w, h) => { P.base('#e6d6da'); P.ink('#4b2a44', 0.2, k => { k.fillRect(-5, h * 0.3, w + 10, h * 0.16); k.fillRect(-5, h * 0.62, w + 10, h * 0.16); }); });
  const cBoot = A.chart(256, 256, (P, w, h) => { P.base(KO.boot).mottle('#3a2a30', 30, 40, 0.3); P.ink('#4a3a40', 0.3, k => { k.globalAlpha = 0.5; k.setLineDash([4, 4]); for (const y of [8, h / 2 + 8]) { k.beginPath(); k.moveTo(0, y); k.lineTo(w, y); k.stroke(); } }, 1.2); });
  const cHorn = A.chart(256, 400, (P, w, h) => {
    P.base(KO.cap).mottle('#44303a', 30, 40, 0.3).mottle('#120c0f', 30, 40, 0.3);
    P.ink('#150e11', 0.05, k => { k.globalAlpha = 0.7; for (let i = 1; i < 15; i++) { const y = h * i / 15; k.beginPath(); k.moveTo(0, y); k.lineTo(w, y); k.stroke(); } }, 3);
    P.ink('#c04a68', 0.9, k => { for (const u of [0.25]) { k.lineWidth = 1.6; for (let y = 6; y < h; y += 13) { k.beginPath(); k.moveTo(u * w, y); k.lineTo(u * w, y + 7); k.stroke(); k.beginPath(); k.moveTo(u * w - 5, y + 3.5); k.lineTo(u * w + 5, y + 3.5); k.stroke(); } } });
  });
  const cCap = A.chart(256, 160, (P, w, h) => { P.base(KO.cap).mottle('#44303a', 20, 40, 0.3); lacePattern(P, w, h, '#4a3640', 0.5, 18); P.ink('#c04a68', 0.9, k => { for (let x = 3; x < w; x += 10) { k.beginPath(); k.moveTo(x, h - 12); k.lineTo(x + 5, h - 12); k.stroke(); } }, 1.5); P.ink('#55404a', 0.6, k => { k.beginPath(); k.moveTo(0, h - 20); k.lineTo(w, h - 20); k.stroke(); }, 1.5); });
  const cVeil = A.chart(200, 200, (P, w, h) => { P.base('#4a1a2c').mottle('#6e2c46', 20, 40, 0.15).mottle('#2a0c18', 20, 50, 0.3); P.ink('#b8894e', 0.6, k => { k.globalAlpha = 0.9; k.beginPath(); k.moveTo(0, h - 14); k.lineTo(w, h - 14); k.stroke(); }, 1.6); scallopCut(P, w, h, 9, 12, '#b8894e'); });
  const cBelt = A.chart(400, 36, (P, w, h) => { P.base('#2f1d1e').mottle('#4a3032', 14, 24, 0.25); P.ink('#5a4042', 0.4, k => { k.setLineDash([3, 3]); for (const y of [5, h - 5]) { k.beginPath(); k.moveTo(0, y); k.lineTo(w, y); k.stroke(); } }, 1); P.ink(GOLDC, 1, k => { for (let x = 20; x < w; x += 36) { k.beginPath(); k.arc(x, h / 2, 3.2, 0, TAU); k.fill(); } }); });
  const cRib = A.chart(48, 256, (P, w, h) => { P.base(KO.ribbon).mottle('#c04a68', 8, 20, 0.25).mottle('#5a1830', 8, 30, 0.3); P.ink('#d86a80', 0.6, k => { k.globalAlpha = 0.6; for (const x of [5, w - 5]) { k.beginPath(); k.moveTo(x, 0); k.lineTo(x, h); k.stroke(); } }, 1.5); });

  const SH = 0.8, mV = mCloth(70, 22, 0.0016);
  // ---- body
  rig.add(torso, torsoGeo(), CH(cBod, 0.6));
  rig.add(torso, tube([V3(0, 0.46, 0.0), V3(0, 0.56, 0.006), V3(0, 0.62, 0.012)], 0.044, 16, 6), SKIN);
  rig.add(hips, T(ell(0.152, 0.11, 0.112, 24, 14), [0, -0.03, 0]), SW(KO.blk));
  head(rig, H, '#7a2334');
  limbs(rig, arms, legs, { arm: SW(KO.wine, SH), thigh: () => CH(cTights, 0.7, [0, 0, 1, 0.52], { swapUV: 0 }), calf: () => CH(cTights, 0.7, [0, 0.52, 1, 1]) });
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1, kn = legs[i].kn;
    boot(rig, kn, s, { top: -0.105, plat: 0.095, w: 1.12, ch: cBoot, r: 0.22, dark: '#120c0e', cap: '#1a1215', sole: '#0e0a0b', welt: '#6a4a34', eye: GOLD, lace: '#0c0809', laces: 8, strap: false });
    rig.add(kn, tube([V3(0, -0.045, 0), V3(0, -0.11, 0)], 0.057, 24, 4), CH(cSock, 0.85));
    // sleeve: wine bell on the upper arm, three black ruffles on the forearm
    rig.add(arms[i].sh, tier({ r0: 0.058, y0: -0.01, r1: 0.132, y1: -0.3, bell: 1.15, k: 6, depth: 0.07, amp: 0.1, seed: 2 + i, nu: 84, nv: 14, micro: per(mV), post: (p, a, v) => { p.x += s * 0.015 * v; p.z -= 0.02 * v * v; } }), CH(cPlum, SH, [i * 0.5, 0, i * 0.5 + 0.5, 1]));
    rig.add(arms[i].sh, T(ell(0.06, 0.055, 0.06, 16, 10), [0, -0.015, 0]), SW(KO.wine, SH));
    for (let r = 0; r < 4; r++) rig.add(arms[i].el, ruffle(0.064, 0.012 - r * 0.048, 0.104 + r * 0.01, -0.062 - r * 0.048, 18 + r * 2, 0.12, r * 1.7 + i, 130, 6), CH(cRuf, 0.9));
    rig.add(arms[i].el, tube([V3(0, 0.0, 0), V3(0, -0.2, 0)], 0.045, 12, 4), SW(KO.blk, 0.9));
  }
  // ---- corset trimmings: ruff collar, pendant, crossed chains, belt, pouch, bells
  for (let r = 0; r < 3; r++) rig.add(torso, ruffle(0.055, 0.578 - r * 0.02, 0.104 - r * 0.004, 0.548 - r * 0.026, 20, 0.11, r * 2, 130, 6), CH(cRuf, 0.9));
  rig.add(torso, tube([V3(-0.06, 0.5, 0.02), V3(-0.04, 0.475, 0.07), V3(0, 0.455, 0.092), V3(0.04, 0.475, 0.07), V3(0.06, 0.5, 0.02)], 0.0022, 4, 20), GOLD);
  rig.add(torso, T(ell(0.021, 0.026, 0.008, 16, 10), [0, 0.432, 0.098], [-0.2, 0, 0]), GOLD);
  rig.add(torso, T(ell(0.0145, 0.019, 0.011, 16, 10), [0, 0.432, 0.101], [-0.2, 0, 0]), SW('#6fdcd8', 0.12, 0.1, 0.7));
  for (const s of [-1, 1]) {
    const pts = [V3(s * 0.115, 0.455, 0.07), V3(s * 0.075, 0.38, 0.128), V3(0, 0.275, 0.118), V3(-s * 0.075, 0.2, 0.094), V3(-s * 0.105, 0.165, 0.07)];
    rig.add(torso, tube(pts, (v, th) => 0.0036 * (1 + 0.35 * Math.sin(v * 150)), 6, 60), GOLD);
  }
  rig.add(torso, ruffle(0.105, 0.215, 0.138, 0.185, 20, 0.07, 1, 120, 4, 0, TAU, 0.8), CH(cRuf, 0.9));
  const beltY = 0.15, bx = 0.123, bz = 0.094;
  rig.add(torso, cloth({ prof: v => [1 + 0.03 * Math.sin(v * PI), beltY + 0.021 - v * 0.042], post: p => { p.x *= bx; p.z *= bz; } }, 64, 3), CH(cBelt, 0.45));
  rig.add(torso, T(box(0.05, 0.044, 0.008), [0, beltY, bz + 0.006]), GOLD); rig.add(torso, T(box(0.034, 0.028, 0.01), [0, beltY, bz + 0.006]), SW('#2f1d1e', 0.45));
  rig.add(torso, T(box(0.005, 0.03, 0.011), [0.004, beltY, bz + 0.007]), GOLD);
  rig.add(torso, T(ell(0.052, 0.044, 0.024, 18, 12, { warp: p => { if (p.y > 0.02) p.y = 0.02 + (p.y - 0.02) * 0.4; } }), [-0.088, beltY - 0.066, 0.118], [0.05, -0.6, 0]), SW('#35221f', 0.5));
  rig.add(torso, T(ell(0.054, 0.03, 0.026, 18, 10, { warp: p => { if (p.y > 0.008) p.y = 0.008; } }), [-0.088, beltY - 0.04, 0.119], [0.05, -0.6, 0]), SW('#3f2a26', 0.45));
  rig.add(torso, T(ball(0.0065, 8), [-0.103, beltY - 0.062, 0.139]), GOLD);
  for (const [dx, dy] of [[0, 0], [0.028, -0.018], [0.008, -0.055]]) {
    const x = 0.075 + dx, y = beltY - 0.09 + dy, z = 0.135;
    rig.add(torso, tube([V3(x, beltY - 0.01, 0.1), V3(x, y + 0.02, z)], 0.0018, 4, 6), GOLD);
    rig.add(torso, T(ball(0.0185, 14), [x, y, z]), SW('#dcae62', 0.3, 0.6, 0.12)); rig.add(torso, T(box(0.022, 0.003, 0.012), [x, y - 0.012, z + 0.01]), SW('#4a3018', 0.5));
  }
  // ---- jester cap: coif, ribbed horns, fuzzy pom-poms, bow, ribbons
  rig.add(H, surf((u, v, p) => { const a = (u - 0.5) * TAU, fm = lerp(0.74, 0.42, Math.pow(0.5 + 0.5 * Math.cos(a), 1.6)) * PI, f = v * fm, sn = Math.sin(f); p.set(sn * Math.sin(a) * 0.112, Math.cos(f) * 0.124 + 0.006, sn * Math.cos(a) * 0.118 - 0.004); }, 56, 22, { wrap: true, micro: per(mLace(40, 20, 0.001)) }), CH(cCap, 0.7));
  rig.add(H, tube([V3(-0.108, -0.02, 0.03), V3(-0.095, 0.035, 0.07), V3(-0.05, 0.058, 0.103), V3(0, 0.064, 0.113), V3(0.05, 0.058, 0.103), V3(0.095, 0.035, 0.07), V3(0.108, -0.02, 0.03)], [0.006, 0.012], 8, 40), SW('#3a2830', 0.6));
  const pomG = B.x.poms = [];
  for (const s of [-1, 1]) {
    const pts = [V3(s * 0.066, 0.078, -0.01), V3(s * 0.108, 0.152, -0.012), V3(s * 0.175, 0.196, -0.016), V3(s * 0.255, 0.182, -0.016), V3(s * 0.312, 0.122, -0.013), V3(s * 0.326, 0.05, -0.01), V3(s * 0.306, 0.004, -0.008)];
    rig.add(H, tube(pts, v => (0.07 - 0.036 * v - 0.022 * v * v) * (1 + 0.075 * Math.pow(Math.abs(Math.cos(v * 15 * PI)), 0.6) - 0.04), 24, 90, { micro: per(mCloth(30, 90, 0.0012)) }), CH(cHorn, 0.75, s > 0 ? [0, 0, 1, 1] : [1, 0, 0, 1]));
    const pg = grp(H, s * 0.306, 0.004, -0.008, 'pom'); pomG.push(pg);
    const Rp = seeded(31 + s);
    rig.add(pg, T(ball(0.045, 14), [0, -0.052, 0]), SW('#150e11', 1));
    for (let k = 0; k < 420; k++) { // fuzzy yarn tufts
      const z = Rp() * 2 - 1, a = Rp() * TAU, q = Math.sqrt(1 - z * z), d = V3(q * Math.cos(a), z, q * Math.sin(a)), L = 0.009 + Rp() * 0.008;
      const c = T(cyl(0.0022, 0.0075, L, 4, true), [0, L / 2, 0]); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d)); c.translate(d.x * 0.041, -0.052 + d.y * 0.041, d.z * 0.041);
      rig.add(pg, c, SW(k % 3 ? '#1c1318' : '#30222a', 1));
    }
    rig.add(pg, tube([V3(0, 0, 0), V3(0, -0.012, 0)], 0.006, 6, 2), SW(KO.ribbon, 0.6));
  }
  // bow + ribbons
  for (const s of [-1, 1]) rig.add(H, T(torus(0.02, 0.0075, 8, 18), [s * 0.024, 0.142, 0.012], [0.3, 0, s * 0.5], [1.25, 0.75, 1]), SW(KO.ribbon, 0.5));
  rig.add(H, T(ball(0.011, 10), [0, 0.14, 0.016]), SW('#b83c5c', 0.5));
  const ribG = B.x.ribbons = grp(H, 0, 0.13, 0.0, 'ribbons');
  for (let k = 0; k < 6; k++) {
    const s = k % 2 ? 1 : -1, j = k >> 1, x0 = s * (0.012 + j * 0.006), x1 = s * (0.09 + j * 0.014), len = [0.42, 0.28, 0.5][j];
    const pts = [V3(x0, 0.008, 0.02), V3(x0 * 2 + s * 0.035, -0.035, 0.08 + j * 0.003), V3(x1, -0.09, 0.106 - j * 0.004), V3(x1 + s * 0.006, -0.2, 0.118), V3(x1 + s * 0.02, -0.14 - len * 0.6, 0.15), V3(x1 + s * 0.024, -0.14 - len, 0.158)];
    rig.add(ribG, tube(pts, [0.0016, 0.0052], 6, 40), CH(cRib, 0.5));
  }
  // ---- face veil (sheer) and the mantilla that runs from under the cap over the shoulders
  rig.add(H, surf((u, v, p) => { const x = (u - 0.5), a = x * 1.75, r = 0.117 + 0.026 * v + 0.005 * Math.sin(u * 40) * v; p.set(Math.sin(a) * r * (0.95 + 0.22 * v), 0.066 - 0.028 * x * x * 4 - v * 0.185, Math.cos(a) * r + 0.003 + 0.016 * v); }, 44, 18, {}), { c: cVeil, r: 0.95, m: 's' });
  rig.add(H, tier({ a0: 0.22 * PI, a1: 1.78 * PI, prof: pw([[0, 0.112, 0.1], [0.2, 0.124, 0.02], [0.42, 0.135, -0.07], [0.62, 0.215, -0.15], [0.8, 0.285, -0.2], [1, 0.328, -0.28]]), k: 7.2, depth: 0.09, amp: 0.035, seed: 3, szF: 0.72, szB: 0.84, nu: 160, nv: 24, micro: mV, grow: v => sst(0.45, 1, v) }), CH(cWine, SH));
  // ---- shoulder capes (torso)
  rig.add(torso, tier({ a0: 0.14 * PI, a1: 1.86 * PI, prof: pw([[0, 0.075, 0.524], [0.12, 0.15, 0.498], [0.28, 0.222, 0.452], [0.5, 0.287, 0.385], [0.75, 0.324, 0.31], [1, 0.342, 0.235]]), k: 10.4, depth: 0.1, amp: 0.06, seed: 5, szF: 0.56, szB: 0.7, nu: 180, nv: 18, micro: mV, grow: v => sst(0.25, 1, v) }), CH(cPlum, SH));
  rig.add(torso, tier({ a0: 0.17 * PI, a1: 1.83 * PI, prof: pw([[0, 0.09, 0.51], [0.1, 0.17, 0.49], [0.22, 0.25, 0.455], [0.4, 0.312, 0.38], [0.7, 0.352, 0.25], [1, 0.372, 0.13]]), k: 11.3, depth: 0.11, amp: 0.07, seed: 8, szF: 0.56, szB: 0.72, nu: 190, nv: 20, micro: mV, grow: v => sst(0.2, 1, v) }), CH(cWine, SH));
  // ---- back cape tiers + long veil train (cloak group: swings when she runs). cloak origin = world y 1.44
  [[0.86, 0.4, cPlum, 10.2, 11], [0.62, 0.42, cWine, 11.1, 14], [0.4, 0.43, cPlum, 9.6, 17]].forEach(([hemY, r1, ch, k, seed]) =>
    rig.add(cloak, tier({ a0: 0.5 * PI, a1: 1.5 * PI, r0: 0.11, y0: 0.02, r1, y1: hemY - 1.44, bell: 1.5, k, depth: 0.17, amp: 0.07, seed, szF: 0.8, szB: 0.86, nu: 210, nv: 26, micro: mV }), CH(ch, SH)));
  rig.add(cloak, tier({ a0: 0.8 * PI, a1: 1.2 * PI, prof: pw([[0, 0.06, 0.3], [0.08, 0.128, 0.2], [0.17, 0.122, 0.09], [0.26, 0.205, -0.03], [0.48, 0.34, -0.3], [0.74, 0.425, -0.58], [1, 0.455, -0.84]]), k: 24, depth: 0.2, amp: 0.06, seed: 21, szB: 0.86, nu: 130, nv: 48, micro: mV, grow: v => 0.25 + 0.75 * v }), CH(cTrain, SH));
  // ---- skirts (hips): black scalloped apron, then long pointed tiers. Black is innermost, olive next, wine outside;
  // each layer opens a little wider at the front so all three show.
  rig.add(skirt, cloth({ prof: pw([[0, 0.118, 0.17], [0.3, 0.16, 0.06], [1, 0.2, -0.14]]), folds: [[14, 0.04, 1, 0]], post: p => { p.z *= 0.88; } }, 96, 10), CH(cBlk, 0.9));
  for (let r = 0; r < 4; r++) rig.add(skirt, cloth({ a0: -1.0 + r * 0.06, a1: 1.0 - r * 0.06, prof: v => [0.152 + r * 0.016 + v * 0.03, 0.14 - r * 0.066 - v * 0.1], folds: [[23, 0.06, r, 0]], hem: (a, u) => 0.14 * Math.pow(Math.abs(u - 0.5) * 2, 2.4) - 0.03, hemP: 0.7, post: p => { p.z *= 0.9; } }, 110, 6), CH(cBlk, 0.9));
  const sk = [[0.16, 0.27, cBlk, 13.4, 31, 0.13, 0.08, 0.11, 0.22], [0.4, 0.3, cBlk, 12.2, 35, 0.12, 0.09, 0.12, 0.3], [0.22, 0.335, cOlive, 11.3, 33, 0.14, 0.14, 0.19, 0.22], [0.48, 0.355, cOlive, 12.1, 37, 0.13, 0.15, 0.2, 0.3], [0.28, 0.4, cWine, 10.7, 39, 0.16, 0.2, 0.26, 0.2], [0.54, 0.42, cPlum, 11.9, 41, 0.15, 0.21, 0.28, 0.28]];
  sk.forEach(([hemY, r1, ch, k, seed, depth, oT, oB, lift]) => rig.add(skirt, tier({ openT: oT, openB: oB, lift, liftW: 0.34, r0: 0.125, y0: 0.15, r1, y1: hemY - 0.95, bell: 1.35, k, depth, amp: 0.07, seed, szF: 0.9, szB: 0.92, nu: 220, nv: 24, micro: mV }), CH(ch, ch === cWine || ch === cPlum ? SH : 0.9)));
}

// ------------------------------------------------------------------ assembly
// Builds bones + merged meshes only (no materials). Used by the game and by the bake.
export function buildWitch(kind) {
  const io = kind === 'io', A = new Atlas(2048, io ? 1.25 : 1.38), rig = new WRig(A);
  const root = new THREE.Group(); root.name = kind;
  const hips = grp(root, 0, 0.93, 0, 'hips'), torso = grp(hips, 0, 0.04, 0, 'torso'), H = grp(torso, 0, 0.64, 0.01, 'head');
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const sh = grp(torso, s * 0.19, 0.43, 0, 'sh' + s), el = grp(sh, 0, -0.27, 0, 'el' + s), hd = grp(el, 0, -0.245, 0, 'hand' + s); sh.rotation.z = s * 0.2; arms.push({ sh, el, hand: hd });
    const hp = grp(hips, s * 0.085, -0.03, 0, 'hp' + s), kn = grp(hp, 0, -0.42, 0, 'kn' + s); legs.push({ hp, kn });
  }
  const skirt = grp(hips, 0, 0.02, 0, 'skirt'), cloak = grp(torso, 0, 0.47, -0.02, 'cloak');
  const B = { root, hips, torso, H, arms, legs, skirt, cloak, x: {} };
  (io ? buildIo : buildKore)(rig, A, B);
  const tris = rig.finish(null);
  return { root, hips, torso, head: H, arms, legs, skirt, cloak, x: B.x, kind, tris, atlas: A, meshes: rig.meshes };
}

function witchMat(o) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o });
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec4 wa;\nattribute float ao;\nvarying vec4 vWa;\nvarying float vAo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWa = wa; vAo = ao;');
    s.fragmentShader = 'varying vec4 vWa;\nvarying float vAo;\n' + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vWa.z * mix(0.22, 1.0, vAo) * (gl_FrontFacing ? 1.0 : 0.62);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vWa.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vWa.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vWa.w;')
      // soft cool rim so they read at night, plus a little self-light
      .replace('#include <opaque_fragment>', 'outgoingLight += vec3(0.55,0.58,1.0) * pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 2.6) * 0.36 * mix(0.3, 1.0, vAo) + diffuseColor.rgb * 0.2;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'witch3';
  return m;
}
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const pending = [];
export let witchReady = Promise.resolve();
const SMALL = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

export function makeWitch(kind) {
  const w = buildWitch(kind), A = w.atlas, S = A.S, TS = SMALL ? 1024 : 2048;
  // colour: flat sheet colours + painted motifs
  const cv = document.createElement('canvas'); cv.width = cv.height = S; A.paint(cv.getContext('2d'), null);
  let src = cv; if (TS !== S) { src = document.createElement('canvas'); src.width = src.height = TS; src.getContext('2d').drawImage(cv, 0, 0, TS, TS); }
  const map = new THREE.CanvasTexture(src); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter;
  const mats = { o: witchMat({ map, alphaTest: 0.5 }), s: witchMat({ map, transparent: true, opacity: 0.93, depthWrite: false }) };
  for (const m of w.meshes) m.material = mats[m.userData.key];
  // baked detail from the high model: normal map + per-vertex ambient occlusion
  const bk = BAKE[kind];
  if (bk) {
    if (bk.ao) { const ao = b64(bk.ao); let o = 0, n = 0; for (const m of w.meshes) n += m.geometry.attributes.ao.count; if (n === ao.length) for (const m of w.meshes) { const at = m.geometry.attributes.ao; at.array.set(ao.subarray(o, o + at.count)); o += at.count; at.needsUpdate = true; } else console.warn('witch AO bake is out of date for', kind, n, ao.length); }
    if (bk.nx) {
      const load = u => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });
      const p = Promise.all([load(bk.nx), load(bk.ny)]).then(([ix, iy]) => {
        const c = document.createElement('canvas'); c.width = c.height = TS; const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(ix, 0, 0, TS, TS); const X = g.getImageData(0, 0, TS, TS).data; g.drawImage(iy, 0, 0, TS, TS); const im = g.getImageData(0, 0, TS, TS), D = im.data;
        for (let i = 0; i < D.length; i += 4) { const gy = D[i], x = X[i] / 127.5 - 1, y = gy / 127.5 - 1; D[i] = X[i]; D[i + 1] = gy; D[i + 2] = 127.5 + 127.5 * Math.sqrt(Math.max(0, 1 - x * x - y * y)); D[i + 3] = 255; }
        g.putImageData(im, 0, 0);
        const nm = new THREE.CanvasTexture(c); nm.anisotropy = 4;
        for (const k in mats) { mats[k].normalMap = nm; mats[k].normalScale.set(1, 1); mats[k].needsUpdate = true; }
      }).catch(e => console.warn('witch normal map failed', e));
      pending.push(p); witchReady = Promise.all(pending);
    }
  }
  const glow = new THREE.PointLight(kind === 'io' ? '#ffb070' : '#ff70e0', 0, 6, 2);
  w.arms[1].hand.add(glow);
  return { root: w.root, hips: w.hips, torso: w.torso, head: w.head, arms: w.arms, legs: w.legs, skirt: w.skirt, cloak: w.cloak, glow, phase: 0, cast: 0, kind, tris: w.tris, x: w.x, mats, atlasUsed: A.usedH, swatches: A.sw.size };
}

export function animateWitch(w, dt, speed, airborne, t) {
  const run = Math.min(1.25, speed / 6), io = w.kind === 'io';
  if (speed > 0.15 && !airborne) w.phase += dt * (3.2 + speed * 0.95);
  const ph = w.phase, amp = airborne ? 0.15 : run * 0.6;
  const s = Math.sin(ph), c = Math.cos(ph);
  w.legs[0].hp.rotation.x = -s * amp + (airborne ? -0.35 : 0); w.legs[1].hp.rotation.x = s * amp + (airborne ? 0.2 : 0);
  w.legs[0].kn.rotation.x = Math.max(0, c) * amp * 1.5 + (airborne ? 0.5 : 0); w.legs[1].kn.rotation.x = Math.max(0, -c) * amp * 1.5 + (airborne ? 0.3 : 0);
  w.hips.position.y = 0.93 + Math.abs(Math.cos(ph)) * 0.035 * run + Math.sin(t * 2) * 0.004;
  w.hips.rotation.y = s * 0.08 * run;
  w.torso.rotation.y = -s * 0.12 * run;
  w.torso.rotation.x = run * 0.1 + Math.sin(t * 1.8) * 0.01;
  const castK = Math.min(1, w.cast), out = 0.2 + (airborne ? 0.45 : 0);
  w.arms[0].sh.rotation.x = s * amp * 0.75 + (airborne ? -0.9 : 0);
  w.arms[0].sh.rotation.z = -out;
  w.arms[1].sh.rotation.x = -s * amp * 0.75 * (1 - castK) + castK * -1.55 + (airborne ? -0.9 * (1 - castK) : 0);
  w.arms[1].sh.rotation.z = out * (1 - castK * 0.7);
  w.arms[1].el.rotation.x = -0.22 * (1 - castK) - 0.2 * run;
  w.arms[0].el.rotation.x = -0.22 - 0.2 * run;
  const sway = Math.sin(t * 2.3) * 0.03 + Math.sin(ph * 2) * 0.03 * run;
  w.cloak.rotation.x = 0.03 + run * 0.3 + (airborne ? 0.55 : 0) + sway;
  w.skirt.rotation.x = run * 0.06 + Math.sin(ph * 2) * 0.03 * run;
  w.skirt.scale.set(1 + (airborne ? 0.15 : 0) + run * 0.05, 1, 1 + (airborne ? 0.15 : 0) + run * 0.3);
  w.head.rotation.x = -run * 0.08 + (io ? 0.1 : 0.04);
  // secondary motion: hair, ribbons, pom-poms
  const x = w.x || {};
  if (x.hair) { x.hair.rotation.x = 0.01 + run * 0.2 + (airborne ? 0.4 : 0) + Math.sin(t * 1.9 + 1) * 0.02 + Math.sin(ph * 2 + 0.6) * 0.035 * run; x.hair.rotation.z = Math.sin(ph + 0.5) * 0.04 * run; }
  if (x.ribbons) { x.ribbons.rotation.x = run * 0.22 + (airborne ? 0.4 : 0) + Math.sin(t * 2.6) * 0.025; x.ribbons.rotation.z = Math.sin(t * 1.7) * 0.02 + Math.sin(ph) * 0.05 * run; }
  if (x.poms) for (let i = 0; i < 2; i++) { x.poms[i].rotation.z = Math.sin(t * 2.1 + i * 2) * 0.12 + Math.sin(ph * 2 + i) * 0.3 * run; x.poms[i].rotation.x = run * 0.4 + Math.sin(ph * 2 + i * 2) * 0.2 * run + (airborne ? 0.6 : 0); }
  if (w.ritual > 0.01) { // great ritual: both arms raised to the sky, lifted a little off the ground
    const k = Math.min(1, w.ritual), L = (o, key, v) => { o.rotation[key] += (v - o.rotation[key]) * k; };
    L(w.arms[0].sh, 'x', -2.55); L(w.arms[1].sh, 'x', -2.55); L(w.arms[0].sh, 'z', -0.5); L(w.arms[1].sh, 'z', 0.5);
    L(w.arms[0].el, 'x', -0.35); L(w.arms[1].el, 'x', -0.35);
    w.hips.position.y += 0.14 * k + Math.sin(t * 3) * 0.02 * k; w.head.rotation.x -= 0.3 * k;
  }
  w.cast = Math.max(0, w.cast - dt * 2.2);
  w.glow.intensity = castK * 6;
}
