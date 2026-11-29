// Detail bake for the blades (the same method as the witches' bake, ../bake.js). Runs in a browser page built by
// build.mjs (bake helper) and driven by bake.py.
// For each blade: build the very detailed source model (over a million triangles), lay its surface normals into the
// shared atlas, express them in the light game model's tangent frame (a normal map), and compute ambient occlusion
// for every game-model vertex by testing it against the source model from many directions.
import * as THREE from 'three';
import { LOD } from '../wkit.js';
import { buildBlades, MODELS, SHEET } from './models.js';

// detail level per model, chosen so every source model is over a million triangles (the first seven keep the levels
// they were baked at; every other model gets the smallest level that passes a million, checked after building)
export const DETAIL = { herbknife: 18, sheath: 26, sickle: 23, grip: 19, segment: 35, scythe: 13, hook: 26 };
const MILLION = 1.0e6;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1000, 1000); renderer.sortObjects = false;
document.body.appendChild(renderer.domElement);
renderer.getContext().getExtension('EXT_float_blend');
const cam = new THREE.Camera();
const VS_UV = `varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normal; gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0); }`;
const count = m => { let t = 0, v = 0; for (const x of m.meshes) { t += x.geometry.index.count / 3; v += x.geometry.attributes.position.count; } return { tris: t, verts: v, meshes: m.meshes.length }; };
let LO = null;

function clay(root, yaw, pitch, frame) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#3e283c');
  const key = new THREE.DirectionalLight('#fff4e6', 2.8); key.position.set(2.5, 4, 5); sc.add(key); const bk = new THREE.DirectionalLight('#c8d0ff', 1.4); bk.position.set(-3, 3, -5); sc.add(bk); sc.add(new THREE.HemisphereLight('#f0e4ea', '#5a4450', 1.2));
  const old = root.parent; sc.add(root); sc.overrideMaterial = new THREE.MeshStandardMaterial({ color: '#b9aeb4', roughness: 0.6, side: THREE.DoubleSide });
  const { c, r } = frame, d = r * 3.3;
  const pc = new THREE.PerspectiveCamera(32, 1, d * 0.05, d * 4); pc.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * d, c.y + Math.sin(pitch) * d, c.z + Math.cos(yaw) * Math.cos(pitch) * d); pc.lookAt(c);
  renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 1); renderer.render(sc, pc); if (old) old.add(root); else sc.remove(root);
  return renderer.domElement.toDataURL('image/png');
}
function frameOf(root) { root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(root), s = new THREE.Sphere(); b.getBoundingSphere(s); return { c: s.center.clone(), r: s.radius }; }

