// Hearthstone Keep's stonework, shared by every piece of the keep (node only, used by pieces/*.mjs): the First Coven
// built in a pale grey stone, dressed in courses; five hundred years of the Dimming have washed the mortar out of the
// joints, broken the tops, streaked the faces, grown moss on every ledge, lichen on the weather side, ivy up the
// sheltered side, and (by the sea) weed and barnacles where the water reaches. The carving and painting are the
// ruined town house's (game/src/kits/bake/pieces/ruinhouse.mjs) made to work on any part:
//   a part says what it is with part.mason = { kind, ... }:
//     'wall'    a sectionPart (lib_stone.mjs): courses along its own x, its long faces and its ends
//     'tower'   a columnPart (lib_wood.mjs): courses round it (metres round = angle x radius), a hollow top inside
//     'arch'    a tubePart along an arch: voussoirs across it every `vous` metres
//     'paving'  a sectionPart lying flat: slabs on its top, courses on its sides (the causeway)
//     'block'   a fallen block; 'heap' a heap of rubble
//   part.mason.face: an id so each wall face gets its own blocks; .inside(p, n): true for faces turned inward (soot,
//   shade); .sea: the height of the water (weed and barnacles below it, salt above); .rim: metres from the broken top
//   where blocks go missing.
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, hex, texAt } from '../../edges/bake/lib.mjs';
import { coursed, blurTex, grainOf, grainAt } from '../../edges/bake/lib_stone.mjs';
export { radialPart };

const CO = coursed({ seed: 23, h0: 0.46, hv: 0.3, l0: 0.7, lv: 1.15, from: -6, to: 40, span: 40 });
const CO_V = coursed({ seed: 41, h0: 0.42, hv: 0.12, l0: 0.42, lv: 0.12, from: -2, to: 60, span: 60 });   // voussoirs: even
const PAVE = coursed({ seed: 59, h0: 0.7, hv: 0.5, l0: 0.6, lv: 0.9, from: -12, to: 12, span: 30 });      // flagstones
const W1 = {}, W2 = {}, W3 = {}, IV = {}, _B = {};

