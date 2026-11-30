// The blade viewer (play/blades-test.html#viewer): every blade on a slow turntable, painted, with its numbers.
// Also shows Kore's Moon Sickle growing, and the blades fitted to both witches.
import * as THREE from 'three';
import { bladeKit, makeBlade, bladesReady, BLADE_TEX } from './make.js';
import { buildSickle } from './fit.js';
import { BAKE } from './bladebake.js';
import { BAKE as BAKE_MID } from './bladebake-mid.js';
import { BAKE as BAKE_FAR } from './bladebake-far.js';
import { DETAIL_TRIS } from './numbers.js';
import { BLADES } from './catalog.js';

// every blade in the catalogue (Kore's sickles at three growth stages), plus the sheath and the hook
const NAMES = {};
for (const [k, c] of Object.entries(BLADES)) {
  const who = (c.who === 'io' ? 'Io' : 'Kore') + (c.region === 1 ? ', Home Isle' : ', region ' + c.region) + ': ' + c.where;
  if (c.kind === 'sickle') { NAMES[k + '0'] = [c.label, who + ' (level 1)']; NAMES[k + '3'] = [c.label + ', growing', 'level 4: three haft segments']; NAMES[k + '6'] = [c.label + ', grown', 'level 7: six haft segments']; }
  else NAMES[k] = [c.label, who];
}
NAMES.sheath = ['Belt sheath', 'Io: every knife rests in it']; NAMES.hook = ['Back hook', 'Kore: her sickles and scythes hang on it'];
export function startViewer() {
  BLADE_TEX.size = 2048; // close-ups
  document.body.classList.add('viewer');
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  document.getElementById('game').appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a1024');
  scene.add(new THREE.HemisphereLight('#8a78d0', '#2a2030', 1.3));
  const key = new THREE.DirectionalLight('#fff0dc', 2.2); key.position.set(2, 3, 4); scene.add(key);
  const moon = new THREE.DirectionalLight('#aab0ff', 1.4); moon.position.set(-3, 2, -3); scene.add(moon);
  const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.01, 50);
  const K = bladeKit();
  const stand = new THREE.Group(); scene.add(stand);
  let cur = null, yaw = 0.5, pitch = 0.15, dist = 1, auto = true, clayOn = false; const tgt = new THREE.Vector3();
  const clay = new THREE.MeshStandardMaterial({ color: '#b9aeb4', roughness: 0.6, side: THREE.DoubleSide });
  function make(id) {
    const st = id.match(/^(.*?)(\d)$/); if (st && BLADES[st[1]] && BLADES[st[1]].kind === 'sickle') return buildSickle(+st[2], 'kore', st[1]);
    const c = BLADES[id], model = c ? c.model : id, who = c ? c.who : id === 'hook' ? 'kore' : 'io';
    const b = makeBlade(model, who); return { root: b.root, tris: b.tris, parts: [model] };
  }
  function show(id, o = {}) {
    if (cur) stand.remove(cur.root);
    cur = make(id); cur.id = id; stand.add(cur.root);
    cur.root.traverse(m => { if (m.isMesh) { m.userData.mat = m.userData.mat || m.material; m.material = clayOn ? clay : m.userData.mat; } });
    cur.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(cur.root), s = new THREE.Sphere(); b.getBoundingSphere(s);
    cur.root.position.sub(s.center); dist = s.radius * 4.1; tgt.set(0, 0, 0); if (o.yaw !== undefined) { yaw = o.yaw; auto = false; } if (o.pitch !== undefined) pitch = o.pitch;
    const [nm, who] = NAMES[id] || [id, ''];
    const detail = [...new Set(cur.parts)].reduce((a, p) => a + (DETAIL_TRIS[p] || 0), 0); // each baked part once (the haft segments share one bake)
    document.getElementById('vName').textContent = nm; document.getElementById('vWho').textContent = who;
    document.getElementById('vNums').innerHTML = `<b>${cur.tris.toLocaleString()}</b> triangles in the game<br><b>${(detail / 1e6).toFixed(2)} million</b> in the detail model it was baked from`;
    for (const bt of document.querySelectorAll('#vList button')) bt.classList.toggle('on', bt.dataset.id === id);
  }
  function setClay(v) { clayOn = v; if (cur) cur.root.traverse(m => { if (m.isMesh) m.material = v ? clay : m.userData.mat; }); }
  const list = document.getElementById('vList');
  for (const id of Object.keys(NAMES)) { const bt = document.createElement('button'); bt.textContent = NAMES[id][0].replace(/(Moon|Briar) Sickle, /, '$1, ').replace(' Knife', '').replace(' Scythe', ' Sc.'); bt.dataset.id = id; bt.onclick = () => show(id); list.appendChild(bt); }
  const bakeKB = Math.round((JSON.stringify(BAKE).length + JSON.stringify(BAKE_MID).length + JSON.stringify(BAKE_FAR).length) / 1024);
  document.getElementById('vData').textContent = K.baked ? `The blades share three painted sheets (Home Isle, regions 2 to 6, regions 7 to 11) and their baked detail maps: ${(bakeKB / 1024).toFixed(2)} MB of bake data in all.` : 'Not baked yet: painted sheet only.';
  let drag = null;
  renderer.domElement.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; auto = false; });
  addEventListener('pointerup', () => drag = null);
  addEventListener('pointermove', e => { if (!drag) return; yaw -= (e.clientX - drag.x) * 0.01; pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - drag.y) * 0.01)); drag = { x: e.clientX, y: e.clientY }; });
  addEventListener('wheel', e => { dist *= 1 + Math.sign(e.deltaY) * 0.1; });
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
  show('herbknife');
  const clock = new THREE.Timer();
  (function loop() { requestAnimationFrame(loop); clock.update(); const dt = Math.min(0.05, clock.getDelta()); if (auto) yaw += dt * 0.4;
    cam.position.set(tgt.x + Math.sin(yaw) * Math.cos(pitch) * dist, tgt.y + Math.sin(pitch) * dist, tgt.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(tgt); renderer.render(scene, cam); })();
  // close-ups: focus(mark, d) aims at one of the shown model's marks ('head', 'grip', 'tip'...) from d metres, or at [x, y, z]
  const focus = (m, d) => { if (!cur) return; cur.root.updateMatrixWorld(true); if (Array.isArray(m)) tgt.set(...m); else { const o = cur.root.getObjectByName('mk_' + m); if (o) o.getWorldPosition(tgt); } if (d) dist = d; auto = false; };
  window.__V = { show, setClay, focus, ready: () => bladesReady, set: (y, p, d) => { yaw = y; pitch = p; if (d) dist *= d; auto = false; }, K };
}

