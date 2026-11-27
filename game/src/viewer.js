// Studio viewer for the witch models: plain backdrop like the reference sheets, or a night rig like the game.
import * as THREE from 'three';
import { makeWitch, animateWitch, witchReady } from './chars.js';

const q = new URLSearchParams(location.hash.slice(1));
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
document.body.style.margin = '0'; document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const night = q.get('light') === 'night';
scene.background = new THREE.Color(night ? '#1a1430' : '#3e283c');
const camera = new THREE.PerspectiveCamera(22, innerWidth / innerHeight, 0.1, 100);
if (night) {
  const moon = new THREE.DirectionalLight('#aab0ff', 1.6); moon.position.set(-40, 80, 30); scene.add(moon);
  scene.add(new THREE.HemisphereLight('#6a58c0', '#203a20', 1.1));
} else {
  const key = new THREE.DirectionalLight('#fff4e6', 2.6); key.position.set(2.5, 4, 5); scene.add(key);
  const back = new THREE.DirectionalLight('#c8d0ff', 1.2); back.position.set(-3, 3, -5); scene.add(back);
  scene.add(new THREE.HemisphereLight('#f0e4ea', '#5a4450', 1.5));
}
const W = {};
for (const k of ['io', 'kore']) {
  const t0 = performance.now(); const m = makeWitch(k); m.buildMs = performance.now() - t0; W[k] = m; scene.add(m.root); m.root.visible = false;
  if (night) { const lamp = new THREE.PointLight(k === 'io' ? '#ffd8b0' : '#f0c0ff', 4, 7, 1.5); lamp.position.set(0.4, 1.4, 1.6); m.root.add(lamp); }
}
let T0 = 0;
// opts: kinds 'io' | 'kore' | 'both', yaw (0 = front), pitch, dist, y (look height), apose, run, cast, t
window.view = (o = {}) => {
  const kinds = o.kinds === 'both' ? ['io', 'kore'] : [o.kinds || 'io'];
  for (const k in W) W[k].root.visible = kinds.includes(k);
  kinds.forEach((k, i) => {
    const w = W[k]; w.root.position.x = kinds.length > 1 ? (i ? -0.62 : 0.62) : 0; w.root.rotation.y = o.turn && kinds.length > 1 ? (i ? 0.25 : -0.25) : 0;
    w.phase = o.phase || 0; w.cast = o.cast || 0;
    animateWitch(w, 0.016, o.run || 0, !!o.air, o.t ?? T0);
    if (o.apose != null) { w.arms[0].sh.rotation.set(0, 0, -o.apose); w.arms[1].sh.rotation.set(0, 0, o.apose); w.arms[0].el.rotation.x = w.arms[1].el.rotation.x = 0; }
  });
  const yaw = o.yaw || 0, pitch = o.pitch || 0, d = o.dist || 7.6, y = o.y ?? 1.0;
  camera.fov = o.fov || 22; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  camera.position.set(Math.sin(yaw) * Math.cos(pitch) * d, y + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d);
  camera.lookAt(0, y, 0);
  renderer.info.reset(); renderer.render(scene, camera);
  return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
};
window.stats = () => Object.fromEntries(Object.entries(W).map(([k, w]) => { let meshes = 0, verts = 0; w.root.traverse(o => { if (o.isMesh) { meshes++; verts += o.geometry.attributes.position.count; } }); return [k, { tris: w.tris, meshes, verts, buildMs: Math.round(w.buildMs) }]; }));
window.W = W;
witchReady.then(() => { window.READY = true; });
// debug: show baked ambient occlusion only
window.aoView = on => { for (const k in W) W[k].root.traverse(o => { if (!o.isMesh) return; o.userData.m0 = o.userData.m0 || o.material; o.material = on ? (o.userData.mAo = o.userData.mAo || new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'attribute float ao; varying float v; void main(){ v = ao; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float v; void main(){ gl_FragColor = vec4(vec3(v), 1.0); }' })) : o.userData.m0; }); };