// ------------------------------------------------------------------ which surface, and which block
export function where(p, n, part) {
  const M = part.mason || { kind: 'block' }, K = M.kind;
  if (K === 'heap') return 'heap';
  if (K === 'block') return 'block';
  if (K === 'arch') return 'arch';
  if (K === 'tower') {
    const at = part.at && part._uv ? part.at(part._uv[0], part._uv[1]) : null;
    if (at && at.side === 0) return n[1] > 0.8 ? (M.broken ? 'broken' : 'top') : n[1] > 0.5 ? 'broken' : 'inner';
    return n[1] > 0.8 ? 'top' : 'face';
  }
  if (n[1] > 0.6) return n[1] > 0.86 ? (K === 'paving' ? 'paving' : 'top') : 'broken';
  if (n[1] < -0.6) return 'under';
  const ln = part.localDir(n[0], n[1], n[2]);
  return Math.abs(ln[2]) >= Math.abs(ln[0]) ? 'face' : 'end';
}
export function blockAt(p, cls, part, out = _B) {
  const M = part.mason || {}, f0 = (M.face ?? part.index) * 4;
  if (cls === 'arch') { const at = part.at(part._uv[0], part._uv[1]); return CO_V.at(((at.a / 6.2832) % 1 + 1) % 1 * 3 - 1.5, at.s, f0 + 1, out); }
  if (M.kind === 'tower') { const L = [p[0] - part.foot[0], p[2] - part.foot[2]], a = Math.atan2(L[1], L[0]); return CO.at(a * (M.R || 6) * 0.98 % 38, p[1] - part.foot[1], f0, out); }
  const L = part.local(p[0], p[1], p[2]);
  if (cls === 'paving') return PAVE.at(L[0] % 28, L[2] * 1.0 + 0.5 * Math.floor(L[0] / 3.1), f0 + 2, out);
  if (cls === 'face') return CO.at(L[0] % 38, L[1], f0 + (L[2] < 0 ? 0 : 1), out);
  return CO.at(((L[2] * 1.3 + part.index * 1.9) % 4) - 2, L[1], 30 + (part.index % 20), out);
}
const topOf = (part, p) => { const M = part.mason || {}; return M.topAt ? M.topAt(p) : part.box ? part.box.yt : 1e9; };
function missing(B, part, p) { const M = part.mason || {}; if (B.k < 4) return false; return hashi(B.i, B.k, 77 + (M.face ?? part.index)) < (M.lost ?? 0.004) + 0.24 * sst(M.rim ?? 1.0, 0.15, topOf(part, p) - (B.y0 + B.h)); }
const insideOf = (p, n, part) => { const M = part.mason || {}; return M.inside ? M.inside(p, n) : false; };
const lostMortar = p => sst(0.25, 0.55, noise3(p[0] * 0.6 + 2, p[1] * 0.9, p[2] * 0.6));
const jointW = p => 0.009 + 0.006 * (0.5 + 0.5 * noise3(p[0] * 2.1, p[1] * 2.1, p[2] * 2.1)) + 0.009 * lostMortar(p);
function ivyAt(p, n, cls, part) {
  const M = part.mason || {}; if (!M.ivy || (cls !== 'face' && cls !== 'end')) return 0; if (insideOf(p, n, part)) return 0;
  const side = M.ivySide ? M.ivySide(p, n) : 1; if (side <= 0) return 0;
  const reach = M.ivy * (0.6 + 0.6 * (0.5 + 0.5 * noise3(p[0] * 0.12, 7, p[2] * 0.12))), rag = 0.4 * fbm3(p[0] * 1.5, p[1] * 1.5, p[2] * 1.5, 3), y = p[1] - (M.ground ?? 0);
  return side * clamp(sst(0.2, 0.5, noise3(p[0] * 0.28 + 3, p[1] * 0.12, p[2] * 0.28) + rag * 0.5) * sst(reach + 0.2, reach - 1.2, y + rag) * sst(-0.6, -0.1, y));
}
function ivyLeaves(p, out) { worley3(p[0] / 0.055, p[1] / 0.055, p[2] / 0.055, out, 401); return Math.sqrt(clamp(1 - out.f1 / 0.6)); }

