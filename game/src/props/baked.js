// A baked prop in the game: one model per moving group (near and far), placed round the group's pivot, and the maps
// (made by bake/bake.py into baked/<piece>.baked.js), with the material that lights it like the valley's props at
// night (the same moon and sky light from world.js's GLSL, and its fog), plus what props need beyond rock:
//   metal  (the mask's green): the night sky and the moon caught in brass, bronze, iron and gold leaf
//   glow   (the mask's blue): what shines by itself (a lit wick, warm resin, a rune), set per mesh: setGlow()
//   a lamp: one warm point light of the prop's own (its flame or brazier) lighting it from close by: setLamp()
//   glass  a group marked glass in the piece is drawn see-through, with a bright rim and the sky in it
// One mesh per group, under one Object3D per group (named by the group), all under the prop's root.
//   propGeometry(data, group, lod)   lod 0 near, 1 far; shared, made once
//   propMaterial(data, o)            o.glass, o.clay (normal map and occlusion only), o.view ('colour' | 'normal' | 'ao' | 'metal' | 'glow')
//   buildProp(data, o)               { root, groups: { name: Object3D }, meshes, tris, setGlow(name, colour, k), setLamp(pos, colour, k, radius) }
import * as THREE from 'three';
import { U, GLSL } from '../world.js';

const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const GEO = new WeakMap(), TEX = new WeakMap();

export function propGeometry(D, group, lod = 0) {
  let G = GEO.get(D); if (!G) GEO.set(D, G = {});
  const key = group + ':' + (lod ? 1 : 0); if (G[key] !== undefined) return G[key];
  const gd = D.groups[group], m = gd && gd[lod ? 'far' : 'near']; if (!m) return (G[key] = null);
  const n = m.verts, bb = gd.bbox, P = new Uint16Array(b64(m.pos).buffer), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) pos[i * 3 + c] = bb[c] + (bb[c + 3] - bb[c]) * P[i * 3 + c] / 65535;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b64(m.nrm).buffer), 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(b64(m.uv).buffer), 2, true));
  const ib = b64(m.idx); g.setIndex(new THREE.BufferAttribute(m.index === 16 ? new Uint16Array(ib.buffer) : new Uint32Array(ib.buffer), 1));
  g.computeBoundingSphere(); g.computeBoundingBox(); g.userData.tris = m.tris;
  return (G[key] = g);
}

// textures: colour, normal (x, y from the two grey planes, z worked out), mask (r occlusion, g metal, b glow).
// They start flat and fill in a moment later, once the browser has decoded the packed pictures. Phones get half size.
export function propTextures(D) {
  let T = TEX.get(D); if (T) return T;
  const small = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, k = small ? 2 : 1, S = D.meta.atlas[0] / k;
  const mk = (fill, w = S) => { const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = fill; g.fillRect(0, 0, w, w);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return { c, g, t, w }; };
  const col = mk('#4a4048'), nm = mk('#8080ff'), ms = mk('#ff0000', Math.max(64, D.meta.maps.ao / k));
  const load = u => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });
  const px = (C, im) => { C.g.drawImage(im, 0, 0, C.w, C.w); return C.g.getImageData(0, 0, C.w, C.w).data.slice(); };
  T = { col: col.t, nrm: nm.t, mask: ms.t, canvases: { col: col.c, nrm: nm.c, mask: ms.c } };
  T.ready = Promise.all([D.col, D.nx, D.ny, D.ao, D.metal, D.glow].map(load)).then(([ic, ix, iy, io, imt, igl]) => {
    col.g.drawImage(ic, 0, 0, col.w, col.w); col.t.needsUpdate = true;
    const X = px(nm, ix), Y = px(nm, iy), a = nm.g.createImageData(nm.w, nm.w), A = a.data;
    for (let i = 0; i < A.length; i += 4) { const x = X[i] / 127.5 - 1, y = Y[i] / 127.5 - 1; A[i] = X[i]; A[i + 1] = Y[i]; A[i + 2] = 127.5 + 127.5 * Math.sqrt(Math.max(0, 1 - x * x - y * y)); A[i + 3] = 255; }
    nm.g.putImageData(a, 0, 0); nm.t.needsUpdate = true;
    const O = px(ms, io), M = px(ms, imt), Gl = px(ms, igl), b = ms.g.createImageData(ms.w, ms.w), B = b.data;
    for (let i = 0; i < B.length; i += 4) { B[i] = O[i]; B[i + 1] = M[i]; B[i + 2] = Gl[i]; B[i + 3] = 255; }
    ms.g.putImageData(b, 0, 0); ms.t.needsUpdate = true;
  }).catch(e => console.warn('prop maps failed to load', D.meta.name, e));
  TEX.set(D, T); return T;
}

