// Detail bake for the witches. Runs in a browser page (helper/bake.html, driven by bake.py).
// 1. builds the in-game model and the high-detail source model (same code, more segments + sculpted micro detail)
// 2. transfers the source model's surface normals into the shared UV atlas as a tangent-space normal map
//    (painted relief such as embroidery is folded in from the atlas' height canvas)
// 3. computes ambient occlusion for every in-game vertex by testing it against the source model from many directions
import * as THREE from 'three';
import { LOD } from './wkit.js';
import { buildWitch } from './chars.js';

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1000, 1000); renderer.sortObjects = false;
document.body.appendChild(renderer.domElement);
renderer.getContext().getExtension('EXT_float_blend');
const cam = new THREE.Camera();
const VS_UV = `varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normal; gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0); }`;
const count = w => { let t = 0, v = 0; for (const m of w.meshes) { t += m.geometry.index.count / 3; v += m.geometry.attributes.position.count; } return { tris: t, verts: v, meshes: w.meshes.length }; };

function build(kind, K) {
  LOD.k = 1; LOD.hi = false; const lo = buildWitch(kind);
  LOD.k = K; LOD.hi = true; const hi = buildWitch(kind);
  LOD.k = 1; LOD.hi = false;
  lo.root.updateMatrixWorld(true); hi.root.updateMatrixWorld(true);
  return { lo, hi };
}
const keep = {};
window.bake = async (kind, S = 2048, K = 2.8, NDIR = 128, relief = 0.0007) => {
  const t0 = performance.now(), { lo, hi } = build(kind, K); keep[kind] = { lo, hi };
  const st = { lo: count(lo), hi: count(hi), buildMs: Math.round(performance.now() - t0) };
  const sLo = new THREE.Scene(), sHi = new THREE.Scene(); sLo.add(lo.root); sHi.add(hi.root);
  // ---- pass 1: source-model normals (mesh space) laid out in the atlas
  const rtHi = new THREE.WebGLRenderTarget(S, S, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const m1 = new THREE.ShaderMaterial({ vertexShader: VS_UV, fragmentShader: `varying vec3 vN; void main(){ gl_FragColor = vec4(normalize(vN), 1.0); }`, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
  sHi.overrideMaterial = m1; renderer.setRenderTarget(rtHi); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sHi, cam);
  // ---- painted relief
  const hc = document.createElement('canvas'); hc.width = hc.height = S; const cc = document.createElement('canvas'); cc.width = cc.height = S;
  lo.atlas.paint(cc.getContext('2d'), hc.getContext('2d'));
  const tH = new THREE.CanvasTexture(hc); tH.minFilter = tH.magFilter = THREE.LinearFilter; tH.generateMipmaps = false;
  // ---- pass 2: express them in the in-game model's tangent frame (the same frame three.js derives at run time)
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
        if (det < 1e-18 || abs(D) < 1e-18) { gl_FragColor = vec4(0.5, 0.5, 1.0, 1.0); return; }
        // relief painted on the atlas (gold thread, lace) as a height field
        float hx = (hgt(vec2(1., 0.)) - hgt(vec2(-1., 0.))) * 0.5, hy = (hgt(vec2(0., 1.)) - hgt(vec2(0., -1.))) * 0.5;
        vec3 gr = (hx * q1p + hy * q0p) / D;
        float gl = length(gr) * uRelief; if (gl > 1.2) gr *= 1.2 / gl;
        nh = normalize(nh - gr * uRelief);
        float sc = inversesqrt(det); mat3 tbn = mat3(q1p * sc, q0p * sc, N);
        vec3 m = normalize(inverse(tbn) * nh);
        if (m.z < 0.45) { m.z = 0.45; m.xy *= sqrt(1.0 - 0.45 * 0.45) / max(1e-5, length(m.xy)); }
        gl_FragColor = vec4(m.xy * 0.5 + 0.5, m.z, 1.0);
      }` });
  sLo.overrideMaterial = m2; renderer.setRenderTarget(rtN); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sLo, cam);
  const px = new Uint8Array(S * S * 4); renderer.readRenderTargetPixels(rtN, 0, 0, S, S, px);
  const oc = document.createElement('canvas'); oc.width = oc.height = S; const og = oc.getContext('2d'), id = og.createImageData(S, S);
  for (let y = 0; y < S; y++) id.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
  // keep coverage in a separate canvas so alpha never premultiplies the normal data
  const cov = document.createElement('canvas'); cov.width = cov.height = S; const cg = cov.getContext('2d'), cd = cg.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { const a = id.data[i * 4 + 3]; cd.data[i * 4] = cd.data[i * 4 + 1] = cd.data[i * 4 + 2] = a; cd.data[i * 4 + 3] = 255; id.data[i * 4 + 3] = 255; }
  og.putImageData(id, 0, 0); cg.putImageData(cd, 0, 0);
  // ---- ambient occlusion per in-game vertex, against the source model
  const nV = st.lo.verts, AW = 512, AH = Math.ceil(nV / AW), P = new Float32Array(nV * 3), Nn = new Float32Array(nV * 3), ix = new Float32Array(nV);
  { let o = 0; const v = new THREE.Vector3(), nm = new THREE.Matrix3();
    for (const m of lo.meshes) { const p = m.geometry.attributes.position, n = m.geometry.attributes.normal; nm.getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < p.count; i++, o++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); P.set([v.x, v.y, v.z], o * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); Nn.set([v.x, v.y, v.z], o * 3); ix[o] = o; } } }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(P, 3)); pg.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); pg.setAttribute('idx', new THREE.BufferAttribute(ix, 1));
  const DS = 1536, rtD = new THREE.WebGLRenderTarget(DS, DS, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
  const rtA = new THREE.WebGLRenderTarget(AW, AH, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const mD = new THREE.ShaderMaterial({ uniforms: { uL: { value: new THREE.Matrix4() }, uD: { value: new THREE.Vector3() } }, side: THREE.DoubleSide,
    vertexShader: `uniform mat4 uL; uniform vec3 uD; varying float vd; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vd = dot(w.xyz, uD); gl_Position = uL * w; }`,
    fragmentShader: `varying float vd; void main(){ gl_FragColor = vec4(vd, 0.0, 0.0, 1.0); }` });
  const mA = new THREE.ShaderMaterial({ uniforms: { uL: { value: new THREE.Matrix4() }, uD: { value: new THREE.Vector3() }, tD: { value: rtD.texture }, uA: { value: new THREE.Vector2(AW, AH) }, uW: { value: 1 }, uT: { value: 1 / DS } },
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false,
    vertexShader: `uniform mat4 uL; uniform vec3 uD; uniform vec2 uA; attribute float idx; varying vec3 vL; varying float vd; varying float vndl;
      void main(){ vec3 p = position + normal * 0.007; vec4 l = uL * vec4(p, 1.0); vL = l.xyz * 0.5 + 0.5; vd = dot(p, uD); vndl = max(0.0, dot(normal, uD));
        float x = mod(idx, uA.x), y = floor(idx / uA.x); gl_Position = vec4((vec2(x, y) + 0.5) / uA * 2.0 - 1.0, 0.0, 1.0); gl_PointSize = 1.0; }`,
    fragmentShader: `uniform sampler2D tD; uniform float uW, uT; varying vec3 vL; varying float vd; varying float vndl;
      void main(){ float vis = 0.0; for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i / 2) - 0.5, mod(float(i), 2.0) - 0.5) * uT * 1.5; vec4 d = texture2D(tD, vL.xy + o); vis += (d.a < 0.5 || vd >= d.r - 0.004) ? 0.25 : 0.0; }
        gl_FragColor = vec4(vis * vndl * uW, vndl * uW, 0.0, 1.0); }` });
  const pts = new THREE.Points(pg, mA); pts.frustumCulled = false; const sP = new THREE.Scene(); sP.add(pts);
  renderer.setRenderTarget(rtA); renderer.setClearColor(0x000000, 0); renderer.clear();
  const oCam = new THREE.OrthographicCamera(-1.45, 1.45, 1.45, -1.45, 0.1, 8), C = new THREE.Vector3(0, 1.0, 0), d = new THREE.Vector3(), L = new THREE.Matrix4();
  sHi.overrideMaterial = mD; renderer.autoClear = false;
  for (let i = 0; i < NDIR; i++) {
    const y = 1 - 2 * (i + 0.5) / NDIR, r = Math.sqrt(1 - y * y), a = i * 2.399963; d.set(Math.cos(a) * r, y, Math.sin(a) * r);
    oCam.position.copy(C).addScaledVector(d, 4); oCam.up.set(0, Math.abs(d.y) > 0.95 ? 0 : 1, Math.abs(d.y) > 0.95 ? 1 : 0); oCam.lookAt(C); oCam.updateMatrixWorld(true); oCam.updateProjectionMatrix();
    L.multiplyMatrices(oCam.projectionMatrix, oCam.matrixWorldInverse);
    mD.uniforms.uL.value.copy(L); mD.uniforms.uD.value.copy(d); mA.uniforms.uL.value.copy(L); mA.uniforms.uD.value.copy(d);
    mA.uniforms.uW.value = 0.3 + 0.7 * (0.5 + 0.5 * d.y); // sky counts for more than the ground
    renderer.setRenderTarget(rtD); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sHi, oCam);
    renderer.setRenderTarget(rtA); renderer.render(sP, cam);
    if (i % 16 === 0) await new Promise(r => setTimeout(r, 0));
  }
  renderer.autoClear = true;
  const ap = new Float32Array(AW * AH * 4); renderer.readRenderTargetPixels(rtA, 0, 0, AW, AH, ap);
  const ao = new Uint8Array(nV); let sum = 0;
  for (let i = 0; i < nV; i++) { const v = ap[i * 4 + 1] > 1e-4 ? ap[i * 4] / ap[i * 4 + 1] : 1; ao[i] = Math.round(255 * Math.min(1, Math.max(0, v))); sum += ao[i]; }
  let b = ''; for (let i = 0; i < nV; i += 8192) b += String.fromCharCode.apply(null, ao.subarray(i, i + 8192));
  sHi.overrideMaterial = null; sLo.overrideMaterial = null; renderer.setRenderTarget(null);
  st.aoMean = sum / nV / 255; st.ms = Math.round(performance.now() - t0); st.charts = lo.atlas.charts.map(c => [c.x, c.y, c.w, c.h]);
  return { normal: oc.toDataURL('image/png'), cover: cov.toDataURL('image/png'), height: hc.toDataURL('image/png'), color: cc.toDataURL('image/png'), ao: btoa(b), stats: st };
};
// clay render of the source model (proof of the sculpt) and of the in-game model
window.clay = (kind, which, yaw = 0, dist = 5.4, y = 0.98) => {
  const w = keep[kind][which], sc = new THREE.Scene(); sc.background = new THREE.Color('#3e283c');
  const key = new THREE.DirectionalLight('#fff4e6', 2.8); key.position.set(2.5, 4, 5); sc.add(key); const bk = new THREE.DirectionalLight('#c8d0ff', 1.4); bk.position.set(-3, 3, -5); sc.add(bk); sc.add(new THREE.HemisphereLight('#f0e4ea', '#5a4450', 1.2));
  const old = w.root.parent; sc.add(w.root); sc.overrideMaterial = new THREE.MeshStandardMaterial({ color: '#b9aeb4', roughness: 0.75, side: THREE.DoubleSide });
  const c = new THREE.PerspectiveCamera(22, 1, 0.1, 50); c.position.set(Math.sin(yaw) * dist, y, Math.cos(yaw) * dist); c.lookAt(0, y, 0);
  renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 1); renderer.render(sc, c); if (old) old.add(w.root);
  return renderer.domElement.toDataURL('image/png');
};
window.READY = true;
