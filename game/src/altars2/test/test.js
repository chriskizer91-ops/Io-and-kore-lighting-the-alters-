// The altars test page (play/altars-test.html): a moonlit clearing with two lesser altars and the home valley's
// great altar, the real growth rules, the real Altar Workshop, and test buttons that stand in for the rest of the game.
//   #look           the viewer: every altar kind and region, day or night, close or far, with its numbers
//   (no hash)       the walk-through: raise an altar, earn a level, build the altar, rest and save, reload
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import * as R from '../../rules/index.js';
import { U } from '../../world.js';
import { KIT } from '../../altars.js';
import { createWorkshop } from '../../workshop/bench.js';
import { createRestPoints } from '../rest.js';
import { createLevelUp, givesText } from '../levelup.js';
import { greatAltar, greatestAltar, lesserAltar, altarNumbers, REGIONS, ORDER } from '../models.js';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree; THREE.Mesh.prototype.raycast = acceleratedRaycast;
const $ = q => document.querySelector(q), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hash = new URLSearchParams(location.hash.slice(1)), LOOK = hash.has('look'), PHONE = matchMedia('(pointer: coarse)').matches || innerWidth < 640;
const KEYS = { rules: 'altars-test.rules', rests: 'altars-test.rests', line: 'altars-test.line' };
const { sin, cos, PI, min, max, hypot } = Math;

// ------------------------------------------------------------------ renderer, scene, light
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, hash.has('px1') ? 1 : 2)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(PHONE ? 58 : 48, innerWidth / innerHeight, 0.05, 900);
const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = 1.5; controls.minDistance = 0.8; controls.maxDistance = 60;
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.34, 0.4, 1.1); composer.addPass(bloom); composer.addPass(new OutputPass());
bloom.enabled = !hash.has('nobloom');
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
const hemi = new THREE.HemisphereLight('#6a58c0', '#203a20', 1.1); scene.add(hemi);
const moon = new THREE.DirectionalLight('#b4b8ff', 1.7); moon.position.copy(U.uMoonDir.value).multiplyScalar(40); moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 120 }); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.02; scene.add(moon, moon.target);
scene.fog = new THREE.FogExp2('#2b2550', 0.012);
function setDay(day) {
  hemi.color.set(day ? '#cfe0ff' : '#6a58c0'); hemi.groundColor.set(day ? '#5a6a40' : '#203a20'); hemi.intensity = day ? 1.5 : 1.1;
  moon.color.set(day ? '#fff2dc' : '#b4b8ff'); moon.intensity = day ? 3.0 : 1.7; moon.position.set(day ? -14 : U.uMoonDir.value.x * 40, day ? 30 : U.uMoonDir.value.y * 40, day ? 18 : U.uMoonDir.value.z * 40);
  scene.fog.color.set(day ? '#a8c0e0' : '#2b2550'); scene.fog.density = day ? 0.006 : 0.012; skyU.uDay.value = day ? 1 : 0; renderer.toneMappingExposure = day ? 1.0 : 1.15; bloom.strength = day ? 0.15 : 0.34;
}

