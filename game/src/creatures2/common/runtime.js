// Runtime for the baked creatures: decodes a <key>.data.js into a skinned model and builds its material.
// One material does both looks: uCurse = 1 is the corrupted look (bruised colour, glowing veins, a violet rim),
// uCurse = 0 the freed look; anything between is the change itself, so calming can be animated.
import * as THREE from 'three';

const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const img = u => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });
export const CLOCK = { value: 0 }; // shared time uniform (seconds); the viewer and the game advance it

const CACHE = new Map();
// small: halve the textures (phones)
export async function loadBaked(data, small = false) {
  if (CACHE.has(data)) return CACHE.get(data);
  const p = (async () => {
    const m = data.meta, n = m.verts, bb = m.box;
    const P = new Uint16Array(b64(data.pos).buffer), N = new Int8Array(b64(data.nrm).buffer), UV = new Uint16Array(b64(data.uv).buffer), JI = b64(data.ji), JW = b64(data.jw), IB = b64(data.idx);
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = bb[k] + (bb[k + 3] - bb[k]) * P[i * 3 + k] / 65535;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(UV, 2, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(JI, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(JW, 4, true));
    g.setIndex(new THREE.BufferAttribute(m.index === 16 ? new Uint16Array(IB.buffer) : new Uint32Array(IB.buffer), 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    for (const gr of m.groups) g.addGroup(gr.start, gr.count, 0);
    // textures: albedo as is; normal map from two planes; one mask texture: r = shadowing, g = curse veins, b = glow
    const [AW, AH] = m.atlas, w = small ? AW >> 1 : AW, h = small ? AH >> 1 : AH;
    const ims = await Promise.all(['alb', 'nx', 'ny', 'ao', 'vein', 'glow'].map(k => data[k] ? img(data[k]) : null));
    const cv = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const px = im => { const c = cv(), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
    const albC = cv(); albC.getContext('2d').drawImage(ims[0], 0, 0, w, h);
    const X = px(ims[1]), Y = px(ims[2]), O = px(ims[3]), V = px(ims[4]), G = ims[5] ? px(ims[5]) : null;
    const nc = cv(), mc = cv(), nx = nc.getContext('2d'), mx = mc.getContext('2d'), A = nx.createImageData(w, h), Bm = mx.createImageData(w, h);
    for (let i = 0; i < A.data.length; i += 4) {
      const x = X[i] / 127.5 - 1, y = Y[i] / 127.5 - 1;
      A.data[i] = X[i]; A.data[i + 1] = Y[i]; A.data[i + 2] = 127.5 + 127.5 * Math.sqrt(Math.max(0, 1 - x * x - y * y)); A.data[i + 3] = 255;
      Bm.data[i] = O[i]; Bm.data[i + 1] = V[i]; Bm.data[i + 2] = G ? G[i] : 0; Bm.data[i + 3] = 255;
    }
    nx.putImageData(A, 0, 0); mx.putImageData(Bm, 0, 0);
    const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t; };
    return { meta: m, geo: g, tex: { alb: T(albC, true), nrm: T(nc), mask: T(mc) } };
  })();
  CACHE.set(data, p); return p;
}

// per-material looks
const LOOK = {
  skin: { roughness: 0.86, metalness: 0 }, wet: { roughness: 0.38, metalness: 0 }, eye: { roughness: 0.06, metalness: 0, eye: true },
  metal: { roughness: 0.42, metalness: 0.85 }, horn: { roughness: 0.55, metalness: 0 }, glass: { roughness: 0.1, metalness: 0, glass: true }, moss: { roughness: 0.95, metalness: 0 },
};
// o: { glow: '#hex' (freed glow colour), bright (night lift), clay }
export function creatureMaterials(B, o = {}) {
  const U = { uCurse: { value: 1 }, uHit: { value: 0 }, uFree: { value: 0 }, uTime: CLOCK, uGlow: { value: new THREE.Color(o.glow || '#ffd27a') }, uBright: { value: o.bright ?? 1 }, uMirror: { value: 0 }, uFade: { value: 0 } };
  const mats = {};
  for (const gr of B.meta.groups) {
    if (mats[gr.mat]) continue;
    const L = LOOK[gr.mat] || LOOK.skin;
    const m = new THREE.MeshStandardMaterial({ map: o.clay ? null : B.tex.alb, color: o.clay ? '#bdb6b0' : '#ffffff', normalMap: B.tex.nrm, roughness: L.roughness, metalness: L.metalness, transparent: !!L.glass, opacity: L.glass ? (o.glassOpacity ?? 0.42) : 1, depthWrite: !L.glass, side: L.glass ? THREE.DoubleSide : THREE.FrontSide });
    m.userData.U = U;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uMask: { value: B.tex.mask } });
      s.vertexShader = 'varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
      s.fragmentShader = `uniform sampler2D uMask; uniform float uCurse, uHit, uFree, uTime, uBright, uMirror, uFade; uniform vec3 uGlow; varying vec3 vRest;
        float c2h(vec3 p){ p=fract(p*0.3183+.1)*17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float c2n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(c2h(i),c2h(i+vec3(1,0,0)),f.x),mix(c2h(i+vec3(0,1,0)),c2h(i+vec3(1,1,0)),f.x),f.y),mix(mix(c2h(i+vec3(0,0,1)),c2h(i+vec3(1,0,1)),f.x),mix(c2h(i+vec3(0,1,1)),c2h(i+vec3(1,1,1)),f.x),f.y),f.z); }
        ` + s.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec4 cMk = texture2D(uMask, vNormalMapUv);
          ${o.clay ? '' : `{ vec3 base = diffuseColor.rgb; float L = dot(base, vec3(0.3, 0.59, 0.11));
            vec3 bruised = mix(vec3(L) * vec3(0.5, 0.36, 0.66), base * vec3(0.55, 0.36, 0.72), 0.3) * 0.6;
            diffuseColor.rgb = mix(base, bruised, uCurse);
            if (uMirror > 0.5) { diffuseColor.rgb = mix(vec3(1.0) - base.gbr, vec3(0.1, 0.4, 0.55), 0.45) * 0.7; } }`}
          diffuseColor.rgb *= mix(0.12, 1.0, pow(cMk.r, 0.85)) * uBright;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          ${o.clay ? '' : `float pulse = 0.65 + 0.35 * sin(uTime * 2.6 + vRest.y * 7.0 + vRest.z * 5.0);
          float crawl = smoothstep(0.35, 0.8, c2n(vRest * 6.0 + vec3(0.0, -uTime * 0.7, 0.0)));
          totalEmissiveRadiance += vec3(1.0, 0.14, 0.78) * cMk.g * uCurse * (1.1 * pulse + 0.9 * crawl);
          totalEmissiveRadiance += mix(uGlow * 1.3, vec3(0.75, 0.12, 1.0) * 1.8, uCurse) * cMk.b;
          totalEmissiveRadiance += vec3(1.0, 0.82, 0.5) * uFree * (0.25 + 0.6 * cMk.g);
          totalEmissiveRadiance += vec3(1.0, 0.85, 1.0) * uHit;
          if (uMirror > 0.5) { float cau = smoothstep(0.55, 0.95, c2n(vRest * 14.0 + vec3(uTime * 0.6, uTime * 0.4, 0.0)) * c2n(vRest * 9.0 - vec3(0.0, uTime * 0.5, uTime * 0.3)) * 2.0); totalEmissiveRadiance += vec3(0.4, 0.9, 1.0) * cau * 0.9; }`}`)
        .replace('#include <opaque_fragment>', `${o.clay ? '' : `{ float fr = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 2.6);
          outgoingLight += mix(vec3(0.42, 0.40, 0.48) * 0.35, vec3(0.62, 0.2, 0.95) * 0.5, uCurse) * fr * mix(0.4, 1.0, cMk.r); if (uMirror > 0.5) outgoingLight += vec3(0.5, 0.95, 1.0) * fr * 1.2; }
          if (uFade > 0.0) { float d = c2n(vRest * 9.0); if (d < uFade) discard; outgoingLight += vec3(1.0, 0.8, 0.5) * smoothstep(uFade + 0.06, uFade, d) * 3.0; }`}
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'c2' + gr.mat + (o.clay ? 'clay' : '');
    if (L.eye) { m.envMapIntensity = 1.5; }
    mats[gr.mat] = m;
  }
  return { mats, U };
}

// builds the skinned model. Returns { root, mesh, bones, U, meta }
export function makeBaked(B, o = {}) {
  const meta = B.meta, bones = {}, list = [];
  for (const b of meta.bones) { const bone = new THREE.Bone(); bone.name = b.name; bones[b.name] = bone; list.push(bone); }
  const root = new THREE.Group();
  for (const b of meta.bones) {
    const bone = bones[b.name], h = new THREE.Vector3(...b.head);
    if (b.parent) { const ph = meta.bones.find(x => x.name === b.parent).head; bone.position.copy(h).sub(new THREE.Vector3(...ph)); bones[b.parent].add(bone); }
    else { bone.position.copy(h); }
  }
  const { mats, U } = creatureMaterials(B, o);
  const geo = B.geo, matList = [], gmap = {};
  for (const gr of meta.groups) { if (!(gr.mat in gmap)) { gmap[gr.mat] = matList.length; matList.push(mats[gr.mat]); } }
  // groups point at material slots
  geo.clearGroups(); for (const gr of meta.groups) geo.addGroup(gr.start, gr.count, gmap[gr.mat]);
  const mesh = new THREE.SkinnedMesh(geo, matList);
  for (const b of meta.bones) if (!b.parent) mesh.add(bones[b.name]);
  mesh.bind(new THREE.Skeleton(list)); mesh.frustumCulled = false; mesh.castShadow = false;
  for (const b of list) { b.userData.p0 = b.position.clone(); b.userData.r0 = b.rotation.clone(); b.userData.s0 = b.scale.clone(); }
  root.add(mesh);
  return { root, mesh, bones, list, U, meta, mats };
}
