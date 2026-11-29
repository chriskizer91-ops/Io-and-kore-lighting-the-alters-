// The altars' baked stone, as the game draws it: the light game model (a few thousand triangles) wearing the planes
// baked from the very detailed model (bake/run.mjs + bake/pack.py -> baked/*.js). One set of textures per altar kind,
// shared by every altar of that kind; each altar gets its own material so its region's colours and its glow are its own.
import * as THREE from 'three';

const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const GEO = new WeakMap(), TEX = new WeakMap();
export const small = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

// the game model for one layout ('great', 'greatest', 'main')
export function stoneGeometry(B, layout) {
  let byL = GEO.get(B); if (!byL) GEO.set(B, byL = {});
  if (byL[layout]) return byL[layout];
  const M = B['mesh_' + layout], m = M.meta, n = m.verts, bb = m.bbox;
  const P = new Uint16Array(b64(M.pos).buffer), N = new Int8Array(b64(M.nrm).buffer), UV = new Uint16Array(b64(M.uv).buffer), X = b64(M.x), ib = b64(M.idx);
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = bb[k] + (bb[k + 3] - bb[k]) * P[i * 3 + k] / 65535;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(UV, 2, true));
  g.setAttribute('aox', new THREE.BufferAttribute(X, 4, false)); // big shadow, roughness, palette, spare
  g.setIndex(new THREE.BufferAttribute(m.index === 16 ? new Uint16Array(ib.buffer) : new Uint32Array(ib.buffer), 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  g.userData.tris = m.tris;
  return (byL[layout] = g);
}

// two textures: N = (normal x, y, z, glow) and M = (small shadows, tone, metal, moss). Built from the WebP planes as
// plain bytes (never through a transparent canvas, which would spoil the colour where alpha is low).
// They start flat and fill in a moment later, once the browser has decoded the pictures.
export function stoneTextures(B) {
  let T = TEX.get(B); if (T) return T;
  const [AW, AH] = B.meta.atlas, half = small(), w = half ? AW / 2 : AW, h = half ? AH / 2 : AH;
  const nd = new Uint8Array(w * h * 4), md = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { nd[i * 4] = 128; nd[i * 4 + 1] = 128; nd[i * 4 + 2] = 255; nd[i * 4 + 3] = 0; md[i * 4] = 255; md[i * 4 + 1] = 128; md[i * 4 + 2] = 0; md[i * 4 + 3] = 0; }
  const mk = d => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  T = { normal: mk(nd), mask: mk(md), w, h };
  const load = u => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true });
  const px = im => { g.clearRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
  T.ready = Promise.all(['nx', 'ny', 'glow', 'ao', 'tone', 'metal', 'moss'].map(k => load(B[k]))).then(([inx, iny, igl, iao, ito, ime, imo]) => {
    const X = px(inx).slice(), Y = px(iny).slice(), GL = px(igl).slice(), AO = px(iao).slice(), TO = px(ito).slice(), ME = px(ime).slice(), MO = px(imo);
    // picture rows run top down, texture rows bottom up
    for (let q = 0; q < w * h; q++) {
      const i = q * 4, row = Math.floor(q / w), o = ((h - 1 - row) * w + (q % w)) * 4;
      const x = X[i] / 127.5 - 1, y = Y[i] / 127.5 - 1;
      nd[o] = X[i]; nd[o + 1] = Y[i]; nd[o + 2] = 127.5 + 127.5 * Math.sqrt(Math.max(0, 1 - x * x - y * y)); nd[o + 3] = GL[i];
      md[o] = AO[i]; md[o + 1] = TO[i]; md[o + 2] = ME[i]; md[o + 3] = MO[i];
    }
    T.normal.needsUpdate = true; T.mask.needsUpdate = true;
  }).catch(e => console.warn('altar stone planes failed to load', e));
  TEX.set(B, T); return T;
}

