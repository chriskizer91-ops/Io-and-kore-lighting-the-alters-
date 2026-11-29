// Altar Workshop: build an altar from pieces, placed freely on any surface.
// The world is reduced to one small clearing so the frame budget goes to the altar: moonlight with soft shadows,
// candle lights gathered from every flame, bloom, and full-resolution rendering.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { kitMaterials, pieceGeometry, pieceInstance, animateSpins, KIT } from '../altars.js';
import { U } from '../world.js';
import { PIECES, CATS, BY_ID, defaultOpts, builderFor } from './pieces.js';
import { skullGeometry } from '../skull.js';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, DEG = Math.PI / 180, UP = V(0, 1, 0);
const AREA = 6.5;             // how far from the middle pieces may go (metres)
const SAVE_KEY = 'altar-workshop.v1';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(() => r()));

export function clearingY(x, z) { const r = Math.hypot(x, z), hill = KIT.sst(9, 40, r); return hill * (6 * (KIT.n3(x * 0.04, 0, z * 0.04) + 0.6) + 12 * KIT.sst(60, 120, r)) + 0.04 * KIT.n3(x * 2, 1, z * 2) * KIT.sst(2, 6, r); }

const TEMPLATE = `<style>
  #root { --ink: #f3e6d6; --muted: #b9aac4; --gold: #e2b86e; --panel: rgba(22, 16, 32, 0.82); --edge: rgba(226, 184, 110, 0.22); --sel: rgba(226, 184, 110, 0.9);
    --serif: 'Cormorant Garamond', Georgia, serif; --sans: 'Inter', system-ui, sans-serif; }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  #root { position: fixed; inset: 0; overflow: hidden; background: #120e1c; color: var(--ink); font-family: var(--sans); font-size: 16px; line-height: normal; text-align: left; }
  button { font: inherit; color: inherit; cursor: pointer; border: 0; background: none; }
  #view { position: fixed; inset: 0; touch-action: none; outline: none; }
  #view canvas { display: block; }
  .gone { display: none !important; }
  .glass { background: var(--panel); border: 1px solid var(--edge); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); box-shadow: 0 10px 34px rgba(5, 3, 10, 0.5); }

  /* top bar */
  #top { position: fixed; top: max(12px, env(safe-area-inset-top)); left: 12px; right: 12px; display: flex; align-items: flex-start; justify-content: space-between; pointer-events: none; z-index: 5; }
  #top > * { pointer-events: auto; }
  #brand { padding: 8px 14px 9px; border-radius: 14px; }
  #brand h1 { margin: 0; font: 600 21px/1 var(--serif); letter-spacing: 0.01em; color: #f6dfbc; }
  #slotBtn { margin-top: 4px; font-size: 12px; color: var(--muted); display: inline-flex; gap: 6px; align-items: center; }
  #slotBtn b { color: var(--ink); font-weight: 600; }
  #count { font-size: 11px; color: #8f82a0; margin-top: 3px; }
  #tools { display: flex; gap: 6px; }
  .ib { width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; font-size: 17px; }
  .ib:hover { border-color: var(--sel); }
  .ib:disabled { opacity: 0.35; }
  .ib.on { background: rgba(226, 184, 110, 0.22); border-color: var(--sel); }

  /* the tray */
  #tray { position: fixed; left: 50%; transform: translateX(-50%); bottom: max(10px, env(safe-area-inset-bottom)); width: min(980px, calc(100% - 20px)); border-radius: 18px; padding: 8px 8px 10px; z-index: 5; }
  #cats { display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; padding: 2px 2px 8px; }
  #cats::-webkit-scrollbar, #thumbs::-webkit-scrollbar { display: none; }
  .cat { flex: none; padding: 6px 12px; border-radius: 99px; font-size: 12.5px; color: var(--muted); white-space: nowrap; }
  .cat.on { background: rgba(226, 184, 110, 0.18); color: var(--ink); box-shadow: inset 0 0 0 1px var(--edge); }
  #hideTray { margin-left: auto; flex: none; color: var(--muted); padding: 6px 10px; font-size: 12px; }
  #thumbs { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; padding: 0 2px; }
  .th { flex: none; width: 92px; border-radius: 12px; padding: 4px 4px 6px; text-align: center; background: rgba(255, 255, 255, 0.03); border: 1px solid transparent; }
  .th:hover { border-color: var(--edge); }
  .th.on { border-color: var(--sel); background: rgba(226, 184, 110, 0.12); }
  .th .pic { width: 84px; height: 84px; border-radius: 9px; background: radial-gradient(circle at 50% 40%, #2a2140, #150f20); display: block; object-fit: cover; }
  .th .pic.wait { animation: shim 1.4s ease-in-out infinite; }
  @keyframes shim { 50% { opacity: 0.45; } }
  .th span { display: block; font-size: 11px; line-height: 1.2; margin-top: 5px; color: #dccfe0; min-height: 26px; }
  #tray.small #thumbs { display: none; }
  #tray.small #cats { padding-bottom: 2px; }

  /* carrying a piece */
  #carry { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(max(10px, env(safe-area-inset-bottom)) + 168px); padding: 7px 8px 7px 14px; border-radius: 99px; display: flex; align-items: center; gap: 6px; z-index: 6; font-size: 13px; white-space: nowrap; }
  #tray.small ~ #carry { bottom: calc(max(10px, env(safe-area-inset-bottom)) + 58px); }
  #carry .msg { color: var(--muted); margin-right: 4px; }
  #carry .msg b { color: var(--ink); font-weight: 600; }
  .pill { padding: 6px 11px; border-radius: 99px; background: rgba(255, 255, 255, 0.06); font-size: 12.5px; }
  .pill.on { background: rgba(226, 184, 110, 0.25); }
  .pill.warn { color: #ffb4b4; }

  /* the selected piece */
  #sel { position: fixed; left: 50%; transform: translateX(-50%); bottom: max(10px, env(safe-area-inset-bottom)); width: min(620px, calc(100% - 20px)); border-radius: 18px; padding: 12px 14px 12px; z-index: 6; }
  #sel header { display: flex; align-items: baseline; gap: 10px; }
  #sel h2 { margin: 0; font: 600 20px/1.1 var(--serif); color: #f6dfbc; }
  #sel header .x { margin-left: auto; color: var(--muted); font-size: 13px; padding: 4px 6px; }
  #opts { display: flex; flex-direction: column; gap: 7px; margin: 10px 0 4px; max-height: 30vh; overflow-y: auto; }
  .orow { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .orow label { width: 64px; font-size: 11.5px; color: var(--muted); text-transform: capitalize; }
  .chip { padding: 4px 10px; border-radius: 99px; font-size: 12px; background: rgba(255, 255, 255, 0.06); text-transform: capitalize; }
  .chip.on { background: rgba(226, 184, 110, 0.3); color: #fff4e0; }
  .sliders { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px 14px; margin-top: 8px; }
  .sl { display: flex; align-items: center; gap: 8px; font-size: 11.5px; color: var(--muted); }
  .sl span { width: 34px; }
  .sl input { flex: 1; accent-color: var(--gold); height: 22px; }
  .acts { display: flex; gap: 6px; margin-top: 10px; flex-wrap: wrap; }
  .acts .pill { padding: 7px 13px; }
  .acts .del { margin-left: auto; color: #ffb4b4; }

  /* menus */
  .menu { position: fixed; top: calc(max(12px, env(safe-area-inset-top)) + 84px); border-radius: 14px; padding: 6px; z-index: 8; min-width: 230px; }
  #slotMenu { left: 12px; }
  #moreMenu { right: 12px; }
  .menu button, .menu label.mi { display: flex; width: 100%; text-align: left; padding: 9px 11px; border-radius: 9px; font-size: 13.5px; gap: 8px; align-items: center; cursor: pointer; }
  .menu button:hover, .menu label.mi:hover { background: rgba(255, 255, 255, 0.06); }
  .menu .slot.on { background: rgba(226, 184, 110, 0.14); }
  .menu small { margin-left: auto; color: #8f82a0; }
  .menu hr { border: 0; border-top: 1px solid var(--edge); margin: 5px 4px; }

  #toast { position: fixed; top: 22%; left: 50%; transform: translateX(-50%); padding: 9px 16px; border-radius: 99px; font-size: 13.5px; z-index: 9; opacity: 0; transition: opacity 0.25s; pointer-events: none; }
  #toast.on { opacity: 1; }
  #busy { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); padding: 10px 18px; border-radius: 99px; font: italic 500 17px var(--serif); z-index: 9; color: #f6dfbc; }
  #loading { position: fixed; inset: 0; display: grid; place-items: center; background: radial-gradient(circle at 50% 40%, #241a36, #0d0a14); z-index: 20; text-align: center; }
  #loading h1 { font: 600 40px/1 var(--serif); margin: 0 0 8px; color: #f6dfbc; }
  #loading p { color: var(--muted); margin: 0; font-size: 14px; }
  #root.photo #top, #root.photo #tray, #root.photo #sel, #root.photo #carry { display: none !important; }
  #root.lvl #slotBtn, #root.lvl #cats, #root.lvl #more, #root.lvl #exitBtn, #root.lvl #count { display: none !important; }
  #photoHint { position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); font-size: 12px; color: rgba(243, 230, 214, 0.55); z-index: 5; pointer-events: none; }

  @media (max-width: 640px) {
    #brand h1 { font-size: 18px; }
    .ib { width: 38px; height: 38px; font-size: 15px; }
    .th { width: 78px; } .th .pic { width: 70px; height: 70px; }
    #carry { bottom: calc(max(10px, env(safe-area-inset-bottom)) + 150px); font-size: 12px; }
    #carry .msg { display: none; }
    .sliders { grid-template-columns: 1fr; }
    .menu { top: calc(max(12px, env(safe-area-inset-top)) + 76px); }
  }

  #exitBtn { margin-top: 7px; display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 99px; background: rgba(226, 184, 110, 0.2); color: #fff1dc; font-size: 12.5px; font-weight: 600; }
  .mrow { display: flex; align-items: center; gap: 10px; padding: 8px 11px; font-size: 13.5px; }
  .mrow input { flex: 1; accent-color: var(--gold); }
  .mrow span:last-child { width: 38px; text-align: right; color: var(--muted); font-variant-numeric: tabular-nums; }
</style>
<div id="root">
<div id="view"></div>

<div id="top">
  <div id="brand" class="glass">
    <h1>Altar Workshop</h1>
    <button id="slotBtn"><b id="slotName">Altar I</b> ▾</button>
    <div id="count"></div>
    <button id="exitBtn" class="gone">← Back to the valley</button>
  </div>
  <div id="tools">
    <button class="ib glass" id="undo" title="Undo (Ctrl+Z)">↶</button>
    <button class="ib glass" id="redo" title="Redo (Ctrl+Y)">↷</button>
    <button class="ib glass on" id="kindle" title="Kindle the candles (K)">✦</button>
    <button class="ib glass" id="photo" title="Look at it (P)">◎</button>
    <button class="ib glass" id="more" title="More">☰</button>
  </div>
</div>

<div id="tray" class="glass">
  <div id="cats"></div>
  <div id="thumbs"></div>
</div>

<div id="carry" class="glass gone">
  <span class="msg">Placing <b id="carryName"></b></span>
  <button class="pill" id="turnL" title="Turn (Q)">⟲</button>
  <button class="pill" id="turnR" title="Turn (E)">⟳</button>
  <button class="pill" id="keep" title="Keep placing more">Keep placing</button>
  <button class="pill" id="cancelCarry">Done</button>
</div>

<div id="sel" class="glass gone">
  <header><h2 id="selName"></h2><button class="x" id="selClose">Close ✕</button></header>
  <div id="opts"></div>
  <div class="sliders">
    <div class="sl"><span>Turn</span><input type="range" id="sTurn" min="-180" max="180" step="1"></div>
    <div class="sl"><span>Size</span><input type="range" id="sSize" min="0.4" max="2.5" step="0.01"></div>
    <div class="sl"><span>Lift</span><input type="range" id="sLift" min="-0.4" max="1.2" step="0.005"></div>
    <div class="sl"><span>Lean</span><input type="range" id="sLean" min="-45" max="45" step="1"></div>
  </div>
  <div class="acts">
    <button class="pill" id="aMove">Move</button>
    <button class="pill" id="aCopy">Copy</button>
    <button class="pill" id="aShuffle" title="A new one of the same kind">Reshape</button>
    <button class="pill del" id="aDel">Remove</button>
  </div>
</div>

<div id="slotMenu" class="menu glass gone"></div>
<div id="moreMenu" class="menu glass gone">
  <button id="mRename">Rename this altar</button>
  <button id="mExport">Save to a file…</button>
  <label class="mi">Open a file…<input type="file" id="mImport" accept=".json,application/json" hidden></label>
  <hr>
  <div class="mrow"><span>Glow</span><input type="range" id="glow" min="0" max="150" step="1"><span id="glowVal"></span></div>
  <hr>
  <button id="mHide">Hide the piece tray</button>
  <button id="mHelp">How it works</button>
  <hr>
  <button id="mClear" style="color:#ffb4b4">Clear this altar</button>
</div>

<div id="toast" class="glass"></div>
<div id="busy" class="glass gone">Shaping…</div>
<div id="photoHint" class="gone">Drag to look around · tap the button again or press P to keep building</div>
<div id="loading"><div><h1>Altar Workshop</h1><p id="loadMsg">Lighting the clearing…</p></div></div>

</div>`;

