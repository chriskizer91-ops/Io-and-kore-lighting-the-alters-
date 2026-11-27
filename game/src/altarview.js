// Quick studio for the altars (helper page, not part of the game): night light like the game, no world. Driven by altarview.py.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Altars } from './altars.js';
import { U, ALTARS } from './world.js';
import { skullReady } from './skull.js';

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight); document.body.appendChild(renderer.domElement);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#1b1838'); scene.fog = new THREE.FogExp2('#2b2550', 0.004);
const moon = new THREE.DirectionalLight('#aab0ff', 1.6); moon.position.copy(U.uMoonDir.value).multiplyScalar(100); scene.add(moon);
scene.add(new THREE.HemisphereLight('#6a58c0', '#203a20', 1.1));
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 400);
const t0 = performance.now();
const altars = new Altars(scene, { h: () => 0 }, { burst() { }, emit() { } });
const buildMs = performance.now() - t0;
altars.list.forEach((a, i) => { a.grp.position.set(i * 40, 0, 0); a.grp.rotation.y = 0; const g = new THREE.Mesh(new THREE.CircleGeometry(14, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#27402c', roughness: 1 })); g.position.set(i * 40, -0.02, 0); scene.add(g); });
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.42, 0.35, 1.05)); composer.addPass(new OutputPass());
window.stats = () => ({ buildMs: Math.round(buildMs), altars: altars.list.map(a => ({ name: a.name, kind: a.kind, tris: Math.round(a.tris), draws: a.draws, meshes: a.grp.children.filter(c => c.isMesh).length })) });
window.view = async (o = {}) => {
  await skullReady; const i = o.i || 0, a = altars.list[i], yaw = o.yaw || 0, pitch = o.pitch ?? 0.3, dist = o.dist || 7, tg = o.target || [0, 1.5, 0], t = o.t ?? 3;
  for (const b of altars.list) { b.kindled = !!o.lit && b === a; b.lit.value = b.kindled ? 1 : 0; b.grp.visible = b === a; }
  U.uTime.value = t; altars.update(0, t, { x: 1e6, z: 1e6 }, () => { }); a.grp.visible = true; a.light.intensity = a.kindled ? 3.2 : 0;
  camera.position.set(i * 40 + tg[0] + Math.sin(yaw) * Math.cos(pitch) * dist, tg[1] + Math.sin(pitch) * dist, tg[2] + Math.cos(yaw) * Math.cos(pitch) * dist); camera.lookAt(i * 40 + tg[0], tg[1], tg[2]);
  if (o.bloom === false) renderer.render(scene, camera); else composer.render(); return true;
};
window.READY = true;