// ------------------------------------------------------------------ the carving
export function displace(p, n, level, part, u, v) {
  part._uv = [u, v]; const cls = where(p, n, part), M = part.mason || {}; let d = 0;
  if (cls === 'heap') {
    worley3(p[0] / 0.34, p[1] / 0.28, p[2] / 0.34, W1, 55); d = 0.16 * (W1.id - 0.5) * sst(-0.2, 0.3, p[1] - (M.ground ?? 0)) + 0.12 * fbm3(p[0] * 0.6, p[1] * 0.6, p[2] * 0.6, 2);
    if (level === 'mid') return d;
    const gap = W1.f2 - W1.f1; d += 0.06 * sst(0.02, 0.25, gap) - 0.07 * (1 - sst(0, 0.08, gap));
    worley3(p[0] / 0.08, p[1] / 0.08, p[2] / 0.08, W2, 66); d += 0.016 * (W2.id - 0.5) + 0.005 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3);
    return d;
  }
  if (cls !== 'block' && cls !== 'arch') d += 0.025 * fbm3(p[0] * 0.25, p[1] * 0.22, p[2] * 0.25 + part.index, 2);
  if (cls === 'face' || cls === 'end' || cls === 'arch' || cls === 'inner') {
    if (level === 'mid') return d;
    const B = blockAt(p, cls === 'inner' ? 'face' : cls, part), id2 = hashi(B.i, B.k, 78), hiUp = sst(2, 12, p[1] - (M.ground ?? 0)), jw = jointW(p), miss = cls !== 'arch' && missing(B, part, p);
    let bd = (B.id - 0.5) * 0.026 + (id2 > 0.88 ? 0.02 : 0);
    if (miss) { bd -= 0.19 * sst(jw, jw + 0.08, B.e); worley3(p[0] / 0.13, p[1] / 0.13, p[2] / 0.13, W2, 91); bd += (0.05 * (W2.id - 0.5) + 0.03 * W2.f1) * sst(jw, jw + 0.08, B.e); }
    const wear = (0.35 + 0.65 * hashi(B.i, B.k, 13) + 0.5 * hiUp) * (0.7 + 0.6 * (0.5 + 0.5 * noise3(p[0] * 3.3, p[1] * 3.3, p[2] * 3.3)));
    const ew = 0.03 + 0.06 * wear, r = clamp((B.e - jw) / ew); bd -= 0.034 * wear * (1 - r) * (1 - r);
    if (!miss) {
      const px = 2 * B.fx - 1, py = 2 * B.fy - 1; bd += 0.012 * hashi(B.i, B.k, 5) * (1 - px ** 6) * (1 - py ** 6);
      worley3(p[0] / 0.12, p[1] / 0.1, p[2] / 0.12, W2, 77);
      const gx = hashi(W2.id * 1e6, 1) - 0.5, gy = hashi(W2.id * 1e6, 2) - 0.5, gz = hashi(W2.id * 1e6, 3) - 0.5;
      bd += 0.032 * (1 - sst(0.02, 0.14, B.e - jw)) * clamp((p[0] / 0.12 - W2.cx) * gx + (p[1] / 0.1 - W2.cy) * gy + (p[2] / 0.12 - W2.cz) * gz - 0.15, -0.8, 0.2);
      if (hashi(B.i, B.k, 31) < 0.14) bd -= 0.012 * (1 - sst(0, 0.006, Math.abs(noise3(p[0] * 3, p[1] * 3, p[2] * 3 + B.id * 9))));
      if (M.dressed && hashi(B.i, B.k, 7) < 0.6) { const tl = Math.sin((p[0] + p[2]) * 140 + p[1] * 40 + B.id * 30); bd -= 0.0012 * tl * tl; }   // tool marks on the dressed faces
    }
    bd += 0.004 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3) + 0.002 * noise3(p[0] * 40, p[1] * 40, p[2] * 40);
    worley3(p[0] / 0.035, p[1] / 0.035, p[2] / 0.035, W3, 31); bd -= 0.005 * (1 - sst(0, 0.25, W3.f1)) * hashi(W3.id * 1e6, 9) * (0.5 + hiUp);
    const md = -0.03 - 0.035 * sst(-0.2, 0.6, noise3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8 + 5)) * (0.6 + 0.6 * hiUp) - 0.04 * lostMortar(p) + 0.005 * noise3(p[0] * 30, p[1] * 30, p[2] * 30);
    const inJoint = 1 - sst(jw - 0.003, jw + 0.006, B.e);
    d += bd > md ? bd + (md - bd) * inJoint : bd;
    if (M.sea !== undefined && p[1] < M.sea + 0.6) { worley3(p[0] / 0.025, p[1] / 0.025, p[2] / 0.025, W3, 141); d += 0.008 * sst(0.55, 0.2, W3.f1) * sst(M.sea + 0.6, M.sea - 0.2, p[1]) * sst(0.4, 0.7, noise3(p[0] * 2, p[1] * 2, p[2] * 2) + 0.5); }   // barnacles
  } else if (cls === 'top' || cls === 'broken' || cls === 'paving') {
    if (cls === 'paving') {
      const B = blockAt(p, cls, part), jw = jointW(p) * 1.4; d += (B.id - 0.5) * 0.02 - 0.03 * (1 - sst(jw, jw + 0.04, B.e)) - 0.02 * (1 - clamp((B.e - jw) / 0.06)) ** 2;
      if (level === 'mid') return d;
      worley3(p[0] / 0.09, p[1] / 0.09, p[2] / 0.09, W2, 66); d += 0.008 * (W2.id - 0.5) + 0.004 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3) - 0.01 * sst(0.55, 0.8, noise3(p[0] * 0.7, 3, p[2] * 0.7));
      return d;
    }
    const k = CO.courseAt(p[1]), y0 = CO.ys[k], h = CO.ys[k + 1] - y0, fy = (p[1] - y0) / h;
    if (cls === 'broken') d += 0.15 * (0.5 - (fy < 0.75 ? fy / 0.75 : 1 - (fy - 0.75) / 0.25)) - 0.03 * (1 - sst(0, 0.05, Math.min(p[1] - y0, y0 + h - p[1])));
    if (level === 'mid') return d;
    worley3(p[0] / 0.22, p[1] / 0.18, p[2] / 0.22, W1, 55);
    const gap = W1.f2 - W1.f1; d += 0.045 * (W1.id - 0.5) + 0.03 * sst(0.02, 0.25, gap) - 0.045 * (1 - sst(0.0, 0.08, gap));
    worley3(p[0] / 0.06, p[1] / 0.06, p[2] / 0.06, W2, 66); d += 0.012 * (W2.id - 0.5) + 0.005 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3);
  } else {
    if (level === 'mid') return d;
    worley3(p[0] / 0.14, p[1] / 0.12, p[2] / 0.14, W2, 81 + part.index);
    const gx = hashi(W2.id * 1e6, 1) - 0.5, gy = hashi(W2.id * 1e6, 2) - 0.5, gz = hashi(W2.id * 1e6, 3) - 0.5;
    d += 0.03 * clamp((p[0] / 0.14 - W2.cx) * gx + (p[1] / 0.12 - W2.cy) * gy + (p[2] / 0.14 - W2.cz) * gz - 0.15, -0.8, 0.2) * 0.6;
    d -= 0.016 * (1 - sst(0, 0.008, Math.abs(noise3(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3 + part.index))));
    d += 0.005 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3);
  }
  const iv = ivyAt(p, n, cls, part);
  if (iv > 0.02) { const lf = ivyLeaves(p, IV), lift = (0.02 + 0.035 * iv) * sst(0.1, 0.5, iv) + 0.03 * lf * sst(0.2, 0.5, iv); d = Math.max(d, d * (1 - sst(0.25, 0.6, iv)) + lift); }
  return d;
}

