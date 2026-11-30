// The bangle and charm viewer (play/gear-test.html#viewer): every model on a slow turntable, painted, with its numbers.
// The fit view (play/gear-test.html#fit, and the backdrop of the Gear screen test): both witches wearing them.
import * as THREE from 'three';
import { trinketKit, makeTrinket, trinketsReady, TRINKET_TEX } from './make.js';
import { LABEL, BANGLE_LOOKS, CHARM_NAMES, trinketForGear } from './trinkets.js';
import { BAKE } from './trinketbake.js';
import { DETAIL_TRIS } from './numbers.js';

function stage(bg = '#1a1024') {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  document.getElementById('game').appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(bg);
  scene.add(new THREE.HemisphereLight('#8a78d0', '#2a2030', 1.3));
  const key = new THREE.DirectionalLight('#fff0dc', 2.2); key.position.set(2, 3, 4); scene.add(key);
  const back = new THREE.DirectionalLight('#aab0ff', 1.4); back.position.set(-3, 2, -3); scene.add(back);
  return { renderer, scene };
}
export function startViewer() {
  TRINKET_TEX.size = 2048; // close-ups
  document.body.classList.add('viewer');
  const { renderer, scene } = stage();
  const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.002, 10);
  const K = trinketKit(), stand = new THREE.Group(); scene.add(stand);
  let cur = null, yaw = 0.5, pitch = 0.15, dist = 0.2, auto = true, clayOn = false; const tgt = new THREE.Vector3();
  const clay = new THREE.MeshStandardMaterial({ color: '#b9aeb4', roughness: 0.6, side: THREE.DoubleSide });
  function show(id, o = {}) {
    if (cur) stand.remove(cur.root);
    cur = makeTrinket(id); stand.add(cur.root);
    cur.root.traverse(m => { if (m.isMesh) m.material = clayOn ? clay : K.mat; });
    cur.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(cur.root), s = new THREE.Sphere(); b.getBoundingSphere(s);
    // charms: centre on the charm itself (the belt ring and thread run up from it); bangles on the ring
    cur.root.position.sub(s.center); dist = s.radius * 4.1; tgt.set(0, 0, 0);
    if (o.yaw !== undefined) { yaw = o.yaw; auto = false; } if (o.pitch !== undefined) pitch = o.pitch;
    const bangle = id.startsWith('bangle:');
    document.getElementById('vName').textContent = LABEL[id] || id;
    document.getElementById('vWho').textContent = bangle ? 'Bangle · one wrist model, this look' : 'Charm · hangs at the belt';
    const d = DETAIL_TRIS[id] || 0;
    document.getElementById('vNums').innerHTML = `<b>${cur.tris.toLocaleString()}</b> triangles in the game<br>${d ? `<b>${(d / 1e6).toFixed(2)} million</b> in the detail model it was baked from` : 'not baked yet'}`;
    for (const bt of document.querySelectorAll('#vList button')) bt.classList.toggle('on', bt.dataset.id === id);
  }
  function setClay(v) { clayOn = v; if (cur) cur.root.traverse(m => { if (m.isMesh) m.material = v ? clay : K.mat; }); }
  const list = document.getElementById('vList');
  for (const id of [...BANGLE_LOOKS.map(k => 'bangle:' + k), ...CHARM_NAMES.map(k => 'charm:' + k)]) { const bt = document.createElement('button'); bt.textContent = LABEL[id].replace(' Bangle', '').replace(' Charm', ''); bt.dataset.id = id; bt.onclick = () => show(id); list.appendChild(bt); }
  const kb = Math.round(JSON.stringify(BAKE).length / 1024);
  document.getElementById('vData').textContent = K.baked ? `All 24 share one painted sheet and its baked detail maps: ${(kb / 1024).toFixed(2)} MB of bake data.` : 'Not baked yet: painted sheet only.';
  let drag = null;
  renderer.domElement.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; auto = false; });
  addEventListener('pointerup', () => drag = null);
  addEventListener('pointermove', e => { if (!drag) return; yaw -= (e.clientX - drag.x) * 0.01; pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - drag.y) * 0.01)); drag = { x: e.clientX, y: e.clientY }; });
  addEventListener('wheel', e => { dist *= 1 + Math.sign(e.deltaY) * 0.1; });
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
  show('bangle:ember');
  const clock = new THREE.Timer();
  (function loop() { requestAnimationFrame(loop); clock.update(); const dt = Math.min(0.05, clock.getDelta()); if (auto) yaw += dt * 0.4;
    cam.position.set(tgt.x + Math.sin(yaw) * Math.cos(pitch) * dist, tgt.y + Math.sin(pitch) * dist, tgt.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.near = dist * 0.02; cam.updateProjectionMatrix(); cam.lookAt(tgt); renderer.render(scene, cam); })();
  window.__V = { show, setClay, ready: () => trinketsReady(), set: (y, p, d) => { yaw = y; pitch = p; if (d) dist *= d; auto = false; }, K, renderer, scene, cam };
}

