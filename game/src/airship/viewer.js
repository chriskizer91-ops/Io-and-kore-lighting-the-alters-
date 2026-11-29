// viewer.js: the airship's models on their own, to look at before they go into the game (play/airship-viewer.html).
// ?model=noi|ship|landing  &move=greet_bow  &yaw=0.6  &dist=3  &night=1   Drag to turn, wheel or pinch to come closer.
import * as THREE from 'three';
import { makeNoi } from './noi.js';
import { makeShip } from './ship.js';
import { makeLanding } from './landing.js';
const q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s);
const R = new THREE.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(2, devicePixelRatio)); R.setSize(innerWidth, innerHeight);
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; document.body.prepend(R.domElement);
const scene = new THREE.Scene(), night = q.get('night') === '1';
scene.background = new THREE.Color(night ? 0x120b22 : 0x3a3552);
const moon = new THREE.DirectionalLight(night ? '#aab0ff' : '#fff2e0', night ? 1.6 : 2.2); moon.position.set(3, 6, 4); scene.add(moon);
scene.add(new THREE.HemisphereLight(night ? '#6a58c0' : '#c8d0ff', night ? '#203a20' : '#3a3020', night ? 1.1 : 1.3));
const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: 0x2a3a26, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const cam = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.05, 500);
const MODELS = {
  noi: () => { const n = makeNoi(); n.root.position.set(0, 0, 0); return { obj: n.root, tris: n.tris, upd: (dt) => n.update(dt), look: [0, 1.15, 0], dist: 3.6, n }; },
  ship: () => { const s = makeShip(); s.root.position.set(0, 1.85, 0); s.plank(1); s.setPlankDrop(0); s.plank(1); s.charge(+(q.get('charge') || 0)); return { obj: s.root, tris: s.tris, upd: (dt, t) => s.update(dt, t), look: [0, 1.6, 0], dist: 13 }; },
  landing: () => { const l = makeLanding(); return { obj: l.root, tris: l.tris, upd: (dt) => l.update(dt), look: [0, 1.2, 0.2], dist: 4.2 }; },
};
let cur = null, yaw = +(q.get('yaw') || 0.6), pitch = +(q.get('pitch') || 0.12), dist = 0;
function show(name) {
  if (cur) scene.remove(cur.obj); cur = MODELS[name](); scene.add(cur.obj); dist = +(q.get('dist') || cur.dist);
  if (cur.n && q.get('move')) { if (q.get('move') === 'walk') cur.n.walk(true); else if (q.get('move') === 'talk') cur.n.talk(true); else cur.n.play(q.get('move')); }
  $('#info').textContent = { noi: 'Noi, the Grey Hat', ship: "Noi's airship (Coven's Skiff)", landing: 'Landing post and lamp' }[name] + ' · ' + Math.round(cur.tris).toLocaleString() + ' triangles';
  for (const b of document.querySelectorAll('#bar button')) b.classList.toggle('on', b.dataset.m === name);
  if (name === 'noi') for (const m of ['greet_bow', 'beckon', 'wave', 'talk']) { /* move buttons below */ }
}
for (const m of Object.keys(MODELS)) { const b = document.createElement('button'); b.dataset.m = m; b.textContent = { noi: 'Noi', ship: 'Airship', landing: 'Landing post' }[m]; b.onclick = () => show(m); $('#bar').appendChild(b); }
for (const mv of ['greet_bow', 'beckon', 'wave', 'nod', 'laugh']) { const b = document.createElement('button'); b.textContent = mv.replace('_', ' '); b.onclick = () => cur.n && cur.n.play(mv); $('#bar').appendChild(b); }
show(q.get('model') || 'noi');
let drag = null;
addEventListener('pointerdown', (e) => { if (e.target.tagName !== 'BUTTON') drag = { x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', (e) => { if (!drag) return; yaw -= (e.clientX - drag.x) * 0.008; pitch = Math.max(-0.3, Math.min(1.2, pitch + (e.clientY - drag.y) * 0.006)); drag = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => { drag = null; });
addEventListener('wheel', (e) => { dist *= 1 + Math.sign(e.deltaY) * 0.1; }, { passive: true });
addEventListener('resize', () => { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
const clock = new THREE.Timer(); let t = 0;
window.__V = { set: (y, p, d) => { yaw = y; pitch = p; dist = d; }, cur: () => cur, show };
(function loop() { requestAnimationFrame(loop); clock.update(); const dt = Math.min(0.05, clock.getDelta()); t += dt; cur.upd(dt, t);
  const L = new THREE.Vector3().fromArray(cur.look); if (q.get('ly')) L.y = +q.get('ly'); cam.position.set(L.x + Math.sin(yaw) * Math.cos(pitch) * dist, L.y + Math.sin(pitch) * dist, L.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(L);
  R.render(scene, cam); })();
window.__ready = true;
