// The Heartisle's creatures viewer (play/creatures-heartisle.html; a copy of the creatures5 viewer, common/viewer5/main.js):
// every creature of the Heartisle,
// corrupted and freed, every move, by day and by night. A copy of viewer/main.js that lists only these three places
// (common/viewer5/build.mjs leaves the other places' models out of the file). Hash: #c=lynx&look=free&light=day&move=walk
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CATALOG as ALL, byKey, REGIONS as ALLR, BEAST_MOVES, MOVE_NAMES } from '../../catalog.js';
import { CLOCK } from '../../common/runtime.js';
import { build } from '../../index.js';
const MINE = ['heartisle'];
const REGIONS = Object.fromEntries(MINE.map(r => [r, ALLR[r]])), CATALOG = ALL.filter(e => MINE.includes(e.region));

const $ = s => document.querySelector(s);
const Q = new URLSearchParams(location.hash.slice(1));
const SHOT = Q.has('shot');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SHOT });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.02, 400);
const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.53; controls.enablePan = false;
const pmrem = new THREE.PMREMGenerator(renderer), envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;

// ---------------- light: the game's own night, or a soft day
const L = {
  moon: new THREE.DirectionalLight('#aab0ff', 1.6), hemiN: new THREE.HemisphereLight('#6a58c0', '#203a20', 1.1), lamp: new THREE.PointLight('#ffd8b0', 4, 7, 1.5),
  sun: new THREE.DirectionalLight('#fff1dc', 2.6), hemiD: new THREE.HemisphereLight('#cfe4ff', '#5a6a40', 1.25), fill: new THREE.DirectionalLight('#c8d4ff', 0.7),
};
L.moon.position.set(-40, 80, 30); L.sun.position.set(30, 50, 40); L.fill.position.set(-30, 20, -40);
for (const l of Object.values(L)) scene.add(l);
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uNight: { value: 1 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uNight; varying vec3 vD;
    float h(vec3 p){ p=fract(p*0.3183+.1)*17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    void main(){ float y = vD.y;
      vec3 day = mix(vec3(0.78,0.80,0.74), vec3(0.42,0.6,0.82), smoothstep(-0.05, 0.6, y));
      vec3 night = mix(vec3(0.09,0.05,0.13), vec3(0.025,0.015,0.05), smoothstep(-0.05, 0.7, y));
      vec3 g = floor(vD * 300.0); float s = step(0.996, h(g)) * smoothstep(0.0, 0.3, y);
      night += vec3(0.9, 0.85, 1.0) * s * 0.9;
      vec3 md = normalize(vec3(-0.45, 0.55, 0.7)); float m = smoothstep(0.9993, 0.9996, dot(vD, md)); night += vec3(1.0, 0.95, 0.85) * m * 1.6 + vec3(0.5,0.45,0.7) * pow(max(0.0, dot(vD, md)), 60.0) * 0.25;
      gl_FragColor = vec4(mix(day, night, uNight), 1.0); }`,
}));
scene.add(sky);
scene.fog = new THREE.Fog('#120a1c', 8, 40);

// ---------------- ground: moss and leaf litter, shallows, open water or black fen water
function noiseCanvas(c1, c2, seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = c1; x.fillRect(0, 0, 512, 512);
  let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) { x.globalAlpha = 0.05 + R() * 0.18; x.fillStyle = R() < 0.5 ? c2 : c1; const r = 1 + R() * 7; x.beginPath(); x.ellipse(R() * 512, R() * 512, r, r * (0.4 + R()), R() * 3, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const GROUND = {
  heartwood: noiseCanvas('#3a4a26', '#5a4a2e', 3), northwood: noiseCanvas('#2a3020', '#4a3826', 4), harvest: noiseCanvas('#6a6838', '#8c7a44', 6), stormwall: noiseCanvas('#5a5a60', '#36363e', 8), heartisle: noiseCanvas('#3a4a2a', '#56603a', 11), stone: noiseCanvas('#4a4652', '#2e2c36', 9),
};
const groundMat = new THREE.MeshStandardMaterial({ map: GROUND.heartwood, roughness: 0.95 });
const ground = new THREE.Mesh(new THREE.CircleGeometry(1, 96), groundMat); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const waterU = { uTime: CLOCK, uNight: { value: 1 }, uDeep: { value: 0 }, uR: { value: 1 }, uTint: { value: new THREE.Color('#2a5a66') } };
const water = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: waterU,
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uTime, uNight, uDeep, uR; uniform vec3 uTint; varying vec3 vW;
    void main(){ vec2 p = vW.xz; float r = length(p);
      float w = sin(p.x*7.0+uTime*1.3)*0.5 + sin(p.y*9.0-uTime*1.1)*0.5 + sin((p.x+p.y)*15.0+uTime*2.0)*0.25;
      vec3 V = normalize(cameraPosition - vW); vec3 n = normalize(vec3(w*0.04, 1.0, w*0.03)); float fr = pow(1.0 - max(0.0, dot(V, n)), 3.0);
      vec3 day = mix(uTint, vec3(0.75,0.85,0.95), fr*0.8); vec3 night = mix(uTint*0.28, vec3(0.34,0.3,0.55), fr*0.7);
      vec3 c = mix(day, night, uNight);
      float a = mix(0.42, 0.82, uDeep) + fr * 0.3; a *= smoothstep(1.0, 0.86, r / uR);   // (the water's edge at the disc's own size, so a great beast gets a wide pool)
      float glint = pow(max(0.0, dot(reflect(-V, n), normalize(vec3(-0.4, 0.6, 0.65)))), 80.0) * (uNight > 0.5 ? 0.6 : 1.2);
      gl_FragColor = vec4(c + glint, a); }`,
}));
water.rotation.x = -Math.PI / 2; water.renderOrder = 2; scene.add(water);
let lightMode = Q.get('light') || 'night';
function setLight(m) {
  lightMode = m; const night = m === 'night';
  L.moon.visible = L.hemiN.visible = L.lamp.visible = night; L.sun.visible = L.hemiD.visible = L.fill.visible = !night;
  sky.material.uniforms.uNight.value = night ? 1 : 0; waterU.uNight.value = night ? 1 : 0;
  scene.fog.color.set(night ? '#120a1c' : '#b8c4c0'); scene.environmentIntensity = night ? 0.12 : 0.55;
  renderer.toneMappingExposure = night ? 1.15 : 1.0;
  $('#light').textContent = night ? '☾' : '☀'; $('#light').setAttribute('aria-label', night ? 'Night (tap for day)' : 'Day (tap for night)');
}