// ---- pieces: geometry cache and the placement of one saved item
const GEO = new Map();
function optsKey(o) { return JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]])); }
export function geometryFor(id, opts, seed) {
  const key = id + '|' + optsKey(opts) + '|' + seed; let G = GEO.get(key); if (G) return G;
  const def = BY_ID[id];
  G = pieceGeometry(builderFor(def), seed, opts, def.secs || null, def.center || null);
  if (!G.meta && def.meta) { G.meta = { ...def.meta }; if (G.shift) { G.meta.top += G.shift.y; G.meta.front += G.shift.z; } }
  for (const k of ['solid', 'thin', 'galaxy', 'painted']) if (G[k] && !G[k].boundsTree) G[k].computeBoundsTree();
  for (const s of G.spins) if (s.geo && !s.geo.boundsTree) s.geo.computeBoundsTree();
  G.radius = G.box.isEmpty() ? 0.5 : G.box.getBoundingSphere(new THREE.Sphere()).radius;
  GEO.set(key, G); return G;
}


export function itemMatrix(it, out = new THREE.Matrix4()) {
  const def = BY_ID[it.id], q = new THREE.Quaternion(), n = V(...(it.n || [0, 1, 0])).normalize();
  if (def.mount === 'wall') {
    const z = n, x = V().crossVectors(UP, z); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); const y = V().crossVectors(z, x);
    q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), it.turn * DEG));
  } else q.setFromAxisAngle(UP, it.turn * DEG);
  q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), (it.lean || 0) * DEG));
  const lift = def.mount === 'wall' ? n.clone().multiplyScalar(it.lift || 0) : V(0, it.lift || 0, 0);
  return out.compose(V(...it.p).add(lift), q, V(it.size, it.size, it.size));
}