// The fit view (play/blades-test.html#fit): both witches wearing their blades, at rest or drawn.
export async function startFit() {
  const { makeWitch, animateWitch, witchReady } = await import('../chars.js');
  const { WitchBlades } = await import('./fit.js');
  document.body.classList.add('viewer'); document.getElementById('vList').style.display = 'none';
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  document.getElementById('game').appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a1024');
  scene.add(new THREE.HemisphereLight('#8a78d0', '#2a2030', 1.4));
  const key = new THREE.DirectionalLight('#fff0dc', 2.0); key.position.set(2, 3, 4); scene.add(key);
  const back = new THREE.DirectionalLight('#aab0ff', 1.4); back.position.set(-3, 2, -3); scene.add(back);
  const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.05, 50);
  const W = {};
  for (const k of ['io', 'kore']) { const m = makeWitch(k); scene.add(m.root); m.root.position.x = k === 'io' ? -0.55 : 0.55; W[k] = { m, b: new WitchBlades(m, k) }; }
  await witchReady;
  const st = { yaw: 0, pitch: 0.1, dist: 4.2, y: 1.0, x: 0, t: 0, pose: null };
  const F = window.__F = {
    W, set: o => Object.assign(st, o), draw: (k, v) => { const b = W[k].b; v ? b.draw() : b.sheathe(); }, blade: (k, n) => W[k].b.setBlade(n), level: (k, l) => W[k].b.setLevel(l),
    pose: p => { st.pose = p; },
    label: (a, b, c) => { document.getElementById('vName').textContent = a || ''; document.getElementById('vWho').textContent = b || ''; document.getElementById('vNums').innerHTML = c || ''; },
  };
  const clock = new THREE.Timer();
  (function loop() { requestAnimationFrame(loop); clock.update(); const dt = Math.min(0.05, clock.getDelta()); st.t += dt;
    for (const k in W) { const m = W[k].m; animateWitch(m, dt, 0, false, st.t); if (st.pose) st.pose(m, k); }
    cam.position.set(st.x + Math.sin(st.yaw) * Math.cos(st.pitch) * st.dist, st.y + Math.sin(st.pitch) * st.dist, Math.cos(st.yaw) * Math.cos(st.pitch) * st.dist); cam.lookAt(st.x, st.y, 0); renderer.render(scene, cam); })();
}
