// standin.js: a stand-in region page (play/airship-standin.html) for the airship to fly to, until the regionkit's
// Mirrormere page carries the airship itself. A small night lakeside: the lake, pines, a jetty, the landing spot.
// It does what every region page must: take the ticket before reading any save, then read the saves as its own.
// Walk with WASD or the left thumb, look by dragging. Noi waits by the jetty and flies you on (or home).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { makeWitch, animateWitch } from '../chars.js';
import { fbm } from '../noise.js';
import { Airship } from './index.js';
import { SPELLS } from '../rites.js';

const $ = (s) => document.querySelector(s), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), q = new URLSearchParams(location.search);
const PLACE = 'mirrormere', SPOT = { x: 0, z: -212, yaw: Math.PI / 2 }, LAKE = 178, WL = 0;
const PAGES = { home: 'airship-test.html?auto=laptop', mirrormere: 'airship-standin.html' };
// the land: a lake in a ring of rising wooded ground, flat at the landing spot
function h(x, z) {
  const r = Math.hypot(x, z), base = r < LAKE ? -4 + (r / LAKE) * 3.2 : -0.8 + (r - LAKE) * 0.09 + Math.max(0, r - 330) * 0.35;
  const hills = (fbm(x * 0.012, z * 0.012, 4) - 0.5) * 18 * Math.min(1, Math.max(0, (r - LAKE - 20) / 80));
  const flat = Math.exp(-((x - SPOT.x) ** 2 + (z - SPOT.z) ** 2) / (2 * 22 * 22));
  const y = base + hills; return y * (1 - flat) + 0.9 * flat;
}
(async () => {
  const got = await Airship.takeTicket();                   // first, before any save is read
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
  const R = new THREE.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(1.5, devicePixelRatio)); R.setSize(innerWidth, innerHeight);
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; document.body.prepend(R.domElement);
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x1a1430, 0.0042);
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 3000);
  const moonDir = V3(-0.4, 0.55, 0.7).normalize();
  const moon = new THREE.DirectionalLight('#aab0ff', 1.6); moon.position.copy(moonDir).multiplyScalar(100); scene.add(moon);
  scene.add(new THREE.HemisphereLight('#6a58c0', '#203a20', 1.1));
  // sky: a dome with stars, a band of the sky's river, and the moon (and its twin in the lake: one moon too many)
  { const g = new THREE.SphereGeometry(1500, 32, 16), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uMoon: { value: moonDir } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 vD; uniform vec3 uMoon; float hs(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
        void main(){ vec3 d = normalize(vD); float up = max(d.y, 0.); vec3 c = mix(vec3(.12,.08,.22), vec3(.03,.02,.08), pow(up,.6));
          vec3 cell = floor(d * 380.); float s = step(.9965, hs(cell)) * smoothstep(.0, .2, up); c += vec3(s) * (.6 + .4 * hs(cell + 1.));
          c += vec3(.25,.18,.35) * exp(-pow(dot(d, normalize(vec3(.3,.25,-.9))) * 5., 2.)) * up * .6;
          float md = dot(d, uMoon); c += vec3(1.,.96,.88) * smoothstep(.9992,.9995,md) + vec3(.35,.3,.5) * pow(max(md,0.), 60.) * .5;
          gl_FragColor = vec4(c,1.); }` });
    const sky = new THREE.Mesh(g, m); sky.renderOrder = -1; scene.add(sky); scene.userData.sky = sky; }
  // ground
  { const N = 220, S = 900, g = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = h(x, z); p.setY(i, y); const k = Math.min(1, Math.max(0, (y + 1) / 3)), n = fbm(x * 0.05, z * 0.05, 3);
      const c = new THREE.Color().setRGB(0.16 + 0.08 * n, 0.24 + 0.12 * k + 0.08 * n, 0.15, THREE.SRGBColorSpace); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))); }
  // the lake: dark glass with the moon in it
  { const w = new THREE.Mesh(new THREE.CircleGeometry(LAKE + 6, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0d1230, roughness: 0.08, metalness: 0.9, transparent: true, opacity: 0.92 }));
    w.position.y = WL; scene.add(w);
    const mm = new THREE.Mesh(new THREE.CircleGeometry(9, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd8d2ff, transparent: true, opacity: 0.75, fog: false })); mm.position.set(-40, WL + 0.02, 60); scene.add(mm); }
  // pines round the lake (instanced), kept off the landing ground
  { const trunk = new THREE.CylinderGeometry(0.18, 0.28, 3, 6).translate(0, 1.5, 0), crown = new THREE.ConeGeometry(2.2, 8, 8).translate(0, 6.5, 0);
    const mt = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 1 }), mc = new THREE.MeshStandardMaterial({ color: 0x18301f, roughness: 0.95 });
    const spots = []; let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    while (spots.length < 900) { const a = rnd() * Math.PI * 2, r = LAKE + 18 + rnd() * 240, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - SPOT.x, z - SPOT.z) < 34) continue; spots.push([x, h(x, z), z, 0.7 + rnd() * 0.7]); }
    for (const [geo, mat] of [[trunk, mt], [crown, mc]]) { const im = new THREE.InstancedMesh(geo, mat, spots.length), m4 = new THREE.Matrix4();
      spots.forEach(([x, y, z, k], i) => im.setMatrixAt(i, m4.compose(V3(x, y - 0.2, z), new THREE.Quaternion(), V3(k, k * (0.9 + (i % 7) * 0.05), k)))); scene.add(im); } }
  // the jetty, out into the lake beside the landing spot
  { const wood = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.95 }), j = new THREE.Group();
    for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.5), wood); b.position.set(0, 0.62, -i * 0.55); b.rotation.y = (i % 3 - 1) * 0.01; j.add(b); }
    for (let i = 0; i < 6; i++) for (const sx of [-1.1, 1.1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 3), wood); p.position.set(sx, -0.6, -i * 2.7); j.add(p); }
    j.position.set(SPOT.x - 16, 0, SPOT.z + 26); j.rotation.y = Math.PI; scene.add(j); }
  // the witches
  const W = {};
  for (const k of ['io', 'kore']) { const m = makeWitch(k); scene.add(m.root); W[k] = { kind: k, m, pos: V3(SPOT.x - 6, 0, SPOT.z + (k === 'io' ? 0 : -2)), yaw: 0, speed: 0 };
    W[k].pos.y = h(W[k].pos.x, W[k].pos.z); const lamp = new THREE.PointLight(k === 'io' ? '#ffd8b0' : '#f0c0ff', 4, 7, 1.5); lamp.position.set(0.4, 1.4, 1.6); m.root.add(lamp); }
  const player = W.io, ally = W.kore;
  // drawing: the game's own glow
  const composer = new EffectComposer(R); composer.addPass(new RenderPass(scene, camera));
  let glow = 42; const gl0 = read('eleven-altars.glow'); if (gl0 !== null) glow = +gl0;
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), glow / 100, 0.35, 1.05); bloom.enabled = glow > 0.5; composer.addPass(bloom); composer.addPass(new OutputPass());
  addEventListener('resize', () => { R.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  const S = window.__S = { hold: false, yaw: -0.6, pitch: 0.25, dist: 6.5, t: 0 };
  const toast = (m, ms) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), ms || 2600); };
  // what came with the witches: the numbers, read from this page's own saves (just written back from the ticket)
  function showNums() {
    const rules = read('eleven-altars.rules') || {}, prog = read('eleven-altars.progress') || {}, ws = read('altar-workshop.v1'), tv = read('eleven-altars.travel') || {};
    const rites = (prog.learned || []).map((k) => (SPELLS[k] ? SPELLS[k].name : k));
    const own = ws && ws.slots ? ws.slots.filter((s) => (s.items || []).length).length : 0;
    const rows = [['Level', rules.level ?? '–'], ['XP', rules.xp ?? '–'], ['Rites learned', rites.length ? rites.length + ': ' + rites.join(', ') : 'none'], ['Altars kindled', (prog.kindled || []).length], ['Your own altars', own], ['Places reached', (tv.reached || []).length]];
    $('#nums').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
    $('#sum').textContent = `Level ${rules.level ?? '–'} · ${rules.xp ?? '–'} XP · ${rites.length} rites`;
    window.__NUMS = { level: rules.level, xp: rules.xp, rites: prog.learned || [], kindled: prog.kindled || [], ownAltars: own, reached: tv.reached || [], came: got ? got.came : null };
  }
  showNums();
  $('#card').addEventListener('click', () => $('#card').classList.toggle('small'));
  if (innerWidth < 600 && !got) $('#card').classList.add('small');     // a phone: the short line, tap for the rest
  const air = window.__AIR = new Airship({
    scene, camera, place: PLACE, spot: SPOT, pages: PAGES, witches: W, lead: () => player, ground: (x, z) => Math.max(h(x, z), WL - 0.1), animate: animateWitch, toast,
    hold: (on) => { S.hold = on; document.body.classList.toggle('air-scene', on); },
    beforeDraw: (cam) => { scene.userData.sky.position.copy(cam.position); }, draw: () => composer.render(),
    onArrived: () => { S.yaw = Math.atan2(SPOT.x - player.pos.x, SPOT.z - player.pos.z) + 0.5; S.pitch = 0.18; showNums(); setTimeout(() => $('#card').classList.add('small'), 12000); },
    onLeave: q.get('stay') ? (url) => { window.__LEFT = url; } : null,
  });
  // walking about (kept simple: this page only has to carry the witches and the saves)
  const keys = {}, input = { x: 0, y: 0 };
  addEventListener('keydown', (e) => { keys[e.code] = true; }); addEventListener('keyup', (e) => { keys[e.code] = false; });
  let drag = null, joy = null;
  R.domElement.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.45) { joy = { id: e.pointerId, x: e.clientX, y: e.clientY }; $('#joy').style.left = e.clientX - 60 + 'px'; $('#joy').style.top = e.clientY - 60 + 'px'; $('#joy').classList.add('on'); } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  addEventListener('pointermove', (e) => {
    if (joy && e.pointerId === joy.id) { let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const l = Math.hypot(dx, dy); if (l > 50) { dx *= 50 / l; dy *= 50 / l; } $('#knob').style.transform = `translate(${dx}px,${dy}px)`; input.x = dx / 50; input.y = -dy / 50; }
    else if (drag && e.pointerId === drag.id) { S.yaw -= (e.clientX - drag.x) * 0.005; S.pitch = Math.max(-0.2, Math.min(1.1, S.pitch + (e.clientY - drag.y) * 0.004)); drag.x = e.clientX; drag.y = e.clientY; } });
  addEventListener('pointerup', (e) => { if (joy && e.pointerId === joy.id) { joy = null; input.x = input.y = 0; $('#knob').style.transform = ''; $('#joy').classList.remove('on'); } if (drag && e.pointerId === drag.id) drag = null; });
  const clock = new THREE.Timer();
  function stepWitch(w, want, dt) {
    const n = V3(w.pos.x + want.x * dt, 0, w.pos.z + want.z * dt); if (Math.hypot(n.x, n.z) < LAKE - 2 || Math.hypot(n.x, n.z) > 380) { want.set(0, 0, 0); } else { w.pos.x = n.x; w.pos.z = n.z; }
    w.pos.y = h(w.pos.x, w.pos.z); w.speed = Math.hypot(want.x, want.z);
    if (w.speed > 0.3) { const d = Math.atan2(Math.sin(Math.atan2(want.x, want.z) - w.yaw), Math.cos(Math.atan2(want.x, want.z) - w.yaw)); w.yaw += d * Math.min(1, dt * 10); }
    w.m.root.position.copy(w.pos); w.m.root.rotation.set(0, w.yaw, 0); animateWitch(w.m, dt, w.speed, false, S.t);
  }
  (function loop() {
    requestAnimationFrame(loop); clock.update(); const dt = Math.min(window.__dtMax || 0.05, clock.getDelta()); S.t += dt;
    if (air.update(dt)) return;
    if (!S.hold) {
      const ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + input.x, iy = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + input.y;
      const f = V3(Math.sin(S.yaw), 0, Math.cos(S.yaw)), r = V3(-f.z, 0, f.x), want = f.multiplyScalar(iy).add(r.multiplyScalar(-ix)); if (want.length() > 1) want.normalize(); want.multiplyScalar(6);
      stepWitch(player, want, dt);
      const goal = player.pos.clone().add(V3(-Math.sin(player.yaw) * 2.2 + Math.cos(player.yaw) * 1.8, 0, -Math.cos(player.yaw) * 2.2 - Math.sin(player.yaw) * 1.8)), d = Math.hypot(goal.x - ally.pos.x, goal.z - ally.pos.z);
      stepWitch(ally, d > 1.2 ? V3(goal.x - ally.pos.x, 0, goal.z - ally.pos.z).normalize().multiplyScalar(Math.min(8, d * 2)) : V3(), dt);
      const tgt = player.pos.clone().add(V3(0, 1.55, 0)), cp = Math.cos(S.pitch);
      const want2 = tgt.clone().add(V3(-Math.sin(S.yaw) * cp, Math.sin(S.pitch), -Math.cos(S.yaw) * cp).multiplyScalar(S.dist)); want2.y = Math.max(want2.y, h(want2.x, want2.z) + 0.6);
      camera.position.lerp(want2, Math.min(1, dt * 10)); camera.lookAt(tgt);
    }
    scene.userData.sky.position.copy(camera.position); composer.render();
  })();
  if (got || q.get('arrive') === PLACE) air.fromTicket(got);
  else { air.arrive({ far: 10, time: 0.01, say: false }); }        // opened on its own: Noi is already here
  window.__ready = true;
})();
