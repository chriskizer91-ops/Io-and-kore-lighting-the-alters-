// What every prop's rig shares: the baked model (baked.js), smooth moves of its groups, a flame effect, and a little
// sound-free "settle" so a turned ring or a tipped beam comes to rest instead of stopping dead.
//   new PropRig(data, { lod, clay, view })   .root (add it to the scene), .groups, .tris, .update(dt), .busy
//   rig.move(node, prop, to, seconds, ease)  tween any number on a group (rotation.y, position.y, ...); returns a promise
import * as THREE from 'three';
import { U } from '../world.js';
import { buildProp } from './baked.js';

export const EASE = { inOut: t => t * t * (3 - 2 * t), out: t => 1 - (1 - t) * (1 - t), back: t => { const s = 1.6; t -= 1; return t * t * ((s + 1) * t + s) + 1; }, lin: t => t };

export class PropRig {
  constructor(D, o = {}) {
    this.D = D; this.o = o; this.anims = []; this.fx = []; this.time = 0;
    if (D) { this.P = buildProp(D, o); this.root = this.P.root; this.groups = this.P.groups; this.tris = this.P.tris; }
  }
  get busy() { return this.anims.length > 0; }
  move(obj, key, to, dur = 0.6, ease = EASE.inOut) {
    const path = key.split('.'), last = path.pop(); let tgt = obj; for (const k of path) tgt = tgt[k];
    this.anims = this.anims.filter(a => !(a.tgt === tgt && a.key === last));
    if (dur <= 0) { tgt[last] = to; return Promise.resolve(); }
    return new Promise(res => this.anims.push({ tgt, key: last, from: tgt[last], to, dur, t: 0, ease, res }));
  }
  update(dt) {
    this.time += dt;
    for (const a of this.anims) { a.t = Math.min(a.dur, a.t + dt); a.tgt[a.key] = a.from + (a.to - a.from) * a.ease(a.t / a.dur); }
    const done = this.anims.filter(a => a.t >= a.dur); this.anims = this.anims.filter(a => a.t < a.dur); for (const a of done) a.res();
    for (const f of this.fx) f.update && f.update(dt, this.time);
  }
}

// ------------------------------------------------------------------ a flame: two crossed cards with a moving fire in them
const FLAME_MAT = new Map();
function flameMaterial(hot, cool) {
  const key = hot + cool; if (FLAME_MAT.has(key)) return FLAME_MAT.get(key);
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uHot: { value: new THREE.Color(hot) }, uCool: { value: new THREE.Color(cool) } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute float lit; attribute float ph; varying vec2 vUv; varying float vLit; uniform float uTime;
      void main(){ vUv=uv; vLit=lit; vec3 p=position; float h=uv.y; p.x+=sin(uTime*9.+ph+h*3.)*0.06*h*h*lit; p.z+=cos(uTime*7.+ph*1.7)*0.05*h*h*lit; p.y*=0.85+0.15*sin(uTime*13.+ph)*lit+0.15*lit;
        p*=lit; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float uTime; uniform vec3 uHot; uniform vec3 uCool; varying vec2 vUv; varying float vLit;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 q=vUv; float x=(q.x-0.5)*2.; float y=q.y;
        float t=n(vec2(x*3.,y*4.-uTime*5.))*0.5+n(vec2(x*7.,y*8.-uTime*9.))*0.25;
        // a teardrop: round at the foot, drawn up to a soft point, licked by the noise near the top
        float w=0.6*pow(clamp(y/0.2,0.,1.),0.5)*pow(clamp((1.-y)/0.8,0.,1.),1.25)+0.01;
        float d=abs(x+(t-0.37)*0.35*y*y)/w;
        float body=(1.-smoothstep(0.55,1.,d))*smoothstep(0.,0.07,y)*(1.-smoothstep(0.62+t*0.3,0.98,y));
        float core=(1.-smoothstep(0.,0.55,d))*(1.-smoothstep(0.15,0.55,y));
        vec3 c=mix(uCool,uHot,core*0.85+0.15)*mix(1.,0.55,smoothstep(0.3,0.95,y));
        c+=vec3(0.15,0.25,0.9)*(1.-smoothstep(0.,0.12,y))*(1.-core)*0.6; // the blue at its root
        gl_FragColor=vec4(c*body*1.7*vLit,1.); }`,
  });
  FLAME_MAT.set(key, m); return m;
}
/** a flame of height h at p (in its parent's frame); .lit (0..1) can be tweened; three crossed cards */
export function makeFlame(h = 0.25, o = {}) {
  const w = h * (o.wide ?? 0.45), g = new THREE.BufferGeometry(), P = [], UV = [], I = [], L = [], PH = [], ph = Math.random() * 10;
  for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), b = P.length / 3;
    P.push(-c * w, 0, -s * w, c * w, 0, s * w, c * w, h, s * w, -c * w, h, -s * w); UV.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); for (let i = 0; i < 4; i++) { L.push(1); PH.push(ph); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  const litA = new THREE.Float32BufferAttribute(L, 1); g.setAttribute('lit', litA); g.setAttribute('ph', new THREE.Float32BufferAttribute(PH, 1));
  const mesh = new THREE.Mesh(g, flameMaterial(o.hot || '#ffe2b0', o.cool || '#ff7a3a')); mesh.frustumCulled = false; mesh.renderOrder = 3;
  let lit = 1;
  const f = { mesh, get lit() { return lit; }, set lit(v) { lit = v; litA.array.fill(v); litA.needsUpdate = true; mesh.visible = v > 0.001; } };
  return f;
}