const VS = GLSL + `varying vec3 vN; varying vec3 vW; varying vec2 vUv;
  void main(){ mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
    m=m*instanceMatrix;
    #endif
    vec4 w=m*vec4(position,1.); vN=normalize(mat3(m)*normal); vW=w.xyz; vUv=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = GLSL + `uniform sampler2D uCol; uniform sampler2D uNrm; uniform sampler2D uMask; uniform vec4 uGlow; uniform vec4 uLamp; uniform vec3 uLampCol; uniform float uBright;
  varying vec3 vN; varying vec3 vW; varying vec2 vUv;
  vec3 perturb(vec3 N, vec3 p, vec2 st, vec3 mn){
    vec3 q0=dFdx(p), q1=dFdy(p); vec2 s0=dFdx(st), s1=dFdy(st);
    vec3 q1p=cross(q1,N), q0p=cross(N,q0); vec3 T=q1p*s0.x+q0p*s1.x, B=q1p*s0.y+q0p*s1.y;
    float d=max(dot(T,T),dot(B,B)); float s=d==0.?0.:inversesqrt(d);
    return normalize(T*(mn.x*s)+B*(mn.y*s)+N*mn.z); }
  void main(){
    vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
    vec3 mn=texture2D(uNrm,vUv).xyz*2.-1.;
    mn.xy*=1.-0.45*smoothstep(40.,140.,distance(vW,uCam));
    vec3 n=perturb(N,vW,vUv,mn);
    vec3 mk=texture2D(uMask,vUv).rgb; float ao=mk.r, metal=mk.g, glow=mk.b;
    vec3 c=pow(texture2D(uCol,vUv).rgb,vec3(2.2))*uBright;
    #ifdef CLAY
    c=vec3(0.11); metal=0.; glow=0.;
    #endif
    vec3 V=normalize(uCam-vW);
    float lit=max(dot(n,uMoonDir),0.);
    vec3 col=c*(hemi(n)*2.2*(0.3+0.7*ao)+MOON*lit*1.5*mix(0.45,1.,ao))*(1.-0.7*metal);
    // metal: the night sky and the moon in it (the valley has no environment map, so it is painted here, as the blades do)
    vec3 r=reflect(-V,n);
    vec3 sky=mix(vec3(0.16,0.12,0.26),vec3(0.035,0.03,0.09),smoothstep(0.,0.75,r.y)); sky=mix(vec3(0.05,0.045,0.06),sky,smoothstep(-0.3,0.04,r.y));
    float g=max(dot(r,uMoonDir),0.);
    sky+=vec3(0.86,0.9,1.)*(pow(g,90.)*3.5+pow(g,12.)*0.35);
    float fr=pow(1.-max(dot(n,V),0.),3.);
    col+=sky*metal*mix(c*3.2,vec3(1.),0.18)*mix(0.4,1.,ao)*(1.+fr);
    // the prop's own lamp (its flame, its brazier), close and warm
    if(uLamp.w>0.){ vec3 L=uLamp.xyz-vW; float d=length(L); float at=pow(clamp(1.-d/uLamp.w,0.,1.),2.); L/=max(d,1e-4);
      float dl=max(dot(n,L),0.); vec3 h=normalize(L+V); col+=uLampCol*at*(c*dl*(0.35+0.65*ao)*(1.-0.5*metal)+metal*c*3.*pow(max(dot(n,h),0.),24.)*dl); }
    // glow: what shines by itself
    col+=(c*5.+uGlow.rgb*0.6)*glow*uGlow.w;
    #if VIEW == 1
    col=c*3.;
    #elif VIEW == 2
    col=pow(mn*0.5+0.5,vec3(2.2));
    #elif VIEW == 3
    col=vec3(ao*ao*0.6);
    #elif VIEW == 4
    col=vec3(metal*0.6);
    #elif VIEW == 5
    col=vec3(glow*0.6);
    #endif
    gl_FragColor=vec4(fogIt(col,vW),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// glass: see-through, the sky and moon caught at a glancing look, a faint tint and the baked shading in it
const FS_GLASS = GLSL + `uniform sampler2D uCol; uniform sampler2D uNrm; uniform sampler2D uMask; uniform vec4 uGlow; uniform vec4 uLamp; uniform vec3 uLampCol; uniform float uBright; uniform float uAlpha;
  varying vec3 vN; varying vec3 vW; varying vec2 vUv;
  vec3 perturb(vec3 N, vec3 p, vec2 st, vec3 mn){
    vec3 q0=dFdx(p), q1=dFdy(p); vec2 s0=dFdx(st), s1=dFdy(st);
    vec3 q1p=cross(q1,N), q0p=cross(N,q0); vec3 T=q1p*s0.x+q0p*s1.x, B=q1p*s0.y+q0p*s1.y;
    float d=max(dot(T,T),dot(B,B)); float s=d==0.?0.:inversesqrt(d);
    return normalize(T*(mn.x*s)+B*(mn.y*s)+N*mn.z); }
  void main(){
    vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
    vec3 n=perturb(N,vW,vUv,texture2D(uNrm,vUv).xyz*2.-1.);
    vec3 mk=texture2D(uMask,vUv).rgb; float glow=mk.b;
    vec3 c=pow(texture2D(uCol,vUv).rgb,vec3(2.2))*uBright;
    vec3 V=normalize(uCam-vW); float fr=pow(1.-abs(dot(n,V)),2.5);
    vec3 r=reflect(-V,n); float g=max(dot(r,uMoonDir),0.);
    vec3 sky=mix(vec3(0.2,0.16,0.34),vec3(0.05,0.04,0.12),smoothstep(0.,0.75,r.y))+vec3(0.9,0.92,1.)*(pow(g,120.)*5.+pow(g,14.)*0.3);
    vec3 col=c*(hemi(n)*1.5+MOON*max(dot(n,uMoonDir),0.)*0.6)+sky*(0.25+0.9*fr);
    if(uLamp.w>0.){ vec3 L=uLamp.xyz-vW; float d=length(L); float at=pow(clamp(1.-d/uLamp.w,0.,1.),2.); vec3 h=normalize(L/max(d,1e-4)+V); col+=uLampCol*at*(c*0.5+pow(max(dot(n,h),0.),40.)*2.); }
    col+=(c*5.+uGlow.rgb)*glow*uGlow.w;
    float a=clamp(0.16+0.6*fr+glow*uGlow.w*0.5+dot(c,vec3(0.3,0.5,0.2))*1.2,0.,0.92);
    gl_FragColor=vec4(fogIt(col,vW),a*uAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const VIEWS = { colour: 1, normal: 2, ao: 3, metal: 4, glow: 5 };
/** a material for one mesh (each mesh has its own glow and lamp; the shader program is shared) */
export function propMaterial(D, o = {}) {
  const T = propTextures(D);
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uCol: { value: T.col }, uNrm: { value: T.nrm }, uMask: { value: T.mask }, uGlow: { value: new THREE.Vector4(1, 0.7, 0.4, o.glow ?? 1) },
      uLamp: { value: new THREE.Vector4(0, 0, 0, 0) }, uLampCol: { value: new THREE.Color(0, 0, 0) }, uBright: { value: o.bright ?? 1 }, uAlpha: { value: 1 } },
    defines: { ...(o.clay ? { CLAY: 1 } : {}), VIEW: VIEWS[o.view] || 0 },
    vertexShader: VS, fragmentShader: o.glass && !o.clay && !o.view ? FS_GLASS : FS,
    transparent: !!(o.glass && !o.clay && !o.view), depthWrite: !(o.glass && !o.clay && !o.view), side: o.glass ? THREE.DoubleSide : THREE.FrontSide,
  });
  m.userData.ready = T.ready;
  return m;
}

/**
 * The whole prop: { root, groups: { name: Object3D (rotate or move these) }, meshes: { name: Mesh }, tris, data,
 *   setGlow(name or '*', colour, k), setLamp(worldOrLocal [x, y, z], colour, k, radius) }.
 * o.lod (0 near, 1 far), o.clay, o.view (proof pictures).
 */
export function buildProp(D, o = {}) {
  const root = new THREE.Group(); root.name = D.meta.name;
  const groups = {}, meshes = {}; let tris = 0;
  for (const name of D.meta.order) {
    const gd = D.groups[name], node = new THREE.Group(); node.name = name; node.position.fromArray(gd.pivot); root.add(node); groups[name] = node;
    const g = propGeometry(D, name, o.lod || 0); if (!g) continue;
    const mesh = new THREE.Mesh(g, propMaterial(D, { ...o, glass: gd.glass, glow: gd.glow ?? 1 })); mesh.name = name + '-mesh';
    if (gd.glass) mesh.renderOrder = 2;
    node.add(mesh); meshes[name] = mesh; tris += g.userData.tris;
  }
  const _v = new THREE.Vector3();
  return {
    root, groups, meshes, tris, data: D, ready: propTextures(D).ready,
    setGlow(name, colour, k) { for (const [n, m] of Object.entries(meshes)) if (name === '*' || n === name) { const u = m.material.uniforms.uGlow.value; if (colour) { const c = new THREE.Color(colour); u.set(c.r, c.g, c.b, k); } else u.w = k; } },
    // a lamp at a point given in the prop's own frame (it follows the prop as it is moved and turned)
    setLamp(p, colour, k = 1, radius = 3) { root.updateMatrixWorld(true); _v.fromArray(p).applyMatrix4(root.matrixWorld); const c = new THREE.Color(colour);
      for (const m of Object.values(meshes)) { m.material.uniforms.uLamp.value.set(_v.x, _v.y, _v.z, k > 0 ? radius : 0); m.material.uniforms.uLampCol.value.setRGB(c.r * k, c.g * k, c.b * k); } },
  };
}

/** the prop as something to stand on and bump into: its far models, where the prop stands now, into the game's
 *  Solids (solids.js; call solids.build() after). Only the groups named (default: the fixed 'body'). */
export function addPropToSolids(P, solids, groups = ['body']) {
  P.root.updateMatrixWorld(true);
  for (const name of groups) { const m = P.meshes[name]; if (!m) continue; const g = propGeometry(P.data, name, 1) || m.geometry; const c = g.clone(); c.applyMatrix4(m.matrixWorld); solids.add(c); }
}