// ---------------- the creature
let cur = null, curE = null, look = Q.get('look') === 'free' ? 'free' : 'cursed', move = 'idle', frozen = null;
async function show(key) {
  const e = byKey[key] || CATALOG[0];
  $('#msg').classList.remove('gone'); $('#msg').textContent = 'Waking the ' + e.name.toLowerCase() + '…';
  if (cur) { scene.remove(cur.root); cur.dispose && cur.dispose(); }
  cur = null; curE = e;
  // pictures: the same moment every time (the owl, for one, looks round at random otherwise)
  const inst = await build(SHOT && e.P ? { ...e, P: { seed: 2.96, ...e.P } } : e, { scene });
  if (curE !== e) return; cur = inst; scene.add(inst.root);
  const S = curView = autoView(e, inst), R = Math.max(3, S.dist * 2.4);
  ground.scale.setScalar(R); water.scale.setScalar(R); waterU.uR.value = R;
  groundMat.map = (e.ground === 'stone' ? GROUND.stone : GROUND[e.region]) || GROUND.heartwood; groundMat.map.repeat.set(R / 1.5, R / 1.5); groundMat.needsUpdate = true;
  const g = e.ground === 'stone' ? 'land' : e.ground || 'land'; water.visible = g !== 'land'; water.position.y = g === 'shallows' ? (e.waterY ?? 0.07) : g === 'water' || g === 'fen' ? (e.waterY ?? 0) : 0;
  ground.position.y = g === 'water' || g === 'fen' ? -(e.depth ?? 0.9) : 0;
  waterU.uDeep.value = g === 'shallows' ? 0 : g === 'water' ? (e.region === 'heartisle' ? 0.95 : -0.25) : 0.5;   // (the Heartisle's sea: dark, the swans' feet out of sight) waterU.uTint.value.set(e.region === 'heartisle' ? '#1e3a4a' : e.region === 'stormwall' ? '#24485a' : e.region === 'harvest' ? '#3a5a4a' : '#2a4a3a');
  scene.fog.near = S.dist * 2; scene.fog.far = S.dist * 9;
  controls.target.set(0, S.y, 0); controls.minDistance = S.dist * 0.25; controls.maxDistance = S.dist * 3;
  if (!SHOT || !camSet) camTo(S.yaw ?? 0.9, S.pitch ?? 0.12, 1);
  L.lamp.position.set(S.dist * 0.5, S.y + S.dist * 0.4, S.dist * 0.9); L.lamp.distance = S.dist * 4; L.lamp.intensity = 4 * (S.dist / 2.6) ** 1.5; // the same light on a mouse as on a mare
  setLook(look); playMove(Q.get('move') && !SHOT ? Q.get('move') : 'idle');
  buildMoves(); $('#name').textContent = e.name; $('#sub').textContent = REGIONS[e.region] + (e.kind === 'gnaw' ? (e.great ? ' · great Gnaw' : ' · the Gnaw') : e.great ? ' · great beast' : '');
  if (inst.missing) { $('#msg').textContent = e.note; } else $('#msg').classList.add('gone');
  const ln = e.lookNames || ['Corrupted', 'Freed']; const sb = document.querySelectorAll('.seg button'); sb[0].textContent = ln[0]; sb[1].textContent = ln[1];
  history.replaceState(null, '', '#c=' + e.key + (look === 'free' ? '&look=free' : '') + (lightMode === 'day' ? '&light=day' : ''));
  fillInfo();
  return inst;
}
let camSet = false, curView = null;
// frame the creature from its own size (the catalog's view only adds yaw/pitch)
function autoView(e, inst) {
  const asp = innerWidth / innerHeight, port = asp < 1 ? Math.min(2.2, 1.05 / asp) : 1; // a tall phone screen needs the camera further back
  if (e.view && e.view.fixed) return e.view.auto ? e.view : { ...e.view, dist: e.view.dist * port };
  inst.root.updateMatrixWorld(true); const box = new THREE.Box3();
  inst.root.traverse(o => { if (o.isMesh && o.visible && !o.userData.noFrame) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); box.union(b); } });
  if (box.isEmpty()) box.set(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 1, 0.5));
  const sz = box.getSize(new THREE.Vector3()), h = Math.max(sz.y, sz.z * 0.8, sz.x * 0.8, 0.05);
  const lift = (e.P && e.P.fly ? e.P.fly : 0) * (e.scale || 1), T = Math.tan(16 * Math.PI / 180);
  const up = e.P && e.P.thanks === 'stand' ? 1.6 : 1; // room for a beast that sits up on its hind legs
  const dv = sz.y * 1.25 * up / (2 * T), dh = Math.max(sz.x, sz.z) * 1.1 / (2 * T * asp);
  e.view = { ...(e.view || {}), dist: Math.max(Math.max(h * 2.25, dv, dh) * (asp < 1 ? 1.15 : 1), 0.12) * (e.viewK || 1), y: box.min.y + sz.y * 0.5 * up + lift, auto: true, fixed: true };
  return e.view;
}
function camTo(yaw, pitch, k = 1) { const S = curView, d = S.dist * k; camera.position.set(Math.sin(yaw) * Math.cos(pitch) * d, S.y + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d); controls.target.set(0, S.y, 0); controls.update(); }
function setLook(l) { look = l; if (cur) cur.setLook(l === 'cursed'); for (const b of document.querySelectorAll('.seg button')) b.setAttribute('aria-pressed', b.dataset.look === l); }
function playMove(m) {
  move = m; if (!cur) return; cur.play(m);
  if (m === 'thanks') setLook('free'); if (m === 'calmed' || m === 'cutloose') setLook('cursed');
  for (const c of document.querySelectorAll('.chip')) c.setAttribute('aria-pressed', c.dataset.move === m);
}
function buildMoves() {
  const box = $('#moves'); box.innerHTML = '';
  const list = curE.moves || BEAST_MOVES;
  $('.seg').classList.toggle('gone', !!curE.needs);
  for (const m of list) { const b = document.createElement('button'); b.className = 'chip'; b.dataset.move = m; b.textContent = (curE.names && curE.names[m]) || MOVE_NAMES[m] || m; b.onclick = () => playMove(m); box.appendChild(b); }
}
function fillInfo() {
  const e = curE, i = cur.info, mb = (i.kb / 1024).toFixed(2);
  $('#iName').textContent = e.name;
  const rows = [['Place', REGIONS[e.region]], i.height ? ['Height', i.height < 1 ? `${Math.round(i.height * 100)} cm` : `${i.height.toFixed(1)} m`] : null, i.tris ? ['Game model', `${Math.round(i.tris).toLocaleString()} triangles`] : null, i.hiTris ? ['Baked from', `${(i.hiTris / 1e6).toFixed(1)} million triangles`] : null, i.kb ? ['Size', `${mb} MB`] : null, ['Made', e.made], [e.kind === 'gnaw' ? 'Cut loose' : 'Calmed', e.calm], e.thanks ? ['Thank-you', e.thanks] : null, e.wild ? ['Wild life', e.wild] : null].filter(Boolean);
  $('#iStats').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  $('#iNote').textContent = e.note || '';
}
function fillList() {
  const box = $('#list'); box.innerHTML = '';
  for (const [r, title] of Object.entries(REGIONS)) {
    const h = document.createElement('h3'); h.textContent = title; box.appendChild(h);
    for (const e of CATALOG.filter(x => x.region === r)) {
      const b = document.createElement('button'); b.className = e.kind === 'gnaw' ? 'gnaw' : ''; b.innerHTML = `<b>${e.name}</b><small>${e.needs ? 'from Coven' : e.kind === 'gnaw' ? (e.great ? 'great Gnaw' : 'Gnaw') : e.great ? 'great beast' : e.made.startsWith('New') ? 'new' : e.made.startsWith('Reuse') ? 'reused' : 'recolour'}</small>`;
      b.setAttribute('aria-current', curE && curE.key === e.key); b.onclick = () => { $('#listSheet').classList.add('gone'); show(e.key); }; box.appendChild(b);
    }
  }
}
$('#who').onclick = () => { fillList(); $('#listSheet').classList.remove('gone'); };
$('#info').onclick = () => $('#infoSheet').classList.toggle('gone');
$('#light').onclick = () => setLight(lightMode === 'night' ? 'day' : 'night');
for (const b of document.querySelectorAll('.seg button')) b.onclick = () => setLook(b.dataset.look);
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('.sheet').classList.add('gone');
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// ---------------- loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (frozen === null) { CLOCK.value += dt; if (cur) cur.update(dt); }
  controls.update(); renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