export { SAVE_KEY };
function prepSkull() { const g = skullGeometry(); if (!g.boundsTree) g.computeBoundsTree(); }

export function createWorkshop(cfg = {}) {
// ================================================================= renderer, scene, camera
const host = document.createElement('div'); host.id = 'altar-workshop-host'; host.style.cssText = 'position:fixed;inset:0;z-index:60;display:none';
(cfg.container || document.body).appendChild(host);
const shadow = host.attachShadow({ mode: 'open' }); shadow.innerHTML = TEMPLATE;
if (!document.querySelector('link[data-aw-font]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.awFont = '1'; l.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Inter:wght@400;500;600&display=swap'; document.head.appendChild(l); }
const $ = q => shadow.querySelector(q), uiRoot = $('#root');
const view = $('#view');
let gY = cfg.groundAt || clearingY, running = false;
// level-up mode (see ../altars2/levelup.js): an altar to build on instead of the clearing's free slots, only the pieces
// the level allows, nothing set on the bare ground. null in the free workshop.
let mode = null;
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
view.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#2b2550', 0.014);
const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.05, 900);
camera.position.set(3.2, 2.4, 6.2);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.9, 0); controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 0.9; controls.maxDistance = 16; controls.maxPolarAngle = 1.53; controls.screenSpacePanning = true;
controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.42, 0.4, 1.08); composer.addPass(bloom);
composer.addPass(new OutputPass());
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// lights: the game's sky light and moon, with soft moon shadows over the clearing; a pool of candle lights
scene.add(new THREE.HemisphereLight('#6a58c0', '#203a20', 1.1));
const moon = new THREE.DirectionalLight('#b4b8ff', 1.7);
moon.position.copy(U.uMoonDir.value).multiplyScalar(30); moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 80 });
moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.02; moon.shadow.radius = 3; scene.add(moon);
const CANDLE_LIGHTS = Array.from({ length: 6 }, () => { const l = new THREE.PointLight('#ffc6e0', 0, 5.5, 1.5); scene.add(l); return l; });
let lightSpots = [];

const lit = { value: 1 }; let litTarget = 1;
const M = kitMaterials(lit);

