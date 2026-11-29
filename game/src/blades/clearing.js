// The test clearing (play/blades-test.html): a moonlit glade with Io and Kore, cursed beasts and a Blight Wraith,
// wired the way the game would wire the blades, the Witching Hour and Curtain Call (see the slip's hooks).
// Controls: WASD move, drag to look, C blade (tap / hold), H Witching Hour, G wake a Wraith, R great ritual, Q swap witch,
// 1 Io's next knife, 2 Kore's next sickle or scythe (every blade in catalog.js), +/- Kore's level. Phone: left thumb moves, Blade button,
// Hour, Swap. Test hooks for screenshots: window.__T.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { U } from '../world.js';
import { makeWitch, animateWitch, witchReady } from '../chars.js';
import { Particles, Bolts, COL } from '../magic.js';
import { Creatures } from '../creatures.js';
import { loadM7 } from '../m7.js';
import { Wraiths } from '../entity.js';
import { GreatSpells } from '../ults.js';
import { Blades, STANDIN } from './attacks.js';
import { BLADES, KNIVES, KORE_BLADES } from './catalog.js';
import { bindBladeInput } from './ui.js';
import { bladesReady } from './make.js';
import { WitchingHour } from '../trance/trance.js';
import { CurtainCall } from '../trance/curtain.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const $ = s => document.querySelector(s);
const TOUCH = matchMedia('(pointer: coarse)').matches || /#.*phone/.test(location.hash);
const GROUND = 5; // above the game's water level (world.js WL = 3)
const NAMES = { io: 'Io', kore: 'Kore' };
function toast(msg, ms = 2400) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), ms); }

// a little world for the creature and Wraith code: flat moss with a gentle swell
const world = { h: (x, z) => GROUND + Math.sin(x * 0.05) * 0.25 + Math.cos(z * 0.06) * 0.25, collide() { } };

function sky() {
  const g = new THREE.SphereGeometry(400, 32, 16), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uTime: U.uTime },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vD; float h(vec3 p){ p = fract(p * 0.3183 + .1) * 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main(){ float y = vD.y; vec3 c = mix(vec3(0.17, 0.13, 0.3), vec3(0.02, 0.012, 0.05), smoothstep(-0.05, 0.6, y));
        c += step(0.9965, h(floor(vD * 420.0))) * vec3(0.9, 0.85, 1.0) * smoothstep(0.02, 0.2, y);
        vec3 md = normalize(vec3(0.25, 0.5, 0.83)); float m = dot(vD, md); c += vec3(0.95, 0.93, 1.0) * smoothstep(0.9993, 0.9996, m) + vec3(0.25, 0.25, 0.45) * pow(max(m, 0.0), 60.0);
        gl_FragColor = vec4(c, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
function ground() {
  const g = new THREE.PlaneGeometry(260, 260, 130, 130); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, world.h(p.getX(i), p.getZ(i))); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: '#2c3a26', roughness: 0.95 });
  m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = 'varying vec3 vWp;\nfloat hh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }\n' + s.fragmentShader.replace('#include <map_fragment>',
      `#include <map_fragment>
      float n = vn(vWp.xz * 0.35) * 0.6 + vn(vWp.xz * 1.7) * 0.3 + vn(vWp.xz * 7.0) * 0.1;
      diffuseColor.rgb = mix(vec3(0.07, 0.11, 0.07), vec3(0.2, 0.27, 0.15), n) * (0.85 + 0.3 * vn(vWp.xz * 0.08));
      float moss = smoothstep(0.62, 0.8, vn(vWp.xz * 0.5 + 9.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.22, 0.2), moss * 0.5);`); };
  return new THREE.Mesh(g, m);
}
function trees(scene) {
  // a ring of dark trees round the glade, and a few stones
  const trunk = new THREE.CylinderGeometry(0.25, 0.45, 9, 8); trunk.translate(0, 4.5, 0);
  const crown = new THREE.ConeGeometry(3.2, 9, 9); crown.translate(0, 9.5, 0);
  const mT = new THREE.MeshStandardMaterial({ color: '#1a1214', roughness: 1 }), mC = new THREE.MeshStandardMaterial({ color: '#142018', roughness: 1 });
  const n = 46, iT = new THREE.InstancedMesh(trunk, mT, n), iC = new THREE.InstancedMesh(crown, mC, n), M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.sin(i * 7) * 0.05, r = 34 + (i * 37 % 17); const x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.8 + (i * 13 % 7) / 10;
    M.compose(V3(x, world.h(x, z) - 0.2, z), new THREE.Quaternion(), V3(s, s * (0.9 + (i % 3) * 0.15), s)); iT.setMatrixAt(i, M); iC.setMatrixAt(i, M); }
  scene.add(iT, iC);
  const st = new THREE.DodecahedronGeometry(1, 1), mS = new THREE.MeshStandardMaterial({ color: '#4a4650', roughness: 0.9, flatShading: true });
  for (const [x, z, s] of [[-7, 9, 0.8], [9, 6, 0.6], [-11, -4, 1.1], [6, -12, 0.7], [14, -3, 0.5]]) { const o = new THREE.Mesh(st, mS); o.position.set(x, world.h(x, z) + s * 0.3, z); o.scale.set(s * 1.3, s * 0.7, s); o.rotation.y = x; scene.add(o); }
}