setLight(lightMode);
show(Q.get('c') || CATALOG[0].key).then(() => { window.READY = true; });
requestAnimationFrame(frame);

// ---------------- for the picture scripts: V.show(key), V.look('free'), V.light('day'), V.pose(move, t), V.cam(yaw, pitch, k)
window.V = {
  show: async k => { await show(k); return { ...cur.info, name: curE.name }; },
  look: l => setLook(l), light: m => setLight(m), move: m => playMove(m),
  pose: (m, t) => { // jump a move to time t and hold it there
    frozen = t; cur.play(m); if (m === 'thanks') setLook('free');
    const step = 1 / 30; let tt = 0; while (tt < t) { CLOCK.value += step; cur.update(step); tt += step; }
    renderer.render(scene, camera);
  },
  run: () => { frozen = null; },
  cam: (yaw, pitch, k) => { camSet = true; camTo(yaw, pitch, k); renderer.render(scene, camera); },
  list: () => CATALOG.map(e => ({ key: e.key, name: e.name, region: e.region, kind: e.kind, moves: e.moves || BEAST_MOVES })),
  stats: () => ({ ...cur.info, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
  render: () => renderer.render(scene, camera),
  P: (k, patch) => Object.assign(byKey[k].P, patch),   // (tests: try a body-plan setting without rebuilding)
  cur: () => cur, scene, camera, THREE, entry: k => byKey[k],
};
