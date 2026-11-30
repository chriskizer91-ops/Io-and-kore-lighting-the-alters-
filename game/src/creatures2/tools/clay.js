// Proof pictures for the bake (tools/clay.py): the source model (millions of triangles) beside the game model,
// plain and then wearing its baked normal map and shadowing. Grey clay, one light, the same camera for all three.
import * as THREE from 'three';
import { byKey } from '../catalog.js';
import { loadBaked, makeBaked } from '../common/runtime.js';
const deerCoat = c => async () => { const D = (await import('../common/deer.data.js')).default; return { default: { ...D, alb: D.coats[c] } }; }; // the deer body (slip deer)
const PROPS = { bell: () => import('../heartwood/bell.data.js'), antlers_grove: () => import('../heartwood/antlers_grove.data.js'), lamp: () => import('../bogmire/lamp.data.js'), deer_red: deerCoat('red'), deer_elk: deerCoat('elk'), deer_hart: deerCoat('hart') };
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(r.domElement);
const sc = new THREE.Scene(); sc.background = new THREE.Color('#2a2430');
const key = new THREE.DirectionalLight('#fff4e8', 2.8); key.position.set(3, 5, 4); sc.add(key); const rim = new THREE.DirectionalLight('#b8c4ff', 1.2); rim.position.set(-4, 2, -3); sc.add(rim); sc.add(new THREE.HemisphereLight('#e8e0f0', '#3a3040', 0.9));
const cam = new THREE.PerspectiveCamera(26, innerWidth / innerHeight, 0.005, 100);
let objs = [];
window.load = async (k) => {
  for (const o of objs) sc.remove(o); objs = [];
  const parts = await (await fetch(`file:///tmp/c2/bake/${k}/hi.json`)).json();
  const P = new Float32Array(await (await fetch(`file:///tmp/c2/bake/${k}/hi_pos.f32`)).arrayBuffer()), N = new Float32Array(await (await fetch(`file:///tmp/c2/bake/${k}/hi_nrm.f32`)).arrayBuffer());
  let ni = 0; for (const p of parts) ni += (p.W - 1) * (p.H - 1) * 6; const I = new Uint32Array(ni); let o = 0;
  for (const p of parts) for (let j = 0; j < p.H - 1; j++) for (let i = 0; i < p.W - 1; i++) { const a = p.off + j * p.W + i, b = a + 1, c = a + p.W, d = c + 1; I[o++] = a; I[o++] = b; I[o++] = c; I[o++] = b; I[o++] = d; I[o++] = c; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingBox();
  const clay = new THREE.MeshStandardMaterial({ color: '#bdb6b0', roughness: 0.7 });
  const hi = new THREE.Mesh(g, clay); hi.frustumCulled = false;
  const e = byKey[k]; const data = (await (e ? e.data() : PROPS[k]())).default, B = await loadBaked(data);
  await new Promise(res => setTimeout(res, 300));
  const lo = makeBaked(B, { clay: true }), plain = makeBaked(B, { clay: true });
  for (const m of Object.values(plain.mats)) { m.normalMap = null; m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'plainclay'; m.needsUpdate = true; }
  for (const m of Object.values(lo.mats)) m.needsUpdate = true;
  const bb = g.boundingBox, size = bb.getSize(new THREE.Vector3()), W = Math.max(size.x, size.z * 0.4) * 1.15;
  hi.position.x = -W; lo.root.position.x = W; plain.root.position.x = 0;
  for (const x of [hi, plain.root, lo.root]) { sc.add(x); objs.push(x); }
  window.FRAME = { c: bb.getCenter(new THREE.Vector3()), size, W, hiTris: I.length / 3, loTris: B.meta.tris };
  return window.FRAME;
};
window.shot = (yaw = 0.6, k = 1, focus = null) => { // focus: [x, y, z, dist] for a close look at one spot, three times
  const F = window.FRAME, c = F.c.clone(); const d = focus ? focus[3] : Math.max(F.size.y, F.W * 3 * 0.45) * 1.9 * k;
  if (focus) c.set(focus[0], focus[1], focus[2]);
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  cam.position.set(c.x + Math.sin(yaw) * d, c.y + d * 0.25, c.z + Math.cos(yaw) * d); cam.lookAt(c); r.render(sc, cam); return true;
};
window.view3 = (yaw, focus) => { // three side-by-side renders of one spot: source, plain, baked
  const F = window.FRAME, out = []; const save = objs.map(o => o.position.x);
  objs.forEach(o => o.position.x = 0);
  for (let i = 0; i < 3; i++) { objs.forEach((o, j) => o.visible = j === i); window.shot(yaw, 1, focus); out.push(r.domElement.toDataURL('image/jpeg', 0.9)); }
  objs.forEach((o, j) => { o.visible = true; o.position.x = save[j]; });
  return out;
};
window.READY = true;
