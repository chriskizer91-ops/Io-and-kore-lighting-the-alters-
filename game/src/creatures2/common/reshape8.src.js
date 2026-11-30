// Bake-time helpers for the creatures8 sources (new file; the kit in model.js and the sources it builds are unchanged):
// take a body another source builds (the deer body, the four-legged kit) and make a new animal of it without editing that
// source: warp its shape, thicken or thin its parts, paint a new coat, give it new hair, drop parts, add parts.
//   reshape(def, { warp(P) -> P, rad: { partPrefix: k | (v, th) -> k }, paint: (c, name, old) -> rgb | null,
//                  detail: (c, name, old) -> h | undefined, drop: [names], glowOff: true, add: [parts] })
// warp moves the bones with the surfaces, so the skinning stays true. rad scales a part round its own centre line.
import { sst } from './noise.js';
export function reshape(def, o = {}) {
  const W = o.warp || (P => P);
  def.bones = def.bones.map(b => ({ ...b, head: W(b.head) }));
  if (o.drop) def.parts = def.parts.filter(p => !o.drop.some(d => p.name === d || (d.endsWith('*') && p.name.startsWith(d.slice(0, -1)))));
  for (const p of def.parts) {
    const kname = Object.keys(o.rad || {}).find(k => p.name.startsWith(k)), kf = kname == null ? null : typeof o.rad[kname] === 'number' ? () => o.rad[kname] : o.rad[kname];
    const e0 = p.eval; // the part's own surface (it reads p.frame, which stays unwarped)
    p.eval = (u, v) => { const r = e0(u, v); let P = r.P; if (kf) { const c = p.frame(v).p, k = kf(v, r.th); P = [c[0] + (P[0] - c[0]) * k, c[1] + (P[1] - c[1]) * k, c[2] + (P[2] - c[2]) * k]; } return { ...r, P: W(P) }; };
    if (o.paint) { const p0 = p.paint; p.paint = c => o.paint(c, p.name, p0) || (p0 ? p0(c) : [0.6, 0.6, 0.6]); }
    if (o.detail) { const d0 = p.detail; p.detail = c => { const h = o.detail(c, p.name, d0); return h === undefined ? (d0 ? d0(c) : 0) : h; }; }
    if (o.glowOff) p.glow = undefined;
  }
  if (o.add) def.parts.push(...o.add);
  return def;
}
// the kit's neck starts inside the chest, and its hair strokes meet there in a fan: fade the hair out over its first part
export function quietNeck(def, upTo = 0.22) {
  for (const p of def.parts) if (p.name === 'neck' && p.detail) { const d0 = p.detail; p.detail = c => d0(c) * sst(0.02, upTo, c.v); }
  return def;
}
// a smooth bump: 1 at x = m, falling off over w
export const bump = (x, m, w) => Math.exp(-(((x - m) / w) ** 2));