// ------------------------------------------------------------------ the clearing
const groundAt = (x, z) => { const r = hypot(x, z); let h = 0.35 * KIT.n3(x * 0.06, 1, z * 0.06) + 0.15 * KIT.n3(x * 0.2, 2, z * 0.2); h *= KIT.sst(3, 9, min(hypot(x + 4, z - 6), hypot(x - 7, z + 2), hypot(x, z + 14) - 4)); return h + KIT.sst(28, 70, r) * 9; };
const skyU = { uDay: { value: 0 } };
scene.add(new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uDay; varying vec3 vD; float h(vec3 p){ p = fract(p * 0.3183 + .1) * 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    void main(){ float y = max(vD.y, 0.); vec3 c = mix(vec3(0.23, 0.17, 0.36), vec3(0.03, 0.025, 0.08), pow(y, 0.55));
      vec3 q = floor(vD * 420.); float s = step(0.996, h(q)) * smoothstep(0.02, 0.25, y); c += s * vec3(1.0, 0.95, 1.0) * (0.6 + 0.4 * h(q + 3.));
      vec3 md = normalize(vec3(0.25, 0.5, 0.83)); float m = dot(vD, md); c += vec3(0.9, 0.9, 1.0) * smoothstep(0.9993, 0.9996, m) * 1.6 + vec3(0.5, 0.45, 0.9) * pow(max(m, 0.), 60.) * 0.35;
      c = mix(c, mix(vec3(0.62, 0.72, 0.86), vec3(0.3, 0.48, 0.78), pow(y, 0.6)), uDay);
      gl_FragColor = vec4(c, 1.); }` })));
const world = new THREE.Group(); scene.add(world);
{
  const g = new THREE.PlaneGeometry(240, 240, 200, 200).rotateX(-PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), m = 0.5 + 0.5 * KIT.n3(x * 1.3, 4, z * 1.3); p.setY(i, groundAt(x, z));
    c.set('#3d6a30').lerp(new THREE.Color('#4f7a2c'), m * 0.7).lerp(new THREE.Color('#5e4a78'), 0.25 * (0.5 + 0.5 * KIT.n3(x * 0.4, 9, z * 0.4))); col.set([c.r, c.g, c.b], i * 3); }
  g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); gm.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * 0.2;\n#include <opaque_fragment>'); };
  const ground = new THREE.Mesh(g, gm); ground.receiveShadow = true; world.add(ground);
  // grass, kept off the altars' own ground
  const N = PHONE ? 30000 : 70000, pos = new Float32Array(N * 9), cl = new Float32Array(N * 9); let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const clear = (x, z) => min(hypot(x + 4, z - 6) / 1.1, hypot(x - 7, z + 2) / 1.1, (hypot(x, z + 14)) / 5.1);
  for (let i = 0; i < N; i++) { const a = rnd() * PI * 2, r = 1 + Math.pow(rnd(), 0.7) * 40, x = cos(a) * r, z = sin(a) * r + 2, y = groundAt(x, z), k = clear(x, z);
    const h = (0.06 + rnd() * 0.17) * KIT.sst(1, 1.5, k), w = 0.014 + rnd() * 0.016, an = rnd() * PI * 2, lx = cos(an) * w, lz = sin(an) * w, b = (rnd() - 0.5) * 0.12, purple = rnd() < 0.2;
    pos.set([x - lx, y, z - lz, x + lx, y, z + lz, x + b, y + h, z + b * 0.6], i * 9); const top = new THREE.Color(purple ? '#d6b8ff' : '#c6ea6a'), base = new THREE.Color(purple ? '#7a5aa8' : '#5a9a34').multiplyScalar(0.45);
    cl.set([base.r, base.g, base.b, base.r, base.g, base.b, top.r, top.g, top.b], i * 9); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.BufferAttribute(cl, 3)); gg.computeVertexNormals();
  const grass = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })); grass.receiveShadow = true; world.add(grass);
  // pines at the edge of sight
  const pines = []; let s2 = 3; const r2 = () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; };
  for (let i = 0; i < 120; i++) { const a = r2() * PI * 2, r = 42 + r2() * 40, x = cos(a) * r, z = sin(a) * r, h = 6 + r2() * 8, y = groundAt(x, z);
    for (let k = 0; k < 4; k++) pines.push(KIT.pt(new THREE.ConeGeometry(h * (0.32 - k * 0.06), h * 0.42, 7).translate(x, y + h * (0.3 + k * 0.19), z).toNonIndexed(), KIT.mix('#173a3a', '#2e6060', 0.3 + r2() * 0.4), 0)); }
  world.add(new THREE.Mesh(KIT.merged(pines), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })));
}

// ------------------------------------------------------------------ the rules, the altars, the workshop, the level-up
const loadJ = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
let RS = R.load(loadJ(KEYS.rules)).st;
const saveRules = () => { try { localStorage.setItem(KEYS.rules, JSON.stringify(R.save(RS))); } catch (_) { } };
const SITES = [{ id: 'lesser-1', kind: 'lesser', x: -4, z: 6, rot: 0.35 }, { id: 'lesser-2', kind: 'lesser', x: 7, z: -2, rot: -0.6 }, { id: 'great-home', kind: 'great', x: 0, z: -14, rot: 0 }];
// resting anywhere (and lighting a great altar, and building an altar) restores both witches' light and saves
const rest = createRestPoints({ scene, sites: SITES, region: 'home', groundAt, key: KEYS.rests, onRest: (o, why) => {
  for (const k of ['io', 'kore']) { RS.witches[k].light = R.stats(RS, k).light; RS.witches[k].fainted = false; }
  saveRules(); hud();
  toast(why === 'lit' ? 'The great altar is lit. Light restored, the game is saved.' : why === 'built' ? '' : 'Rested. Light restored, the game is saved.');
} });
const ws = createWorkshop({});
let fight = false;
const lvl = createLevelUp(R, () => RS, ws, {
  inFight: () => fight, say: text => line(text), onLine: L => { lvl.lineFor = L; try { localStorage.setItem(KEYS.line, String(L)); } catch (_) { } hud(); },
  onBuilt: ({ where, items, level }) => { const o = rest.byId(where.id); rest.dress(o, items); rest.rest(o, 'built'); toast(`Level ${level}. The altar stays here. The game is saved.`); },
});
lvl.lineFor = +(localStorage.getItem(KEYS.line) || 0);

// ------------------------------------------------------------------ walking (a stand-in for the witches: the view walks)
const walker = { p: V(0, 0, 16), go: null };
function frontOf(o, d) { const a = o.rot || 0; return V(o.x + sin(a) * d, 0, o.z + cos(a) * d); }
function walkTo(i) { const o = rest.list[i]; const to = frontOf(o, o.kind === 'lesser' ? 2.0 : 6.4); walker.go = { from: walker.p.clone(), to, t: 0, look: V(o.x, groundAt(o.x, o.z) + (o.kind === 'lesser' ? 0.7 : 1.8), o.z), dur: max(1.2, walker.p.distanceTo(to) / 6) }; }
function placeAt(o) { walker.p.copy(frontOf(o, o.kind === 'lesser' ? 2.0 : 6.4)); const look = V(o.x, groundAt(o.x, o.z) + (o.kind === 'lesser' ? 0.7 : 1.8), o.z); controls.target.copy(look); camera.position.copy(walker.p).add(V(0, groundAt(walker.p.x, walker.p.z) + 1.7, 0)).addScaledVector(look.clone().sub(walker.p).setY(0).normalize(), -0.4); }
// at the start: wake at the last altar rested at, or at the clearing's edge
{ const last = rest.last(); if (last) placeAt(last); else { controls.target.set(-2, 0.8, 4); camera.position.set(1.5, 2.2, 13); } }

// ------------------------------------------------------------------ the little interface
let lineT = 0, toastT = 0;
function line(t) { const l = $('#line'); l.textContent = t; l.classList.add('on'); clearTimeout(lineT); lineT = setTimeout(() => l.classList.remove('on'), 5200); }
function toast(t, ms = 2800) { const l = $('#toast'); l.textContent = t; l.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => l.classList.remove('on'), ms); }
function hud() {
  const n = R.nextLevel(RS), prev = R.xpFor(RS.level); $('#lvN').textContent = RS.level;
  $('#xpBar').style.width = Math.min(100, 100 * (RS.xp - prev) / max(1, n.xpNeeded - prev)) + '%';
  $('#lvStar').classList.toggle('on', n.ready && lvl.lineFor >= RS.level + 1); // shown with the line, never before it
  for (const k of ['io', 'kore']) $('#' + k + 'Bar').style.width = (100 * RS.witches[k].light / R.stats(RS, k).light) + '%';
  $('#fight').classList.toggle('gone', !fight);
  $('[data-a=fight]').textContent = fight ? 'End the fight' : 'Start a fight';
}
let near = null, pendingLight = null;
function actUI() {
  const o = rest.near(walker.p.x, walker.p.z), b = $('#act'); near = o;
  if (!o || walker.go || lvl.busy) { b.classList.add('gone'); return; }
  let t = '';
  if (!rest.isRaised(o)) t = 'Raise the altar';
  else if (!rest.isLit(o)) t = '';            // a great altar is lit by its rite (in the test: the Test menu)
  else if (lvl.ready() && !fight) t = 'Build the altar';
  else t = 'Rest';
  b.textContent = t; b.classList.toggle('gone', !t);
}
$('#act').onclick = () => {
  const o = near; if (!o) return;
  if (!rest.isRaised(o)) { rest.raise(o); toast('The altar rises.'); return; }
  if (!rest.isLit(o)) return;
  if (lvl.ready() && !fight) { lvl.open({ id: o.id, kind: o.kind, region: o.region }); return; }
  rest.rest(o);
};
$('#menuBtn').onclick = e => { e.stopPropagation(); $('#menu').classList.toggle('gone'); };
addEventListener('pointerdown', e => { if (!e.target.closest('#menu') && e.target.id !== 'menuBtn') $('#menu').classList.add('gone'); }, true);
for (const btn of document.querySelectorAll('#menu button')) btn.onclick = () => {
  const a = btn.dataset.a; $('#menu').classList.add('gone');
  if (a === 'level') { const n = R.nextLevel(RS); R.award(RS, max(0, n.xpToGo)); saveRules(); hud(); if (fight) toast('XP earned. (The fight is still on.)'); }
  if (a === 'hit') { R.hurt(RS, 'io', 35); R.hurt(RS, 'kore', 50); saveRules(); hud(); }
  if (a === 'fight') { fight = !fight; hud(); }
  if (a.startsWith('go:')) walkTo(+a.slice(3));
  if (a === 'light') { const g = rest.byId('great-home'); if (rest.isLit(g)) { toast('The great altar is already lit.'); return; } if (hypot(walker.p.x - g.x, walker.p.z - g.z) > 12) walkTo(2); pendingLight = g; }
  if (a === 'look') { location.hash = 'look'; location.reload(); }
  if (a === 'forget') { for (const k of Object.values(KEYS)) localStorage.removeItem(k); location.hash = ''; location.reload(); }
};
addEventListener('keydown', e => { if (ws.isOpen()) return; if (e.key === 'l') $('[data-a=level]').click(); if (e.key === 'Enter' || e.key === ' ') $('#act').click(); });

// ------------------------------------------------------------------ the viewer (#look)
const LK = { kind: hash.get('kind') || 'great', region: hash.get('region') || 'home', day: hash.has('day'), far: hash.has('far'), lit: hash.has('unlit') ? 0 : 1 };
let lkModel = null;
function lookBuild() {
  if (lkModel) scene.remove(lkModel.grp);
  const lit = { value: LK.lit ? 0.7 : 0.05 };
  lkModel = LK.kind === 'lesser' ? lesserAltar({ region: LK.region, lit, raised: 1 }) : LK.kind === 'greatest' ? greatestAltar({ lit }) : greatAltar({ region: LK.region, lit });
  scene.add(lkModel.grp); lkModel.grp.position.set(0, 0, 0);
  const n = altarNumbers(), L = LK.kind === 'lesser', N = L ? n.lesser : n.great, stone = L ? N.stone : LK.kind === 'greatest' ? N.greatest : N.stone, hi = L ? N.hi.main : LK.kind === 'greatest' ? N.hi.greatest : N.hi.great;
  $('#nums').innerHTML = `<b>${lkModel.tris.toLocaleString()}</b> triangles drawn (the stone ${stone.toLocaleString()}, the rest candles, lamps, flowers and threads)<br>
    Baked from a detailed model of <b>${(hi / 1e6).toFixed(1)} million</b> triangles<br>
    Its data in the game: <b>${(N.bytes / 1048576).toFixed(2)} MB</b>${L ? '' : ' (shared by every great altar and the greatest)'} · textures ${N.atlas[0]} × ${N.atlas[1]}, ${N.mm.toFixed(1)} mm a texel`;
  const S = LK.kind === 'greatest' ? 2.6 : L ? 0.42 : 1;
  const close = { lesser: [[1.35, 1.25, 1.6], [0, 0.72, -0.15]], great: [[3.3, 2.7, 5.0], [0, 1.55, 0]], greatest: [[7, 5, 10], [0, 3, 0]] }[LK.kind];
  const far = { lesser: [[3.4, 2.2, 4.6], [0, 0.6, -0.2]], great: [[9, 6, 14], [0, 2.6, -0.5]], greatest: [[22, 13, 30], [0, 8, 0]] }[LK.kind];
  const [cp, tg] = LK.far ? far : close; camera.position.set(...cp); controls.target.set(...tg); void S;
  setDay(LK.day);
  return lkModel;
}
function lookUI() {
  const chips = (el, list, key) => { el.innerHTML = ''; for (const [v, label] of list) { const b = document.createElement('button'); b.className = 'chip' + (LK[key] === v ? ' on' : ''); b.textContent = label; b.onclick = () => { LK[key] = v; lookUI(); lookBuild(); }; el.appendChild(b); } };
  chips($('#lkKind'), [['lesser', 'Lesser altar'], ['great', 'Great altar'], ['greatest', 'The greatest']], 'kind');
  chips($('#lkView'), [[false, 'Night'], [true, 'Day']], 'day');
  const v2 = document.createElement('span'); v2.style.width = '6px'; $('#lkView').appendChild(v2);
  for (const [v, label] of [[false, 'Close'], [true, 'Far']]) { const b = document.createElement('button'); b.className = 'chip' + (LK.far === v ? ' on' : ''); b.textContent = label; b.onclick = () => { LK.far = v; lookUI(); lookBuild(); }; $('#lkView').appendChild(b); }
  const sel = $('#lkRegion'); sel.innerHTML = ORDER.filter(k => k !== 'heartisle').map(k => `<option value="${k}"${k === LK.region ? ' selected' : ''}>${REGIONS[k].n}. ${REGIONS[k].name}</option>`).join('');
  sel.disabled = LK.kind === 'greatest'; sel.onchange = () => { LK.region = sel.value; lookBuild(); };
}
if (LOOK) {
  $('#walkUi').classList.add('gone'); $('#look').classList.remove('gone'); world.visible = !hash.has('bare');
  for (const o of rest.list) o.model.grp.visible = false;
  lookUI(); lookBuild();
}

// ------------------------------------------------------------------ the loop
let last = performance.now(), t = 0, frames = 0;
function loop() {
  requestAnimationFrame(loop);
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (ws.isOpen()) return; // the workshop draws itself; the clearing rests
  t += dt; U.uTime.value = t; frames++;
  if (!LOOK) {
    if (walker.go) { const g = walker.go; g.t = min(1, g.t + dt / g.dur); const e = g.t < 0.5 ? 2 * g.t * g.t : 1 - Math.pow(-2 * g.t + 2, 2) / 2; walker.p.lerpVectors(g.from, g.to, e);
      const eye = walker.p.clone().add(V(0, groundAt(walker.p.x, walker.p.z) + 1.7, 0)).addScaledVector(g.look.clone().sub(g.to).setY(0).normalize(), -0.4);
      camera.position.lerp(eye, min(1, dt * 4 + e * 0.2)); controls.target.lerp(g.look, min(1, dt * 3 + e * 0.15)); if (g.t >= 1) { walker.go = null; camera.position.copy(eye); controls.target.copy(g.look); } }
    if (pendingLight && !walker.go) { rest.light(pendingLight); pendingLight = null; }
    rest.update(dt, t); R.tick(RS, dt); lvl.tick(); actUI();
  } else if (lkModel) lkModel.update(dt, t);
  controls.update(); if (bloom.enabled) composer.render(); else renderer.render(scene, camera);
}
hud();
Promise.all([...rest.list.map(o => o.model.ready)]).then(() => { window.__ready = true; });
requestAnimationFrame(loop);

// for the screenshot and walk-through scripts (tools/tests/altars/)
window.__T = { R, get RS() { return RS; }, rest, lvl, ws, walkTo, placeAt, camera, controls, hud, toast, setDay, get near() { return near; }, get frames() { return frames; }, get walking() { return !!walker.go; },
  cap: s => { const c = $('#cap'); c.textContent = s || ''; c.classList.toggle('gone', !s); }, set fight(v) { fight = v; hud(); }, get fight() { return fight; }, lookBuild, LK };
