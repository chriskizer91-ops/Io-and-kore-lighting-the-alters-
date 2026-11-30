// The deer body at run time (slip deer): one model (common/deer.data.js) under five animals, the red deer hind and
// stag, the lake elk cow and bull, and the Elder Hart. A catalog row says which coat it wears, how much mane it has
// (a morph that thickens the neck and hangs a fringe from the throat), how dark its neck is, and which antlers it carries.
//   row.deer = { coat: 'red' | 'elk' | 'hart', mane: 0..1, maneCol: '#hex' (multiplied into the neck), maneK: 0..1 }
//   row.antlers = () => import(...)   (the creatures session's antlers, as they are)
import * as THREE from 'three';
import { loadBaked, makeBaked } from './runtime.js';
import { wrapBeast } from './beast.js';

export const HEAD = [0, 1.37, 0.875];   // the head bone (common/deer.src.js)
export const SEAT = [0, 1.418, 0.915];  // where the antlers sit on the skull: between the pedicles
const OLD_BASE = [0, 1.5, 0.43];        // where they were built to sit, on Chris's Rot-Stag skull (heartwood/antlers.src.js)

let DATA = null, KB = 0, MANE = null;
const COATS = new Map(), ANTLERS = new Map();
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const img = u => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });

// load the body in one coat (cached; the game model, normal map and shadowing are the same for every coat)
export async function loadDeer(coat, small = false) {
  if (!DATA) { DATA = (await import('./deer.data.js')).default; KB = Math.round(JSON.stringify(DATA).length / 1024); }
  const key = coat + (small ? ':s' : '');
  if (COATS.has(key)) return COATS.get(key);
  const p = (async () => {
    const { coats, mane, morph, ...rest } = DATA;
    const B = await loadBaked({ ...rest, alb: coats[coat], meta: { ...DATA.meta, glow: false } }, small);
    // the maned neck: a morph over the run of neck vertices
    const n = B.meta.verts, d = new Float32Array(n * 3), m = new Int8Array(b64(morph.d).buffer);
    for (let i = 0; i < m.length; i++) d[morph.off * 3 + i] = m[i] * morph.scale;
    B.geo.morphAttributes.position = [new THREE.BufferAttribute(d, 3)]; B.geo.morphTargetsRelative = true;
    if (!MANE) MANE = img(mane).then(im => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; });
    B.maneTex = await MANE;
    return B;
  })();
  COATS.set(key, p); return p;
}
export async function loadAntlers(e, small = false) {
  if (!e.antlers) return null;
  if (!ANTLERS.has(e.key)) ANTLERS.set(e.key, (async () => { const d = (await e.antlers()).default; return { A: await loadBaked(d, small), kb: Math.round(JSON.stringify(d).length / 1024) }; })());
  return ANTLERS.get(e.key);
}
export async function makeDeer(e, o = {}) {
  const [B, A] = await Promise.all([loadDeer(e.deer.coat, o.small), loadAntlers(e, o.small)]);
  return makeDeerNow(e, B, A, o);
}
// once loaded, as many as wanted, at once
export function makeDeerNow(e, B, A, o = {}) {
  const D = e.deer, inst = makeBaked(B, { glow: e.glowCol, bright: o.bright });
  inst.mesh.morphTargetInfluences[0] = D.mane || 0;
  // the neck darkens where the mane grows (the stag's dark neck): a colour multiplied in by the mane mask
  const UM = { uManeMask: { value: B.maneTex }, uManeCol: { value: new THREE.Color(D.maneCol || '#ffffff') }, uManeK: { value: D.maneK ?? 0 } };
  for (const m of Object.values(inst.mats)) {
    const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => {
      prev(s, r); Object.assign(s.uniforms, UM);
      s.fragmentShader = 'uniform sampler2D uManeMask; uniform vec3 uManeCol; uniform float uManeK;\n' + s.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n  diffuseColor.rgb *= mix(vec3(1.0), uManeCol, texture2D(uManeMask, vNormalMapUv).r * uManeK);');
    };
    m.customProgramCacheKey = () => key + 'deer';
  }
  const subs = []; let top = B.meta.height, tris = B.meta.tris, hiTris = B.meta.hiTris, kb = KB;
  if (A) { // the antlers on the new skull: moved from where they sat on the Rot-Stag's, same size, same angle
    const a = makeBaked(A.A, { bright: o.bright }), k = D.antlerK ?? 1, seat = new THREE.Group();
    seat.position.set(SEAT[0] - HEAD[0], SEAT[1] - HEAD[1], SEAT[2] - HEAD[2]);
    a.root.position.set(-OLD_BASE[0] * k, -OLD_BASE[1] * k, -OLD_BASE[2] * k); a.root.scale.setScalar(k);
    seat.add(a.root); inst.bones.head.add(seat); subs.push(a);
    top = Math.max(top, SEAT[1] + (A.A.meta.box[4] - OLD_BASE[1]) * k); tris += A.A.meta.tris; hiTris += A.A.meta.hiTris; kb += A.kb;
  }
  return wrapBeast(inst, e, { height: top * (e.scale || 1), tris, hiTris, kb, bodyTris: B.meta.tris, bodyHiTris: B.meta.hiTris, sharedKb: KB }, subs);
}