// A palette: [dark stone, light stone, metal, moss, glow] as colours. pal: one palette, or a list (index = the model's
// palette number; the greatest altar paints each rib with its own region's stone).
const col = c => (c && c.isColor ? c : new THREE.Color(c));
export function stoneMaterial(B, pal, o = {}) {
  const T = stoneTextures(B), list = Array.isArray(pal) ? pal : [pal], n = 12;
  const U = {
    uMask: { value: T.mask }, uLit: o.lit || { value: 0 }, uGlowGain: { value: o.glowGain ?? 1.6 }, uSelf: { value: o.self ?? 0.2 }, uWet: { value: o.wet ?? 0.0 },
    uDark: { value: Array.from({ length: n }, (_, i) => col((list[i] || list[0]).dark)) }, uLight: { value: Array.from({ length: n }, (_, i) => col((list[i] || list[0]).light)) },
    uMetal: { value: Array.from({ length: n }, (_, i) => col((list[i] || list[0]).metal)) }, uMoss: { value: Array.from({ length: n }, (_, i) => col((list[i] || list[0]).moss)) },
    uGlowC: { value: Array.from({ length: n }, (_, i) => col((list[i] || list[0]).glow || '#9fd8ff')) },
  };
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, metalness: 0, normalMap: T.normal });
  m.userData.U = U; m.userData.tex = T;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec4 aox;\nvarying vec4 vAox;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAox = aox;');
    sh.fragmentShader = `uniform sampler2D uMask; uniform float uLit, uGlowGain, uSelf, uWet;
      uniform vec3 uDark[${n}]; uniform vec3 uLight[${n}]; uniform vec3 uMetal[${n}]; uniform vec3 uMoss[${n}]; uniform vec3 uGlowC[${n}];
      varying vec4 vAox;
      vec3 palPick(vec3 a[${n}], int i) { vec3 r = a[0]; for (int k = 0; k < ${n}; k++) if (k == i) r = a[k]; return r; }
      ` + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        int pi = int(vAox.z + 0.5);
        vec4 stM = texture2D(uMask, vNormalMapUv);
        float stAo = stM.r * mix(1.0, vAox.x / 255.0, 0.85), stTone = stM.g, stMetal = stM.b, stMoss = stM.a;
        vec3 stC = mix(palPick(uDark, pi), palPick(uLight, pi), stTone);
        stC = mix(stC, palPick(uMoss, pi) * (0.75 + 0.5 * stTone), stMoss * 0.9);
        stC = mix(stC, palPick(uMetal, pi) * (0.8 + 0.4 * stTone), stMetal);
        diffuseColor.rgb = stC * mix(0.35, 1.0, stAo);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(mix(vAox.y / 255.0, 0.3, uWet), 0.34, stMetal) + 0.25 * stMoss;`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = 0.45 * stMetal;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float stGlow = texture2D(normalMap, vNormalMapUv).a;
        totalEmissiveRadiance += mix(palPick(uGlowC, pi), palPick(uMetal, pi) * 1.25, stMetal) * stGlow * (0.06 + uLit) * uGlowGain;`)
      // a cool rim and a little self-light, like the other altars, so stone reads at night
      .replace('#include <opaque_fragment>', `outgoingLight += (vec3(0.5, 0.55, 1.0) * pow(1.0 - saturate(abs(dot(normalize(normal), normalize(vViewPosition)))), 2.6) * 0.18 + diffuseColor.rgb * uSelf) * mix(0.4, 1.0, stAo);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'altarStone2';
  return m;
}
export function stoneMesh(B, layout, pal, o = {}) {
  const g = stoneGeometry(B, layout), m = stoneMaterial(B, pal, o), mesh = new THREE.Mesh(g, m);
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.tris = g.userData.tris;
  return mesh;
}
// size of a baked altar's data in the game file (bytes of text), for the numbers in the viewer
export function bakedBytes(B) { return JSON.stringify(B).length; }