// ------------------------------------------------------------------ the painting
// the keep's stone: pale, cool grey (the map's castle stone, the greatest altar's Heartisle stone '#d8d2dc'), from
// Chris's photos of ruin stone, ashlar and rough wall, their colour pulled toward that grey
const MOSS = hex('#3d5f3a'), IVY = hex('#3b6a40'), MORTAR = [0.78, 0.76, 0.72], SOOT = [0.03, 0.03, 0.035], LICHEN = [0.26, 0.27, 0.2], ALGAE = [0.62, 0.8, 0.58];
const PALE = hex('#b9b6b0'), WEED = hex('#2c3a1e'), SALT = [1.18, 1.17, 1.15], RUST = hex('#8a5a3a');
let BL = null, GR = null, GB = null;
const _c = [0, 0, 0], _m = [0, 0, 0], _i = [0, 0, 0], _q = {};
const lumOf = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function stoneOf(idA, idB, warm) {
  const P = BL[idA < 0.5 ? 'ashlar' : idA < 0.85 ? 'ruin' : 'rough'];
  for (let k = 0; k < 4; k++) { texAt(P, hashi(idB * 1e6, k, 1), hashi(idB * 1e6, k, 2), _c); if (lumOf(_c) > 0.7 * P.ml) break; }
  const l = lumOf(_c) / P.ml, k = (0.55 + 0.45 * l) / (l || 1);
  const c = [_c[0] / P.ml * k, _c[1] / P.ml * k, _c[2] / P.ml * k], pl = lumOf(PALE), g = 0.55 + 0.2 * warm;   // toward the pale grey, keeping a little of the photo's own colour
  return mix3(c, [PALE[0] / pl * l, PALE[1] / pl * l, PALE[2] / pl * l], g);
}
export function paint(s, T) {
  if (!BL) { BL = {}; for (const k of ['ruin', 'ashlar', 'rough']) { BL[k] = blurTex(T[k], 7); BL[k].ml = lumOf(T[k].mean); } GR = grainOf(T.cliff, 10); GB = grainOf(T.boulder, 8); }
  const { p, n, part } = s, M = part.mason || {}; part._uv = [s.u, s.v]; const cls = where(p, n, part), gy = p[1] - (M.ground ?? 0);
  let c, mossM = 0;
  const g = grainAt(GR, p, n, 1.7) * (0.55 + 0.45 * grainAt(GB, p, n, 1.3)), gk = 0.5 + 0.5 * Math.min(1.8, g);
  if (cls === 'face' || cls === 'end' || cls === 'arch' || cls === 'inner') {
    const B = blockAt(p, cls === 'inner' ? 'face' : cls, part, _q), miss = cls !== 'arch' && missing(B, part, p), jw = jointW(p);
    let st = stoneOf(B.id, hashi(B.i, B.k, cls === 'face' ? 3 : 4, (M.face ?? part.index)), hashi(B.i, B.k, 44));
    const tone = 0.74 + 0.4 * hashi(B.i, B.k, 41) - (hashi(B.i, B.k, 42) < 0.08 ? 0.24 : 0);
    st = [st[0] * tone * gk, st[1] * tone * gk, st[2] * tone * gk];
    const edge = 1 - sst(jw, jw + 0.07, B.e); st = mix3(st, [st[0] * 1.2, st[1] * 1.19, st[2] * 1.15], 0.6 * edge * (1 - s.cav));
    if (miss) st = mix3(st, [st[0] * 0.55, st[1] * 0.55, st[2] * 0.58], sst(jw, jw + 0.09, B.e));
    const lm = 1 - 0.45 * lostMortar(p), mort = [st[0] * MORTAR[0] * lm, st[1] * MORTAR[1] * lm, st[2] * MORTAR[2] * lm];
    c = mix3(st, mort, 1 - sst(jw - 0.002, jw + 0.006, B.e));
    const mn = 0.5 + 0.5 * fbm3(p[0] * 0.7, p[1] * 0.7, p[2] * 0.7, 3);
    mossM = Math.max(mossM, (1 - sst(jw, jw + 0.03, B.ey)) * (1 - sst(0.6, 3.5, gy)) * sst(0.3, 0.6, mn) * 0.9);
    mossM = Math.max(mossM, (1 - sst(jw, jw + 0.025, B.e)) * sst(0.5, 0.72, mn) * 0.7);
    if (cls === 'inner') c = mix3(c, [c[0] * 0.55, c[1] * 0.55, c[2] * 0.6], 0.6);
  } else if (cls === 'top' || cls === 'broken' || cls === 'heap' || cls === 'paving') {
    if (cls === 'paving') { const B = blockAt(p, cls, part, _q), st = stoneOf(B.id, hashi(B.i, B.k, 9), 0.3), jw = jointW(p) * 1.4, tone = 0.8 + 0.3 * hashi(B.i, B.k, 41);
      c = mix3([st[0] * tone * gk, st[1] * tone * gk, st[2] * tone * gk], [0.05, 0.05, 0.045], 1 - sst(jw - 0.003, jw + 0.01, B.e)); }
    else { worley3(p[0] / 0.22, p[1] / 0.18, p[2] / 0.22, W1, 55);
      const st = stoneOf(W1.id, W1.id * 3.7 + 0.1, 0.5), gap = 1 - sst(0.0, 0.07, W1.f2 - W1.f1), tone = 0.76 + 0.3 * hashi(W1.id * 1e6, 3);
      c = mix3([st[0] * tone * gk, st[1] * tone * gk, st[2] * tone * gk], [MORTAR[0] * 0.65 * gk, MORTAR[1] * 0.65 * gk, MORTAR[2] * 0.65 * gk], gap * (cls === 'heap' ? 0.4 : 1));
      if (cls === 'heap') c = mix3(c, [0.05, 0.045, 0.035], gap * 0.7); }
  } else { const st = stoneOf(hashi(part.index, 3), hashi(part.index, 4), 0.5); c = [st[0] * gk, st[1] * gk, st[2] * gk]; }
  const dk = (1 - 0.55 * s.cav) * (1 - 0.4 * s.crev) * (1 + 0.45 * s.conv); c = [c[0] * dk, c[1] * dk, c[2] * dk];
  const side = 1 - sst(0.5, 0.85, Math.abs(n[1]));
  const stain = (0.74 + 0.42 * fbm3(p[0] * 0.3 + 3, p[1] * 0.25, p[2] * 0.3, 3)) * (0.7 + 0.42 * sst(-0.3, 0.5, fbm3(p[0] * 0.07 - 5, p[1] * 0.1, p[2] * 0.07, 3))); c = [c[0] * stain, c[1] * stain, c[2] * stain];
  // rain streaks down from every ledge, longer and darker high up
  const streak = side * sst(0.0, 0.45, noise3(p[0] * 2.0 + p[2] * 0.5, p[1] * 0.06, p[2] * 2.0)) * (0.35 + 0.65 * sst(2, 10, gy));
  c = mix3(c, [c[0] * 0.42, c[1] * 0.43, c[2] * 0.46], streak * 0.75);
  // grime under every top: the wash off the ledges darkens the first metre or two below them
  if (M.topAt && (cls === 'face' || cls === 'end')) { const below = topOf(part, p) - p[1]; c = mix3(c, [c[0] * 0.55, c[1] * 0.56, c[2] * 0.58], 0.55 * sst(2.2, 0.2, below) * (0.6 + 0.4 * noise3(p[0] * 1.7, 0, p[2] * 1.7))); }
  if (insideOf(p, n, part)) c = mix3(c, SOOT, 0.35 * sst(0.0, 0.6, fbm3(p[0] * 0.4, p[1] * 0.5, p[2] * 0.4, 2) + 0.35));
  const algae = side * (1 - sst(0.3, 2.6, gy)) * sst(0.0, 0.4, fbm3(p[0] * 0.6, p[1] * 0.6, p[2] * 0.6 + 9, 2));
  c = mix3(c, [c[0] * ALGAE[0], c[1] * ALGAE[1], c[2] * ALGAE[2]], 0.5 * algae);
  // lichen: pale grey-green rosettes on the weather side (the west, off the open sea), yellow-orange crusts here and there
  const ws = M.weather ? M.weather(p, n) : 0.6;
  const lich = sst(0.42, 0.6, noise3(p[0] * 2.4 + 40, p[1] * 2.4, p[2] * 2.4)) * sst(0.0, 0.5, noise3(p[0] * 0.3, p[1] * 0.3, p[2] * 0.3 + 7)) * (1 - s.cav) * (0.4 + 0.8 * ws);
  c = mix3(c, [LICHEN[0] * 1.8, LICHEN[1] * 1.8, LICHEN[2] * 1.75], 0.42 * lich);
  const ora = sst(0.6, 0.72, noise3(p[0] * 3.1 - 9, p[1] * 3.1, p[2] * 3.1)) * sst(0.2, 0.6, noise3(p[0] * 0.5, p[1] * 0.5 + 3, p[2] * 0.5)) * (1 - s.cav) * side;
  c = mix3(c, [RUST[0] * 1.6, RUST[1] * 1.3, RUST[2] * 0.7], 0.3 * ora);
  // by the sea: salt above the water, dark weed and barnacles below it
  if (M.sea !== undefined) {
    const below = sst(M.sea + 0.5, M.sea - 0.3, p[1]), splash = sst(M.sea + 2.2, M.sea + 0.4, p[1]) * (1 - below);
    c = mix3(c, [c[0] * SALT[0], c[1] * SALT[1], c[2] * SALT[2]], 0.35 * splash);
    c = mix3(c, mix3(WEED, [0.2, 0.19, 0.17], sst(0.3, 0.7, noise3(p[0] * 6, p[1] * 6, p[2] * 6) + 0.2)), 0.85 * below);
  }
  c = mix3(c, SOOT, 0.5 * (1 - sst(-0.1, 1.0, gy)) * sst(-1.6, -0.6, gy));
  const mn = 0.5 + 0.5 * fbm3(p[0] * 0.5, p[1] * 0.5, p[2] * 0.5, 3);
  mossM = Math.max(mossM, sst(0.45, 0.8, n[1]) * sst(0.2, 0.55, s.ao) * sst(0.2, 0.5, mn));
  if (cls === 'top') mossM = Math.max(mossM, sst(0.25, 0.5, mn) * 0.95);
  if (cls === 'broken' || cls === 'heap') mossM = Math.max(mossM, sst(0.35, 0.6, mn) * 0.8 * sst(0.3, 0.7, s.ao));
  if (cls === 'paving') mossM = Math.max(mossM, (1 - sst(0.008, 0.03, blockAt(p, cls, part, _q).e)) * 0.85 * sst(0.3, 0.6, mn) + 0.4 * sst(0.55, 0.75, mn));
  mossM = Math.max(mossM, (1 - sst(0.0, 1.0, gy)) * sst(-1.4, -0.6, gy) * sst(0.3, 0.6, mn) * 0.85);
  if (M.sea !== undefined) mossM *= sst(M.sea - 0.2, M.sea + 0.8, p[1]);
  const iv = ivyAt(p, n, cls, part); let ivyM = 0, lf = 0;
  if (iv > 0.02) { lf = ivyLeaves(p, IV); ivyM = sst(0.1, 0.45, iv) * (0.6 + 0.4 * sst(0.05, 0.45, lf)); }
  triplanar(T.moss, p, [0, 1, 0], 2.2, 4, _m);
  const ml = lumOf(_m) / (lumOf(T.moss.mean) || 1), mo = [MOSS[0] * ml, MOSS[1] * ml, MOSS[2] * ml];
  let over = mo, m = clamp(mossM);
  if (ivyM > 0.01) {
    triplanar(T.ivy, p, n, 1.3, 4, _i); const il = lumOf(_i) / (lumOf(T.ivy.mean) || 1), h = hashi(IV.id * 1e6, 5), lt = (0.5 + 1.0 * h) * (0.25 + 0.75 * lf) * (0.7 + 0.3 * il);
    const iv3 = [IVY[0] * lt * (0.85 + 0.35 * hashi(IV.id * 1e6, 6)), IVY[1] * lt, IVY[2] * lt * (0.9 + 0.2 * h)];
    over = mix3(mo, iv3, ivyM / Math.max(m, ivyM)); m = Math.max(m, ivyM);
  }
  return { col: c, moss: m, over };
}
// a fallen block or a heap of rubble at the foot of a wall
export function fallen(sectionPart, name, at, len, h, t, lean, yaw, seed, extra = {}) {
  const part = sectionPart({ name, x0: -len / 2, x1: len / 2, yb: -0.25, yt: h - 0.25, t, rt: 0.06, rb: 0.06, batter: 0, warp: 0.02, seed, at, lean, yaw, tops: [[len * 0.25, h - 0.28, 0.5, 0.2]] });
  part.mason = { kind: 'block', ...extra }; return part;
}
export function heap(name, at, height, half, seed, yaw = 0, extra = {}) {
  const p = radialPart({ name, at, height, sink: Math.min(0.8, height * 0.5), half, round: 2.0, taper: [0.35, 0.35], warp: Math.min(half[0], half[1]) * 0.25, slant: 0.1, yaw, seed });
  p.mason = { kind: 'heap', ...extra }; return p;
}
export const PHOTOS = { boulder: 'wilds_boulder_stone', ruin: 'eldergrove_ruin_stone', ashlar: 'shared_stone_ashlar', rough: 'shared_stone_wall_rough', cliff: 'shared_rock_cliff', moss: 'thorn_moss_ground', ivy: 'wick_leaf_canopy' };
export const COMMON = { rockLuminance: 0.105, aoReach: 3.0, detail: { photo: 'shared_rock_cliff', tile: 1.1, size: 256 }, photos: PHOTOS, minTris: { near: 40, far: 16 } };
