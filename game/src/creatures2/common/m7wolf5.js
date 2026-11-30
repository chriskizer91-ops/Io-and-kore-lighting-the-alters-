// The pine wolf of Northwood (slip creatures5): Chris's Aethermoor M7 Thornhound (game/src/m7data.js, unchanged),
// recoloured grey by common/m7re.js and with its thorns, leaves and vines cut away, so only the hound itself is left.
// The cut works on a copy of the geometry: the home valley's own Thornhound keeps every thorn.
// Its catalog row is { kind: 'm7cut', build: makePineWolf }; index.js's build() calls it (the game: await make('pinewolf')).
import { makeM7Beast } from './m7re.js';

const CUT = new Map();
// the Thornhound's mesh is many separate pieces: the body and four legs (over a thousand triangles each), two eyes, and
// some twelve hundred small ones (thorns, leaf tips, vine strips). Keep the five big ones and the eyes.
export function thornless(geo, minTris = 900) {
  if (CUT.has(geo)) return CUT.get(geo);
  const P = geo.attributes.position, I = geo.index, n = P.count, id = new Int32Array(n), weld = new Map();
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 20000) + ',' + Math.round(P.getY(i) * 20000) + ',' + Math.round(P.getZ(i) * 20000); if (!weld.has(k)) weld.set(k, weld.size); id[i] = weld.get(k); }
  const par = new Int32Array(weld.size).map((_, i) => i), find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let t = 0; t < I.count; t += 3) { const a = find(id[I.getX(t)]), b = find(id[I.getX(t + 1)]), c = find(id[I.getX(t + 2)]); par[b] = a; par[find(c)] = a; }
  const pieces = new Map();
  for (let t = 0; t < I.count; t += 3) { const r = find(id[I.getX(t)]); let p = pieces.get(r); if (!p) pieces.set(r, p = { tris: [], zMax: -9, yMin: 9 }); p.tris.push(t); for (let j = 0; j < 3; j++) { p.zMax = Math.max(p.zMax, P.getZ(I.getX(t + j))); p.yMin = Math.min(p.yMin, P.getY(I.getX(t + j))); } }
  const keep = [];
  for (const p of pieces.values()) {
    const eye = p.tris.length === 100 && p.zMax > 0.4 && p.yMin > 0.65; // the two eyes, in the head
    if (p.tris.length >= minTris || eye) for (const t of p.tris) keep.push(I.getX(t), I.getX(t + 1), I.getX(t + 2));
  }
  const g = geo.clone(); g.setIndex(keep); CUT.set(geo, g); return g;
}
export async function makePineWolf(e, o = {}) {
  const me = await makeM7Beast({ ...e, kind: 'beast' }, o);
  const g = thornless(me.inst.mesh.geometry);
  me.inst.mesh.geometry = g; me.info.tris = g.index.count / 3; me.info.kb = 0;
  return me;
}
