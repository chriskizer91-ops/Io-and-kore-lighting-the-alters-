// Game-side blades: one shared atlas texture + baked normal map, one material, and cheap clones per witch.
//   bladeKit()        builds every blade once (light game models) and paints the atlas
//   makeBlade(name)   a new instance: { root, mark(name), name } sharing geometry and material
//   setBladeGlow(inst, colour, k)  the edge glow used by swings and the Witching Hour
import * as THREE from 'three';
import { U } from '../world.js';
import { LOD } from '../wkit.js';
import { buildBlades, SHEET } from './models.js';
import { BAKE } from './bladebake.js';
import { BAKE as BAKE_MID } from './bladebake-mid.js';
import { BAKE as BAKE_FAR } from './bladebake-far.js';

// Texture size for the shared sheet and normal map: 1024 in the game (about 11 MB of graphics memory with both maps);
// the close-up viewer sets 2048 before the first bladeKit() call.
export const BLADE_TEX = { size: 1024 };
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };

// The witches' shading (chars.js witchMat), plus: a painted night sky reflected in the metal (the valley has
// no environment map, so bare steel would read black), and an edge glow for swings and the trance.
export function bladeMat(o = {}, glowU = null) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o });
  const glow = m.userData.glow = glowU || { value: new THREE.Vector4(0, 0, 0, 0) };
  m.onBeforeCompile = s => {
    s.uniforms.uGlow = glow; s.uniforms.uMoonD = U.uMoonDir;
    s.vertexShader = 'attribute vec4 wa;\nattribute float ao;\nvarying vec4 vWa;\nvarying float vAo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWa = wa; vAo = ao;');
    s.fragmentShader = 'uniform vec4 uGlow;\nuniform vec3 uMoonD;\nvarying vec4 vWa;\nvarying float vAo;\n' + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vWa.z * mix(0.25, 1.0, vAo) * (gl_FrontFacing ? 1.0 : 0.62);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vWa.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vWa.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vWa.w;')
      .replace('#include <opaque_fragment>', `{
        vec3 nW = inverseTransformDirection(normal, viewMatrix), vW = inverseTransformDirection(normalize(vViewPosition), viewMatrix), r = reflect(-vW, nW);
        vec3 sky = mix(vec3(0.16, 0.12, 0.26), vec3(0.035, 0.03, 0.09), smoothstep(0.0, 0.75, r.y));
        sky = mix(vec3(0.05, 0.045, 0.06), sky, smoothstep(-0.3, 0.04, r.y));
        float g = max(dot(r, normalize(uMoonD)), 0.0);
        sky += vec3(0.86, 0.9, 1.0) * (pow(g, 280.0) * 7.0 + pow(g, 14.0) * 0.45);
        float fr = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 2.6);
        outgoingLight += sky * metalnessFactor * mix(1.0, 0.3, roughnessFactor) * mix(diffuseColor.rgb, vec3(1.0), 0.25) * 1.9 * mix(0.45, 1.0, vAo);
        outgoingLight += vec3(0.55, 0.58, 1.0) * fr * 0.3 * mix(0.3, 1.0, vAo) + diffuseColor.rgb * 0.16;
        float steel = smoothstep(0.8, 0.88, metalnessFactor);
        outgoingLight += uGlow.rgb * uGlow.w * steel * (0.35 + 1.6 * fr);
      }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'blade1';
  return m;
}

// One kit per atlas sheet ('home', 'mid', 'far': see models.js), built, painted and loaded the first time a blade on it
// is made, so the game only holds the sheets of the blades the witches actually carry.
const KITS = {}, BAKES = { home: BAKE, mid: BAKE_MID, far: BAKE_FAR };
const GLOW = { io: { value: new THREE.Vector4(0, 0, 0, 0) }, kore: { value: new THREE.Vector4(0, 0, 0, 0) } }; // shared by every sheet
const waits = [];
export let bladesReady = Promise.resolve();
const refreshReady = () => { bladesReady = Promise.all(waits); };
export function bladeKit(sheet = 'home') {
  if (KITS[sheet]) return KITS[sheet];
  LOD.k = 1; LOD.hi = false;
  const BK = BAKES[sheet] || {};
  const B = buildBlades(null, sheet), A = B.atlas, S = A.S, TS = BLADE_TEX.size;
  const cv = document.createElement('canvas'); cv.width = cv.height = S; A.paint(cv.getContext('2d'), null);
  let src = cv; if (TS !== S) { src = document.createElement('canvas'); src.width = src.height = TS; src.getContext('2d').drawImage(cv, 0, 0, TS, TS); }
  const map = new THREE.CanvasTexture(src); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter;
  // one material per witch, so each one's steel can glow in her own colour
  const mats = { io: bladeMat({ map }, GLOW.io), kore: bladeMat({ map }, GLOW.kore) }, mat = mats.io;
  for (const m of Object.values(B.models)) for (const mesh of m.meshes) mesh.material = mat;
  // baked ambient occlusion, per model, one byte per vertex
  let aoOK = 0;
  if (BK.ao) for (const [name, m] of Object.entries(B.models)) {
    const s = BK.ao[name]; if (!s) continue; const ao = b64(s); let n = 0; for (const mesh of m.meshes) n += mesh.geometry.attributes.ao.count;
    if (n !== ao.length) { console.warn('blade AO bake is out of date for', name, n, ao.length); continue; }
    let o = 0; for (const mesh of m.meshes) { const at = mesh.geometry.attributes.ao; at.array.set(ao.subarray(o, o + at.count)); o += at.count; at.needsUpdate = true; } aoOK++;
  }
  // baked normal map (two greyscale planes)
  if (BK.nx) {
    const load = u => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });
    waits.push(Promise.all([load(BK.nx), load(BK.ny)]).then(([ix, iy]) => {
      const c = document.createElement('canvas'); c.width = c.height = TS; const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(ix, 0, 0, TS, TS); const X = g.getImageData(0, 0, TS, TS).data; g.drawImage(iy, 0, 0, TS, TS); const im = g.getImageData(0, 0, TS, TS), D = im.data;
      for (let i = 0; i < D.length; i += 4) { const x = X[i] / 127.5 - 1, y = D[i + 1] / 127.5 - 1; D[i] = X[i]; D[i + 2] = 127.5 + 127.5 * Math.sqrt(Math.max(0, 1 - x * x - y * y)); D[i + 3] = 255; }
      g.putImageData(im, 0, 0);
      const nm = new THREE.CanvasTexture(c); nm.anisotropy = 4; for (const q of Object.values(mats)) { q.normalMap = nm; q.normalScale.set(1, 1); q.needsUpdate = true; }
    }).catch(e => console.warn('blade normal map failed', e))); refreshReady();
  }
  return (KITS[sheet] = { B, mats, map, canvas: cv, aoOK, baked: !!BK.nx, sheet, tris: Object.fromEntries(Object.entries(B.models).map(([k, m]) => [k, m.tris])) });
}
// A model instance for one witch ('io' or 'kore'). The model's marker points (grip, tip, base, mid, hang...) are found by name.
export function makeBlade(name, owner = 'io') {
  const K = bladeKit(SHEET[name] || 'home'), src = K.B.models[name];
  const root = src.root.clone(true), mat = K.mats[owner] || K.mats.io;
  root.traverse(o => { if (o.isMesh) o.material = mat; });
  const mark = k => root.getObjectByName('mk_' + k);
  return { root, mark, name, owner, tris: src.tris };
}
// the glow on a witch's steel, on every sheet: colour (css or THREE.Color) and strength k (0 = off)
const _c = new THREE.Color();
export function setBladeGlow(owner, col, k) { const g = GLOW[owner].value; _c.set(col); g.set(_c.r, _c.g, _c.b, k); }
