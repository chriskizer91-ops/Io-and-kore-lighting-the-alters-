// The region test page: walk, jump, glide and Moonleap through one region with Io and Kore. No creatures or altars yet.
// Built by tools/regionkit/build.mjs into play/region-<id>.html. The movement is the game's own (game/src/main.js),
// cut down to what a test of the land needs.
//   #auto-phone / #auto-laptop / #auto-ultra  start at once on that setting
//   #bench-phone / #bench-laptop / #bench-ultra  start and run the fixed route (results in window.__benchText)
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { U, WL } from '../world.js';
import { makeWitch, animateWitch } from '../chars.js';
import { Particles, COL } from '../magic.js';
import { countLoaded } from '../bench.js';
import { RegionWorld, WALL, WIND } from './region.js';
import { RegionMap } from './map.js';
import { RegionEdge } from './edge.js';

const $ = s => document.querySelector(s);
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TOUCH = matchMedia('(pointer: coarse)').matches;
// the game's own three settings (game/src/main.js)
const PRESETS = {
  phone: { terrainSeg: 511, grassNear: 2600, grassFar: 600, grassR0: 22, grassR1: 70, flowers: 140, flowerR: 45, treeD: [30, 110, 330], smallD: 40, fireflies: 900, caps: [800, 5000, 14000], detail: { leaves: 60, strands: 140, whorls: 9, needles: 6, capRings: 10, capSeg: 24, fernLeaflets: 6, bushLeaves: 90 }, bloom: false, pr: 0.75, fog: 0.0031 },
  laptop: { terrainSeg: 1023, grassNear: 6500, grassFar: 1200, grassR0: 38, grassR1: 125, flowers: 280, flowerR: 70, treeD: [55, 200, 540], smallD: 70, fireflies: 2200, caps: [2500, 14000, 32000], detail: { leaves: 160, strands: 360, whorls: 13, needles: 10, capRings: 18, capSeg: 44, fernLeaflets: 10, bushLeaves: 220 }, bloom: true, pr: 1, fog: 0.0021 },
  ultra: { terrainSeg: 1023, grassNear: 11000, grassFar: 2000, grassR0: 52, grassR1: 170, flowers: 420, flowerR: 90, treeD: [85, 290, 720], smallD: 95, fireflies: 3400, caps: [5000, 22000, 42000], detail: { leaves: 320, strands: 760, whorls: 18, needles: 14, capRings: 26, capSeg: 64, fernLeaflets: 14, bushLeaves: 420 }, bloom: true, pr: 1, fog: 0.00165 },
};
const LABEL = { phone: 'Phone', laptop: 'Laptop', ultra: '10M View' };

let DATA, PLACE = null, edge = null, Q, renderer, scene, camera, composer, world, parts, clock, player, ally, map;
const S = { started: false, t: 0, frame: 0, camYaw: 0, camPitch: 0.22, camDist: 6.5, showStats: false };
const input = { x: 0, y: 0, jump: false, keys: {} };
const fmt = n => n >= 1e9 ? (n / 1e9).toFixed(2) + ' B' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' M' : n >= 1e3 ? (n / 1e3).toFixed(0) + ' K' : String(Math.round(n));
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), ms); }

