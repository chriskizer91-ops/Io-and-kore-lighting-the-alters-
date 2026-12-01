// Mirrormere's places in the game: the baked models (./baked/<piece>.baked.js, made by ./bake/bake.py from
// ./pieces/<piece>.mjs: a source model of millions of triangles baked onto a light game model, painted from Chris's
// photos) and their material. The geometry and the maps are read with the props session's loader (props/baked.js,
// read only); the material is the props' (lit like the valley's props at night: the same moon and sky light, metal,
// glow, fog) with the wall kit's close-up grain added (a fine tiling grain from the photo, gone by 30 m).
//   placeMesh(D, group, lod)                 one Mesh of a group (lod 0 near, 1 far)
//   placeInstances(D, group, lod, list)      an InstancedMesh of a group at many places (list of THREE.Matrix4)
//   placeMaterial(D, o)                      o.glow (0..1), o.glowCol, o.clay, o.view ('colour' | 'normal' | 'ao')
//   Lod                                       near and far of the same thing, swapped by the camera's distance
import * as THREE from 'three';
import { U, GLSL } from '../../../world.js';
import { propGeometry, propTextures } from '../../../props/baked.js';

const DET = new WeakMap();
function detailTexture(D) {
  if (!D.det) return null;
  let t = DET.get(D); if (t) return t;
  const c = document.createElement('canvas'), n = D.meta.detail.size; c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, n, n);
  t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, n, n); t.needsUpdate = true; }; im.src = D.det;
  DET.set(D, t); return t;
}

