// The witches' great spells: full ritual castings meant for the corruption's true forms
// (the Blight Wraiths and the Hollow Star), not for the wild animals.
//   Kore: Sealed Fate. Eyes closed, she draws the seal over her palm; the ground under her
//         becomes the night sky; a coin-sized new moon is lit between her hands and lifted in
//         thin rings; she throws the seal and a black hole falls on her target, drinking it in
//         with spiralling purple pixel dust.
//   Io:   Lunara's Answer. Io prays inside a blooming circle of herbs and moonlit runes; a
//         column of moonlight opens from the sky and Lunara, the moth goddess, descends through
//         it to circle over the witches and lance the foe with moonlight.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { U } from './world.js';
import { COL } from './magic.js';
import { tufts, ell, T, prep, paint, glowMat } from './kit.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const add = THREE.AdditiveBlending;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- ritual circle (ground sigil)
function ritualCircle(kind) {
  const io = kind === 'io';
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: add, side: THREE.DoubleSide,
    uniforms: { uTime: U.uTime, uA: { value: 0 }, uSky: { value: io ? 0 : 1 }, uC1: { value: new THREE.Color(io ? '#ffe2a0' : '#d27cff') }, uC2: { value: new THREE.Color(io ? '#a8ff9a' : '#ffc060') } },
    vertexShader: `varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime,uA,uSky; uniform vec3 uC1,uC2; varying vec2 vU;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float line(float d,float w){ return smoothstep(w,0.,abs(d)); }
      void main(){ float r=length(vU); if(r>1.) discard; float a=atan(vU.y,vU.x);
        float rot=uTime*0.25, rot2=-uTime*0.4;
        float c=line(r-0.97,0.012)+line(r-0.9,0.006)+line(r-0.62,0.008)+line(r-0.55,0.004)+line(r-0.3,0.006);
        float seg=floor((a+rot)/6.2832*36.); float fa=fract((a+rot)/6.2832*36.); float rr=(r-0.9)/0.07;
        if(r>0.9&&r<0.97){ float g=h(vec2(seg,1.)); c+=step(0.35,g)*line(fa-0.5,0.06)*step(0.15,rr)*step(rr,0.85); c+=step(0.6,g)*line(rr-0.5,0.08)*step(0.2,fa)*step(fa,0.8); }
        for(int i=0;i<7;i++){ float a0=float(i)*0.8976+rot2, a1=a0+2.693; vec2 p0=vec2(cos(a0),sin(a0))*0.62, p1=vec2(cos(a1),sin(a1))*0.62; vec2 pa=vU-p0, ba=p1-p0; float t=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); c+=line(length(pa-ba*t),0.006)*0.9; }
        for(int i=0;i<7;i++){ float a0=float(i)*0.8976+rot2; vec2 p0=vec2(cos(a0),sin(a0))*0.76; c+=line(length(vU-p0)-0.06,0.006); }
        vec3 col=mix(uC1,uC2,0.5+0.5*sin(a*3.+uTime))*c*2.2;
        if(uSky>0.5){ float st=step(0.985,h(floor(vU*90.)))*(0.5+0.5*sin(uTime*4.+h(floor(vU*90.))*30.));
          col+=(vec3(0.03,0.01,0.08)*(1.-r)*1.5+st*vec3(1.,0.9,1.)*1.6+vec3(0.25,0.08,0.4)*smoothstep(0.6,0.,abs(sin(a*2.+r*6.-uTime*0.3)))*0.4)*smoothstep(1.,0.3,r); }
        gl_FragColor=vec4(col*uA,1.); }`,
  });
  const g = new THREE.CircleGeometry(1, 96); g.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 3;
  return mesh;
}
function lightColumn(col) {
  const g = new THREE.CylinderGeometry(1, 1.4, 1, 40, 1, true); g.translate(0, 0.5, 0);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: add, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uA: { value: 0 }, uC: { value: new THREE.Color(col) } },
    vertexShader: `varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ vU=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime,uA; uniform vec3 uC; varying vec2 vU; varying vec3 vN; varying vec3 vV;
      void main(){ float f=abs(dot(normalize(vN),normalize(vV))); float s=0.6+0.4*sin(vU.x*40.+uTime*2.)*sin(vU.y*12.-uTime*3.);
        gl_FragColor=vec4(uC*pow(f,2.5)*s*smoothstep(0.,0.15,vU.y)*(1.-smoothstep(0.6,1.,vU.y))*uA*0.7,1.); }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
}

// ---------------------------------------------------------------- the black hole + its pixel dust
function pixelDust(n = 1800) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) a[i] = Math.random();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('seed', new THREE.BufferAttribute(a, 4));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: add, uniforms: { uTime: U.uTime, uA: { value: 0 }, uR: { value: 1 }, uH: { value: 700 } },
    vertexShader: `attribute vec4 seed; uniform float uTime,uR,uH; varying vec3 vC; varying float vF;
      void main(){ float life=fract(seed.x+uTime*(0.22+seed.y*0.25)); float r=uR*(1.2+seed.z*5.5)*(1.-life);
        float ang=seed.w*6.2832+life*life*9.+uTime*0.6; float y=(seed.y-0.5)*r*0.45*(1.-life);
        vec3 p=vec3(cos(ang)*r,y,sin(ang)*r);
        vC=mix(vec3(0.75,0.25,1.),vec3(0.45,0.15,0.9),seed.z); if(seed.y>0.82) vC=vec3(1.,0.6,1.);
        vF=smoothstep(0.,0.15,life)*smoothstep(1.,0.85,life);
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=clamp(uH*0.07*(0.6+seed.x)/-mv.z,2.,16.); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uA; varying vec3 vC; varying float vF; void main(){ gl_FragColor=vec4(vC*2.6*vF*uA,1.); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}
function holeParts() {
  const g = new THREE.Group();
  const shade = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uA: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uA; varying vec3 vN; varying vec3 vV; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); gl_FragColor=vec4(0.02,0.,0.04, pow(f,2.)*0.55*uA); }`,
  }));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      float h(vec3 p){ p=fract(p*0.3183+.1)*17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){ float f=abs(dot(normalize(vN),normalize(vV))); vec3 c=vec3(0.);
        c+=step(0.992,h(floor(vP*40.+uTime*0.2)))*0.6*vec3(0.8,0.7,1.)*(1.-f);
        c+=pow(1.-f,6.)*vec3(1.,0.75,0.45)*1.5; gl_FragColor=vec4(c,1.); }`,
  }));
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.08, 1.32, 96), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: add, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uTime: U.uTime },
    vertexShader: `varying vec2 vU; void main(){ vU=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uA,uTime; varying vec2 vU; void main(){ float r=length(vU); float b=1.-abs(r-1.16)/0.16; float a=atan(vU.y,vU.x);
      vec3 c=mix(vec3(1.,0.8,0.55),vec3(0.85,0.55,1.),0.5+0.5*sin(a*2.+uTime)); gl_FragColor=vec4(c*pow(max(b,0.),2.)*2.6*uA,1.); }`,
  }));
  const disc = new THREE.Mesh(new THREE.RingGeometry(1.25, 4.4, 128, 4), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: add, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uTime: U.uTime },
    vertexShader: `varying vec2 vU; void main(){ vU=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uA,uTime; varying vec2 vU; void main(){ float r=length(vU); float a=atan(vU.y,vU.x);
      float sw=a+uTime*(5.5/r)+log(r)*3.; float bands=pow(0.5+0.5*sin(sw*5.),3.)*0.7+0.3*(0.5+0.5*sin(sw*13.+r*4.));
      float fall=smoothstep(4.4,1.4,r)*smoothstep(1.2,1.45,r);
      vec3 c=mix(vec3(0.75,0.35,1.),vec3(1.,0.78,0.5),smoothstep(3.2,1.4,r));
      gl_FragColor=vec4(c*bands*fall*1.9*uA,1.); }`,
  }));
  disc.rotation.x = -Math.PI / 2 + 0.35;
  const ringMat = new THREE.MeshBasicMaterial({ color: '#d070ff', transparent: true, opacity: 0, blending: add, depthWrite: false });
  const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 96), ringMat); g.add(r); return r; });
  const dust = pixelDust();
  g.add(shade, ball, halo, disc, dust);
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { g, shade, ball, halo, disc, rings, ringMat, dust };
}

