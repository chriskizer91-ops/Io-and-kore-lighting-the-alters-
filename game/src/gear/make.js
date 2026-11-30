// Game-side bangles and charms: one shared atlas (painted once), its baked normal map and per-vertex ambient
// occlusion (trinketbake.js, made by bake.py), one material, and cheap clones per witch.
//   trinketKit()          builds every model once (light game models) and paints the atlas
//   makeTrinket(name)     a new instance { root, mark(name), name, tris } sharing geometry and material
// The material is the blades' (blades/make.js bladeMat): the witches' shading plus a painted night sky in the metal,
// so silver and brass read in the dark valley; emissive parts (embers, the lamp bead) glow by themselves.
import * as THREE from 'three';
import { U } from '../world.js';
import { LOD } from '../wkit.js';
import { buildTrinkets } from './trinkets.js';
import { BAKE } from './trinketbake.js';

// 1024 in the game; the close-up viewer sets 2048 before the first trinketKit() call.
export const TRINKET_TEX = { size: 1024 };
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };

export function trinketMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o });
  m.onBeforeCompile = s => {
    s.uniforms.uMoonD = U.uMoonDir;
    s.vertexShader = 'attribute vec4 wa;\nattribute float ao;\nvarying vec4 vWa;\nvarying float vAo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWa = wa; vAo = ao;');
    s.fragmentShader = 'uniform vec3 uMoonD;\nvarying vec4 vWa;\nvarying float vAo;\n' + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 baseCol = diffuseColor.rgb;\ndiffuseColor.rgb *= vWa.z * mix(0.25, 1.0, vAo) * (gl_FrontFacing ? 1.0 : 0.62);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vWa.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vWa.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += baseCol * vWa.w * 1.6;')
      .replace('#include <opaque_fragment>', `{
        vec3 nW = inverseTransformDirection(normal, viewMatrix), vW = inverseTransformDirection(normalize(vViewPosition), viewMatrix), r = reflect(-vW, nW);
        vec3 sky = mix(vec3(0.16, 0.12, 0.26), vec3(0.035, 0.03, 0.09), smoothstep(0.0, 0.75, r.y));
        sky = mix(vec3(0.05, 0.045, 0.06), sky, smoothstep(-0.3, 0.04, r.y));
        float g = max(dot(r, normalize(uMoonD)), 0.0);
        sky += vec3(0.86, 0.9, 1.0) * (pow(g, 280.0) * 7.0 + pow(g, 14.0) * 0.45);
        float fr = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 2.6);
        outgoingLight += sky * metalnessFactor * mix(1.0, 0.3, roughnessFactor) * mix(diffuseColor.rgb, vec3(1.0), 0.25) * 1.9 * mix(0.45, 1.0, vAo);
        outgoingLight += vec3(0.55, 0.58, 1.0) * fr * 0.3 * mix(0.3, 1.0, vAo) + diffuseColor.rgb * 0.16;
      }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'trinket1';
  return m;
}

let KIT = null, ready = Promise.resolve();
export const trinketsReady = () => ready;
export function trinketKit() {
  if (KIT) return KIT;
  const k0 = LOD.k, h0 = LOD.hi; LOD.k = 1; LOD.hi = false;
  const B = buildTrinkets(null), A = B.atlas, S = A.S, TS = TRINKET_TEX.size;
  LOD.k = k0; LOD.hi = h0;
  const cv = document.createElement('canvas'); cv.width = cv.height = S; A.paint(cv.getContext('2d'), null);
  let src = cv; if (TS !== S) { src = document.createElement('canvas'); src.width = src.height = TS; src.getContext('2d').drawImage(cv, 0, 0, TS, TS); }
  const map = new THREE.CanvasTexture(src); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const mat = trinketMat({ map });
  for (const m of Object.values(B.models)) for (const mesh of m.meshes) mesh.material = mat;
  let aoOK = 0;
  if (BAKE.ao) for (const [name, m] of Object.entries(B.models)) {
    const s = BAKE.ao[name]; if (!s) continue; const ao = b64(s); let n = 0; for (const mesh of m.meshes) n += mesh.geometry.attributes.ao.count;
    if (n !== ao.length) { console.warn('trinket AO bake is out of date for', name, n, ao.length); continue; }
    let o = 0; for (const mesh of m.meshes) { const at = mesh.geometry.attributes.ao; at.array.set(ao.subarray(o, o + at.count)); o += at.count; at.needsUpdate = true; } aoOK++;
  }
  if (BAKE.nx) {
    const load = u => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });
    ready = Promise.all([load(BAKE.nx), load(BAKE.ny)]).then(([ix, iy]) => {
      const c = document.createElement('canvas'); c.width = c.height = TS; const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(ix, 0, 0, TS, TS); const X = g.getImageData(0, 0, TS, TS).data; g.drawImage(iy, 0, 0, TS, TS); const im = g.getImageData(0, 0, TS, TS), D = im.data;
      for (let i = 0; i < D.length; i += 4) { const x = X[i] / 127.5 - 1, y = D[i + 1] / 127.5 - 1; D[i] = X[i]; D[i + 2] = 127.5 + 127.5 * Math.sqrt(Math.max(0, 1 - x * x - y * y)); D[i + 3] = 255; }
      g.putImageData(im, 0, 0);
      const nm = new THREE.CanvasTexture(c); nm.anisotropy = 4; mat.normalMap = nm; mat.normalScale.set(1, 1); mat.needsUpdate = true;
    }).catch(e => console.warn('trinket normal map failed', e));
  }
  return (KIT = { B, mat, map, canvas: cv, aoOK, baked: !!BAKE.nx, tris: Object.fromEntries(Object.entries(B.models).map(([k, m]) => [k, m.tris])) });
}
export function makeTrinket(name) {
  const K = trinketKit(), src = K.B.models[name]; if (!src) return null;
  const root = src.root.clone(true); root.traverse(o => { if (o.isMesh) { o.material = K.mat; o.frustumCulled = false; } });
  return { root, name, tris: src.tris, mark: k => root.getObjectByName('mk_' + k) };
}
