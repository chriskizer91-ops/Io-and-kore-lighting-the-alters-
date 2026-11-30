// The look of the Heartwood's own places (the oldest oak's roots, the root ring's arch and its vines, the hollow giant,
// the root bridge, the fallen belfry's stones, the town gate): Chris's texture photos (tex.js) projected from three
// sides on the world position, a bump from the photo's own light and dark, lit like the valley's props at night (the
// same moon and sky light from world.js's GLSL, the curse's colouring and the fog). Works on InstancedMesh too.
//   photoMaterial('bark' | 'stone' | 'moss', { tint, tile, glow })    one material per look, shared
//   tube(points, r0, r1, { seg, radial })    a tapering tube along a smooth curve (roots, vines, branches)
import * as THREE from 'three';
import { U, GLSL } from '../../world.js';
import { BARK, STONE, MOSS } from './tex.js';

const PHOTOS = { bark: BARK, stone: STONE, moss: MOSS };
const TEX = {}, MATS = {};
function photo(key) {
  if (TEX[key]) return TEX[key];
  const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace;
  const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = PHOTOS[key];
  return (TEX[key] = t);
}
// o.tint: the photo's colour is multiplied by it; o.gain: how much light the surface gives back (the photos are dark
// night pictures; the region's ruins read lighter); o.tile: metres per repeat; o.glow: a colour that breathes in the cracks
export function photoMaterial(key, o = {}) {
  const id = key + JSON.stringify(o); if (MATS[id]) return MATS[id];
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uMap: { value: photo(key) }, uTint: { value: new THREE.Color(o.tint || '#ffffff') }, uTile: { value: 1 / (o.tile || 2.4) },
      uGlow: { value: new THREE.Color(o.glow || '#000000') }, uGlowK: { value: o.glow ? 1 : 0 }, uLit: { value: 0 }, uGain: { value: o.gain ?? 2.6 }, uGlowS: { value: o.glowK ?? 0.3 } },
    vertexShader: GLSL + `varying vec3 vN; varying vec3 vW;
      void main(){ mat4 m=modelMatrix;
        #ifdef USE_INSTANCING
        m=m*instanceMatrix;
        #endif
        vec4 w=m*vec4(position,1.); vN=normalize(mat3(m)*normal); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: GLSL + `uniform sampler2D uMap; uniform vec3 uTint; uniform float uTile; uniform vec3 uGlow; uniform float uGlowK; uniform float uLit; uniform float uGain; uniform float uGlowS;
      varying vec3 vN; varying vec3 vW;
      vec3 tri(vec3 p, vec3 n){ vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; p*=uTile;
        return texture2D(uMap,p.zy).rgb*w.x+texture2D(uMap,p.xy).rgb*w.z+texture2D(uMap,p.xz).rgb*w.y; }
      vec3 bump(vec3 p, vec3 n, float H){ vec3 sx=dFdx(p), sy=dFdy(p); vec3 r1=cross(sy,n), r2=cross(n,sx); float d=dot(sx,r1);
        vec3 g=sign(d)*(dFdx(H)*r1+dFdy(H)*r2); return normalize(abs(d)*n-g); }
      void main(){
        vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
        vec3 t=tri(vW,N); float h=dot(t,vec3(0.33));
        float fade=1.-smoothstep(8.,45.,distance(vW,uCam));
        vec3 n=bump(vW,N,(h-0.5)*0.05*fade);
        vec3 c=pow(t,vec3(2.2))*uTint*uGain;
        float cu=curseAt(vW.xz);
        c=mix(c,vec3(dot(c,vec3(0.3,0.4,0.3)))*vec3(0.5,0.25,0.65)*0.5,cu*0.8);
        float ao=0.55+0.45*smoothstep(0.15,0.55,h);
        float lit=max(dot(n,uMoonDir),0.);
        vec3 col=c*(hemi(n)*2.2*ao+MOON*lit*1.4*ao);
        // the breathing light deep in the cracks (straylight, a lit rite, the curse in the vines)
        col+=uGlow*uGlowK*(1.-smoothstep(0.05,0.14,h))*uGlowS*(0.65+0.35*sin(uTime*1.7+vW.y*0.6))*(0.4+uLit);
        gl_FragColor=vec4(fogIt(col,vW),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return (MATS[id] = m);
}

// a tube along a smooth curve through pts (THREE.Vector3s), its radius tapering from r0 to r1 (with a little swell
// where it leaves the ground), capped at the thin end
export function tube(pts, r0, r1, o = {}) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), seg = o.seg || 24, rad = o.radial || 8;
  const fr = curve.computeFrenetFrames(seg, false), pos = [], nrm = [], idx = [], P = new THREE.Vector3(), N = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg; curve.getPointAt(t, P);
    const r = (r0 + (r1 - r0) * t) * (1 + (o.flare ?? 0.6) * Math.max(0, 1 - t * 6) ** 2) * (1 + 0.06 * Math.sin(i * 1.7 + r0 * 9));
    for (let j = 0; j <= rad; j++) { const a = j / rad * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      N.copy(fr.normals[i]).multiplyScalar(c).addScaledVector(fr.binormals[i], s);
      pos.push(P.x + N.x * r, P.y + N.y * r, P.z + N.z * r); nrm.push(N.x, N.y, N.z); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setIndex(idx);
  return g;
}
// merge a list of geometries (positions and normals only) into one
export function merge(list) {
  let n = 0, m = 0; for (const g of list) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), idx = new Uint32Array(m); let o = 0, oi = 0;
  for (const g of list) { pos.set(g.attributes.position.array, o * 3); nrm.set(g.attributes.normal.array, o * 3);
    if (g.index) { for (let i = 0; i < g.index.count; i++) idx[oi++] = g.index.array[i] + o; } else for (let i = 0; i < g.attributes.position.count; i++) idx[oi++] = i + o;
    o += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere(); return g;
}
export const triCount = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