// ---------------------------------------------------------------- Lunara, the moth goddess (detailed)
function wingTex(hind) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const gr = x.createRadialGradient(S * 0.08, S * 0.12, 10, S * 0.45, S * 0.5, S * 0.95);
  gr.addColorStop(0, '#fffaf0'); gr.addColorStop(0.35, '#f6e4ff'); gr.addColorStop(0.7, '#c6a6ff'); gr.addColorStop(1, '#7a5ae0');
  x.fillStyle = gr; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${200 + Math.random() * 55},${180 + Math.random() * 60},255,${Math.random() * 0.12})`; x.fillRect(Math.random() * S, Math.random() * S, 2, 3); }
  x.strokeStyle = 'rgba(70,40,120,0.55)'; x.lineWidth = 3;
  const ends = []; for (let k = 0; k < 9; k++) { const e = [S * (0.3 + k * 0.09), S * (hind ? 0.95 : 0.15 + k * 0.1)]; ends.push(e); x.beginPath(); x.moveTo(4, 4); x.quadraticCurveTo(e[0] * 0.45, e[1] * 0.6 + 20, e[0], e[1]); x.stroke(); }
  x.lineWidth = 1.2; x.strokeStyle = 'rgba(90,60,150,0.35)';
  for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(ends[k][0] * 0.6, ends[k][1] * 0.6); x.lineTo(ends[k + 1][0] * 0.6, ends[k + 1][1] * 0.6); x.stroke(); }
  x.strokeStyle = '#ffd890'; x.lineWidth = 10; x.beginPath(); x.moveTo(0, 4); x.quadraticCurveTo(S * 0.5, -10, S, S * 0.1); x.stroke();
  for (let k = 0; k < 14; k++) { const t = k / 13, px = S * (0.25 + t * 0.7), py = S * (hind ? 0.55 + t * 0.35 : 0.25 + t * 0.55); x.beginPath(); x.arc(px, py, 9, 0.3, Math.PI - 0.3); x.lineWidth = 3; x.strokeStyle = 'rgba(255,215,140,0.85)'; x.stroke(); }
  const ex = S * (hind ? 0.52 : 0.6), ey = S * (hind ? 0.5 : 0.38);
  for (const [r, col] of [[70, '#2a1450'], [62, '#ffcf6a'], [48, '#ffffff'], [36, '#9a60ff'], [22, '#1a0a30'], [9, '#fff6d8']]) { x.fillStyle = col; x.beginPath(); x.ellipse(ex, ey, r, r * 0.85, 0.4, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let LUN = null;
function lunaraShared() {
  if (LUN) return LUN;
  const fur = ['#fbf6ea', '#efe4ff', '#e2d2ff'];
  const base = [ell(0.42, 0.42, 0.55, 28, 20), T(ell(0.3, 0.3, 0.32, 20, 14), [0, 0.02, 0.7])];
  for (let k = 0; k < 8; k++) base.push(T(ell(0.33 - k * 0.025, 0.31 - k * 0.025, 0.2, 24, 14), [0, -0.02 * k, -0.5 - k * 0.24]));
  const parts = base.map((g, i) => paint(g.clone(), fur[i % 3], 0.15));
  for (const g of base) parts.push(tufts(g, 1400, 0.09, (p, r) => [r < 0.5 ? '#ffffff' : r < 0.8 ? '#efe0ff' : '#d8c0ff', 0.25], (p, n) => n.clone().add(V3(0, 0.2, -0.9)), 7, 0.35));
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([V3(s * 0.2, -0.3, 0.2 - k * 0.22), V3(s * 0.55, -0.55, 0.3 - k * 0.3), V3(s * 0.7, -1.0, 0.1 - k * 0.3)]);
    parts.push(paint(new THREE.TubeGeometry(c, 12, 0.035, 6), '#cbb8e8', 0.1));
  }
  for (const s of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([V3(s * 0.12, 0.22, 0.88), V3(s * 0.5, 0.95, 1.25), V3(s * 0.95, 1.4, 1.15)]);
    parts.push(paint(new THREE.TubeGeometry(c, 20, 0.03, 6), '#e8d8a8', 0.3));
    for (let k = 0; k < 26; k++) { const p = c.getPointAt(0.1 + k / 30), L = 0.28 * Math.sin((k / 26) * Math.PI) + 0.05; for (const side of [-1, 1]) parts.push(paint(T(new THREE.BoxGeometry(0.012, L, 0.012), [p.x + side * 0.05, p.y - L * 0.3, p.z + side * 0.04], [0, 0, side * 0.9 * s]), '#f0e2b8', 0.35)); }
  }
  for (const s of [-1, 1]) parts.push(paint(T(ell(0.13, 0.13, 0.11, 16, 12), [s * 0.2, 0.08, 0.86]), '#ffe8a8', 0.9));
  parts.push(paint(T(new THREE.TorusGeometry(0.28, 0.025, 8, 40, Math.PI), [0, 0.42, 0.62], [0.3, 0, 0]), '#ffd880', 1.0));
  for (let k = 0; k < 5; k++) parts.push(paint(T(new THREE.OctahedronGeometry(0.05, 0), [(k - 2) * 0.12, 0.62 + (2 - Math.abs(k - 2)) * 0.06, 0.6], [0, 0, 0], [0.7, 1.8, 0.7]), '#fff6d0', 1.3));
  const bodyGeo = mergeGeometries(parts.map(prep));
  const wing = (fwd) => {
    const sh = new THREE.Shape(); sh.moveTo(0, 0);
    if (fwd) { sh.bezierCurveTo(1.2, 1.4, 3.1, 1.5, 3.6, 0.4); sh.bezierCurveTo(3.3, -0.6, 1.5, -0.9, 0, 0); }
    else { sh.bezierCurveTo(1.5, -0.2, 2.9, -1.2, 2.5, -2.9); sh.bezierCurveTo(2.35, -4.3, 1.95, -5.2, 1.75, -5.6); sh.bezierCurveTo(1.45, -3.7, 0.8, -1.1, 0, 0); }
    const g = new THREE.ShapeGeometry(sh, 160); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i); uv.setXY(i, X / 3.7, fwd ? 1 - (Z + 1) / 2.6 : 1 - (Z + 5.6) / 5.7); p.setY(i, Math.sin(X * 0.9) * 0.18 + Math.sin(X * 3 + Z * 2) * 0.02); }
    g.computeVertexNormals();
    const pts = sh.getSpacedPoints(220), fr = [];
    pts.forEach((q, i) => { if (i % 2) return; const L = 0.06 + Math.random() * 0.06; fr.push(prep(T(new THREE.BoxGeometry(0.008, 0.003, L), [q.x, Math.sin(q.x * 0.9) * 0.18, -q.y - L * 0.4]))); });
    return { g, fg: mergeGeometries(fr) };
  };
  LUN = { bodyGeo, wf: wing(true), wh: wing(false), texF: wingTex(false), texH: wingTex(true), bodyMat: glowMat({ roughness: 0.95 }) };
  return LUN;
}
function makeLunara() {
  const S = lunaraShared();
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  body.add(new THREE.Mesh(S.bodyGeo, S.bodyMat));
  const wings = [], mats = [];
  for (const s of [-1, 1]) for (const fwd of [1, 0]) {
    const W = fwd ? S.wf : S.wh, tx = fwd ? S.texF : S.texH;
    const m = new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: '#ffffff', emissiveIntensity: 0.22, side: THREE.DoubleSide, transparent: true, opacity: 0.96, depthWrite: false, roughness: 0.85 });
    const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0e0').multiplyScalar(1.3), transparent: true, opacity: 0.8, depthWrite: false });
    mats.push(m, fm);
    const piv = new THREE.Group(); piv.position.set(s * 0.25, 0.12, fwd ? 0.18 : -0.15); body.add(piv);
    const w = new THREE.Mesh(W.g, m), f = new THREE.Mesh(W.fg, fm);
    if (s < 0) { w.scale.x = -1; f.scale.x = -1; }
    piv.add(w, f); wings.push({ piv, s, fwd });
  }
  const halo = new THREE.Mesh(new THREE.SphereGeometry(4, 24, 16), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: add, uniforms: { uA: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uA; varying vec3 vN; varying vec3 vV; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); gl_FragColor=vec4(vec3(1.,0.9,0.75)*pow(f,4.)*0.15*uA,1.); }`,
  }));
  root.add(halo);
  const light = new THREE.PointLight('#ffe2b0', 0, 28, 1.3); root.add(light);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  root.scale.setScalar(0.9);
  return { root, body, wings, light, mats, halo };
}

