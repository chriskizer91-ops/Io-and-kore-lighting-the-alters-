// Clay viewer for the altar skull's source model (helper page, not part of the game). Driven by skullview.py.
import * as THREE from 'three';
import { skullGrid, hornGrid, gridIndex } from './skullsrc.js';
import { skullGeometry, skullMaterial, skullReady, SKULL_META } from './skull.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight); document.body.appendChild(renderer.domElement);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#2c2030');
const key = new THREE.DirectionalLight('#fff4e6', 2.6); scene.add(key); const bk = new THREE.DirectionalLight('#b8c4ff', 1.3); scene.add(bk);
scene.add(new THREE.HemisphereLight('#e8e0f0', '#40303c', 0.9));
const cam = new THREE.PerspectiveCamera(24, innerWidth / innerHeight, 0.05, 50);
const grp = new THREE.Group(); scene.add(grp);
const clay = new THREE.MeshStandardMaterial({ color: '#c2b8bc', roughness: 0.78 });
function meshOf(g) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(g.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(g.nrm, 3));
  geo.setIndex(new THREE.BufferAttribute(gridIndex(g.nu, g.nv), 1)); return new THREE.Mesh(geo, clay);
}
window.build = (o = {}) => {
  const t0 = performance.now(); grp.clear(); let tris = 0;
  const s = skullGrid(o.nu || 256, o.nv || 192, !!o.micro); grp.add(meshOf(s)); tris += s.nu * s.nv * 2;
  if (o.horns !== false) for (const sd of [1, -1]) { const h = hornGrid(sd, o.hnu || 48, o.hnv || 300, !!o.micro); grp.add(meshOf(h)); tris += h.nu * h.nv * 2; }
  return { ms: Math.round(performance.now() - t0), tris };
};
// load a prebuilt mesh: { pos: Float32Array-like base64, ... } handed over as array buffers by the driver
window.loadRaw = (pos, nrm, idx) => { grp.clear(); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nrm), 3)); geo.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); grp.add(new THREE.Mesh(geo, clay)); return idx.byteLength / 12; };
window.view = (o = {}) => {
  const yaw = o.yaw || 0, pitch = o.pitch || 0, dist = o.dist || 3.2, tg = o.target || [0, 0.02, 0.08];
  cam.position.set(tg[0] + Math.sin(yaw) * Math.cos(pitch) * dist, tg[1] + Math.sin(pitch) * dist, tg[2] + Math.cos(yaw) * Math.cos(pitch) * dist); cam.up.set(0, Math.abs(pitch) > 1.5 ? 0 : 1, Math.abs(pitch) > 1.5 ? -1 : 0); cam.lookAt(tg[0], tg[1], tg[2]);
  key.position.copy(cam.position).add(new THREE.Vector3(1.5, 2.2, 0.5).applyQuaternion(cam.quaternion)); bk.position.copy(cam.position).multiplyScalar(-1).add(new THREE.Vector3(-2, 2, 0));
  grp.rotation.x = o.tilt || 0; clay.wireframe = !!o.wire; clay.flatShading = !!o.flat; clay.needsUpdate = true;
  renderer.render(scene, cam); return true;
};
// the in-game model: mode 'game' (colours + all maps), 'clay' (grey + normal map), 'flat' (grey, no maps), 'wire'
let loMats = null;
window.showLo = async (mode = 'game', lit = 0) => {
  grp.clear(); loMats = loMats || { game: skullMaterial(), clay: skullMaterial({ clay: true }), flat: clay, wire: new THREE.MeshBasicMaterial({ color: '#d8c8e0', wireframe: true }) };
  await skullReady; const m = new THREE.Mesh(skullGeometry(), loMats[mode]); grp.add(m);
  if (mode === 'wire') { const s = new THREE.Mesh(skullGeometry(), new THREE.MeshBasicMaterial({ color: '#2c2030', polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })); grp.add(s); }
  loMats.game.userData.glow.value = 0.35 + lit * 2.6; return SKULL_META.tris;
};
// the detailed source model, as written out by the bake
window.showHi = async (dir) => {
  const get = async (f) => (await fetch(dir + '/' + f)).arrayBuffer();
  const [p, n, i] = await Promise.all([get('hi_pos.f32'), get('hi_nrm.f32'), get('hi_idx.u32')]); return window.loadRaw(p, n, i);
};
window.night = (on) => { scene.background.set(on ? '#141024' : '#2c2030'); key.intensity = on ? 1.5 : 2.6; key.color.set(on ? '#aab0ff' : '#fff4e6'); bk.intensity = on ? 0.6 : 1.3; };
window.READY = true;