export function boot(data, place) {
  DATA = data; PLACE = place || null;
  document.title = `${data.name} · Io & Kore: Eleven Altars (region test)`;
  $('#rname').firstChild.textContent = data.name; $('#rnum').textContent = `Region ${data.n} · ${data.wall}`; $('#hudName').textContent = data.name;
  for (const b of document.querySelectorAll('[data-q]')) b.addEventListener('click', () => start(b.dataset.q));
  $('#controlsHint').innerHTML = TOUCH ? 'Left thumb moves · right thumb looks · Jump (hold to glide, tap again in the air to Moonleap) · Dash'
    : 'WASD move · mouse look (click to lock) · Space jump, hold to glide, again in the air to Moonleap · Shift dash · Q swap witch · Tab numbers';
  const m = location.hash.match(/^#(auto|bench)-(phone|laptop|ultra)$/);
  if (m) start(m[2]).then(() => { if (m[1] === 'bench') setTimeout(bench, 2500); });
}

async function start(preset) {
  const t0 = performance.now();
  Q = PRESETS[preset]; S.preset = preset;
  $('#start').classList.add('gone'); $('#loading').classList.remove('gone');
  const prog = async (msg, f) => { $('#loadMsg').textContent = msg + '…'; $('#loadBar').style.width = Math.round(f * 100) + '%'; await new Promise(r => setTimeout(r, 0)); };
  renderer = new THREE.WebGLRenderer({ antialias: !Q.bloom, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * Q.pr > 1.5 ? 1.5 : Math.min(devicePixelRatio, 2) * Q.pr);
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.info.autoReset = false;
  $('#game').appendChild(renderer.domElement);
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(U.uFogColor.value, Q.fog * 0.9); U.uFogDensity.value = Q.fog;
  camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 5000);
  const moon = new THREE.DirectionalLight('#aab0ff', 1.6); moon.position.copy(U.uMoonDir.value).multiplyScalar(100); scene.add(moon);
  scene.add(new THREE.HemisphereLight('#6a58c0', '#203a20', 1.1));
  world = new RegionWorld(scene, Q, DATA, PLACE);
  await world.build(prog);
  if (PLACE) { edge = new RegionEdge({ scene, world, U, quality: preset, place: PLACE }); await edge.build(prog);
    world.stats.wall = edge.wallTris; world.stats.world += edge.wallTris + edge.tris;   // the wall on foot and the far land count against the budget too
    edge.onAirship = yes => toast(yes ? 'The airship is called (the airship session flies it).' : 'Not now.', 2600); }
  await prog('Waking the witches', 0.95);
  parts = new Particles(scene, Q.bloom ? 6000 : 3000);
  const W = {};
  for (const k of ['io', 'kore']) {
    const m = makeWitch(k); scene.add(m.root);
    const sp = world.SPAWN, w = W[k] = { kind: k, m, pos: V3(sp.x + (k === 'io' ? 0 : -2), 0, sp.z + (k === 'io' ? 0 : -2)), vy: 0, yaw: sp.yaw, speed: 0, cd: { dash: 0 }, dashT: 0, ground: true };
    w.pos.y = world.h(w.pos.x, w.pos.z);
    w.lamp = new THREE.PointLight(k === 'io' ? '#ffd8b0' : '#f0c0ff', 4, 7, 1.5); w.lamp.position.set(0.4, 1.4, 1.6); m.root.add(w.lamp);
  }
  player = W.io; ally = W.kore; S.camYaw = world.SPAWN.yaw;
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.42, 0.35, 1.05); bloom.enabled = Q.bloom; composer.addPass(bloom);
  composer.addPass(new OutputPass());
  parts.mat.uniforms.uScale.value = innerHeight * 0.6; world.ffMat.uniforms.uScale.value = innerHeight;
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  map = new RegionMap(world, () => ({ player, ally, camYaw: S.camYaw }));
  const cam0 = camera; cam0.position.set(world.SPAWN.x, world.h(world.SPAWN.x, world.SPAWN.z) + 3, world.SPAWN.z); cam0.updateMatrixWorld();
  world.readyTerrain(cam0, new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam0.projectionMatrix, cam0.matrixWorldInverse)));
  bindInput();
  S.showStats = preset === 'ultra'; $('#stats').classList.toggle('gone', !S.showStats);
  $('#loading').classList.add('gone'); $('#hud').classList.remove('gone');
  if (TOUCH) $('#touch').classList.remove('gone');
  S.started = true; clock = new THREE.Timer(); S.loadSeconds = (performance.now() - t0) / 1000;
  toast(`${DATA.name}. ${DATA.wall}.`, 4200);
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- input
function bindInput() {
  const cv = renderer.domElement;
  addEventListener('keydown', e => {
    input.keys[e.code] = true;
    if (e.code === 'Space') { input.jump = true; e.preventDefault(); }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') dash(player);
    if (e.code === 'KeyQ') { [player, ally] = [ally, player]; toast(player.kind === 'io' ? 'Io' : 'Kore', 1200); }
    if (e.code === 'KeyM') toggleMap();
    if (e.code === 'Escape' && S.mapOpen) toggleMap();
    if (e.code === 'Tab') { e.preventDefault(); S.showStats = !S.showStats; $('#stats').classList.toggle('gone', !S.showStats); }
  });
  addEventListener('keyup', e => { input.keys[e.code] = false; if (e.code === 'Space') input.jump = false; });
  let down = null;
  cv.addEventListener('mousedown', e => { down = { x: e.clientX, y: e.clientY }; });
  addEventListener('mousemove', e => { if (document.pointerLockElement === cv || down) look(e.movementX, e.movementY); });
  addEventListener('mouseup', () => { if (down && !document.pointerLockElement) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (_) { } } down = null; });
  cv.addEventListener('wheel', e => { S.camDist = Math.max(3, Math.min(16, S.camDist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: true });
  const joy = $('#joy'), knob = $('#knob'), touches = {};
  cv.addEventListener('touchstart', e => {
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth * 0.45 && !touches.joy) { touches.joy = { id: t.identifier, x: t.clientX, y: t.clientY }; joy.style.left = t.clientX - 60 + 'px'; joy.style.top = t.clientY - 60 + 'px'; joy.classList.add('on'); }
      else touches[t.identifier] = { x: t.clientX, y: t.clientY };
    }
    e.preventDefault();
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (touches.joy && t.identifier === touches.joy.id) {
        let dx = t.clientX - touches.joy.x, dy = t.clientY - touches.joy.y; const l = Math.hypot(dx, dy), m = 50;
        if (l > m) { dx *= m / l; dy *= m / l; }
        knob.style.transform = `translate(${dx}px,${dy}px)`; input.x = dx / m; input.y = -dy / m;
      } else if (touches[t.identifier]) { const o = touches[t.identifier]; look((t.clientX - o.x) * 1.4, (t.clientY - o.y) * 1.4); o.x = t.clientX; o.y = t.clientY; }
    }
    e.preventDefault();
  }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (touches.joy && t.identifier === touches.joy.id) { touches.joy = null; input.x = input.y = 0; knob.style.transform = ''; joy.classList.remove('on'); } else delete touches[t.identifier]; } };
  cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
  const btn = (id, fn, up) => { const b = $(id); b.addEventListener('touchstart', e => { e.preventDefault(); fn(); b.classList.add('press'); }, { passive: false }); b.addEventListener('touchend', e => { e.preventDefault(); b.classList.remove('press'); up && up(); }); b.addEventListener('click', fn); };
  btn('#bJump', () => { input.jump = true; }, () => { input.jump = false; });
  btn('#bDash', () => dash(player));
  $('#mini').addEventListener('click', () => toggleMap());
  $('#mapView .closeX').addEventListener('click', () => toggleMap());
  $('#mapView').addEventListener('click', e => { if (e.target.id === 'mapView') toggleMap(); });
  for (const b of document.querySelectorAll('[data-page]')) b.addEventListener('click', () => map.show(b.dataset.page));
  $('#bStats').addEventListener('click', () => { S.showStats = !S.showStats; $('#stats').classList.toggle('gone', !S.showStats); });
}
function toggleMap() {
  S.mapOpen = !S.mapOpen; $('#mapView').classList.toggle('gone', !S.mapOpen);
  if (S.mapOpen) { if (document.pointerLockElement) document.exitPointerLock(); map.show(); }
}
function look(dx, dy) { S.camYaw -= dx * 0.0042; S.camPitch = Math.max(-0.35, Math.min(1.25, S.camPitch + dy * 0.0035)); }
function camFwd() { return V3(Math.sin(S.camYaw), 0, Math.cos(S.camYaw)); }
function moveVec() {
  let ix = input.x, iy = input.y; const K = input.keys;
  if (K.KeyW || K.ArrowUp) iy += 1; if (K.KeyS || K.ArrowDown) iy -= 1; if (K.KeyA || K.ArrowLeft) ix -= 1; if (K.KeyD || K.ArrowRight) ix += 1;
  const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
  const f = camFwd(), r = V3(-Math.cos(S.camYaw), 0, Math.sin(S.camYaw));
  return f.multiplyScalar(iy).addScaledVector(r, ix);
}
function dash(w) {
  if (w.cd.dash > 0) return;
  w.cd.dash = 1.0; w.dashT = 0.22;
  let f = moveVec(); if (f.lengthSq() < 0.01) f = V3(Math.sin(w.yaw), 0, Math.cos(w.yaw));
  w.dashDir = f.normalize();
  parts.burst(w.pos.clone().add(V3(0, 1, 0)), w.kind === 'io' ? COL.io : COL.kore, 24, 3, 0.35, 0.5);
}
function moonleap(w) {
  w.vy = 24; w.soar = true; w.leapUsed = true; w.ground = false;
  w.flyV = V3(Math.sin(w.yaw), 0, Math.cos(w.yaw)).multiplyScalar(Math.max(4, w.speed));
  const c1 = w.kind === 'io' ? COL.ioB : COL.koreB, c2 = w.kind === 'io' ? COL.free : COL.kore;
  parts.ring(w.pos.clone().add(V3(0, 0.2, 0)), c1, 60, 0.5, 9, 0.5, 0.8);
  for (let k = 0; k < 50; k++) parts.emit(w.pos.x + (Math.random() - 0.5) * 0.8, w.pos.y + Math.random(), w.pos.z + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 2, -2 - Math.random() * 6, (Math.random() - 0.5) * 2, Math.random() < 0.5 ? c1 : c2, 0.45, 1.2, 0.6);
}
function stepWitch(w, dt, want, jumpHeld) {
  w.cd.dash = Math.max(0, w.cd.dash - dt);
  let v = want.clone();
  if (w.soar && !w.ground) {
    const tv = want.clone().multiplyScalar(15 / 7); if (tv.lengthSq() < 0.01) tv.copy(w.flyV || V3()).multiplyScalar(0.6);
    w.flyV = (w.flyV || V3()).lerp(tv, Math.min(1, dt * 1.6)); v = w.flyV.clone();
    if (Math.random() < dt * 40) parts.emit(w.pos.x + (Math.random() - 0.5) * 0.6, w.pos.y + 0.6 + Math.random(), w.pos.z + (Math.random() - 0.5) * 0.6, -v.x * 0.1, 0.2, -v.z * 0.1, w.kind === 'io' ? (Math.random() < 0.5 ? COL.ioB : COL.free) : (Math.random() < 0.5 ? COL.koreB : COL.kore), 0.35, 1.4, 0.4);
  }
  if (w.dashT > 0) { w.dashT -= dt; v = w.dashDir.clone().multiplyScalar(w.soar ? 26 : 19); if (w.soar) w.flyV = v.clone().multiplyScalar(0.8); }
  const wl = world.wlAt(w.pos.x, w.pos.z);
  // a place may have things to stand on (the Heartisle: the dais, the wall walk, the drowned causeway's paving)
  const pfl = (x, z) => (PLACE && PLACE.floor ? PLACE.floor(world, x, w.pos.y, z) : null);
  const onFloor = (x, z) => { const f = pfl(x, z); return f !== null && f > world.wlAt(x, z) - 0.9 && f < w.pos.y + 0.65; };
  const swim = w.ground && world.h(w.pos.x, w.pos.z) < wl - 0.9 && !onFloor(w.pos.x, w.pos.z); if (swim) v.multiplyScalar(0.6);
  // the wind at the wall: it blows straight back in, harder the nearer the border, faster than a witch can walk
  // (with a place's edge, this is the wind on foot; the edge's own wind takes over in the air)
  const wind = edge && !w.ground ? { x: 0, z: 0, s: 0 } : world.windAt(w.pos.x, w.pos.z); w.wind = wind.s;
  if (wind.s > 0) {
    const into = -(v.x * wind.x + v.z * wind.z);             // how much of her move is pushing out against it
    if (into > 0) { v.x += wind.x * into * wind.s; v.z += wind.z * into * wind.s; }   // walking out gets slower and slower
    v.x += wind.x * wind.s * WIND.speed; v.z += wind.z * wind.s * WIND.speed;
    if (w.soar && w.flyV) { w.flyV.x += wind.x * wind.s * WIND.speed * dt * 2; w.flyV.z += wind.z * wind.s * WIND.speed * dt * 2; }
  }
  const nx = w.pos.x + v.x * dt, nz = w.pos.z + v.z * dt;
  if (world.h(nx, nz) > world.wlAt(nx, nz) - 0.9 || w.dashT > 0 || !w.ground || swim || onFloor(nx, nz)) { w.pos.x = nx; w.pos.z = nz; }
  if (edge) edge.step(w, dt, w === player ? want : null); else world.holdInside(w.pos);
  world.collide(w.pos, 0.35);
  let g = edge && !w.ground ? Math.max(edge.groundAt(w.pos.x, w.pos.z), world.wlAt(w.pos.x, w.pos.z) - 0.9) : Math.max(world.h(w.pos.x, w.pos.z), world.wlAt(w.pos.x, w.pos.z) - 0.9);
  { const f = pfl(w.pos.x, w.pos.z); if (f !== null && f > g && f < w.pos.y + 0.65) g = f; }
  if (jumpHeld && w === player && !w.jumpLatch) {
    w.jumpLatch = true;
    if (w.ground) { w.vy = 7.8; w.ground = false; parts.burst(w.pos.clone(), COL.free, 10, 2, 0.3, 0.4); }
    else if (!w.leapUsed) moonleap(w);
  }
  if (!jumpHeld) w.jumpLatch = false;
  if (!w.ground) {
    if (w.soar) {
      if (w.vy > 0) w.vy -= 13 * dt;
      else if (jumpHeld) { w.vy += (-2.4 - w.vy) * Math.min(1, dt * 3); }
      else { w.vy -= 14 * dt; w.vy = Math.max(w.vy, w.dashT > 0 ? -10 : -7.5); }
    } else { const glide = jumpHeld && w.vy < 0; w.vy -= (glide ? 4 : 20) * dt; if (glide) w.vy = Math.max(w.vy, -2.2); }
    w.pos.y += w.vy * dt;
    if (w.pos.y <= g) { if (w.soar) parts.ring(V3(w.pos.x, g + 0.2, w.pos.z), w.kind === 'io' ? COL.ioB : COL.koreB, 40, 0.4, 6, 0.4, 0.6); w.pos.y = g; w.ground = true; w.vy = 0; w.soar = false; w.leapUsed = false; }
  } else { if (g < w.pos.y - 0.6) { w.ground = false; w.vy = 0; } else { w.pos.y = g; w.leapUsed = false; } }
  const hs = Math.hypot(v.x, v.z); w.speed = hs;
  if (hs > 0.3) { const d = ((Math.atan2(v.x, v.z) - w.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; w.yaw += d * Math.min(1, dt * 12); }
  w.m.root.position.copy(w.pos); w.m.root.rotation.y = w.yaw;
  animateWitch(w.m, dt, w.soar ? 0 : hs, !w.ground, S.t);
  const fk = w.flyK = (w.flyK || 0) + ((w.soar && !w.ground ? 1 : 0) - (w.flyK || 0)) * Math.min(1, dt * 4);
  w.m.root.rotation.x = fk * (w.vy > 0 ? 0.15 : 0.55);
  if (fk > 0.01) {
    const L = (o, k, val) => { o.rotation[k] += (val - o.rotation[k]) * fk; };
    L(w.m.arms[0].sh, 'x', -0.5); L(w.m.arms[1].sh, 'x', -0.5); L(w.m.arms[0].sh, 'z', -1.25); L(w.m.arms[1].sh, 'z', 1.25);
    L(w.m.cloak, 'x', 1.1 + Math.sin(S.t * 9) * 0.08); L(w.m.legs[0].hp, 'x', 0.35); L(w.m.legs[1].hp, 'x', 0.15);
  }
}
function allyStep(dt) {
  const a = ally, p = player, side = V3(-Math.cos(S.camYaw), 0, Math.sin(S.camYaw));
  const goal = p.pos.clone().addScaledVector(V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), -2.4).addScaledVector(side, 2.2);
  const d = Math.hypot(goal.x - a.pos.x, goal.z - a.pos.z);
  if (d > 45 || (p.ground && Math.abs(p.pos.y - a.pos.y) > 6)) { a.pos.copy(goal); world.holdInside(a.pos); a.pos.y = Math.max(world.h(a.pos.x, a.pos.z), world.wlAt(a.pos.x, a.pos.z) - 0.9); a.soar = false; a.ground = true; parts.burst(a.pos.clone().add(V3(0, 1, 0)), COL.kore, 30, 4, 0.4, 0.8); }
  if (p.soar && !p.ground) { // fly beside her
    const tgt = V3(goal.x, p.pos.y - 0.4 + Math.sin(S.t * 1.3) * 0.4, goal.z), dv = tgt.sub(a.pos); a.pos.addScaledVector(dv, Math.min(1, dt * 2.5));
    const hv = Math.hypot(dv.x, dv.z); if (hv > 0.2) a.yaw += ((((Math.atan2(dv.x, dv.z) - a.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI)) * Math.min(1, dt * 6);
    a.vy = 0; a.ground = false; a.soar = true; a.m.root.position.copy(a.pos); a.m.root.rotation.y = a.yaw; a.m.root.rotation.x = 0.45; animateWitch(a.m, dt, 0, true, S.t); return;
  }
  if (a.soar) a.vy = Math.min(a.vy, 0);
  const want = d > 1.2 ? V3(goal.x - a.pos.x, 0, goal.z - a.pos.z).normalize().multiplyScalar(Math.min(10, d * 2.2)) : V3();
  stepWitch(a, dt, want, false);
}

// ---------------------------------------------------------------- loop
const frustum = new THREE.Frustum(), pm = new THREE.Matrix4();
let fpsAcc = 0, fpsN = 0, fps = 0, lastCam = V3(1e9, 0, 0), lastYaw = 99;
function loop() {
  requestAnimationFrame(loop);
  clock.update(); const dt = Math.min(0.05, clock.getDelta());
  S.t += dt; S.frame++; U.uTime.value = S.t;
  if (!S.bench) stepWitch(player, dt, moveVec().multiplyScalar(7), input.jump || input.keys.Space);
  else player.m.root.position.copy(player.pos);
  allyStep(dt);
  windFx(dt);
  parts.update(dt);
  const tgt = player.pos.clone().add(V3(0, 1.55, 0));
  S.flyCam = (S.flyCam || 0) + ((player.soar && !player.ground ? 1 : 0) - (S.flyCam || 0)) * Math.min(1, dt * 2);
  const fov = 62 + S.flyCam * 10; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const cp = Math.cos(S.camPitch), off = V3(-Math.sin(S.camYaw) * cp, Math.sin(S.camPitch), -Math.cos(S.camYaw) * cp).multiplyScalar(S.camDist + S.flyCam * 4);
  const want2 = tgt.clone().add(off);
  want2.y = Math.max(want2.y, (edge ? edge.groundAt(want2.x, want2.z) : world.h(want2.x, want2.z)) + 0.6, world.wlAt(want2.x, want2.z) + 0.4);
  for (let i = 1; i <= 12; i++) { const t = i / 12, px = tgt.x + (want2.x - tgt.x) * t, py = tgt.y + (want2.y - tgt.y) * t, pz = tgt.z + (want2.z - tgt.z) * t; if (py < world.h(px, pz) + 0.25) { want2.lerpVectors(tgt, want2, Math.max(0.15, (i - 1) / 12)); break; } }
  if (S.frame < 3 || S.bench) camera.position.copy(want2); else camera.position.lerp(want2, Math.min(1, dt * 12));
  camera.lookAt(tgt.clone().add(V3(0, 0.2, 0)));
  if (S.freeCam) { camera.position.set(...S.freeCam.pos); camera.lookAt(...S.freeCam.look); } // a fixed view, for pictures
  world.sky.position.copy(camera.position);
  if (edge) edge.update(dt, player, camera.position);
  if (PLACE && PLACE.update) PLACE.update(world, dt, S.t, camera.position);   // the place's own moving things (the Heartisle's altar and braziers)
  U.uCam.value.copy(camera.position); U.uPlayer.value.copy(player.pos); U.uAlly.value.copy(ally.pos);
  camera.updateMatrixWorld();
  pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
  world.updateTiles(camera, frustum);
  if (camera.position.distanceTo(lastCam) > 1.2 || Math.abs(S.camYaw - lastYaw) > 0.03 || S.frame % 20 === 0) { world.updateKinds(camera, frustum); if (edge) edge.updateWall(camera.position, frustum); lastCam.copy(camera.position); lastYaw = S.camYaw; }
  renderer.info.reset();
  composer.render();
  fpsAcc += dt; fpsN++; if (fpsAcc > 0.5) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
  if (S.frame % 6 === 0) { hud(); map.drawMini(); if (S.mapOpen && S.frame % 30 === 0) map.drawBig(); }
}
// the wind, seen: streaks of pale air and leaves blowing past the witches, back into the region
function windFx(dt) {
  if (edge) { const s = player.wind || 0, f = edge.footForce || 0; if ((s > 0.02 || f > 0.2) && !S.windTold) { S.windTold = true; toast(f > 0.2 ? (PLACE && PLACE.pushNote) || 'The black water drags you back.' : 'A strong wind off the wall pushes you back.', 3000); } if (s < 0.02 && f < 0.2) S.windTold = false; return; }
  const s = player.wind || 0;
  if (s > 0.02 && !S.windTold) { S.windTold = true; toast('A strong wind off the rim pushes you back.', 3000); }
  if (s < 0.4) S.windTold = s < 0.02 ? false : S.windTold;
  if (s <= 0.02) return;
  const wd = world.windAt(player.pos.x, player.pos.z), n = Math.min(60, Math.round(s * 900 * dt));
  for (let i = 0; i < n; i++) {
    // born upwind (further out) of the witch, carried past her and on in
    const side = (Math.random() - 0.5) * 22, back = 2 + Math.random() * 16, up = Math.random() * 4.5;
    const x = player.pos.x - wd.x * back - wd.z * side, z = player.pos.z - wd.z * back + wd.x * side, y = Math.max(world.h(x, z), WL) + 0.3 + up;
    const sp = WIND.speed * (1.6 + Math.random()) * (0.5 + s);
    const leaf = Math.random() < 0.25;
    parts.emit(x, y, z, wd.x * sp, (Math.random() - 0.4) * 1.2, wd.z * sp, leaf ? [0.55, 0.8, 0.4] : [0.85, 0.88, 1.1], leaf ? 0.3 : 0.24, 0.9 + Math.random() * 0.6, 0.15);
    // a second, trailing mote just behind each one: at speed the pair reads as a streak of air
    if (!leaf) parts.emit(x - wd.x * 0.5, y, z - wd.z * 0.5, wd.x * sp, 0, wd.z * sp, [0.6, 0.62, 0.85], 0.17, 0.9, 0.15);
  }
}
function hud() {
  const ed = world.edgeD(player.pos.x, player.pos.z), wd = world.wallDist(player.pos.x, player.pos.z);
  $('#where').textContent = (player.wind || 0) > 0.05 || (edge && (edge.airPush || 0) > 1 && !player.ground) ? 'In the wind off the ' + (PLACE ? 'wall' : 'rim') : PLACE && PLACE.where ? PLACE.where(world, player.pos) : world.shoreAt(player.pos.x, player.pos.z) < 0 ? 'In the lake' : world.shoreAt(player.pos.x, player.pos.z) < 25 ? 'On the shore' : player.pos.y > WL + 120 ? 'High on the crater side' : 'In the woods';
  if (!S.showStats) return;
  if (!S.loadedT || S.t - S.loadedT > 2) { S.loadedT = S.t; S.loaded = countLoaded(scene); }
  $('#stats').innerHTML = `<b>${fmt(renderer.info.render.triangles)}</b> triangles drawn now<br><b>${fmt(S.loaded)}</b> loaded<br><b>${fmt(world.stats.world)}</b> in the whole region at full detail<br>${fps.toFixed(0)} frames a second · ${renderer.info.render.calls} draws<br>edge ${ed.toFixed(2)} · ${Math.round(world.wallDist(player.pos.x, player.pos.z))} m from the wall`;
}

// ---------------------------------------------------------------- the benchmark route (the stops come from the region: world.benchStops())
export async function bench() {
  const wait = s => new Promise(r => setTimeout(r, s * 1000));
  const frames = s => new Promise(res => { const out = []; let t0 = performance.now(), last = t0; const f = () => { const now = performance.now(); out.push(now - last); last = now; if (now - t0 < s * 1000) requestAnimationFrame(f); else res(out); }; requestAnimationFrame(f); });
  S.bench = true; const rows = [];
  for (const s of world.benchStops()) {
    const y0 = s.y !== undefined ? s.y : s.air ? world.h(s.x, s.z) + s.air : Math.max(world.h(s.x, s.z), world.wlAt(s.x, s.z) - 0.9);
    const park = () => { player.pos.set(s.x, y0, s.z); player.vy = 0; player.ground = !s.air; player.soar = !!s.air; S.camYaw = Math.atan2(s.look[0] - s.x, s.look[1] - s.z); S.camPitch = s.pitch; };
    const hold = setInterval(park, 16); park();
    await wait(1.6);
    const tris = [], draws = []; let on = true;
    const sample = () => { if (!on) return; tris.push(renderer.info.render.triangles); draws.push(renderer.info.render.calls); requestAnimationFrame(sample); };
    requestAnimationFrame(sample);
    const ft = await frames(4); on = false; clearInterval(hold);
    ft.sort((a, b) => a - b);
    const avg = ft.reduce((a, b) => a + b, 0) / ft.length, slow = ft[Math.floor(ft.length * 0.95)] || avg, mean = a => Math.round(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length));
    rows.push({ name: s.name, x: Math.round(s.x), z: Math.round(s.z), fps: Math.round(1000 / avg), low: Math.round(1000 / slow), drawn: mean(tris), draws: mean(draws) });
  }
  S.bench = false;
  const res = { region: DATA.id, preset: S.preset, load: Math.round(S.loadSeconds * 10) / 10, rows, loaded: countLoaded(scene), whole: Math.round(world.stats.world), stats: world.stats, sizeM: world.SIZE, check: world.measure(), edge: edge ? edge.numbers() : null };
  window.__bench = res;
  window.__benchText = `${DATA.name} on ${LABEL[S.preset]}: loaded in ${res.load} s\n` + rows.map(r => `  ${r.name}: ${r.fps} frames/s (low ${r.low}), ${fmt(r.drawn)} drawn, ${r.draws} draws`).join('\n') + `\n  loaded ${fmt(res.loaded)}, whole region ${fmt(res.whole)}`;
  toast('Benchmark done', 2000);
  return res;
}
window.__R = () => ({ S, world, edge, player, ally, camera, renderer, scene, input, look, bench, stops: () => world.benchStops(), U });
