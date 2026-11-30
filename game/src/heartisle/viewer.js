// The Heartisle's viewer page (play/heartisle-viewer.html, built by build.mjs): Hearthstone Keep's pieces one by one,
// the keep put together, and the greatest altar.
//   #piece-<name>           one piece, turning (near model)     -far, -clay (normal map and occlusion only), -close, -maps
//   #keep                   the whole keep on its site (the game's own placing, keep.js)
//   #altar / #altar-lit     the greatest altar, dark and lit
// Options after '?', joined by '&': game (the game's own exposure), a=<angle> (camera held still), r=, y=, ty=, cx=, cz=
import * as THREE from 'three';
import { U } from '../world.js';
import { bakedGeometry, bakedMaterial, bakedTextures } from '../edges/bake/baked.js';
import { PIECES } from './pieces.js';
import './scenes.js';

const W = innerWidth, H = innerHeight;
const [hashMain, hashOpt = ''] = location.hash.slice(1).split('?'), OPT = Object.fromEntries(hashOpt.split('&').filter(Boolean).map(kv => { const [k, v = '1'] = kv.split('='); return [k, v]; }));
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(W, H); renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = OPT.game ? 1.15 : 1.9; document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#14112a');
const camera = new THREE.PerspectiveCamera(45, W / H, 0.05, 4000);
U.uFogDensity.value = 0.0012; U.uRift.value = 0; for (const s of U.uSpire.value) s.w = 0;
const label = document.getElementById('label'), menu = document.getElementById('menu');
const fmt = n => Math.round(n).toLocaleString('en-GB'), mb = b => (b / 1048576).toFixed(2) + ' MB';
let orbit = { r: 6, y: 2, ty: 1, spin: 0.2, a: 0.6, cx: 0, cz: 0 };
const hash = hashMain || 'piece-' + Object.keys(PIECES)[0];
const ready = [];
function ground(r, col = '#1e2a1c') { const g = new THREE.CircleGeometry(r, 96); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col })); m.position.y = -0.02; scene.add(m); return m; }
function numbers(k) { const P = PIECES[k], m = P.data.meta; return `source model <b>${fmt(m.hiTris)}</b> triangles · game model near <b>${fmt(m.near)}</b> · far <b>${fmt(m.far)}</b> · <b>${mb(P.bytes)}</b> · ${m.texelsPerMetre} texels a metre`; }
for (const k of Object.keys(PIECES)) { const b = document.createElement('button'); b.textContent = PIECES[k].title.split(' (')[0]; if (hash === 'piece-' + k) b.className = 'on'; b.onclick = () => { location.hash = 'piece-' + k; location.reload(); }; menu.appendChild(b); }
for (const [h, t] of Object.entries(window.__EXTRA_MENU || {})) { const b = document.createElement('button'); b.textContent = t; if (hash === h) b.className = 'on'; b.onclick = () => { location.hash = h; location.reload(); }; menu.appendChild(b); }
if (OPT.nomenu) menu.style.display = 'none';
// on a phone: the list of pieces folds away behind one button, and the numbers behind a tap on the name
{ const pick = document.getElementById('pick'), lab = document.getElementById('label'); if (pick) { pick.onclick = () => menu.classList.toggle('open'); if (OPT.nomenu) pick.style.display = 'none'; } if (lab) lab.onclick = () => lab.classList.toggle('open'); }

if (hash.startsWith('piece-')) {
  let id = hash.slice(6), mode = ''; for (const m of ['close', 'clay', 'maps', 'far']) if (id.endsWith('-' + m)) { mode = m; id = id.slice(0, -m.length - 1); }
  const P = PIECES[id] || Object.values(PIECES)[0], D = P.data;
  if (mode === 'maps') {
    const T = bakedTextures(D); ready.push(T.ready); scene.background = new THREE.Color('#0d0816'); renderer.toneMapping = THREE.NoToneMapping;
    [[T.col, 'colour'], [T.nrm, 'normal map'], [T.mask, 'occlusion (red) and moss (green)']].forEach(([t], i) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ map: t })); q.position.set((i - 1) * 11, 5, 0); scene.add(q); });
    orbit = { r: 34, y: 5, ty: 5, spin: 0, a: Math.PI / 2, cx: 0, cz: 0 };
    label.innerHTML = `<b>${P.title}: the baked maps</b> (colour · normal · occlusion and moss)<br>${numbers(id)}`;
  } else {
    const lod = mode === 'far' ? 1 : 0, g = bakedGeometry(D, lod), mat = bakedMaterial(D, { clay: mode === 'clay' }), m = new THREE.Mesh(g, mat); ready.push(mat.userData.ready);
    scene.add(m);
    const bb = g.boundingBox, sz = new THREE.Vector3(), c = new THREE.Vector3(); bb.getSize(sz); bb.getCenter(c); const big = Math.max(sz.x, sz.y, sz.z);
    ground(big * 1.4);
    orbit = mode === 'close' ? { r: big * 0.22, y: sz.y * 0.45, ty: sz.y * 0.4, spin: 0.06, a: 1.1, cx: c.x, cz: c.z } : { r: big * 1.05, y: sz.y * 0.6 + big * 0.18, ty: sz.y * 0.35, spin: 0.15, a: 0.75, cx: c.x, cz: c.z };
    label.innerHTML = `<b>${P.title}</b>${mode ? ' (' + { far: 'far model', clay: 'clay: the normal map and occlusion only', close: 'up close', '': '' }[mode] + ')' : ''}<br>${numbers(id)}<br>drawn here: ${fmt(g.userData.tris)} triangles`;
  }
} else if (window.__SCENES && window.__SCENES[hash]) {
  const r = window.__SCENES[hash]({ scene, camera, renderer, OPT, ground, label, numbers }); if (r.orbit) orbit = { ...orbit, ...r.orbit }; if (r.ready) ready.push(...r.ready); if (r.update) window.__UPD = r.update;
}
for (const k of ['r', 'y', 'ty', 'a', 'cx', 'cz']) if (OPT[k] !== undefined) { orbit[k] = parseFloat(OPT[k]); if (k === 'a') orbit.spin = 0; }
const moon = new THREE.DirectionalLight('#aab0ff', 1.6); moon.position.copy(U.uMoonDir.value).multiplyScalar(100); scene.add(moon);
scene.add(new THREE.HemisphereLight('#6a58c0', '#203a20', 0.9));
const t0 = performance.now(); let last = t0;
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now(), t = (now - t0) / 1000, dt = Math.min(0.1, (now - last) / 1000); last = now; U.uTime.value = t;
  const a = orbit.a + t * orbit.spin;
  camera.position.set(orbit.cx + Math.cos(a) * orbit.r, orbit.y, orbit.cz + Math.sin(a) * orbit.r); camera.lookAt(orbit.cx, orbit.ty, orbit.cz); camera.updateMatrixWorld();
  U.uCam.value.copy(camera.position);
  if (window.__UPD) window.__UPD(dt, t);
  renderer.render(scene, camera);
}
frame();
window.__V = { scene, camera, PIECES, ready: false };
Promise.all(ready).then(() => setTimeout(() => { window.__V.ready = true; }, 400));