// ---------------------------------------------------------------- the spells
export class GreatSpells {
  constructor(scene, parts, world) {
    this.scene = scene; this.parts = parts; this.world = world;
    this.rituals = []; this.holes = []; this.lunaras = [];
    this.beamGeo = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true).translate(0, 0.5, 0);
    lunaraShared();
  }
  busy(w) { return this.rituals.some(r => r.w === w); }
  ritual(w, kind, target) {
    const circle = ritualCircle(kind); this.scene.add(circle);
    const col = lightColumn(kind === 'io' ? '#fff0c8' : '#d090ff'); this.scene.add(col);
    let moon = null;
    if (kind === 'kore') {
      moon = new THREE.Group();
      moon.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4ff').multiplyScalar(3) })));
      const rm = new THREE.MeshBasicMaterial({ color: '#e090ff', transparent: true, opacity: 0.9, blending: add, depthWrite: false });
      for (let k = 0; k < 4; k++) moon.add(new THREE.Mesh(new THREE.TorusGeometry(0.15 + k * 0.1, 0.008, 6, 64), rm));
      moon.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
      this.scene.add(moon);
    }
    this.rituals.push({ w, kind, target, t: 0, dur: kind === 'io' ? 2.2 : 2.0, circle, col, moon, released: false });
  }
  update(dt, ctx) {
    const P = this.parts, cam = ctx.camera;
    for (let i = this.rituals.length - 1; i >= 0; i--) {
      const R = this.rituals[i]; R.t += dt; const t = R.t, w = R.w, io = R.kind === 'io';
      const gy = this.world.h(w.pos.x, w.pos.z);
      const inA = ease(t / 0.5), outA = 1 - ease((t - R.dur) / 0.9), a = inA * outA;
      w.ritualHold = t < R.dur ? 1 : 0;
      w.m.ritual = t < R.dur + 0.2 ? Math.min(1, t * 3) : Math.max(0, (w.m.ritual || 0) - dt * 3);
      R.circle.position.set(w.pos.x, gy + 0.06, w.pos.z); R.circle.scale.setScalar((io ? 3.6 : 3.2) * (0.6 + 0.4 * inA));
      R.circle.material.uniforms.uA.value = a;
      R.col.position.set(w.pos.x, gy, w.pos.z); R.col.scale.set(io ? 1.6 : 1.1, io ? 60 * ease(t / 1.6) : 6 * inA, io ? 1.6 : 1.1); R.col.material.uniforms.uA.value = a * (io ? 0.9 : 0.6);
      if (t < R.dur && Math.random() < dt * 70) {
        const ang = Math.random() * 6.28, r = 2.6 + Math.random() * 0.8;
        P.emit(w.pos.x + Math.cos(ang) * r, gy + 0.1, w.pos.z + Math.sin(ang) * r, -Math.sin(ang) * 2 - Math.cos(ang) * 0.8, 2 + Math.random() * 3, Math.cos(ang) * 2 - Math.sin(ang) * 0.8,
          io ? (Math.random() < 0.5 ? [1, 0.9, 0.6] : [0.6, 1, 0.55]) : (Math.random() < 0.6 ? COL.kore : [1, 0.75, 0.35]), 0.35, 1.2, 0.6);
      }
      if (io && t < R.dur && Math.random() < dt * 25) { const ang = Math.random() * 6.28, r = 1.5 + Math.random() * 2; P.emit(w.pos.x + Math.cos(ang) * r, gy + 0.05, w.pos.z + Math.sin(ang) * r, 0, 0.6, 0, Math.random() < 0.5 ? [0.55, 1, 0.5] : [1, 0.75, 0.9], 0.5, 1.5, 1.5); }
      if (R.moon) {
        const h1 = V3(), h2 = V3(); w.m.arms[1].hand.getWorldPosition(h1); w.m.arms[0].hand.getWorldPosition(h2); h1.lerp(h2, 0.5);
        R.moon.position.copy(h1).add(V3(0, 0.25 + ease((t - 0.8) / 1) * 1.2, 0));
        R.moon.children.forEach((c, k) => { if (k) { c.rotation.set(t * (1 + k * 0.4), t * (0.7 - k * 0.2), k); c.scale.setScalar(1 + ease((t - 0.8) / 1) * (k * 0.8)); } });
        R.moon.visible = t > 0.4 && t < R.dur;
      }
      if (!R.released && t >= R.dur) {
        R.released = true;
        if (io) { this.callLunara(w, R.target); P.burst(V3(w.pos.x, gy + 2, w.pos.z), [1, 0.95, 0.75], 90, 8, 0.5, 1.2, 4); }
        else {
          const from = R.moon ? R.moon.position.clone() : w.pos.clone().add(V3(0, 2, 0));
          P.burst(from, COL.kore, 60, 6, 0.4, 0.8);
          const tgt = R.target, pos = tgt && tgt.alive && tgt.alive() ? tgt.point() : w.pos.clone().add(V3(Math.sin(w.yaw) * 12, 2, Math.cos(w.yaw) * 12));
          this.sealedFate(pos, tgt, w, from);
        }
      }
      if (t > R.dur + 1) { this.scene.remove(R.circle); this.scene.remove(R.col); if (R.moon) this.scene.remove(R.moon); this.rituals.splice(i, 1); }
    }
    for (let i = this.holes.length - 1; i >= 0; i--) {
      const h = this.holes[i]; h.t += dt;
      if (h.target && h.target.alive && h.target.alive()) h.pos.lerp(h.target.point(), Math.min(1, dt * 3));
      const fly = ease(h.t / 0.8), t = h.t - 0.8;
      if (t < 0) {
        const p = h.from.clone().lerp(h.pos, fly); p.y += Math.sin(fly * Math.PI) * 2;
        h.g.position.copy(p);
        P.emit(p.x, p.y, p.z, 0, 0, 0, Math.random() < 0.5 ? COL.kore : [1, 0.75, 0.35], 0.5, 0.4);
        h.rings.forEach((r, k) => { r.scale.setScalar(0.3 + k * 0.1); r.rotation.set(h.t * 9 + k, h.t * 7, 0); });
        h.ringMat.opacity = 0.9;
        continue;
      }
      h.g.position.copy(h.pos);
      const big = h.target && h.target.big ? 2.2 : 1;
      const seal = clamp(t / 1.1), live = clamp((t - 1.1) / 0.5) * (1 - clamp((t - 6) / 0.8));
      const R = 1.5 * big * ease(live);
      h.rings.forEach((r, k) => { const s = (3.4 - k * 0.6) * (1 - ease(seal)) + 0.4; r.scale.setScalar(s * big); r.rotation.set(t * (1.3 + k), t * (0.9 - k * 0.4), k); });
      h.ringMat.opacity = 0.9 * (1 - clamp((t - 1.1) / 0.3));
      h.ball.scale.setScalar(Math.max(0.001, R)); h.ball.visible = R > 0.01;
      h.halo.scale.setScalar(Math.max(0.001, R)); h.halo.quaternion.copy(cam.quaternion); h.halo.material.uniforms.uA.value = live;
      h.disc.scale.setScalar(Math.max(0.001, R)); h.disc.rotation.z += dt * 0.6; h.disc.material.uniforms.uA.value = live;
      h.shade.scale.setScalar(Math.max(0.001, R * 6)); h.shade.material.uniforms.uA.value = live;
      h.dust.material.uniforms.uR.value = Math.max(0.3 * big, R); h.dust.material.uniforms.uA.value = Math.max(seal * 0.7, live) * (1 - clamp((t - 6) / 0.8)); h.dust.material.uniforms.uH.value = ctx.screenH;
      if (live > 0.2 && t < 6) {
        if (h.target && h.target.alive && h.target.alive()) ctx.great(h.target, 58 * dt, h.caster);
        for (const b of ctx.motes()) if (b.pos.distanceTo(h.pos) < 14) { b.pos.lerp(h.pos, Math.min(1, dt * 3)); if (b.pos.distanceTo(h.pos) < R + 0.5) b.life = 0; }
      }
      if (t > 6 && !h.burst) { h.burst = true; P.burst(h.pos, [1, 0.9, 0.7], 90, 9, 0.45, 0.9); P.ring(h.pos, COL.kore, 70, 0.5, 12, 0.5, 0.8); }
      if (t > 6.9) { this.scene.remove(h.g); this.holes.splice(i, 1); }
    }
    for (let i = this.lunaras.length - 1; i >= 0; i--) {
      const L = this.lunaras[i]; L.t += dt; const t = L.t, cp = L.caster.pos;
      L.ang += dt * 0.5;
      const desc = ease(t / 2.2), rise = ease((t - 13) / 2);
      const cx = cp.x + Math.cos(L.ang) * 7, cz = cp.z + Math.sin(L.ang) * 7, cy = this.world.h(cp.x, cp.z) + 7.5 + Math.sin(t * 1.7) * 0.8;
      const start = V3(cp.x, cy + 40, cp.z), goal = V3(cx, cy + rise * 45, cz);
      if (t < 2.2) L.root.position.copy(start.lerp(goal, desc)); else L.root.position.lerp(goal, Math.min(1, dt * 3));
      // face the way she flies: her head is +Z, she circles anticlockwise seen from above
      L.root.rotation.set(0, Math.atan2(-Math.sin(L.ang), Math.cos(L.ang)), 0); L.root.rotateZ(-0.25);
      const flap = Math.sin(t * 5.5) * 0.55;
      for (const w of L.wings) w.piv.rotation.z = w.s * (0.12 + flap * (w.fwd ? 1 : 0.85));
      L.body.rotation.x = Math.sin(t * 5.5 + 1) * 0.06;
      const fade = desc * (1 - rise);
      L.light.intensity = 40 * fade; L.halo.material.uniforms.uA.value = fade;
      for (const m of L.mats) m.opacity = (m.isMeshBasicMaterial ? 0.8 : 0.96) * fade;
      L.root.visible = fade > 0.02;
      if (Math.random() < dt * 40 * fade) { const p = L.root.position; P.emit(p.x + (Math.random() - 0.5) * 4, p.y + (Math.random() - 0.5), p.z + (Math.random() - 0.5) * 4, 0, -1.2, 0, Math.random() < 0.6 ? [1, 0.9, 0.65] : [0.85, 0.7, 1], 0.35, 1.8, 0.3); }
      if (fade > 0.5) ctx.mend(dt * 6);
      L.beamCd -= dt;
      for (const b of ctx.motes()) if (fade > 0.5 && b.pos.distanceTo(cp) < 14) { b.life = 0; P.burst(b.pos, [1, 0.9, 0.7], 12, 3, 0.3, 0.5); }
      const tg = L.target && L.target.alive && L.target.alive() ? L.target : ctx.findGreatTarget(cp, 90);
      if (fade > 0.8 && t < 13 && L.beamCd <= 0 && tg) {
        L.beamCd = 0.7;
        const from = L.root.position.clone(), to = tg.point();
        const beam = new THREE.Mesh(this.beamGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0d0').multiplyScalar(2.2), transparent: true, opacity: 0.9, blending: add, depthWrite: false }));
        const dir = to.clone().sub(from); beam.position.copy(from); beam.scale.set(0.16, dir.length(), 0.16); beam.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.normalize()); beam.frustumCulled = false;
        this.scene.add(beam); L.beams.push({ m: beam, t: 0 });
        P.burst(to, [1, 0.92, 0.7], 34, 6, 0.45, 0.9, 1);
        ctx.great(tg, 30, L.caster);
      }
      for (let k = L.beams.length - 1; k >= 0; k--) { const b = L.beams[k]; b.t += dt; b.m.material.opacity = 0.9 * (1 - b.t / 0.35); b.m.scale.x = b.m.scale.z = 0.16 * (1 + b.t * 2); if (b.t > 0.35) { this.scene.remove(b.m); b.m.material.dispose(); L.beams.splice(k, 1); } }
      if (t > 15.2) { this.scene.remove(L.root); for (const b of L.beams) this.scene.remove(b.m); this.lunaras.splice(i, 1); }
    }
  }
  sealedFate(pos, target, caster, from) {
    const h = holeParts(); h.g.position.copy(from || pos); this.scene.add(h.g);
    this.holes.push({ ...h, t: 0, pos: pos.clone(), from: (from || pos).clone(), target, caster });
  }
  callLunara(caster, target) {
    const L = makeLunara(); this.scene.add(L.root);
    L.root.position.copy(caster.pos).add(V3(0, 45, 0));
    this.lunaras.push({ ...L, t: 0, caster, target, beamCd: 1.0, ang: Math.random() * 6.28, beams: [] });
  }
}