// ================================================================= the clearing
let sky = null, worldGrp = null;
function buildWorld() {
  const R = KIT.n3;
  if (worldGrp) { scene.remove(worldGrp); worldGrp.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  const wg = worldGrp = new THREE.Group(); scene.add(wg);
  // sky dome: deep violet to a lighter horizon, with stars
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vD; float h(vec3 p){ p = fract(p * 0.3183 + .1) * 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main(){ float y = max(vD.y, 0.); vec3 c = mix(vec3(0.23, 0.17, 0.36), vec3(0.03, 0.025, 0.08), pow(y, 0.55));
        vec3 q = floor(vD * 420.); float s = step(0.996, h(q)) * smoothstep(0.02, 0.25, y); c += s * vec3(1.0, 0.95, 1.0) * (0.6 + 0.4 * h(q + 3.));
        vec3 md = normalize(vec3(0.25, 0.5, 0.83)); float m = dot(vD, md); c += vec3(0.9, 0.9, 1.0) * smoothstep(0.9993, 0.9996, m) * 1.6 + vec3(0.5, 0.45, 0.9) * pow(max(m, 0.), 60.) * 0.35;
        gl_FragColor = vec4(c, 1.); }` }));
  if (!sky) { sky = skyMesh; scene.add(sky); } else skyMesh.geometry.dispose();
  // ground: a flat clearing of moss and earth, rising into soft hills further out
  const g = new THREE.PlaneGeometry(240, 240, 220, 220).rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), hill = KIT.sst(9, 40, r);
    const y = gY(x, z); void hill;
    p.setY(i, y);
    const clear = KIT.sst(4.2, 6.5, r), m = 0.5 + 0.5 * R(x * 1.3, 4, z * 1.3);
    c.set('#4a5634').lerp(new THREE.Color('#6a7a3e'), m * 0.7).lerp(new THREE.Color('#5e4a78'), 0.3 * (0.5 + 0.5 * R(x * 0.6, 9, z * 0.6))).lerp(new THREE.Color('#3a3428'), 0.25 * KIT.sst(0.3, 0.8, R(x * 3, 7, z * 3)));
    c.lerp(new THREE.Color(m > 0.5 ? '#4f7a2c' : '#3d6a30'), clear * 0.85); col.set([c.r, c.g, c.b], i * 3);
  }
  g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  // like the altars: a little self-light so the moss reads under the night sky, and a soft moonlit pool in the middle
  gm.onBeforeCompile = sh => { sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vWP;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * (0.22 + 0.3 * smoothstep(6.5, 0.0, length(vWP.xz)));\n#include <opaque_fragment>'); };
  const ground = new THREE.Mesh(g, gm); ground.receiveShadow = true; ground.userData.ground = true; wg.add(ground);
  g.computeBoundsTree();
  // grass: blades from the clearing's edge outward, swaying a little
  {
    const N = matchMedia('(pointer: coarse)').matches ? 26000 : 52000, pos = new Float32Array(N * 9), cl = new Float32Array(N * 9), sw = new Float32Array(N * 3), rr = KIT.n3;
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < N; i++) {
      const inner = i < N * 0.09, a = rnd() * TAU, r = inner ? 1.4 + Math.pow(rnd(), 0.6) * 3.2 : 4.4 + Math.pow(rnd(), 0.8) * 26, x = Math.cos(a) * r, z = Math.sin(a) * r, h = inner ? 0.025 + rnd() * 0.05 * (r / 4.4) : (0.18 + rnd() * 0.3) * (0.5 + 0.7 * KIT.sst(4.4, 7, r)), w = 0.03 + rnd() * 0.03, an = rnd() * TAU, lx = Math.cos(an) * w, lz = Math.sin(an) * w;
      const y = gY(x, z), bend = (rnd() - 0.5) * 0.12;
      pos.set([x - lx, y, z - lz, x + lx, y, z + lz, x + bend, y + h, z + bend * 0.6], i * 9);
      const purple = !inner && rnd() < 0.22 + 0.2 * (0.5 + 0.5 * rr(x * 0.15, 2, z * 0.15)); c.set(purple ? '#7a5aa8' : '#5a9a34').lerp(new THREE.Color(purple ? '#c8a8f0' : '#b8e070'), 0.0);
      const top = new THREE.Color(purple ? '#d6b8ff' : '#c6ea6a'); const base = c.clone().multiplyScalar(0.45);
      cl.set([base.r, base.g, base.b, base.r, base.g, base.b, top.r, top.g, top.b], i * 9); sw.set([0, 0, 1], i * 3);
    }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.BufferAttribute(cl, 3)); gg.setAttribute('sway', new THREE.BufferAttribute(sw, 1)); gg.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
    mat.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime; sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * 0.18;\n#include <opaque_fragment>'); sh.vertexShader = 'uniform float uTime;\nattribute float sway;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += sin(uTime * 1.4 + position.x * 0.6 + position.z * 0.4) * 0.05 * sway; transformed.z += cos(uTime * 1.1 + position.x * 0.5) * 0.03 * sway;'); };
    const grass = new THREE.Mesh(gg, mat); grass.receiveShadow = true; wg.add(grass);
  }
  // a ring of pines and a few giant glowcaps at the edge of sight
  {
    const pines = [], rnd = KIT.n3; let s = 3; const rr = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 90; i++) { const a = rr() * TAU, r = 17 + rr() * 30, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 5 + rr() * 7, y = gY(x, z);
      for (let k = 0; k < 4; k++) { const cg = new THREE.ConeGeometry(h * (0.32 - k * 0.06), h * 0.42, 7).translate(x, y + h * (0.3 + k * 0.19), z); pines.push(KIT.pt(cg.toNonIndexed(), KIT.mix('#173a3a', '#2e6060', 0.3 + rr() * 0.4), 0)); }
      pines.push(KIT.pt(new THREE.CylinderGeometry(0.12, 0.18, h * 0.4, 6).translate(x, y + h * 0.2, z).toNonIndexed(), '#2a1e22', 0)); void rnd; }
    const pm = new THREE.Mesh(KIT.merged(pines), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })); wg.add(pm);
    const G = pieceGeometry(A => { for (const [x, z, hh, cr, c] of [[-11, -9, 4.2, 1.6, KIT.CAP.teal], [12, -7, 3.2, 1.2, KIT.CAP.green], [-14, 4, 2.6, 1.0, KIT.CAP.violet], [9, 12, 3.6, 1.4, KIT.CAP.teal], [-6, -14, 2.2, 0.9, KIT.CAP.pink]]) KIT.glowcap(A, x, gY(x, z), z, hh, cr, c, [0.2, 0.1], { seg: 40, stem: 0.24, warts: 14 }); }, 5);
    wg.add(pieceInstance(G, M).grp);
  }
  // fireflies drifting over the clearing
  {
    const n = 260, g2 = new THREE.BufferGeometry(), p2 = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = 2 + Math.random() * 14; p2.set([Math.cos(a) * r, 0.4 + Math.random() * 2.6, Math.sin(a) * r], i * 3); ph[i] = Math.random() * 100; }
    g2.setAttribute('position', new THREE.BufferAttribute(p2, 3)); g2.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const pm = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'uniform float uTime; attribute float ph; varying float vA; void main(){ vec3 p = position + vec3(sin(uTime * 0.3 + ph) * 0.6, sin(uTime * 0.5 + ph * 2.) * 0.3, cos(uTime * 0.27 + ph) * 0.6); vA = 0.5 + 0.5 * sin(uTime * 2. + ph * 3.); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_PointSize = 34. / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.85, 1.0, 0.6) * smoothstep(0.5, 0.0, d) * vA * 1.4, 1.); }' });
    wg.add(new THREE.Points(g2, pm));
  }
  // a faint ring marking where the altar can go
  const ring = new THREE.Mesh(new THREE.RingGeometry(AREA - 0.03, AREA, 128).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e2b86e', transparent: true, opacity: 0.12, depthWrite: false }));
  ring.position.y = 0.02; wg.add(ring); wg.userData.ring = ring;
  return ground;
}

// ================================================================= pieces: geometry cache and placed items
// an item is what gets saved: which piece, its options and seed, where it sits and how it is turned
let items = [], objs = new Map(), uidN = 1;
const root = new THREE.Group(); scene.add(root);
const baseRoot = new THREE.Group(); scene.add(baseRoot); // the altar a level-up builds on
function spawn(it) {
  const G = geometryFor(it.id, it.opts, it.seed), inst = pieceInstance(G, M);
  inst.grp.matrixAutoUpdate = false; itemMatrix(it, inst.grp.matrix); inst.grp.matrixWorldNeedsUpdate = true;
  for (const s of inst.surfaces) s.userData.uid = it.uid;
  root.add(inst.grp); const o = { ...inst, G, it }; objs.set(it.uid, o); return o;
}
function despawn(uid) { const o = objs.get(uid); if (!o) return; root.remove(o.grp); objs.delete(uid); }
function refresh(it) { // re-place an item after a change (rebuilds only if its shape changed)
  const o = objs.get(it.uid), key = it.id + '|' + optsKey(it.opts) + '|' + it.seed;
  if (!o || o.key !== key) { despawn(it.uid); const n = spawn(it); n.key = key; return n; }
  itemMatrix(it, o.grp.matrix); o.grp.matrixWorldNeedsUpdate = true; return o;
}
function rebuildAll() { for (const uid of [...objs.keys()]) despawn(uid); for (const it of items) refresh(it); lightsDirty = true; countUI(); }

// ================================================================= undo, slots, saving
let undoStack = [], redoStack = [], slot = 0;
const snap = () => JSON.stringify(items);
function commit() { undoStack.push(lastSnap); if (undoStack.length > 120) undoStack.shift(); redoStack = []; lastSnap = snap(); save(); lightsDirty = true; countUI(); toolsUI(); }
let lastSnap = '[]';
function undo() { if (!undoStack.length) return; redoStack.push(snap()); items = JSON.parse(undoStack.pop()); lastSnap = snap(); deselect(); rebuildAll(); save(); toolsUI(); }
function redo() { if (!redoStack.length) return; undoStack.push(snap()); items = JSON.parse(redoStack.pop()); lastSnap = snap(); deselect(); rebuildAll(); save(); toolsUI(); }
function store() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || null; } catch { return null; } }
let DB = store() || { slot: 0, slots: [{ name: 'Altar I', items: [] }, { name: 'Altar II', items: [] }, { name: 'Altar III', items: [] }] };
function save() { if (mode) { mode.items = items; if (mode.onChange) mode.onChange(items); return; } DB.slots[slot].items = items; DB.slot = slot; try { localStorage.setItem(SAVE_KEY, JSON.stringify(DB)); } catch (e) { toast('Could not save: the browser storage is full'); } }
async function openSlot(i) {
  slot = i; deselect(); stopCarry(); items = JSON.parse(JSON.stringify(DB.slots[i].items || [])); uidN = items.reduce((m, it) => Math.max(m, it.uid + 1), 1);
  undoStack = []; redoStack = []; lastSnap = snap(); $('#slotName').textContent = DB.slots[i].name;
  if (items.length) { busy(true); await frame(); for (const it of items) { geometryFor(it.id, it.opts, it.seed); } busy(false); }
  rebuildAll(); save(); toolsUI();
}

// ================================================================= picking surfaces
const ray = new THREE.Raycaster(); ray.firstHitOnly = true;
const isTable = obj => { const o = obj.userData.uid != null && objs.get(obj.userData.uid); return !!(o && o.G.meta); };
const ptr = new THREE.Vector2();
let ground = null;
function pick(cx, cy, skipUid = -1, onlyItems = false, want = null) {
  const r = renderer.domElement.getBoundingClientRect(); ptr.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const list = []; for (const [uid, o] of objs) if (uid !== skipUid) list.push(...o.surfaces); if (mode && mode.base && !onlyItems) list.push(...mode.base.surfaces); if (!onlyItems) list.push(ground);
  let hits = ray.intersectObjects(list, false); if (want) hits = hits.filter(h => want(h.object)); if (!hits.length) return null;
  const h = hits[0], n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : UP.clone();
  if (n.dot(ray.ray.direction) > 0) n.negate();
  return { point: h.point.clone(), normal: n, uid: h.object.userData.uid ?? null, ground: !!h.object.userData.ground, base: !!h.object.userData.base };
}

// ================================================================= carrying (placing a new piece) and dragging
let carry = null;  // { it, o, keep, ok }
let selected = null, drag = null;
const marker = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.17, 40), new THREE.MeshBasicMaterial({ color: '#e2b86e', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
marker.renderOrder = 5; marker.visible = false; scene.add(marker);
const selBox = new THREE.Box3Helper(new THREE.Box3(), '#e2b86e'); selBox.material.transparent = true; selBox.material.opacity = 0.55; selBox.visible = false; scene.add(selBox);
function showMarker(hit, ok, r = 0.17) { marker.visible = !!hit; if (!hit) return; marker.position.copy(hit.point).addScaledVector(hit.normal, 0.004); marker.quaternion.setFromUnitVectors(V(0, 0, 1), hit.normal); marker.scale.setScalar(Math.max(0.6, r / 0.17)); marker.material.color.set(ok ? '#e2b86e' : '#ff7a7a'); }
const rseed = () => 1 + Math.floor(Math.random() * 99999);

function startCarry(id, opts, from) {
  stopCarry(); deselect();
  const def = BY_ID[id];
  const it = { uid: uidN++, id, opts: opts || defaultOpts(def), seed: from?.seed ?? rseed(), p: [0, -50, 0], n: [0, 1, 0], turn: from?.turn ?? (def.many ? Math.random() * 360 - 180 : 0), lean: from?.lean ?? 0, lift: from?.lift ?? 0, size: from?.size ?? 1 };
  if (def.big) { busy(true); }
  setTimeout(() => {
    const o = spawn(it); o.key = it.id + '|' + optsKey(it.opts) + '|' + it.seed; o.grp.visible = false; busy(false);
    carry = { it, o, keep: !!def.many && !mode, ok: false }; // a level-up places one piece per tap controls.enableRotate = false; controls.enableZoom = false;
    $('#carry').classList.remove('gone'); carryMsg(`Placing <b>${def.name.toLowerCase()}</b>`); $('#keep').classList.toggle('on', carry.keep);
    for (const el of shadow.querySelectorAll('.th')) el.classList.toggle('on', el.dataset.id === id);
    if (lastPointer) moveCarry(lastPointer.x, lastPointer.y);
  }, def.big ? 30 : 0);
}
function stopCarry() {
  if (!carry) return; despawn(carry.it.uid); carry = null; marker.visible = false; controls.enableRotate = true; controls.enableZoom = true;
  $('#carry').classList.add('gone'); for (const el of shadow.querySelectorAll('.th')) el.classList.remove('on');
}
// where a piece goes, given what the pointer is over. Returns false when it cannot go there.
function placeAt(it, hit) {
  const def = BY_ID[it.id];
  if (!hit) return false;
  if (mode) { if (hit.ground || Math.hypot(hit.point.x, hit.point.z) > mode.reach || (mode.allow && !mode.allow(hit))) return false; }
  else if (Math.hypot(hit.point.x, hit.point.z) > AREA) return false;
  if (def.mount === 'cloth') return placeCloth(it, hit);
  it.p = [hit.point.x, hit.point.y, hit.point.z]; it.n = def.mount === 'wall' ? [hit.normal.x, hit.normal.y, hit.normal.z] : [0, 1, 0];
  return true;
}
// a runner finds the table under it and drapes over that table's front edge
function placeCloth(it, hit) {
  const host = hit.uid != null ? objs.get(hit.uid) : null, meta = host?.G.meta;
  if (!host || !meta) return false;
  const inv = new THREE.Matrix4().copy(host.grp.matrix).invert(), lp = hit.point.clone().applyMatrix4(inv);
  if (Math.abs(lp.y - meta.top) > 0.12) return false;
  const w = { narrow: 0.6, medium: 0.9, wide: 1.25 }[it.opts.width], half = Math.max(0, meta.half - w / 2 - 0.02);
  const x = THREE.MathUtils.clamp(lp.x, -half, half), back = THREE.MathUtils.clamp(Math.round((meta.front - lp.z) * 20) / 20, 0.25, 2.4), drop = Math.round(Math.min(0.75, meta.top - 0.08) * 20) / 20;
  it.opts = { ...it.opts, back, drop };
  const wp = V(x, meta.top, meta.front).applyMatrix4(host.grp.matrix);
  it.p = [wp.x, wp.y, wp.z]; it.n = [0, 1, 0]; it.turn = host.it.turn; it.lean = 0; it.size = host.it.size; it.lift = 0;
  return true;
}
function moveCarry(cx, cy) {
  if (!carry) return;
  const cloth = BY_ID[carry.it.id].mount === 'cloth', hit = pick(cx, cy, carry.it.uid, false, cloth ? isTable : null) || (cloth ? pick(cx, cy, carry.it.uid) : null), ok = placeAt(carry.it, hit); carry.ok = ok;
  carry.o = refresh(carry.it); carry.o.grp.visible = ok;
  showMarker(hit, ok, Math.min(0.6, (carry.o.G.radius || 0.3) * 0.35 * carry.it.size));
  carryMsg(ok || !hit ? `Placing <b>${BY_ID[carry.it.id].name.toLowerCase()}</b>` : mode ? '<b>Set it on the altar</b>' : BY_ID[carry.it.id].mount === 'cloth' ? '<b>Runners go on a table top</b>' : '<b>Too far from the altar</b>');
}
function dropCarry() {
  if (!carry || !carry.ok) return;
  const it = carry.it; items.push(JSON.parse(JSON.stringify(it))); carry.o.it = items[items.length - 1];
  objs.delete(it.uid); // the placed copy keeps its meshes; carrying continues with a fresh one
  const placed = items[items.length - 1], o = { ...carry.o, it: placed }; objs.set(placed.uid, o); for (const s of o.surfaces) s.userData.uid = placed.uid;
  sound('place'); commit();
  const keep = carry.keep, id = it.id, opts = it.opts, last = { ...it };
  carry = null; marker.visible = false; controls.enableRotate = true; controls.enableZoom = true; $('#carry').classList.add('gone');
  if (keep) startCarry(id, BY_ID[id].mount === 'cloth' ? { ...opts } : opts, { size: last.size, lift: last.lift, lean: last.lean, turn: BY_ID[id].many ? undefined : last.turn });
  else { stopCarry(); if (!mode) select(placed.uid); } // in a level-up the tray stays, ready for the next piece
}

// ================================================================= selection panel
function select(uid) {
  stopCarry(); selected = uid; const o = objs.get(uid); if (!o) return deselect();
  const def = BY_ID[o.it.id]; $('#selName').textContent = def.name; $('#sel').classList.remove('gone'); $('#tray').classList.add('gone');
  const box = $('#opts'); box.innerHTML = '';
  for (const [k, vals] of Object.entries(def.opts || {})) {
    if (k === 'back' || k === 'drop') continue;
    const row = document.createElement('div'); row.className = 'orow'; row.innerHTML = `<label>${k}</label>`;
    for (const v of vals) { const b = document.createElement('button'); b.className = 'chip' + (o.it.opts[k] === v ? ' on' : ''); b.textContent = v; b.onclick = () => setOpt(k, v); row.appendChild(b); }
    box.appendChild(row);
  }
  box.classList.toggle('gone', !box.children.length);
  $('#sTurn').value = o.it.turn; $('#sSize').value = o.it.size; $('#sLift').value = o.it.lift || 0; $('#sLean').value = o.it.lean || 0;
  const cloth = def.mount === 'cloth'; for (const id of ['#sTurn', '#sSize', '#sLean']) $(id).disabled = cloth;
  updateSelBox();
}
function deselect() { selected = null; selBox.visible = false; $('#sel').classList.add('gone'); $('#tray').classList.remove('gone'); }
function updateSelBox() { const o = selected != null && objs.get(selected); if (!o) { selBox.visible = false; return; } o.grp.updateMatrixWorld(true); selBox.box.setFromObject(o.grp); selBox.visible = true; }
function selItem() { return items.find(i => i.uid === selected); }
async function setOpt(k, v) {
  const it = selItem(); if (!it) return; it.opts = { ...it.opts, [k]: v };
  const big = BY_ID[it.id].big; if (big) { busy(true); await frame(); }
  refresh(it); busy(false); commit(); select(it.uid);
}
let sliderEdit = false;
for (const [id, key, f] of [['#sTurn', 'turn', Number], ['#sSize', 'size', Number], ['#sLift', 'lift', Number], ['#sLean', 'lean', Number]]) {
  const el = $(id);
  el.addEventListener('input', () => { const it = selItem(); if (!it) return; it[key] = f(el.value); refresh(it); updateSelBox(); sliderEdit = true; });
  el.addEventListener('change', () => { if (sliderEdit) { sliderEdit = false; commit(); } });
}
$('#selClose').onclick = deselect;
$('#aDel').onclick = () => { const it = selItem(); if (!it) return; items = items.filter(i => i !== it); despawn(it.uid); deselect(); sound('remove'); commit(); };
$('#aCopy').onclick = () => { const it = selItem(); if (!it) return; const def = BY_ID[it.id]; deselect(); startCarry(it.id, { ...it.opts }, { seed: def.many ? undefined : it.seed, size: it.size, lift: it.lift, lean: it.lean, turn: it.turn }); };
$('#aShuffle').onclick = async () => { const it = selItem(); if (!it) return; it.seed = rseed(); if (BY_ID[it.id].big) { busy(true); await frame(); } refresh(it); busy(false); commit(); updateSelBox(); };
$('#aMove').onclick = () => { toast('Drag the piece to move it'); };

// ================================================================= pointer: orbit, place, select, drag
let down = null, lastPointer = null;
const el = renderer.domElement;
el.addEventListener('pointermove', e => {
  lastPointer = { x: e.clientX, y: e.clientY };
  if (carry && (e.pointerType === 'mouse' || down)) moveCarry(e.clientX, e.clientY);
  if (drag) {
    const it = drag.it, hit = pick(e.clientX, e.clientY, it.uid); const was = [...it.p], wasN = [...it.n];
    if (!placeAt(it, hit)) { it.p = was; it.n = wasN; } else { drag.moved = true; refresh(it); updateSelBox(); showMarker(hit, true, 0.2); }
  }
  if (down) down.dist = Math.max(down.dist, Math.hypot(e.clientX - down.x, e.clientY - down.y));
});
el.addEventListener('pointerdown', e => {
  if (e.button === 2) return;
  down = { x: e.clientX, y: e.clientY, dist: 0, t: performance.now(), id: e.pointerId };
  if (photo) return;
  if (carry) { moveCarry(e.clientX, e.clientY); return; }
  // pressing on the selected piece starts a drag
  if (selected != null) { const hit = pick(e.clientX, e.clientY, -1, true); if (hit && hit.uid === selected) { drag = { it: selItem(), moved: false }; controls.enabled = false; } }
}, { capture: true });
addEventListener('pointerup', e => {
  if (!running || !down) return; const tap = down.dist < 7 && performance.now() - down.t < 650; down = null;
  if (photo) { if (tap) setPhoto(false); return; }
  if (drag) { const moved = drag.moved; drag = null; controls.enabled = true; marker.visible = false; if (moved) { sound('place'); commit(); } return; }
  if (carry) { if (e.pointerType === 'mouse' ? tap : true) { moveCarry(e.clientX, e.clientY); dropCarry(); } return; }
  if (!tap || e.composedPath()[0] !== el) return;
  const hit = pick(e.clientX, e.clientY, -1, true);
  if (hit && hit.uid != null) select(hit.uid); else deselect();
});
el.addEventListener('contextmenu', e => e.preventDefault());
el.addEventListener('wheel', e => { if (!carry) return; e.preventDefault(); e.stopImmediatePropagation(); turnCarry(e.deltaY > 0 ? 15 : -15); }, { capture: true, passive: false });
function turnCarry(d) { if (carry) { carry.it.turn = ((carry.it.turn + d + 540) % 360) - 180; if (lastPointer) moveCarry(lastPointer.x, lastPointer.y); } else { const it = selItem(); if (it) { it.turn = ((it.turn + d + 540) % 360) - 180; $('#sTurn').value = it.turn; refresh(it); updateSelBox(); commit(); } } }
$('#turnL').onclick = () => turnCarry(-15); $('#turnR').onclick = () => turnCarry(15);
$('#keep').onclick = () => { if (!carry) return; carry.keep = !carry.keep; $('#keep').classList.toggle('on', carry.keep); };
$('#cancelCarry').onclick = () => stopCarry();

addEventListener('keydown', e => {
  if (!running) return; const tg = e.composedPath()[0];
  if (tg.tagName === 'INPUT' && tg.type !== 'range') return; if (tg.type === 'range' && /^arrow/i.test(e.key)) return;
  const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (ctrl && k === 'y') { e.preventDefault(); redo(); return; }
  if (ctrl && k === 'd') { e.preventDefault(); $('#aCopy').click(); return; }
  if (k === 'escape') { if (photo) setPhoto(false); else if (carry) stopCarry(); else deselect(); }
  if (k === 'q') turnCarry(-15); if (k === 'e') turnCarry(15);
  if ((k === 'delete' || k === 'backspace') && selected != null) $('#aDel').click();
  if (k === 'k') setLit(!litTarget); if (k === 'p') setPhoto(!photo); if (k === 'h') $('#mHide').click();
});

// ================================================================= tray and thumbnails
let cat = 'tables';
const thumbR = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
thumbR.setSize(168, 168); thumbR.setPixelRatio(1); thumbR.toneMapping = THREE.ACESFilmicToneMapping; thumbR.toneMappingExposure = 1.2;
const thumbScene = new THREE.Scene(); thumbScene.add(new THREE.HemisphereLight('#c8b8ff', '#40305a', 1.6));
{ const k = new THREE.DirectionalLight('#fff0e0', 1.6); k.position.set(2, 4, 5); thumbScene.add(k); }
const thumbCam = new THREE.PerspectiveCamera(32, 1, 0.01, 200);
const thumbM = kitMaterials({ value: 1 });
const THUMBS = new Map();
function thumbOf(def) {
  if (THUMBS.has(def.id)) return THUMBS.get(def.id);
  const G = geometryFor(def.id, defaultOpts(def), 11), inst = pieceInstance(G, thumbM);
  thumbScene.add(inst.grp);
  const s = G.box.getBoundingSphere(new THREE.Sphere()), c = s.center, r = s.radius * (def.mount === 'wall' ? 1.1 : 1);
  const dir = def.mount === 'wall' ? V(0.25, 0.15, 1).normalize() : V(0.55, 0.42, 1).normalize();
  thumbCam.position.copy(c).addScaledVector(dir, r / Math.sin(16 * DEG) * 0.92); thumbCam.lookAt(c);
  thumbM.skull.userData.glow.value = 2.4; thumbM.painted.emissiveIntensity = 0.5;
  thumbR.render(thumbScene, thumbCam); const url = thumbR.domElement.toDataURL('image/png');
  thumbScene.remove(inst.grp); THUMBS.set(def.id, url); return url;
}
function catsUI() {
  const box = $('#cats'); box.innerHTML = ''; if (mode) return;
  for (const c of CATS) { const b = document.createElement('button'); b.className = 'cat' + (c.id === cat ? ' on' : ''); b.textContent = c.name; b.onclick = () => { cat = c.id; catsUI(); thumbsUI(); $('#tray').classList.remove('small'); }; box.appendChild(b); }
  const h = document.createElement('button'); h.id = 'hideTray'; h.textContent = $('#tray').classList.contains('small') ? 'Show ▴' : 'Hide ▾'; h.onclick = () => { $('#tray').classList.toggle('small'); catsUI(); }; box.appendChild(h);
}
let thumbJob = 0;
async function thumbsUI() {
  const box = $('#thumbs'); box.innerHTML = ''; const job = ++thumbJob, list = mode ? mode.pieces.map(id => BY_ID[id]).filter(Boolean) : PIECES.filter(p => p.cat === cat), pend = [];
  for (const def of list) {
    const b = document.createElement('button'); b.className = 'th'; b.dataset.id = def.id; b.title = def.name;
    const img = document.createElement('img'); img.className = 'pic'; img.alt = '';
    if (THUMBS.has(def.id)) img.src = THUMBS.get(def.id); else { img.classList.add('wait'); pend.push([def, img]); }
    const sp = document.createElement('span'); if (mode && mode.label) sp.innerHTML = mode.label(def); else sp.textContent = def.name; b.append(img, sp);
    b.onclick = () => { if (carry && carry.it.id === def.id) stopCarry(); else startCarry(def.id, mode && mode.opts ? mode.opts(def.id) : undefined); };
    box.appendChild(b);
  }
  for (const [def, img] of pend) { await sleep(def.big ? 60 : 16); if (job !== thumbJob) return; img.src = thumbOf(def); img.classList.remove('wait'); }
}

// ================================================================= top bar and menus
function toolsUI() { $('#undo').disabled = !undoStack.length; $('#redo').disabled = !redoStack.length; }
function countUI() { let t = 0; for (const o of objs.values()) if (!carry || o !== carry.o) t += o.G.tris; $('#count').textContent = items.length ? `${items.length} piece${items.length > 1 ? 's' : ''} · ${t >= 1e6 ? (t / 1e6).toFixed(2) + ' M' : Math.round(t / 1000) + ' K'} triangles` : 'An empty clearing'; }
$('#undo').onclick = undo; $('#redo').onclick = redo;
function setLit(on) { litTarget = on ? 1 : 0; $('#kindle').classList.toggle('on', on); sound(on ? 'kindle' : 'snuff'); }
$('#kindle').onclick = () => setLit(!litTarget);
let photo = false;
function setPhoto(on) { photo = on; uiRoot.classList.toggle('photo', on); $('#photoHint').classList.toggle('gone', !on); controls.autoRotate = on; controls.autoRotateSpeed = 0.6; if (on) { stopCarry(); selBox.visible = false; marker.visible = false; } else updateSelBox(); }
$('#photo').onclick = () => setPhoto(true);
$('#photoHint').textContent = 'Drag to look around · tap or press P to keep building';
const menus = ['#slotMenu', '#moreMenu'];
function closeMenus() { for (const m of menus) $(m).classList.add('gone'); }
function slotMenuUI() {
  const m = $('#slotMenu'); m.innerHTML = '';
  DB.slots.forEach((s, i) => { const b = document.createElement('button'); b.className = 'slot' + (i === slot ? ' on' : ''); b.innerHTML = `${s.name}<small>${(s.items || []).length} pieces</small>`; b.onclick = () => { closeMenus(); if (i !== slot) openSlot(i); }; m.appendChild(b); });
  const hint = document.createElement('div'); hint.style.cssText = 'font-size:11.5px;color:#8f82a0;padding:6px 11px 4px;max-width:250px'; hint.textContent = 'Three altars, one for each place the witches will build. Each one saves itself as you work.'; m.appendChild(hint);
}
$('#slotBtn').onclick = e => { e.stopPropagation(); const open = $('#slotMenu').classList.contains('gone'); closeMenus(); if (open) { slotMenuUI(); $('#slotMenu').classList.remove('gone'); } };
$('#more').onclick = e => { e.stopPropagation(); const open = $('#moreMenu').classList.contains('gone'); closeMenus(); if (open) { $('#mHide').textContent = $('#tray').classList.contains('small') ? 'Show the piece tray' : 'Hide the piece tray'; $('#moreMenu').classList.remove('gone'); } };
addEventListener('pointerdown', e => { if (!running) return; const tg = e.composedPath()[0]; if (!(tg.closest && (tg.closest('.menu') || tg.closest('#slotBtn') || tg.closest('#more')))) closeMenus(); }, true);
$('#mRename').onclick = () => { closeMenus(); const n = prompt('Name this altar', DB.slots[slot].name); if (n && n.trim()) { DB.slots[slot].name = n.trim().slice(0, 40); $('#slotName').textContent = DB.slots[slot].name; save(); } };
$('#mClear').onclick = () => { closeMenus(); if (!items.length) return; if (!confirm('Clear every piece from ' + DB.slots[slot].name + '? You can undo this.')) return; items = []; deselect(); rebuildAll(); commit(); };
$('#mExport').onclick = () => { closeMenus(); const data = JSON.stringify({ kind: 'altar-workshop', version: 1, name: DB.slots[slot].name, items }, null, 1); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = DB.slots[slot].name.replace(/[^\w -]+/g, '') + '.altar.json'; a.click(); };
$('#mImport').onchange = async e => {
  closeMenus(); const inp = e.composedPath()[0], f = inp.files[0]; inp.value = ''; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (d.kind !== 'altar-workshop' || !Array.isArray(d.items)) throw 0; const good = d.items.filter(it => BY_ID[it.id]);
    items = good; uidN = items.reduce((m, it) => Math.max(m, it.uid + 1), 1); if (d.name) { DB.slots[slot].name = d.name; $('#slotName').textContent = d.name; } deselect(); busy(true); await frame(); rebuildAll(); busy(false); commit(); toast('Opened ' + (d.name || 'the altar'));
  } catch { toast('That file is not an altar from the workshop'); }
};
$('#mHide').onclick = () => { closeMenus(); $('#tray').classList.toggle('small'); catsUI(); };
$('#mHelp').onclick = () => { closeMenus(); help(); };
function help() { toast('Pick a piece, then tap any surface to set it there. Tap a placed piece to change it, drag it to move it.', 6000); }

function carryMsg(h) { $('#carry .msg').innerHTML = h; }
const GLOW_KEY = 'eleven-altars.glow';
function setGlow(v, keep = true) { v = Math.max(0, Math.min(150, +v || 0)); bloom.strength = v / 100; bloom.enabled = v > 0.5; $('#glow').value = v; $('#glowVal').textContent = Math.round(v) + '%'; if (keep) try { localStorage.setItem(GLOW_KEY, String(v)); } catch { } }
function readGlow() { let v = 42; try { const s = localStorage.getItem(GLOW_KEY); if (s !== null) v = +s; } catch { } setGlow(v, false); }
$('#glow').addEventListener('input', e => setGlow(e.composedPath()[0].value));
let toastT = 0; function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function busy(on) { $('#busy').classList.toggle('gone', !on); }

// ================================================================= sound: small synthesised notes for placing, removing, kindling
let AC = null;
function sound(kind) {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime;
    const note = (f, d, type = 'sine', g = 0.08, at = 0) => { const o = AC.createOscillator(), v = AC.createGain(); o.type = type; o.frequency.value = f; v.gain.setValueAtTime(0, t + at); v.gain.linearRampToValueAtTime(g, t + at + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + at + d); o.connect(v).connect(AC.destination); o.start(t + at); o.stop(t + at + d + 0.05); };
    if (kind === 'place') { note(523.25 * (1 + Math.floor(Math.random() * 3) * 0.125), 0.35, 'triangle', 0.05); note(1046.5, 0.25, 'sine', 0.02, 0.02); }
    if (kind === 'remove') note(220, 0.25, 'triangle', 0.05);
    if (kind === 'kindle') { [392, 493.88, 587.33, 783.99].forEach((f, i) => note(f, 1.2, 'sine', 0.035, i * 0.07)); }
    if (kind === 'snuff') note(196, 0.6, 'sine', 0.04);
  } catch { /* no sound available */ }
}

// ================================================================= candle lights: gather every flame and light the brightest clusters
let lightsDirty = true;
function gatherLights() {
  lightsDirty = false; const pts = [], cell = new Map(), mat = new THREE.Matrix4();
  for (const o of objs.values()) { if (carry && o === carry.o) continue; mat.copy(o.grp.matrix); for (const l of o.G.lights) pts.push(V(...l).applyMatrix4(mat)); }
  for (const p of pts) { const k = Math.round(p.x / 0.9) + ',' + Math.round(p.z / 0.9); let c = cell.get(k); if (!c) cell.set(k, c = { s: V(), n: 0 }); c.s.add(p); c.n++; }
  lightSpots = [...cell.values()].sort((a, b) => b.n - a.n).slice(0, CANDLE_LIGHTS.length).map(c => ({ p: c.s.multiplyScalar(1 / c.n).add(V(0, 0.12, 0)), n: c.n }));
}

// ================================================================= main loop
let lastT = performance.now(), t = 0;
function loop() {
  if (!running) return; requestAnimationFrame(loop);
  const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; t += dt; U.uTime.value = t;
  lit.value += (litTarget - lit.value) * Math.min(1, dt * 3);
  M.skull.userData.glow.value = 0.3 + lit.value * (1.5 + 0.3 * Math.sin(t * 2)); M.painted.emissiveIntensity = 0.16 + 0.5 * lit.value;
  for (const o of objs.values()) if (o.spins.length) animateSpins(o.spins, dt, lit.value);
  if (mode && mode.tick) mode.tick(dt, t);
  if (lightsDirty) gatherLights();
  CANDLE_LIGHTS.forEach((l, i) => { const s = lightSpots[i]; if (!s) { l.intensity = 0; return; } l.position.copy(s.p); l.intensity = lit.value * Math.min(5, 1.4 + s.n * 0.55) * (0.92 + 0.05 * Math.sin(t * 9 + i * 2) + 0.03 * Math.sin(t * 17 + i)); });
  controls.update(); composer.render();
}

// ================================================================= start
let builtFor = null, firstOpen = true;
// open(slot, site): site = { key, groundAt(x, z), name } in the game; nothing when standalone
async function open(slotIndex = null, site = null, m = null) {
  host.style.display = ''; running = true; DB = store() || DB; readGlow();
  mode = m; uiRoot.classList.toggle('lvl', !!mode); $('#brand h1').textContent = mode ? mode.title : 'Altar Workshop';
  if (mode) { const l = $('#loading'); if (l) l.querySelector('h1').textContent = mode.title; }
  baseRoot.clear(); if (mode && mode.base) { baseRoot.add(mode.base.grp); for (const s of mode.base.surfaces) s.userData.base = true; }
  $('#exitBtn').classList.toggle('gone', !cfg.onExit);
  const key = site ? site.key : 'clearing';
  if (builtFor !== key) { gY = site ? site.groundAt : (cfg.groundAt || clearingY); if (!firstOpen) busy(true); await frame(); ground = buildWorld(); prepSkull(); builtFor = key; busy(false); }
  if (worldGrp && worldGrp.userData.ring) worldGrp.userData.ring.visible = !mode;
  if (firstOpen) { catsUI(); $('#loadMsg').textContent = 'Setting out the pieces…'; await frame(); }
  if (mode) { deselect(); stopCarry(); items = JSON.parse(JSON.stringify(mode.items || [])); uidN = items.reduce((mx, it) => Math.max(mx, it.uid + 1), 1); undoStack = []; redoStack = []; lastSnap = snap(); rebuildAll(); toolsUI(); }
  else await openSlot(slotIndex ?? (DB.slot || 0));
  catsUI();
  if (firstOpen) { const l = $('#loading'); if (l) l.remove(); firstOpen = false; if (!mode && !items.length) setTimeout(help, 900); }
  thumbsUI();
  if (mode && mode.hint) setTimeout(() => toast(mode.hint, 5200), 500);
  const cp = mode && mode.camera; camera.position.set(...(cp ? cp.pos : [3.2, 2.4, 6.2])); controls.target.set(...(cp ? cp.target : [0, 0.9, 0])); controls.update();
  if (mode && mode.onOpen) mode.onOpen(api);
  lastT = performance.now(); requestAnimationFrame(loop);
  window.__W = api.debug;
}
function close() {
  stopCarry(); deselect(); setPhoto(false); closeMenus(); running = false; host.style.display = 'none';
  if (mode) { const m = mode; mode = null; baseRoot.clear(); uiRoot.classList.remove('lvl'); for (const uid of [...objs.keys()]) despawn(uid); items = []; if (m.onClose) m.onClose(); return; }
  if (cfg.onExit) cfg.onExit(slot);
}
$('#exitBtn').onclick = () => close();
const api = { open, close, isOpen: () => running, geometryFor, itemMatrix, BY_ID, mode: () => mode, items: () => items, shadow, ui: uiRoot, camera, controls, setLit, setPhoto, toast, sound, renderer, scene, objs, store: () => (DB = store() || DB), save: () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(DB)); } catch { } }, db: () => DB,
  debug: { drop: null, project: (x, y, z) => { const v = V(x, y, z).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, items: () => items, objs, startCarry, dropCarry, moveCarry, select, setLit, setPhoto, pick, camera, controls, BY_ID, geometryFor, carry: () => carry, commit, openSlot, DB: () => DB, thumbOf, close, shadow } };
api.debug.drop = (id, opts, x, z, extra = {}) => { const def = BY_ID[id]; const it = { uid: uidN++, id, opts: { ...defaultOpts(def), ...(opts || {}) }, seed: extra.seed ?? rseed(), p: [x, 0, z], n: [0, 1, 0], turn: extra.turn ?? 0, lean: extra.lean ?? 0, lift: extra.lift ?? 0, size: extra.size ?? 1 };
    const r = new THREE.Raycaster(V(x, 30, z), V(0, -1, 0)); r.firstHitOnly = true; const list = [ground]; for (const o of objs.values()) list.push(...o.surfaces); if (mode && mode.base) list.push(...mode.base.surfaces); const h = r.intersectObjects(list, false)[0];
    if (extra.wall) { const r2 = new THREE.Raycaster(V(x, extra.y, z + 5), V(0, 0, -1)); const h2 = r2.intersectObjects(list, false)[0]; if (!h2) return null; placeAt(it, { point: h2.point, normal: h2.face.normal.clone().transformDirection(h2.object.matrixWorld), uid: h2.object.userData.uid ?? null }); }
    else if (def.mount === 'cloth') { const t = r.intersectObjects(list, false).filter(x => isTable(x.object))[0] || h; if (!placeAt(it, { point: t.point, normal: UP, uid: t.object.userData.uid ?? null })) return null; }
    else { it.p = [h.point.x, h.point.y, h.point.z]; }
    items.push(it); refresh(it); commit(); return it.uid; };
return api;
}