// Both witches wearing their bangle and charm (and their blades). o.backdrop: quieter, behind the Gear screen test.
export async function startFit(o = {}) {
  const { makeWitch, animateWitch, witchReady } = await import('../chars.js');
  const { WitchTrinkets } = await import('./fit.js');
  const { WitchBlades } = await import('../blades/fit.js');
  if (!o.backdrop) { document.body.classList.add('viewer'); document.getElementById('vList').style.display = 'none'; }
  const { renderer, scene } = stage(o.backdrop ? '#140a1c' : '#1a1024');
  const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.02, 50);
  const W = {};
  for (const k of ['io', 'kore']) {
    const m = makeWitch(k); scene.add(m.root); m.root.position.x = k === 'io' ? -0.55 : 0.55;
    W[k] = { m, t: new WitchTrinkets(m, k), b: new WitchBlades(m, k) };
  }
  W.io.t.setBangle('boneBangle'); W.io.t.setCharm(null); W.kore.t.setBangle(null); W.kore.t.setCharm('moonLocket');
  await witchReady;
  const st = { yaw: 0, pitch: 0.1, dist: 4.2, y: 1.0, x: 0, t: 0, pose: null, hold: false };
  const F = window.__F = {
    W, scene, cam, renderer, set: v => Object.assign(st, v), pose: p => { st.pose = p; },
    bangle: (k, id) => W[k].t.setBangle(id), charm: (k, id) => W[k].t.setCharm(id), blade: (k, n) => W[k].b.setBlade(n),
    // look closely at one witch's wrist ('wrist') or belt ('belt'), from yaw, at d metres
    look: (k, where, yaw = 0, d = 0.5, pitch = 0.15) => { const m = W[k].m; m.root.updateMatrixWorld(true); const p = new THREE.Vector3(); (where === 'wrist' ? W[k].t.wrist : W[k].t.belt).getWorldPosition(p); if (where === 'belt') p.y -= 0.02; Object.assign(st, { x: p.x, y: p.y, z: p.z, yaw, dist: d, pitch }); },
    label: (a, b, c) => { document.getElementById('vName').textContent = a || ''; document.getElementById('vWho').textContent = b || ''; document.getElementById('vNums').innerHTML = c || ''; },
    ready: () => trinketsReady(),
  };
  if (o.onWear) o.onWear((who, slot, id, blade) => { if (slot === 'bangle') W[who].t.setBangle(id); if (slot === 'charm') W[who].t.setCharm(id); if (slot === 'blade' && blade) W[who].b.setBlade(blade); });
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
  const clock = new THREE.Timer();
  (function loop() { requestAnimationFrame(loop); clock.update(); const dt = Math.min(0.05, clock.getDelta()); st.t += dt;
    for (const k in W) { const m = W[k].m; if (!st.hold) animateWitch(m, dt, 0, false, st.t); if (st.pose) st.pose(m, k); W[k].t.update(dt, 0); }
    if (o.backdrop) st.yaw = Math.sin(st.t * 0.15) * 0.4;
    cam.position.set(st.x + Math.sin(st.yaw) * Math.cos(st.pitch) * st.dist, st.y + Math.sin(st.pitch) * st.dist, (st.z || 0) + Math.cos(st.yaw) * Math.cos(st.pitch) * st.dist); cam.near = Math.max(0.005, st.dist * 0.02); cam.updateProjectionMatrix(); cam.lookAt(st.x, st.y, st.z || 0); renderer.render(scene, cam); })();
  return F;
}
export { trinketForGear };