const VS = GLSL + `varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying vec3 vL; varying vec3 vLN;
  void main(){ mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
    m=m*instanceMatrix;
    #endif
    vec4 w=m*vec4(position,1.); vN=normalize(mat3(m)*normal); vW=w.xyz; vUv=uv; vL=position; vLN=normal; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = GLSL + `uniform sampler2D uCol; uniform sampler2D uNrm; uniform sampler2D uMask; uniform sampler2D uDet; uniform float uDetTile; uniform vec4 uGlow; uniform float uBright;
  varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying vec3 vL; varying vec3 vLN;
  vec3 perturb(vec3 N, vec3 p, vec2 st, vec3 mn){
    vec3 q0=dFdx(p), q1=dFdy(p); vec2 s0=dFdx(st), s1=dFdy(st);
    vec3 q1p=cross(q1,N), q0p=cross(N,q0); vec3 T=q1p*s0.x+q0p*s1.x, B=q1p*s0.y+q0p*s1.y;
    float d=max(dot(T,T),dot(B,B)); float s=d==0.?0.:inversesqrt(d);
    return normalize(T*(mn.x*s)+B*(mn.y*s)+N*mn.z); }
  vec3 bump(vec3 p, vec3 n, float H){ vec3 sx=dFdx(p), sy=dFdy(p); vec3 r1=cross(sy,n), r2=cross(n,sx); float d=dot(sx,r1);
    vec3 g=sign(d)*(dFdx(H)*r1+dFdy(H)*r2); return normalize(abs(d)*n-g); }
  void main(){
    vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
    vec3 mn=texture2D(uNrm,vUv).xyz*2.-1.;
    mn.xy*=1.-0.45*smoothstep(40.,140.,distance(vW,uCam));
    vec3 n=perturb(N,vW,vUv,mn);
    vec3 mk=texture2D(uMask,vUv).rgb; float ao=mk.r, metal=mk.g, glow=mk.b;
    vec3 c=pow(texture2D(uCol,vUv).rgb,vec3(2.2))*uBright;
    #ifdef DETAIL
    { float fade=1.-smoothstep(5.,26.,distance(vW,uCam));
      vec3 w=pow(abs(normalize(vLN)),vec3(4.)); w/=w.x+w.y+w.z; vec3 q=vL*uDetTile;
      float h=texture2D(uDet,q.zy*vec2(1.,-1.)).r*w.x+texture2D(uDet,q.xy*vec2(1.,-1.)).r*w.z+texture2D(uDet,q.xz).r*w.y;
      n=bump(vW,n,(h-0.5)*0.02*fade); c*=1.+(h-0.5)*0.45*fade*(1.-metal); }
    #endif
    #ifdef CLAY
    c=vec3(0.11); metal=0.; glow=0.;
    #endif
    vec3 V=normalize(uCam-vW);
    float lit=max(dot(n,uMoonDir),0.);
    vec3 col=c*(hemi(n)*2.2*(0.3+0.7*ao)+MOON*lit*1.5*mix(0.45,1.,ao))*(1.-0.7*metal);
    vec3 r=reflect(-V,n);
    vec3 sky=mix(vec3(0.16,0.12,0.26),vec3(0.035,0.03,0.09),smoothstep(0.,0.75,r.y)); sky=mix(vec3(0.05,0.045,0.06),sky,smoothstep(-0.3,0.04,r.y));
    float g=max(dot(r,uMoonDir),0.);
    sky+=vec3(0.86,0.9,1.)*(pow(g,90.)*3.5+pow(g,12.)*0.35);
    float fr=pow(1.-max(dot(n,V),0.),3.);
    col+=sky*metal*mix(c*3.2,vec3(1.),0.18)*mix(0.4,1.,ao)*(1.+fr);
    col+=(c*5.+uGlow.rgb*0.6)*glow*uGlow.w;
    #if VIEW == 1
    col=c*3.;
    #elif VIEW == 2
    col=pow(mn*0.5+0.5,vec3(2.2));
    #elif VIEW == 3
    col=vec3(ao*ao*0.6);
    #endif
    gl_FragColor=vec4(fogIt(col,vW),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const MATS = new WeakMap();
export function placeMaterial(D, o = {}) {
  let per = MATS.get(D); if (!per) MATS.set(D, per = {});
  const key = JSON.stringify(o); if (per[key]) return per[key];
  const T = propTextures(D), det = detailTexture(D), gc = new THREE.Color(o.glowCol || '#bfe0ff');
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uCol: { value: T.col }, uNrm: { value: T.nrm }, uMask: { value: T.mask }, uDet: { value: det }, uDetTile: { value: D.meta.detail ? 1 / D.meta.detail.tile : 1 },
      uGlow: { value: new THREE.Vector4(gc.r, gc.g, gc.b, o.glow ?? 0) }, uBright: { value: o.bright ?? 1 } },
    defines: { ...(o.clay ? { CLAY: 1 } : {}), ...(det && !o.clay ? { DETAIL: 1 } : {}), VIEW: { colour: 1, normal: 2, ao: 3 }[o.view] || 0 },
    vertexShader: VS, fragmentShader: FS,
  });
  m.userData.ready = T.ready; m.userData.baked = D.meta.name;
  return (per[key] = m);
}
export function placeMesh(D, group, lod = 0, o = {}) {
  const g = propGeometry(D, group, lod); if (!g) return null;
  const m = new THREE.Mesh(g, placeMaterial(D, o)); m.name = D.meta.name + ':' + group; m.userData.tris = g.userData.tris; return m;
}
export function placeInstances(D, group, lod, list, o = {}) {
  const g = propGeometry(D, group, lod); if (!g || !list.length) return null;
  const m = new THREE.InstancedMesh(g, placeMaterial(D, o), list.length);
  list.forEach((M, i) => m.setMatrixAt(i, M)); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere();
  m.name = D.meta.name + ':' + group + '*' + list.length; m.userData.tris = g.userData.tris * list.length; return m;
}
export const groupTris = (D, group, lod = 0) => { const gd = D.groups[group], m = gd && gd[lod ? 'far' : 'near']; return m ? m.tris : 0; };

/** near and far of one thing, swapped by the camera's distance to `at` (beyond `far` neither is drawn) */
export class Lod {
  constructor(near, farObj, at, swap = 60, far = 900) { this.near = near; this.farObj = farObj; this.at = at; this.swap = swap; this.far = far; this.grp = new THREE.Group(); if (near) this.grp.add(near); if (farObj) this.grp.add(farObj); this.update(new THREE.Vector3(1e9, 0, 0)); }
  update(cam) { const d = Math.hypot(cam.x - this.at.x, cam.z - this.at.z), nearOn = d < this.swap; if (this.near) this.near.visible = nearOn && d < this.far; if (this.farObj) this.farObj.visible = !nearOn && d < this.far; }
  get tris() { return (this.near ? this.near.userData.tris || 0 : 0); }
}