window.bake = async (sheet = 'home', S = 2048, NDIR = 128, relief = 0.00025) => {
  const t0 = performance.now();
  LO = buildBlades(() => [1, false], sheet);
  const st = { models: {} };
  const rtHi = new THREE.WebGLRenderTarget(S, S, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  renderer.setRenderTarget(rtHi); renderer.setClearColor(0x000000, 0); renderer.clear();
  const m1 = new THREE.ShaderMaterial({ vertexShader: VS_UV, fragmentShader: `varying vec3 vN; void main(){ gl_FragColor = vec4(normalize(vN), 1.0); }`, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
  const ao = {}, shots = {};
  for (const name of Object.keys(MODELS)) {
    if (SHEET[name] !== sheet) continue;
    const tm = performance.now(), loT = count(LO.models[name]).tris;
    let K = DETAIL[name] || Math.ceil(Math.sqrt(MILLION * 1.04 / loT)), HI = buildBlades(n => n === name ? [K, true] : [1, false], sheet);
    while (count(HI.models[name]).tris < MILLION) { for (const m of Object.values(HI.models)) for (const x of m.meshes) x.geometry.dispose(); K++; HI = buildBlades(n => n === name ? [K, true] : [1, false], sheet); }
    const lo = LO.models[name], hi = HI.models[name];
    lo.root.updateMatrixWorld(true); hi.root.updateMatrixWorld(true);
    const sHi = new THREE.Scene(); sHi.add(hi.root);
    // ---- pass 1: source normals into the atlas (no clear: charts never overlap)
    sHi.overrideMaterial = m1; renderer.setRenderTarget(rtHi); renderer.autoClear = false; renderer.render(sHi, cam); renderer.autoClear = true;
    // ---- ambient occlusion per game vertex against the source model
    const fr = frameOf(lo.root), nV = count(lo).verts, AW = 256, AH = Math.max(1, Math.ceil(nV / AW)), P = new Float32Array(nV * 3), Nn = new Float32Array(nV * 3), ix = new Float32Array(nV);
    { let o = 0; const v = new THREE.Vector3(), nm = new THREE.Matrix3();
      for (const m of lo.meshes) { const p = m.geometry.attributes.position, n = m.geometry.attributes.normal; nm.getNormalMatrix(m.matrixWorld);
        for (let i = 0; i < p.count; i++, o++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); P.set([v.x, v.y, v.z], o * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); Nn.set([v.x, v.y, v.z], o * 3); ix[o] = o; } } }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(P, 3)); pg.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); pg.setAttribute('idx', new THREE.BufferAttribute(ix, 1));
    const DS = 1536, rtD = new THREE.WebGLRenderTarget(DS, DS, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
    const rtA = new THREE.WebGLRenderTarget(AW, AH, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    const off = fr.r * 0.004; // push each test point a hair off its surface (scaled to the model)
    const mD = new THREE.ShaderMaterial({ uniforms: { uL: { value: new THREE.Matrix4() }, uD: { value: new THREE.Vector3() } }, side: THREE.DoubleSide,
      vertexShader: `uniform mat4 uL; uniform vec3 uD; varying float vd; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vd = dot(w.xyz, uD); gl_Position = uL * w; }`,
      fragmentShader: `varying float vd; void main(){ gl_FragColor = vec4(vd, 0.0, 0.0, 1.0); }` });
    const mA = new THREE.ShaderMaterial({ uniforms: { uL: { value: new THREE.Matrix4() }, uD: { value: new THREE.Vector3() }, tD: { value: rtD.texture }, uA: { value: new THREE.Vector2(AW, AH) }, uW: { value: 1 }, uT: { value: 1 / DS }, uOff: { value: off }, uEps: { value: fr.r * 0.003 } },
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false,
      vertexShader: `uniform mat4 uL; uniform vec3 uD; uniform vec2 uA; uniform float uOff; attribute float idx; varying vec3 vL; varying float vd; varying float vndl;
        void main(){ vec3 p = position + normal * uOff; vec4 l = uL * vec4(p, 1.0); vL = l.xyz * 0.5 + 0.5; vd = dot(p, uD); vndl = max(0.0, dot(normal, uD));
          float x = mod(idx, uA.x), y = floor(idx / uA.x); gl_Position = vec4((vec2(x, y) + 0.5) / uA * 2.0 - 1.0, 0.0, 1.0); gl_PointSize = 1.0; }`,
      fragmentShader: `uniform sampler2D tD; uniform float uW, uT, uEps; varying vec3 vL; varying float vd; varying float vndl;
        void main(){ float vis = 0.0; for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i / 2) - 0.5, mod(float(i), 2.0) - 0.5) * uT * 1.5; vec4 d = texture2D(tD, vL.xy + o); vis += (d.a < 0.5 || vd >= d.r - uEps) ? 0.25 : 0.0; }
          gl_FragColor = vec4(vis * vndl * uW, vndl * uW, 0.0, 1.0); }` });
    const pts = new THREE.Points(pg, mA); pts.frustumCulled = false; const sP = new THREE.Scene(); sP.add(pts);
    renderer.setRenderTarget(rtA); renderer.setClearColor(0x000000, 0); renderer.clear();
    const R = fr.r * 1.05, oCam = new THREE.OrthographicCamera(-R, R, R, -R, R * 0.05, R * 4), d = new THREE.Vector3(), L = new THREE.Matrix4();
    sHi.overrideMaterial = mD; renderer.autoClear = false;
    for (let i = 0; i < NDIR; i++) {
      const y = 1 - 2 * (i + 0.5) / NDIR, r = Math.sqrt(1 - y * y), a = i * 2.399963; d.set(Math.cos(a) * r, y, Math.sin(a) * r);
      oCam.position.copy(fr.c).addScaledVector(d, R * 2); oCam.up.set(0, Math.abs(d.y) > 0.95 ? 0 : 1, Math.abs(d.y) > 0.95 ? 1 : 0); oCam.lookAt(fr.c); oCam.updateMatrixWorld(true); oCam.updateProjectionMatrix();
      L.multiplyMatrices(oCam.projectionMatrix, oCam.matrixWorldInverse);
      mD.uniforms.uL.value.copy(L); mD.uniforms.uD.value.copy(d); mA.uniforms.uL.value.copy(L); mA.uniforms.uD.value.copy(d);
      mA.uniforms.uW.value = 0.4 + 0.6 * (0.5 + 0.5 * d.y);
      renderer.setRenderTarget(rtD); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sHi, oCam);
      renderer.setRenderTarget(rtA); renderer.render(sP, cam);
      if (i % 16 === 0) await new Promise(r => setTimeout(r, 0));
    }
    renderer.autoClear = true;
    const ap = new Float32Array(AW * AH * 4); renderer.readRenderTargetPixels(rtA, 0, 0, AW, AH, ap);
    const a8 = new Uint8Array(nV); let sum = 0;
    for (let i = 0; i < nV; i++) { const v = ap[i * 4 + 1] > 1e-4 ? ap[i * 4] / ap[i * 4 + 1] : 1; a8[i] = Math.round(255 * Math.min(1, Math.max(0, v))); sum += a8[i]; }
    let b = ''; for (let i = 0; i < nV; i += 8192) b += String.fromCharCode.apply(null, a8.subarray(i, i + 8192));
    ao[name] = btoa(b);
    sHi.overrideMaterial = null;
    // clay pictures: the source model and the game model, from the front and three-quarters
    shots[name] = { hi: [clay(hi.root, 0, 0.1, fr), clay(hi.root, 0.9, 0.35, fr)], lo: [clay(lo.root, 0, 0.1, fr), clay(lo.root, 0.9, 0.35, fr)] };
    st.models[name] = { sheet, lo: count(lo), hi: count(hi), detail: K, aoMean: +(sum / nV / 255).toFixed(3), ms: Math.round(performance.now() - tm) };
    for (const x of hi.meshes) x.geometry.dispose();
    rtD.dispose(); rtA.dispose(); pg.dispose(); mD.dispose(); mA.dispose();
    for (const [n, m] of Object.entries(HI.models)) if (n !== name) for (const x of m.meshes) x.geometry.dispose();
    await new Promise(r => setTimeout(r, 0));
  }
  // ---- painted relief + pass 2: the source normals in the game model's tangent frame
  const hc = document.createElement('canvas'); hc.width = hc.height = S; const cc = document.createElement('canvas'); cc.width = cc.height = S;
  LO.atlas.paint(cc.getContext('2d'), hc.getContext('2d'));
  const tH = new THREE.CanvasTexture(hc); tH.minFilter = tH.magFilter = THREE.LinearFilter; tH.generateMipmaps = false;
  const rtN = new THREE.WebGLRenderTarget(S, S, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const m2 = new THREE.ShaderMaterial({
    uniforms: { tHi: { value: rtHi.texture }, tH: { value: tH }, uS: { value: S }, uRelief: { value: relief } }, vertexShader: VS_UV, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    fragmentShader: `precision highp float; uniform sampler2D tHi, tH; uniform float uS, uRelief; varying vec3 vP; varying vec3 vN;
      float hgt(vec2 o){ return texture2D(tH, (gl_FragCoord.xy + o) / uS).r; }
      void main(){
        vec3 N = normalize(vN); vec3 q0 = dFdx(vP), q1 = dFdy(vP);
        vec3 q1p = cross(q1, N), q0p = cross(N, q0);
        float det = max(dot(q1p, q1p), dot(q0p, q0p));
        vec4 h = texture2D(tHi, gl_FragCoord.xy / uS);
        vec3 nh = h.a > 0.5 ? normalize(h.xyz) : N;
        if (dot(nh, N) < 0.0) nh = N;
        float D = dot(q0, q1p);
        if (det < 1e-24 || abs(D) < 1e-24) { gl_FragColor = vec4(0.5, 0.5, 1.0, 1.0); return; }
        float hx = (hgt(vec2(1., 0.)) - hgt(vec2(-1., 0.))) * 0.5, hy = (hgt(vec2(0., 1.)) - hgt(vec2(0., -1.))) * 0.5;
        vec3 gr = (hx * q1p + hy * q0p) / D;
        float gl = length(gr) * uRelief; if (gl > 1.2) gr *= 1.2 / gl;
        nh = normalize(nh - gr * uRelief);
        float sc = inversesqrt(det); mat3 tbn = mat3(q1p * sc, q0p * sc, N);
        vec3 m = normalize(inverse(tbn) * nh);
        if (m.z < 0.45) { m.z = 0.45; m.xy *= sqrt(1.0 - 0.45 * 0.45) / max(1e-5, length(m.xy)); }
        gl_FragColor = vec4(m.xy * 0.5 + 0.5, m.z, 1.0);
      }` });
  const sLo = new THREE.Scene(); for (const m of Object.values(LO.models)) { m.root.updateMatrixWorld(true); sLo.add(m.root); }
  sLo.overrideMaterial = m2; renderer.setRenderTarget(rtN); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sLo, cam);
  const px = new Uint8Array(S * S * 4); renderer.readRenderTargetPixels(rtN, 0, 0, S, S, px);
  const oc = document.createElement('canvas'); oc.width = oc.height = S; const og = oc.getContext('2d'), id = og.createImageData(S, S);
  for (let y = 0; y < S; y++) id.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
  const cov = document.createElement('canvas'); cov.width = cov.height = S; const cg = cov.getContext('2d'), cd = cg.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { const a = id.data[i * 4 + 3]; cd.data[i * 4] = cd.data[i * 4 + 1] = cd.data[i * 4 + 2] = a; cd.data[i * 4 + 3] = 255; id.data[i * 4 + 3] = 255; }
  og.putImageData(id, 0, 0); cg.putImageData(cd, 0, 0);
  sLo.overrideMaterial = null; renderer.setRenderTarget(null);
  st.ms = Math.round(performance.now() - t0); st.usedH = LO.atlas.usedH;
  return { normal: oc.toDataURL('image/png'), cover: cov.toDataURL('image/png'), height: hc.toDataURL('image/png'), color: cc.toDataURL('image/png'), ao, shots, stats: st };
};
window.READY = true;