export async function startClearing() {
  if (/shot/.test(location.hash)) document.body.classList.add('shot');
  $('#hud').classList.remove('gone'); if (TOUCH) $('#touch').classList.remove('gone');
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  $('#game').appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#2b2550', 0.012);
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 900);
  const moon = new THREE.DirectionalLight('#aab0ff', 1.6); moon.position.copy(U.uMoonDir.value).multiplyScalar(100); scene.add(moon);
  scene.add(new THREE.HemisphereLight('#6a58c0', '#203a20', 1.1));
  const skyM = sky(); scene.add(skyM); scene.add(ground()); trees(scene);
  await loadM7();
  const parts = new Particles(scene, 9000), bolts = new Bolts(parts);
  parts.mat.uniforms.uScale.value = innerHeight * 0.6;
  const creatures = new Creatures(scene, world, parts);
  const SPIRE = { x: 140, y: GROUND, z: 140, name: 'Test Spire', cleansed: false }; // far off: the Wraith sleeps until woken (walk out, or __T.wake())
  const wraiths = new Wraiths(scene, world, parts, bolts, { list: [SPIRE] });
  const great = new GreatSpells(scene, parts, world);
  const curtain = new CurtainCall(scene, parts, great), hour = new WitchingHour(scene), blades = new Blades(scene, parts);
  // the witches, as the game makes them (main.js)
  const W = {};
  for (const k of ['io', 'kore']) {
    const m = makeWitch(k); scene.add(m.root);
    const w = W[k] = { kind: k, m, pos: V3(k === 'io' ? 0 : -2, 0, k === 'io' ? -6 : -8), vy: 0, yaw: 0, speed: 0, light: 100, cd: { ult: 0 }, faint: 0, ground: true, hourFill: 0 };
    w.pos.y = world.h(w.pos.x, w.pos.z);
    w.target = { pos: w.pos, alive: () => true, point: () => w.pos.clone().add(V3(0, 1.1, 0)), radius: 0.5, witch: w };
    w.lamp = new THREE.PointLight(k === 'io' ? '#ffd8b0' : '#f0c0ff', 4, 7, 1.5); w.lamp.position.set(0.4, 1.4, 1.6); m.root.add(w.lamp);
    blades.add(w, { level: 1 }); hour.add(w);
  }
  let player = W.io, ally = W.kore;
  await Promise.all([witchReady, bladesReady]);
  const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.42, 0.35, 1.05); composer.addPass(bloom); composer.addPass(new OutputPass());
  // beasts and the Wraith's spire
  const spawnBeasts = () => { for (const [sp, x, z] of [['stag', 6, 4], ['hound', -5, 6], ['stoat', 3, 10]]) { const c = creatures.spawn(sp, x, z, true); c.state = 'wander'; } };
  spawnBeasts();
  const S = { t: 0, camYaw: 0, camPitch: 0.32, camDist: 6.5, frame: 0, keys: {}, input: { x: 0, y: 0 }, frozen: false, hourDur: 18 };
  // ---- how the game would wire the blades (see the slip's hooks)
  const targets = () => {
    const out = creatures.list.filter(c => c.cursed && c.active);
    for (const wr of wraiths.list) if (wr.alive()) out.push(wr);
    for (const b of bolts.list) if (b.hostile) { if (!b.tgtObj) b.tgtObj = { mote: b, alive: () => bolts.list.includes(b), point: () => b.pos, radius: 1.2 }; out.push(b.tgtObj); }
    return out;
  };
  const hit = (t, amount, w, kind) => {
    if (kind === 'entity') { if (wraiths.hit(t, amount, true) === 'banished') toast(`The ${t.name} is cut loose.`, 3000); }
    else if (kind === 'beast') { if (creatures.hit(t, amount, w.target)) toast(`A ${t.S.name} is itself again`, 1800); }
    else if (kind === 'mote') { t.mote.life = 0; parts.burst(t.mote.pos, COL.free, 14, 3, 0.3, 0.5); }
    w.hourFill = Math.min(1, w.hourFill + (kind === 'entity' ? 0.03 : 0.015)); // stand-in: the rules slip decides how the Hour fills
  };
  const bladeCtx = { targets, hit, trance: w => hour.active(w), camera };
  // ---- input
  const press = () => blades.press(player), release = () => blades.release(player);
  bindBladeInput({ press, release });
  const ult = w => {
    if (w.cd.ult > 0 || great.busy(w)) return;
    const tgt = wraiths.list.find(x => x.alive() && Math.hypot(x.pos.x - w.pos.x, x.pos.z - w.pos.z) < 90);
    if (!tgt) { toast('Great rituals answer only the Gnaw: press W to wake the Blight Wraith first.', 3000); return; }
    if (w.kind === 'kore' && hour.active(w)) { curtain.cast(w, tgt); toast('Kore takes the stage… Curtain Call.', 2400); }
    else { great.ritual(w, w.kind, tgt); toast(w.kind === 'io' ? 'Io prays… Lunara, answer us.' : 'Kore draws the seal… Sealed Fate.', 2200); }
    w.cd.ult = 3; const tp = tgt.point(); w.yaw = Math.atan2(tp.x - w.pos.x, tp.z - w.pos.z);
  };
  const startHour = w => { if (hour.active(w)) { hour.stop(w); return; } hour.start(w); w.hourT = S.hourDur; w.hourFill = 1; toast(w.kind === 'io' ? 'The Witching Hour: Io shines with the moon.' : 'The Witching Hour: Kore burns violet.', 2400); };
  const swap = () => { [player, ally] = [ally, player]; $('#hud').dataset.who = player.kind; $('#touch').dataset.who = player.kind; $('#who').textContent = NAMES[player.kind]; $('#cdUlt').textContent = player.kind === 'io' ? 'Lunara' : 'Sealed Fate'; $('#cdSpec').textContent = player.kind === 'io' ? 'Moonwell' : 'Mirage'; $('#bUlt').textContent = player.kind === 'io' ? 'Lunara' : 'Fate'; };
  addEventListener('keydown', e => { S.keys[e.code] = true;
    if (e.code === 'KeyH') startHour(player); if (e.code === 'KeyG') { __T.wake(player.pos.x + 12, player.pos.z + 10); toast('A Blight Wraith rises.'); } if (e.code === 'KeyR') ult(player); if (e.code === 'KeyQ') swap();
    if (e.code === 'Digit1' || e.code === 'Digit2') { // the next blade in the catalogue: 1 for Io, 2 for Kore
      const w = e.code === 'Digit1' ? W.io : W.kore, list = w.kind === 'io' ? KNIVES : KORE_BLADES, b = blades.get(w).b, n = list[(list.indexOf(b.name) + 1) % list.length];
      blades.setBlade(w, n); const c = BLADES[n]; toast(`${NAMES[w.kind]}: the ${c.label} (${c.where})`, 2600); }
    if (e.code === 'Equal' || e.code === 'Minus') { const b = blades.get(W.kore).b; b.setLevel(Math.max(1, Math.min(11, b.level + (e.code === 'Equal' ? 1 : -1)))); toast('Kore is level ' + b.level + (b.type === 'sickle' ? ': her sickle has ' + b.blade.n + ' haft segments' : '')); } });
  addEventListener('keyup', e => { S.keys[e.code] = false; });
  const cv = renderer.domElement; let drag = null;
  cv.addEventListener('mousedown', e => { drag = { x: e.clientX, y: e.clientY }; });
  addEventListener('mouseup', () => drag = null);
  addEventListener('mousemove', e => { if (!drag) return; S.camYaw -= (e.clientX - drag.x) * 0.0042; S.camPitch = Math.max(-0.2, Math.min(1.2, S.camPitch + (e.clientY - drag.y) * 0.0035)); drag = { x: e.clientX, y: e.clientY }; });
  const joy = $('#joy'), knob = $('#knob'), touches = {};
  cv.addEventListener('touchstart', e => { for (const t of e.changedTouches) { if (t.clientX < innerWidth * 0.45 && !touches.joy) { touches.joy = { id: t.identifier, x: t.clientX, y: t.clientY }; joy.style.left = t.clientX - 60 + 'px'; joy.style.top = t.clientY - 60 + 'px'; joy.classList.add('on'); } else touches[t.identifier] = { x: t.clientX, y: t.clientY }; } e.preventDefault(); }, { passive: false });
  cv.addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (touches.joy && t.identifier === touches.joy.id) { let dx = t.clientX - touches.joy.x, dy = t.clientY - touches.joy.y; const l = Math.hypot(dx, dy); if (l > 50) { dx *= 50 / l; dy *= 50 / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; S.input.x = dx / 50; S.input.y = -dy / 50; } else if (touches[t.identifier]) { const o = touches[t.identifier]; S.camYaw -= (t.clientX - o.x) * 0.006; S.camPitch = Math.max(-0.2, Math.min(1.2, S.camPitch + (t.clientY - o.y) * 0.005)); o.x = t.clientX; o.y = t.clientY; } } e.preventDefault(); }, { passive: false });
  const tend = e => { for (const t of e.changedTouches) { if (touches.joy && t.identifier === touches.joy.id) { touches.joy = null; S.input.x = S.input.y = 0; knob.style.transform = ''; joy.classList.remove('on'); } else delete touches[t.identifier]; } };
  cv.addEventListener('touchend', tend); cv.addEventListener('touchcancel', tend);
  const tbtn = (id, fn) => { const b = $(id); if (!b) return; b.addEventListener('touchstart', e => { e.preventDefault(); b.classList.add('press'); fn(); }, { passive: false }); b.addEventListener('touchend', e => { e.preventDefault(); b.classList.remove('press'); }); b.addEventListener('click', fn); };
  tbtn('#bUlt', () => ult(player)); $('#bHour').addEventListener('click', () => startHour(player)); $('#bSwap').addEventListener('click', swap);
  $('#help').innerHTML = TOUCH ? 'Blade: tap to strike, hold for a heavy swing · Hour: the Witching Hour' : '<b>C</b> blade (tap to strike, hold for a heavy swing) · <b>H</b> Witching Hour · <b>G</b> wake a Wraith · <b>R</b> great ritual · <b>Q</b> swap · <b>WASD</b> move, drag to look · <b>1</b> Io\u2019s next knife · <b>2</b> Kore\u2019s next blade · <b>+ −</b> Kore’s level';
  // ---- movement (a trimmed main.js stepWitch: walk, turn, the walk animation)
  const moveVec = () => { let ix = S.input.x, iy = S.input.y; const K = S.keys; if (K.KeyW) iy += 1; if (K.KeyS) iy -= 1; if (K.KeyA) ix -= 1; if (K.KeyD) ix += 1; const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    const f = V3(Math.sin(S.camYaw), 0, Math.cos(S.camYaw)), r = V3(-Math.cos(S.camYaw), 0, Math.sin(S.camYaw)); return f.multiplyScalar(iy).addScaledVector(r, ix); };
  const stepWitch = (w, dt, want) => {
    for (const k in w.cd) w.cd[k] = Math.max(0, w.cd[k] - dt);
    const v = w.ritualHold ? V3() : want; w.pos.x += v.x * dt; w.pos.z += v.z * dt; w.pos.y = world.h(w.pos.x, w.pos.z);
    const hs = Math.hypot(v.x, v.z); w.speed = hs;
    if (hs > 0.3) { const d = ((Math.atan2(v.x, v.z) - w.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; w.yaw += d * Math.min(1, dt * 12); }
    w.m.root.position.copy(w.pos); w.m.root.rotation.y = w.yaw; animateWitch(w.m, dt, hs, false, S.t);
  };
  const allyAI = dt => {
    const a = ally, p = player, side = V3(-Math.cos(S.camYaw), 0, Math.sin(S.camYaw));
    const goal = p.pos.clone().addScaledVector(V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), -2.4).addScaledVector(side, 2.2);
    const d = Math.hypot(goal.x - a.pos.x, goal.z - a.pos.z); let want = V3();
    if (!S.allyHold && d > 1.2 && !blades.busy(a)) want = V3(goal.x - a.pos.x, 0, goal.z - a.pos.z).normalize().multiplyScalar(Math.min(10, d * 2.2));
    stepWitch(a, dt, want);
    // she uses her blade on whatever is close (the game's ally AI can do the same: see the hooks)
    a.think = (a.think || 0) - dt;
    if (!S.allyHold && a.think <= 0) { a.think = 0.45 + Math.random() * 0.3; const near = targets().find(t => !t.mote && Math.hypot(t.point().x - a.pos.x, t.point().z - a.pos.z) < (t.entity ? 5 : 2.6)); if (near) { blades.press(a); setTimeout(() => blades.release(a), 60); } }
  };
  // ---- test hooks (screenshots)
  window.__T = {
    W, S, blades, hour, curtain, great, creatures, wraiths, camera, renderer, STANDIN,
    player: () => player, swap, startHour, ult,
    place: (k, x, z, yaw) => { const w = W[k]; w.pos.set(x, world.h(x, z), z); if (yaw !== undefined) w.yaw = yaw; },
    cam: (yaw, pitch, dist) => { S.camYaw = yaw; S.camPitch = pitch; if (dist) S.camDist = dist; },
    press: k => blades.press(W[k] || player), release: k => blades.release(W[k] || player),
    wake: (x = 14, z = 12) => { const wr = wraiths.list[0]; wr.state = 'fight'; wr.t = 0; wr.root.visible = true; wr.pos.set(x, 0, z); wr.hover = 1.2; wr.pin = wr.pos.clone(); },
    beasts: spawnBeasts,
    blade: (k, n) => blades.setBlade(W[k], n),
    step: (n, dt = 1 / 30) => { S.manual = true; for (let i = 0; i < n; i++) frame(dt, i === n - 1 ? 'hud' : false); composer.render(); },
    run: () => { S.manual = false; },
    beast: sp => creatures.list.find(c => c.sp === sp),
  };
  // ---- the loop
  const clock = new THREE.Timer();
  const loop = () => { requestAnimationFrame(loop); clock.update(); const d = clock.getDelta(); if (!S.manual) frame(S.frozen ? 0 : Math.min(S.dtMax || 0.05, d), true); };
  // one game frame; the test hook __T.step(n, dt) runs exact frames for picture strips
  const frame = (dt, draw) => {
    S.t += dt; S.frame++; U.uTime.value = S.t;
    stepWitch(player, dt, moveVec().multiplyScalar(7)); allyAI(dt);
    blades.update(dt, bladeCtx);
    for (const w of [player, ally]) if (hour.active(w)) { w.hourT -= dt; w.hourFill = Math.max(0, w.hourT / S.hourDur); if (w.hourT <= 0) hour.stop(w); }
    hour.update(dt, camera, innerHeight);
    const cctx = { camera, player: { pos: player.pos, speed: player.speed, light: player.light, asTarget: player.target }, maxCreatures: 30,
      targets: () => [player.target, ally.target], taint: (t, d, c) => { parts.burst(t.pos.clone().add(V3(0, 1, 0)), COL.curseB, 14, 3, 0.3, 0.4); }, summon: () => { }, won: () => { } };
    if (!S.freezeAI || S.frame < 4) creatures.update(dt, S.t, cctx);
    else for (const c of creatures.list) { c.hitT -= dt; c.barT -= dt; if (c.aura && c.cursed) c.aura.material.opacity = 0.05 + (c.hitT > 0 ? 0.4 : 0); }
    if (S.freezeAI) for (const wr of wraiths.list) { wr.atk = 99; wr.ang -= dt * 0.25; }
    wraiths.update(dt, S.t, { player: cctx.player, targets: cctx.targets, taint: cctx.taint, announce: w => toast(`The ${w.name} rises!`, 2600), banished: w => toast(`The ${w.name} is gone.`, 2600) });
    if (S.freezeAI) for (const wr of wraiths.list) if (wr.pin && wr.state === 'fight') { wr.pos.copy(wr.pin); wr.root.position.set(wr.pin.x, world.h(wr.pin.x, wr.pin.z) + (wr.hover || 0), wr.pin.z); wr.root.rotation.y = Math.atan2(player.pos.x - wr.pin.x, player.pos.z - wr.pin.z); }
    bolts.update(dt, b => b.hostile ? [player.target, ally.target] : targets(), (b, t) => { if (t.entity) wraiths.hit(t, b.power, false); }, (x, z) => world.h(x, z));
    great.update(dt, { camera, screenH: innerHeight, motes: () => bolts.list.filter(b => b.hostile), findGreatTarget: () => wraiths.list.find(x => x.alive()) || null,
      great: (t, p) => { if (t.entity) wraiths.hit(t, p, true); }, mend: () => { } });
    curtain.update(dt, camera);
    parts.update(dt);
    const tgt = player.pos.clone().add(V3(0, 1.55, 0)), cp = Math.cos(S.camPitch);
    const want = tgt.clone().add(V3(-Math.sin(S.camYaw) * cp, Math.sin(S.camPitch), -Math.cos(S.camYaw) * cp).multiplyScalar(S.camDist));
    want.y = Math.max(want.y, world.h(want.x, want.z) + 0.6);
    if (S.frame < 3 || S.snapCam) camera.position.copy(want); else camera.position.lerp(want, Math.min(1, dt * 12));
    camera.lookAt(S.look || tgt.clone().add(V3(0, 0.2, 0))); skyM.position.copy(camera.position);
    if (draw) composer.render();
    if (S.frame % 6 === 0 || draw === 'hud') { $('#lightFill').style.width = player.light + '%'; $('#hourFill').style.width = Math.round(player.hourFill * 100) + '%'; $('#hud').classList.toggle('hour', hour.active(player)); $('#cdUlt').textContent = player.kind === 'kore' && hour.active(player) ? 'Curtain Call' : player.kind === 'io' ? 'Lunara' : 'Sealed Fate'; }
  };
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); parts.mat.uniforms.uScale.value = innerHeight * 0.6; });
  swap(); swap();
  toast(TOUCH ? 'The blades test clearing. Tap Blade to strike, hold it for a heavy swing.' : 'The blades test clearing. C to strike, hold C for a heavy swing.', 3600);
  loop();
}
