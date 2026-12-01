import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { World, U, SPIRES, SPAWN, WL, edgeD } from './world.js';
import { Edges } from './edges/index.js';
import { makeWitch, animateWitch } from './chars.js';
import { Particles, Bolts, COL } from './magic.js';
import { Creatures } from './creatures.js';
import { Spires, HollowStar } from './boss.js';
import { rng } from './noise.js';
import { loadM7 } from './m7.js';
import { Altars } from './altars.js';
import { kitMaterials, pieceInstance, animateSpins } from './altars.js';
import { createWorkshop, geometryFor, itemMatrix, SAVE_KEY as ALTAR_SAVE } from './workshop/bench.js';
import { Solids } from './solids.js';
import { Landmarks } from './landmarks.js';
import { GreatSpells } from './ults.js';
import { Wraiths } from './entity.js';
import { MapUI, Grimoire, GRIMOIRE } from './ui.js';
import { RITES, SPELLS, openRite, riteOpen, loadProgress, saveProgress, chime } from './rites.js';
import { FieldRites } from './fieldspells.js';
import { runBench, countLoaded } from './bench.js';
import * as R from './rules/index.js';
import { createRestPoints } from './altars2/rest.js';
import { createLevelUp } from './altars2/levelup.js';
import { HOME_SITES, HOME_GREAT } from './altars2/sites.js';
import { Airship } from './airship/index.js';
import { PLACES } from './airship/places.js';
import { Blades, STANDIN } from './blades/attacks.js';
import { createGear } from './gear/screens.js';
import { WitchTrinkets } from './gear/fit.js';
import { bladeForGear } from './blades/catalog.js';
import { bindBladeInput } from './blades/ui.js';
import { WitchingHour } from './trance/trance.js';
import { CurtainCall } from './trance/curtain.js';
// One game, many places: the home valley's page has no chapter (CHAPTER is null); a chapter page (built by build.mjs
// as play/chapter-<place>.html) gets its place's own module here, and `ch` is that place running (game/src/chapter/).
import { CHAPTER } from './chapter/current.js';

const $ = s => document.querySelector(s);
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TOUCH = matchMedia('(pointer: coarse)').matches;

const PRESETS = {
  phone: { terrainSeg: 511, grassNear: 2600, grassFar: 600, grassR0: 22, grassR1: 70, flowers: 140, flowerR: 45, treeD: [30, 110, 330], smallD: 40, fireflies: 900, caps: [800, 5000, 14000], detail: { leaves: 60, strands: 140, whorls: 9, needles: 6, capRings: 10, capSeg: 24, fernLeaflets: 6, bushLeaves: 90 }, bloom: false, pr: 0.75, fog: 0.0031, maxCreatures: 16 },
  laptop: { terrainSeg: 1023, grassNear: 6500, grassFar: 1200, grassR0: 38, grassR1: 125, flowers: 280, flowerR: 70, treeD: [55, 200, 540], smallD: 70, fireflies: 2200, caps: [2500, 14000, 32000], detail: { leaves: 160, strands: 360, whorls: 13, needles: 10, capRings: 18, capSeg: 44, fernLeaflets: 10, bushLeaves: 220 }, bloom: true, pr: 1, fog: 0.0021, maxCreatures: 28 },
  ultra: { terrainSeg: 1023, grassNear: 11000, grassFar: 2000, grassR0: 52, grassR1: 170, flowers: 420, flowerR: 90, treeD: [85, 290, 720], smallD: 95, fireflies: 3400, caps: [5000, 22000, 42000], detail: { leaves: 320, strands: 760, whorls: 18, needles: 14, capRings: 26, capSeg: 64, fernLeaflets: 14, bushLeaves: 420 }, bloom: true, pr: 1, fog: 0.00165, maxCreatures: 34 },
};
const NAMES = { io: 'Io', kore: 'Kore' };

let Q, renderer, scene, camera, composer, world, parts, bolts, creatures, spires, star, clock, altars, great, wraiths, bloom, mapUI, grim;
let blades, hour, curtain; // the blades slip
let gear; // the gear slip
let RS = null, rests = null, levelUp = null, airship = null, gotTicket = null; // rules, altars, airship
let ch = null; // the chapter running on this page (null in the home valley)
const PLACE = CHAPTER ? CHAPTER.id : 'home';
// each place's page, for the airship and the map (game/src/airship/places.js: only places whose page is built)
const PAGES = Object.fromEntries(PLACES.filter(p => p.built).map(p => [p.id, p.page]));
const S = { found: new Set(), started: false, paused: false, t: 0, frame: 0, camYaw: 0, camPitch: 0.28, camDist: 6.5, showStats: false, won: false, freedAtWin: 0 };
const W = {}; // witches by kind
let player, ally, decoy = null;
let field = null, progress = { learned: [], kindled: [] }, closeRite = null, riteNear = null;
const solids = new Solids(); let landmarks = null; let edges = null;
const input = { x: 0, y: 0, jump: false, keys: {} };

function fmt(n) { return n >= 1e9 ? (n / 1e9).toFixed(2) + ' B' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' M' : n >= 1e3 ? (n / 1e3).toFixed(0) + ' K' : String(Math.round(n)); }
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), ms); }

// ---------------------------------------------------------------- boot
async function start(preset) {
  gotTicket = await Airship.takeTicket(); // arriving by airship puts the travelling saves back before anything reads them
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
  scene.fog = new THREE.FogExp2(U.uFogColor.value, Q.fog * 0.9);
  U.uFogDensity.value = Q.fog;
  camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, CHAPTER ? 5000 : 4000);
  const moon = new THREE.DirectionalLight('#aab0ff', 1.6); moon.position.copy(U.uMoonDir.value).multiplyScalar(100); scene.add(moon);
  scene.add(new THREE.HemisphereLight('#6a58c0', '#203a20', 1.1));
  if (CHAPTER) await startChapter(preset, prog); else await startValley(preset, prog);
  progress = Object.assign({ learned: [], kindled: [] }, loadProgress());
  if (!ch) for (const i of progress.kindled) if (altars.list[i]) altars.kindle(altars.list[i]); // the valley's little altars (a chapter keeps its own)
  for (const sp of progress.learned) S.found.add('rite:' + sp);
  GRIMOIRE.push({ id: 'rites', title: 'Rites', entries: Object.entries(RITES).map(([k, r]) => { const a = altars.list.find(o => o.kind === k);
    return { name: SPELLS[r.spell].name, key: 'rite:' + r.spell, seal: 'learned', text: SPELLS[r.spell].text + ' Cast it with T, or the rite button.', note: `Not yet learned. Its puzzle waits at the ${a ? a.name : (ch ? 'altar in the home valley' : 'altar')}.` }; }) });
  if (ch) ch.grimoire(GRIMOIRE, S.found);
  field = new FieldRites({ scene, world, solids, landmarks, parts, altars, WL }); field.onSay = toast;
  grim = new Grimoire(S.found);
  world.stats.world += altars.tris;
  const SP = ch ? ch.spawn : SPAWN;
  for (const k of ['io', 'kore']) {
    const m = makeWitch(k); scene.add(m.root);
    const w = W[k] = { kind: k, m, pos: V3(SP.x + (k === 'io' ? 0 : -2), 0, SP.z + (k === 'io' ? 0 : -2)), vy: 0, yaw: SP.yaw || 0, speed: 0, light: 100, cd: { cast: 0, special: 0, dash: 0, ult: 0 }, dashT: 0, invT: 0, hurtT: 0, ground: true, faint: 0 };
    w.pos.y = world.h(w.pos.x, w.pos.z);
    w.target = { pos: w.pos, alive: () => true, point: () => w.pos.clone().add(V3(0, 1.1, 0)), radius: 0.5, witch: w };
    w.asTarget = w.target;
    w.lamp = new THREE.PointLight(k === 'io' ? '#ffd8b0' : '#f0c0ff', 4, 7, 1.5); w.lamp.position.set(0.4, 1.4, 1.6); m.root.add(w.lamp);
  }
  if (ch) S.camYaw = SP.yaw || 0;
  player = W.io; ally = W.kore;
  blades = new Blades(scene, parts); hour = new WitchingHour(scene); curtain = new CurtainCall(scene, parts, great);
  for (const w of [W.io, W.kore]) { blades.add(w, { level: 1 }); hour.add(w); }
  growthSetup(W);
  for (const w of [W.io, W.kore]) { const worn = RS.witches[w.kind].worn; w.trinkets = new WitchTrinkets(w.m, w.kind); w.trinkets.setBangle(worn.bangle); w.trinkets.setCharm(worn.charm); const bl = bladeForGear(worn.blade); if (bl) blades.setBlade(w, bl); }
  gear = createGear(R, () => RS, { who: () => player.kind, onChange: saveRules,
    onWear: (k, slot, id, blade) => { const w = W[k]; if (slot === 'blade' && blade) blades.setBlade(w, blade); if (slot === 'bangle') w.trinkets.setBangle(id); if (slot === 'charm') w.trinkets.setCharm(id); },
    pause: () => { S.paused = true; try { document.exitPointerLock && document.exitPointerLock(); } catch (_) { } input.keys = {}; input.x = input.y = 0; }, resume: () => { S.paused = false; } });
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.42, 0.35, 1.05);
  composer.addPass(bloom);
  let g0 = Q.bloom ? 42 : 0; try { const s = localStorage.getItem('eleven-altars.glow'); if (s !== null) g0 = +s; } catch (_) { }
  setGlow(g0);
  composer.addPass(new OutputPass());
  parts.mat.uniforms.uScale.value = innerHeight * 0.6;
  world.ffMat.uniforms.uScale.value = innerHeight;
  addEventListener('resize', onResize);
  bindInput();
  S.showStats = preset === 'ultra'; $('#stats').classList.toggle('gone', !S.showStats);
  if (ch) { camera.position.set(SP.x, world.h(SP.x, SP.z) + 3, SP.z); camera.updateMatrixWorld(); world.readyTerrain(camera, new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))); }
  $('#loading').classList.add('gone'); $('#hud').classList.remove('gone');
  if (TOUCH) $('#touch').classList.remove('gone');
  S.started = true; clock = new THREE.Timer();
  updatePortrait();
  if (ch) ch.begin({ arriving: !!(gotTicket && new URLSearchParams(location.search).get('arrive') === PLACE) });
  else toast('Something fell from between the stars. Unbind what it cursed.', 4200);
  requestAnimationFrame(loop);
}
// the home valley: its land and everything in it (the Moonwood, Chapter I)
async function startValley(preset, prog) {
  world = new World(scene, Q);
  await world.build(prog);
  await prog('Waking the creatures', 0.9);
  await loadM7();
  parts = new Particles(scene, Q.bloom ? 9000 : 5000);
  bolts = new Bolts(parts);
  creatures = new Creatures(scene, world, parts);
  creatures.populate(SPIRES, rng(77));
  spires = new Spires(scene, world, parts);
  star = new HollowStar(scene, world, parts, bolts);
  altars = new Altars(scene, world, parts);
  await prog('Raising your own altars', 0.93); raiseBuilt();
  landmarks = new Landmarks(scene, world, solids); landmarks.lite = preset === 'phone'; await landmarks.build(prog); solids.build(); world.stats.world += landmarks.tris;
  edges = new Edges({ scene, world, U, quality: preset }); await edges.build(prog); world.stats.world += edges.tris;
  edges.onAirship = yes => toast(yes ? 'You signal the airship.' : 'Not now.', 2400);
  great = new GreatSpells(scene, parts, world);
  wraiths = new Wraiths(scene, world, parts, bolts, spires);
  wraiths.onHint = () => toast('Small spells barely touch a Wraith. Use your great ritual (R or the gold button).', 3600);
  star.big = true;
  mapUI = new MapUI(world, () => ({ player, ally, camYaw: S.camYaw, spires: spires.list, altars: [...altars.list, ...builtPins()], marks: landmarks ? landmarks.marks : [], wraiths: wraiths.list, star }));
}
// a chapter's place (game/src/chapter/<place>/): its own land, beasts, Gnaw, rite, finds and story; the valley's
// Spires, Hollow Star, eleven little altars and landmarks are not here (the chapter hands in quiet stand-ins for them)
async function startChapter(preset, prog) {
  world = CHAPTER.makeWorld(scene, Q);
  await world.build(prog);
  parts = new Particles(scene, Q.bloom ? 9000 : 5000);
  bolts = new Bolts(parts);
  great = new GreatSpells(scene, parts, world);
  ch = await CHAPTER.start({ scene, world, Q, preset, U, WL, camera, renderer, parts, bolts, great, solids, prog, toast,
    deed: (name, n = 1) => { for (let i = 0; i < n; i++) deed(name); }, R, rules: () => RS, saveRules: () => saveRules(),
    witches: () => [player, ally], player: () => player, ally: () => ally, input,
    rests: () => rests, airship: () => airship, lightGreat: id => { const o = rests && rests.byId(id); if (o && !rests.isLit(o)) rests.light(o); },
    hud: () => hud(), refreshMap: () => mapUI && mapUI.refresh && mapUI.refresh(), field: () => field });   // field: the valley's field rites (the Heartwood sees Vinecall cast)
  creatures = ch.beasts; spires = ch.spires; star = ch.star; altars = ch.altars; landmarks = ch.marks; wraiths = ch.gnaw; edges = ch.edges;
  await prog('Raising your own altars', 0.93); raiseBuilt();
  solids.build();
  mapUI = ch.map(() => ({ player, ally, camYaw: S.camYaw, built: builtPins(), rests }));
}
function setGlow(v) {
  v = Math.max(0, Math.min(150, +v || 0));
  bloom.strength = v / 100; bloom.enabled = v > 0.5;
  $('#glow').value = v; $('#glowVal').textContent = Math.round(v) + '%';
  try { localStorage.setItem('eleven-altars.glow', String(v)); } catch (_) { }
}
function openPause() { if (!S.started || S.paused) return; S.paused = true; $('#pause').classList.remove('gone'); try { document.exitPointerLock && document.exitPointerLock(); } catch (_) { } }
function closePause() { S.paused = false; for (const id of ['#pause', '#mapView', '#grimoire']) $(id).classList.add('gone'); }
function openMap() { if (!S.started) return; openPause(); S.paused = true; $('#pause').classList.add('gone'); $('#mapView').classList.remove('gone'); mapUI.drawBig(); }
function openGrimoire() { if (!S.started) return; openPause(); S.paused = true; $('#pause').classList.add('gone'); $('#grimoire').classList.remove('gone'); grim.show(); }
function onResize() {
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  parts.mat.uniforms.uScale.value = innerHeight * 0.6; world.ffMat.uniforms.uScale.value = innerHeight;
}

// ---------------------------------------------------------------- the witches' own altars (built in the Altar Workshop)
// Three altars, saved with the workshop. Each has a site in the valley; its pieces are placed around that site.
const BUILT = { list: [], mats: null };
let bench = null;
function altarDB() { try { return JSON.parse(localStorage.getItem(ALTAR_SAVE)) || null; } catch (_) { return null; } }
function freshDB() { return { slot: 0, slots: [{ name: 'Altar I', items: [] }, { name: 'Altar II', items: [] }, { name: 'Altar III', items: [] }] }; }
function builtPins() { return BUILT.list.map(b => ({ x: b.x, z: b.z, name: b.name, kindled: true })); }
function raiseBuilt() {
  for (const b of BUILT.list) scene.remove(b.grp);
  BUILT.list = []; if (!BUILT.mats) BUILT.mats = kitMaterials({ value: 1 });
  const db = altarDB() || freshDB();
  db.slots.forEach((sl, i) => {
    const on = sl.site && sl.items && sl.items.length && (sl.site.place || 'home') === PLACE; U.uSites.value[i].set(on ? sl.site.x : 0, on ? sl.site.z : 0, 1, 0); if (!on) return; // each stands in the place it was raised
    const { x, z } = sl.site, y = world.h(x, z), grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = sl.site.rot || 0; let tris = 0, reach = 2.5; const spins = [];
    for (const it of sl.items) {
      const G = geometryFor(it.id, it.opts, it.seed), inst = pieceInstance(G, BUILT.mats);
      inst.grp.matrixAutoUpdate = false; itemMatrix(it, inst.grp.matrix); grp.add(inst.grp); spins.push(...inst.spins); tris += G.tris;
      reach = Math.max(reach, Math.hypot(it.p[0], it.p[2]) + (G.radius || 0.5) * it.size * 0.6);
    }
    const light = new THREE.PointLight('#ffc6e0', 0, 14, 1.3); light.position.set(0, 1.6, 0.8); grp.add(light);
    scene.add(grp); U.uSites.value[i].set(x, z, Math.min(8, reach + 1.2), 1);
    BUILT.list.push({ i, x, z, grp, spins, light, tris, name: sl.name });
  });
  world.stats.world += BUILT.list.reduce((s, b) => s + b.tris, 0);
}
function openBuild() {
  if (!S.started || S.building) return;
  const db = altarDB() || freshDB(), p = player.pos;
  // close to one of them already: open it straight away
  const here = sl => sl.site && (sl.site.place || 'home') === PLACE;
  let near = -1, nd = 15; db.slots.forEach((sl, i) => { if (here(sl)) { const d = Math.hypot(sl.site.x - p.x, sl.site.z - p.z); if (d < nd) { nd = d; near = i; } } });
  if (near >= 0) { launchBuild(near, null); return; }
  S.paused = true; try { document.exitPointerLock && document.exitPointerLock(); } catch (_) { }
  const list = $('#pickList'); list.innerHTML = '';
  db.slots.forEach((sl, i) => {
    const n = (sl.items || []).length, where = here(sl) ? Math.round(Math.hypot(sl.site.x - p.x, sl.site.z - p.z)) + ' m away' : sl.site ? 'standing in ' + (ch ? ch.placeName(sl.site.place || 'home') : 'another place') : 'not built yet';
    const b = document.createElement('button'); b.innerHTML = `<span>${sl.name}</span><small>${n ? n + ' pieces · ' : ''}${where}</small>`;
    b.addEventListener('click', () => { $('#buildPick').classList.add('gone'); launchBuild(i, siteAhead()); });
    list.appendChild(b);
  });
  $('#buildPick').classList.remove('gone');
}
// a spot a few steps ahead of the witch, or null if it is no place for an altar
function siteAhead() {
  const p = player.pos, x = p.x + Math.sin(S.camYaw) * 3.5, z = p.z + Math.cos(S.camYaw) * 3.5;
  if (ch ? world.wallDist(x, z) < 60 : edgeD(x, z) > 0.76) return { bad: ch ? 'That is too close to the wall round ' + ch.name + '. Try further in.' : 'That is too close to the mountains. Try further into the valley.' };
  if (world.h(x, z) < wlAt(x, z) + 0.4) return { bad: 'That spot is under water. Try on dry ground.' };
  for (const a of altars.list) if (Math.hypot(a.x - x, a.z - z) < 12) return { bad: 'That is too close to the ' + a.name + '.' };
  for (const sp of spires.list) if (Math.hypot(sp.x - x, sp.z - z) < 30) return { bad: 'That is too close to the ' + sp.name + '.' };
  if (ch) { const bad = ch.siteProblem(x, z); if (bad) return { bad }; }
  return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, rot: Math.round((S.camYaw + Math.PI) * 1000) / 1000, ...(ch ? { place: PLACE } : {}) }; // its front faces the witch who raised it
}
async function launchBuild(i, site) {
  const db = altarDB() || freshDB();
  if (site && site.bad) { toast(site.bad, 3200); S.paused = false; return; }
  if (site) { db.slots[i].site = site; try { localStorage.setItem(ALTAR_SAVE, JSON.stringify(db)); } catch (_) { } }
  const at = db.slots[i].site, h0 = world.h(at.x, at.z), c = Math.cos(at.rot || 0), sn = Math.sin(at.rot || 0);
  S.building = true; S.paused = true; try { document.exitPointerLock && document.exitPointerLock(); } catch (_) { }
  input.keys = {}; input.x = input.y = 0; input.jump = false;
  if (!bench) bench = makeBench();
  bench.lastSlot = i;
  await bench.open(i, { key: i + ':' + at.x + ':' + at.z + ':' + (at.rot || 0), groundAt: (x, z) => world.h(at.x + x * c + z * sn, at.z - x * sn + z * c) - h0 });
}

// ---------------------------------------------------------------- input
function bindInput() {
  const cv = renderer.domElement;
  addEventListener('keydown', e => {
    if (S.building) return;
    if (e.code === 'KeyB' && !S.paused) { openBuild(); return; }
    input.keys[e.code] = true;
    if (e.code === 'Space') { input.jump = true; e.preventDefault(); }
    if (e.code === 'KeyQ') swap();
    if (e.code === 'KeyE') special(player);
    if (e.code === 'KeyR') ultimate(player);
    if (e.code === 'KeyF') cast(player);
    if (e.code === 'KeyH' && !S.paused) startHour();
    if (e.code === 'KeyT') { if (riteOpen() || (ch && ch.riteOpen())) { closeRite && closeRite(); } else riteKey(); }
    if (/^Digit[1-6]$/.test(e.code) && !S.paused) pickSpell(+e.code.slice(5) - 1);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') dash(player);
    if (e.code === 'Tab') { e.preventDefault(); toggleStats(); }
    if (e.code === 'Escape' || e.code === 'KeyP') { if (riteOpen() || (ch && ch.riteOpen())) { closeRite && closeRite(); return; } S.paused ? closePause() : openPause(); }
    if (e.code === 'KeyM') { $('#mapView').classList.contains('gone') ? openMap() : closePause(); }
    if (e.code === 'KeyG') { $('#grimoire').classList.contains('gone') ? openGrimoire() : closePause(); }
  });
  addEventListener('keyup', e => { input.keys[e.code] = false; if (e.code === 'Space') input.jump = false; });
  let down = null, moved = 0;
  cv.addEventListener('mousedown', e => {
    down = { x: e.clientX, y: e.clientY, b: e.button }; moved = 0;
    if (document.pointerLockElement === cv) { if (e.button === 0) cast(player); if (e.button === 2) special(player); down = null; }
  });
  addEventListener('mousemove', e => {
    if (document.pointerLockElement === cv) { look(e.movementX, e.movementY); return; }
    if (down) { const dx = e.movementX, dy = e.movementY; moved += Math.abs(dx) + Math.abs(dy); look(dx, dy); }
  });
  addEventListener('mouseup', e => {
    if (down && moved < 6) { if (down.b === 0) { cast(player); try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (_) { } } if (down.b === 2) special(player); }
    down = null;
  });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { S.camDist = Math.max(3, Math.min(16, S.camDist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: true });
  // touch: left half = joystick, right half = look
  const joy = $('#joy'), knob = $('#knob');
  const touches = {};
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
  btn('#bCast', () => cast(player)); btn('#bUlt', () => ultimate(player)); btn('#bSpec', () => special(player)); btn('#bDash', () => dash(player)); btn('#bRite', riteKey); btn('#bRiteNext', cycleSpell);
  btn('#bJump', () => { input.jump = true; }, () => { input.jump = false; });
  $('#bPause').addEventListener('click', openPause);
  $('#mini').addEventListener('click', openMap); $('#pMap').addEventListener('click', openMap); $('#pBook').addEventListener('click', openGrimoire);
  for (const b of document.querySelectorAll('.closeX')) b.addEventListener('click', closePause); $('#resume').addEventListener('click', closePause);
  $('#pBench').addEventListener('click', () => { closePause(); setTimeout(benchRun, 300); });
  $('#glow').addEventListener('input', e => setGlow(e.target.value));
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && S.started && !S.paused && S.wasLocked) openPause(); S.wasLocked = !!document.pointerLockElement; });
  $('#bBuild').addEventListener('click', openBuild); $('#pBuild').addEventListener('click', () => { closePause(); openBuild(); }); $('#pickCancel').addEventListener('click', () => { $('#buildPick').classList.add('gone'); S.paused = false; });
  $('#bSwap').addEventListener('click', swap); $('#bStats').addEventListener('click', toggleStats);
  $('#again').addEventListener('click', () => $('#win').classList.add('gone'));
  $('#hourMeter').addEventListener('click', e => { e.stopPropagation(); startHour(); });
  bindBladeInput({ press: () => { const t = document.getElementById('air-talk'); if (!S.paused && !S.building && !(t && !t.classList.contains('air-gone'))) blades.press(player); }, release: () => blades.release(player) });
}
function look(dx, dy) { S.camYaw -= dx * 0.0042; S.camPitch = Math.max(-0.35, Math.min(1.25, S.camPitch + dy * 0.0035)); }
function toggleStats() { S.showStats = !S.showStats; $('#stats').classList.toggle('gone', !S.showStats); }
function swap() {
  blades.release(player);
  [player, ally] = [ally, player];
  parts.burst(player.pos.clone().add(V3(0, 1, 0)), player.kind === 'io' ? COL.io : COL.kore, 30, 4, 0.35, 0.8);
  updatePortrait(); toast(NAMES[player.kind] + (player.kind === 'io' ? ': Starbolt · Moonwell · Lunara' : ': Jest Sparks · Mirage · Sealed Fate'), 1800);
}
function updatePortrait() { $('#who').textContent = NAMES[player.kind]; $('#hud').dataset.who = player.kind; $('#specName').textContent = player.kind === 'io' ? 'Moonwell' : 'Mirage'; $('#ultName').textContent = player.kind === 'io' ? 'Lunara' : 'Sealed Fate'; $('#bUlt').textContent = player.kind === 'io' ? 'Lunara' : 'Fate'; }

// ---------------------------------------------------------------- spells
function camFwd() { return V3(Math.sin(S.camYaw) * Math.cos(S.camPitch * 0.5), -Math.sin(S.camPitch * 0.5) * 0.4, Math.cos(S.camYaw) * Math.cos(S.camPitch * 0.5)).normalize(); }
function spellTargets() {
  const out = creatures.list.filter(c => c.cursed && c.active);
  for (const s of spires.list) if (!s.cleansed && !wraiths.guarding(s)) out.push(s);
  for (const wr of wraiths.list) if (wr.alive()) out.push(wr);
  for (const a of altars.list) if (!a.kindled && !a.chapter) out.push(a); // a chapter's rite places are for Lantern Sight, not for spells
  if (star.phase === 1) out.push(star);
  for (const b of bolts.list) if (b.hostile) { if (!b.tgtObj) b.tgtObj = { mote: b, alive: () => bolts.list.includes(b), point: () => b.pos, radius: 1.2 }; out.push(b.tgtObj); }
  return out;
}
function autoTarget(w, dir, range = 48, cone = 0.55, exclude = []) {
  let best = null, bs = 1e9; const o = w.pos.clone().add(V3(0, 1.3, 0));
  for (const t of spellTargets()) {
    if (exclude.includes(t)) continue;
    const p = t.point(), d = p.distanceTo(o);
    if (d > (t === star ? 190 : t.mote ? 30 : t.max ? 70 : range)) continue;
    const dd = p.clone().sub(o).normalize(); const dot = dd.x * dir.x + dd.z * dir.z;
    if (dot < cone && d > 6) continue;
    const s = d * (1.6 - dot) * (t.mote ? 0.5 : 1);
    if (s < bs) { bs = s; best = t; }
  }
  return best;
}
function handPos(w) { const p = V3(); w.m.arms[1].hand.getWorldPosition(p); return p; }
function cast(w, forced) {
  if (!S.started || w.cd.cast > 0 || w.faint > 0) return;
  const dir = w === player ? camFwd() : V3(Math.sin(w.yaw), 0, Math.cos(w.yaw));
  const tgt = forced || autoTarget(w, dir);
  if (tgt) { const p = tgt.point(); w.yaw = Math.atan2(p.x - w.pos.x, p.z - w.pos.z); }
  else if (w === player) w.yaw = S.camYaw;
  w.m.cast = 1.3;
  const from = handPos(w);
  if (w.kind === 'io') {
    w.cd.cast = 0.32;
    const d = tgt ? tgt.point().sub(from).normalize() : dir;
    bolts.fire({ pos: from, dir: d.add(V3(0, 0.15, 0)).normalize(), speed: 34, turn: 9, power: spellPower(w, 'starbolt', tgt, 20), color: COL.io, color2: COL.ioB, target: tgt, owner: w });
  } else {
    w.cd.cast = 0.42;
    const used = []; let t0 = tgt;
    for (let k = -1; k <= 1; k++) {
      const t = k === 0 ? t0 : (autoTarget(w, dir, 40, 0.3, used) || t0);
      if (t) used.push(t);
      const base = t ? t.point().sub(from).normalize() : dir.clone();
      base.applyAxisAngle(V3(0, 1, 0), k * 0.45).add(V3(0, 0.3, 0)).normalize();
      bolts.fire({ pos: from, dir: base, speed: 26, turn: 6, power: spellPower(w, 'jestSparks', t, 8), color: k ? COL.koreB : COL.kore, color2: COL.kore, target: t, owner: w, radius: 0.7 });
    }
  }
}
function special(w) {
  if (!S.started || w.cd.special > 0 || w.faint > 0) return;
  const p = w.pos.clone();
  if (w.kind === 'io') {
    w.cd.special = 7; w.m.cast = 1.6;
    parts.ring(p.clone().add(V3(0, 0.4, 0)), COL.ioB, 90, 0.5, 14, 0.6, 0.9);
    parts.ring(p.clone().add(V3(0, 0.2, 0)), COL.free, 60, 1, 9, 0.5, 1.2);
    for (let k = 0; k < 50; k++) parts.emit(p.x + (Math.random() - 0.5), p.y + Math.random() * 2, p.z + (Math.random() - 0.5), 0, 6 + Math.random() * 6, 0, COL.ioB, 0.5, 1.2, 1);
    for (const c of creatures.list) if (c.cursed && c.active && Math.hypot(c.x - p.x, c.z - p.z) < 9.5) onFree(creatures.hit(c, 40, w.target), c);
    for (const s of spires.list) if (!s.cleansed && !wraiths.guarding(s) && Math.hypot(s.x - p.x, s.z - p.z) < 13) onSpire(spires.hit(s, 60), s);
    for (const b of bolts.list) if (b.hostile && b.pos.distanceTo(p) < 10) b.life = 0;
  } else {
    w.cd.special = 9; w.m.cast = 1.2;
    decoy = { pos: p.clone(), t: 6, pulse: 0, decoy: true, alive: () => true };
    parts.burst(p.clone().add(V3(0, 1, 0)), COL.kore, 60, 6, 0.45, 1);
    const f = w === player ? camFwd() : V3(Math.sin(w.yaw), 0, Math.cos(w.yaw)); f.y = 0; f.normalize();
    w.dashT = 0.3; w.dashDir = f; w.invT = 0.5;
  }
}
function greatTarget(pos, range) {
  let best = null, bd = range;
  for (const wr of wraiths.list) if (wr.alive()) { const d = Math.hypot(wr.pos.x - pos.x, wr.pos.z - pos.z); if (d < bd) { bd = d; best = wr; } }
  if (!best && star.phase === 1 && Math.hypot(pos.x, pos.z) < 170) best = star;
  return best;
}
function ultimate(w) {
  if (!S.started || w.cd.ult > 0 || w.faint > 0 || great.busy(w)) return;
  const tgt = greatTarget(w.pos, 90);
  if (!tgt) { if (w === player) toast(ch ? ch.noGreatLine : 'Great rituals answer only the corruption\'s true forms: a Blight Wraith or the Hollow Star.', 3000); return; }
  if (w.kind === 'kore' && hour.active(w)) curtain.cast(w, tgt); else great.ritual(w, w.kind, tgt);
  w.cd.ult = w.kind === 'io' ? 20 : 15;
  const tp = tgt.point(); w.yaw = Math.atan2(tp.x - w.pos.x, tp.z - w.pos.z);
  if (w === player) toast(w.kind === 'io' ? 'Io prays… Lunara, answer us.' : hour.active(w) ? 'Kore takes the stage… Curtain Call.' : 'Kore draws the seal… Sealed Fate.', 2200);
}
function dash(w) {
  if (w.cd.dash > 0 || w.faint > 0) return;
  w.cd.dash = 1.0; w.dashT = 0.22; w.invT = 0.38;
  let f = moveVec(); if (f.lengthSq() < 0.01) f = V3(Math.sin(w.yaw), 0, Math.cos(w.yaw));
  w.dashDir = f.normalize();
  parts.burst(w.pos.clone().add(V3(0, 1, 0)), w.kind === 'io' ? COL.io : COL.kore, 24, 3, 0.35, 0.5);
}
function onFree(freed, c) {
  if (!freed) return;
  toast(c.S.freedLine || `A ${c.S.name} is itself again`, c.S.freedLine ? 3600 : 1600);
  S.found.add(c.sp); deed('calmBeast'); R.witchingFrom(RS, 'calm');
  if (c.great && ch) ch.greatBeastFreed(c);
  for (const w of [player, ally]) w.light = Math.min(100, w.light + 12);
}
function onSpire(done, s) {
  if (!done) return;
  toast(`The ${s.name} is unbound. The land around it heals.`, 3800);
  setTimeout(() => mapUI.refresh(), 8000);
  if (spires.cleansedCount === 3) setTimeout(() => { star.open(); toast('The Hollow Star opens its eye. Go to the Rift.', 4500); }, 2500);
}
function onHit(b, t) {
  if (t.mote) { t.mote.life = 0; parts.burst(t.mote.pos, COL.free, 14, 3, 0.3, 0.5); return; }
  if (t.witch) { taint(t.witch, b.power, { x: b.pos.x, z: b.pos.z }); return; }
  if (t === star) { const r = star.hit(b.power * 0.35); if (r === 'unbound') toast('The Hollow Star… remembers it was a star.', 5000); return; }
  if (t.entity) { if (wraiths.hit(t, b.power, false) === 'banished') deed('cutEntity'); return; }
  if (t.altar) { if (RITES[t.kind]) { if (!S.riteHintT || S.t - S.riteHintT > 6) { S.riteHintT = S.t; toast(`The ${t.name} holds a rite. Walk up to it and press T (or tap Rite).`, 3400); } return; }
    if (altars.kindle(t)) { toast(`The ${t.name} is kindled. Rest here to restore your light.`, 3200); deed('lightAltar'); remember(); } return; }
  if (t.max) { onSpire(spires.hit(t, b.power), t); return; }
  onFree(creatures.hit(t, b.power, b.owner ? b.owner.target : player.target), t);
}
function boltTargets(b) {
  if (b.hostile) return [player.target, ally.target];
  if (star.phase === 0) return [...spellTargets(), { alive: () => true, point: () => star.grp.position, radius: 13, shell: true }];
  return spellTargets();
}
// the blades slip: what a blade can hit (beasts, the Gnaw, hostile motes), and what a hit does
function bladeTargets() { return spellTargets().filter(t => !t.altar && !spires.list.includes(t) && t !== star); }
function bladeHit(t, amount, w, kind) {
  if (kind === 'entity') { amount *= R.bladeScale(RS, w.kind, 'wraith', STANDIN[w.kind].light[0] * ((blades.get(w) && blades.get(w).b.info.power) || 1)); R.witchingFrom(RS, 'thread'); if (wraiths.hit(t, amount, true, 'blade') === 'banished') { toast(`The ${t.name} is cut loose.`, 3000); deed('cutEntity'); } }
  else if (kind === 'beast') onFree(creatures.hit(t, amount, w.target), t);
  else if (kind === 'mote') { t.mote.life = 0; parts.burst(t.mote.pos, COL.free, 14, 3, 0.3, 0.5); }
}
function taint(w, dmg, src) {
  if (w.invT > 0 || w.faint > 0 || S.won || S.bench) { parts.burst(w.pos.clone().add(V3(0, 1, 0)), COL.free, 10, 3, 0.3, 0.4); return; }
  w.light -= hurtPct(w, dmg); w.hurtT = 0.5; w.regenWait = 3;
  const k = V3(w.pos.x - src.x, 0, w.pos.z - src.z).normalize();
  w.knock = k.multiplyScalar(9); w.vy = 4; w.ground = false;
  parts.burst(w.pos.clone().add(V3(0, 1, 0)), COL.curseB, 30, 5, 0.4, 0.7);
  if (w === player) { $('#hurt').classList.remove('on'); void $('#hurt').offsetWidth; $('#hurt').classList.add('on'); }
  if (w.light <= 0) overwhelm(w);
}
function overwhelm(w) {
  w.light = 0;
  if (w === ally) { w.faint = 5; toast(NAMES[w.kind] + ' is overwhelmed — she will find you again', 2400); return; }
  $('#fade').classList.add('on');
  toast(NAMES[w.kind] + ' is overwhelmed by the curse…', 2200);
  w.faint = 2.2;
  setTimeout(() => {
    const safe = [ch ? { x: ch.spawn.x, z: ch.spawn.z } : { x: SPAWN.x, z: SPAWN.z }, ...spires.list.filter(s => s.cleansed).map(s => ({ x: s.x + 8, z: s.z + 8 })), ...altars.list.filter(a => a.kindled).map(a => ({ x: a.x + 4, z: a.z + 4 })), ...builtPins().map(a => ({ x: a.x + 5, z: a.z + 5 }))];
    for (const o of rests.list) if (rests.isRaised(o) && rests.isLit(o)) safe.push({ x: o.x + Math.sin(o.rot || 0) * 2.5, z: o.z + Math.cos(o.rot || 0) * 2.5 });
    safe.sort((a, b) => Math.hypot(a.x - w.pos.x, a.z - w.pos.z) - Math.hypot(b.x - w.pos.x, b.z - w.pos.z));
    for (const ww of [player, ally]) { ww.pos.set(safe[0].x + (ww === ally ? -2 : 0), 0, safe[0].z); ww.pos.y = world.h(ww.pos.x, ww.pos.z); ww.light = 100; ww.faint = 0; }
    for (const c of creatures.list) if (c.cursed) { c.state = 'wander'; c.tgt = null; }
    for (const b of bolts.list) if (b.hostile) b.life = 0;
    $('#fade').classList.remove('on');
  }, 1600);
}

// ---------------------------------------------------------------- movement
function moveVec() {
  let ix = input.x, iy = input.y;
  const K = input.keys;
  if (K.KeyW || K.ArrowUp) iy += 1; if (K.KeyS || K.ArrowDown) iy -= 1; if (K.KeyA || K.ArrowLeft) ix -= 1; if (K.KeyD || K.ArrowRight) ix += 1;
  const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
  const f = V3(Math.sin(S.camYaw), 0, Math.cos(S.camYaw)), r = V3(-Math.cos(S.camYaw), 0, Math.sin(S.camYaw));
  return f.multiplyScalar(iy).addScaledVector(r, ix);
}
// ---------------------------------------------------------------- growth: the rules, the rest altars, the level-up, the airship
function makeBench() {
  return createWorkshop({ onExit: () => {
    S.building = false; S.paused = false; raiseBuilt(); mapUI.refresh && mapUI.refresh();
    try { const g = localStorage.getItem('eleven-altars.glow'); if (g !== null) setGlow(+g); } catch (_) { }
    const sl = (altarDB() || freshDB()).slots; const b = BUILT.list.find(b => b.i === bench.lastSlot); if (b) toast(b.name + ' stands here now. It glows on your map.', 3200);
    clock.update();
  } });
}
const RULES_KEY = 'eleven-altars.rules';
function saveRules() { if (RS) try { localStorage.setItem(RULES_KEY, JSON.stringify(R.save(RS))); } catch (_) { } }
function inFight() { return creatures.list.some(c => c.cursed && /chase|windup|attack/.test(c.state)) || wraiths.list.some(w => w.state === 'fight') || !!(ch && ch.inFight()); }
function greatSite() { const d = Math.hypot(HOME_GREAT.x, HOME_GREAT.z), k = (d - 24) / d, x = HOME_GREAT.x * k, z = HOME_GREAT.z * k; return { id: HOME_GREAT.id, kind: 'great', x, z, rot: Math.atan2(-x, -z) }; }
function growthSetup(W) {
  let saved = null; try { saved = JSON.parse(localStorage.getItem(RULES_KEY) || 'null'); } catch (_) { }
  RS = R.load(saved).st;
  rests = createRestPoints({ scene, sites: ch ? ch.sites : [...HOME_SITES, greatSite()], region: PLACE, groundAt: ch ? (x, z) => ch.siteGround(x, z) : (x, z) => world.h(x, z), onRest: (o, why) => {
    for (const w of [W.io, W.kore]) { w.light = 100; w.faint = 0; }
    for (const k of ['io', 'kore']) { RS.witches[k].light = R.stats(RS, k).light; RS.witches[k].fainted = false; }
    remember();
    if (why === 'lit') { toast('The great altar is lit. Light restored, the game is saved.', 4200); if (airship) airship.litAltar(); if (ch) ch.altarLit(o); }
    else if (why !== 'built') toast('Rested. Light restored, the game is saved.', 2600);
  } });
  if (!bench) bench = makeBench();
  levelUp = createLevelUp(R, () => RS, bench, { inFight, say: t => toast(t, 4200),
    onBuilt: ({ where, items, level }) => { S.building = S.paused = false; const o = rests.byId(where.id); rests.dress(o, items); rests.rest(o, 'built'); toast(`Level ${level}. The altar stays here, and the game is saved.`, 4200); if (clock) clock.update(); },
    onCancel: () => { S.building = S.paused = false; if (clock) clock.update(); } });
  airship = new Airship({ scene, camera, place: PLACE, spot: ch ? ch.landing : undefined, pages: PAGES, travelRules: ch ? ch.travelRules : undefined, witches: W, lead: () => player,
    ground: ch ? (x, z) => ch.ground(x, z) : (x, z) => world.h(x, z), animate: animateWitch, paused: () => S.paused, toast,
    draw: () => composer.render(), hold: on => { S.building = on; document.body.classList.toggle('air-scene', on); }, beforeDraw: cam => cameraTail(cam) });
  if (edges) edges.onAirship = yes => { if (yes) airship.call(player.pos.x, player.pos.z); };
  try { world.stats.world += rests.tris() + airship.tris; } catch (_) { }
  if (gotTicket && new URLSearchParams(location.search).get('arrive') === PLACE) setTimeout(() => airship.fromTicket(gotTicket), 300);
  if (ch) ch.airshipReady(airship);
}
// what the loop does for its camera before drawing (the airship draws its own scenes with it)
function cameraTail(cam) {
  S.t += 1 / 60; U.uTime.value = S.t; world.sky.position.copy(cam.position); U.uCam.value.copy(cam.position);
  U.uPlayer.value.copy(player.pos); U.uAlly.value.copy(ally.pos); cam.updateMatrixWorld();
  pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
  world.updateTiles(cam, frustum); if (S.frame++ % 10 === 0) world.updateKinds(cam, frustum); renderer.info.reset();
}
function deed(name) {
  if (!RS) return;
  try { const r = R.award(RS, name); for (const k of ['io', 'kore']) for (const a of (r.learned[k] || [])) toast(`${NAMES[k]} has learned ${(R.D.abilities[a] || {}).name || a}.`, 3200); } catch (_) { }
  saveRules();
}
const foeKey = t => t && t.sp && R.D.foes[t.sp] ? t.sp : 'stag';
// Spell power from the rules as the witches grow, never below the game's own numbers. Entities keep the game's numbers:
// Chris (Nov 29) wants both witches to hit them far harder, and the rules' small-spell rule would make them nearly immune.
function spellPower(w, id, t, fallback) {
  if (!t) { try { return fallback * R.witchingNow(RS, w.kind).spellPower; } catch (_) { return fallback; } }
  return R.boltPower(RS, w.kind, id, t.entity ? 'wraith' : foeKey(t), fallback);
}
// light lost to a hit: the rules work it out (altars built make a witch sturdier); the game keeps light as a share of 100
function hurtPct(w, dmg) {
  try { const k = w.kind, mx = R.stats(RS, k).light; RS.witches[k].light = Math.max(1, w.light) / 100 * mx; RS.witches[k].fainted = false;
    const r = R.hurt(RS, k, dmg); return r.taken / mx * 100; } catch (_) { return dmg; }
}
function startHour() {
  if (!RS) return;
  const r = R.startWitching(RS, player.kind);
  if (!r.ok) { toast(r.problems[0], 2200); return; }
  const other = ally.kind; R.startWitching(RS, other); // if hers is full too, it starts with it
  toast(player.kind === 'io' ? 'The Witching Hour. Io burns bright.' : 'The Witching Hour. Kore takes the stage.', 2600);
}
function growthTick(dt) {
  if (!RS) return;
  for (const w of [player, ally]) { const k = w.kind; if (w.faint <= 0) { RS.witches[k].light = Math.max(0, w.light) / 100 * R.stats(RS, k).light; RS.witches[k].fainted = false; } }
  R.tick(RS, dt);
  for (const w of [player, ally]) if (w.trinkets) w.trinkets.update(dt, w.speed || 0);
  for (const w of [player, ally]) { const on = R.witchingNow(RS, w.kind).active; if (on && !hour.active(w)) hour.start(w); else if (!on && hour.active(w)) { hour.stop(w); if (w === player) toast('The Witching Hour passes.', 2000); } }
  rests.update(dt, S.t); if (!S.building) levelUp.tick();
  if (S.frame % 120 === 0) saveRules();
}
const nearAltar = () => rests ? rests.near(player.pos.x, player.pos.z) : null;
function altarLabel() {
  const o = nearAltar(); if (!o || levelUp.busy) return '';
  if (!rests.isRaised(o)) return 'Raise the altar';
  if (!rests.isLit(o)) return '';
  if (levelUp.ready() && !inFight()) return 'Build the altar';
  return 'Rest';
}
function altarAct() {
  const o = nearAltar(), L = altarLabel(); if (!L) return false;
  if (L === 'Raise the altar') { rests.raise(o); toast('The altar rises.', 2000); }
  else if (L === 'Build the altar') { S.building = S.paused = true; try { document.exitPointerLock && document.exitPointerLock(); } catch (_) { } input.keys = {}; input.x = input.y = 0; levelUp.open({ id: o.id, kind: o.kind, region: PLACE }); }
  else { rests.rest(o); gear.atAltar({ id: o.id, kind: o.kind, rested: true }); }
  updateRiteBtn(true); return true;
}
function remember() { if (!ch) progress.kindled = altars.list.filter(a => a.kindled).map(a => a.i); saveProgress(progress); saveRules(); if (ch) ch.save(); }
// the nearest unsolved rite altar within reach
function nearRite() { let best = null, bd = 7.5; for (const a of altars.list) if (RITES[a.kind] && !a.kindled) { const d = Math.hypot(a.x - player.pos.x, a.z - player.pos.z); if (d < bd) { bd = d; best = a; } } return best; }
function beginRite(a) {
  S.paused = true; try { document.exitPointerLock && document.exitPointerLock(); } catch (_) { }
  closeRite = openRite(a.kind, {
    onSolve: sp => { altars.kindle(a); deed('solveRite'); deed('lightAltar'); if (!progress.learned.includes(sp)) progress.learned.push(sp); S.found.add('rite:' + sp); S.spell = sp; remember(); grim.show && grim.show(grim.cur); },
    onLeave: solved => { closeRite = null; S.paused = false; if (solved) { const sp = SPELLS[RITES[a.kind].spell]; toast(`You learned ${sp.name}. ${sp.text} Press T to cast.`, 5200); } updateRiteBtn(true); },
  });
}
// the rites the witches know: the valley's six, and on a chapter page that place's own (they travel in the chapter's save)
const riteList = () => ch ? [...new Set([...progress.learned, ...ch.learned()])] : progress.learned;
const riteInfo = sp => SPELLS[sp] || (ch && ch.spell(sp));
function riteKey() {
  if (!S.started || S.paused || player.faint > 0) return;
  if (altarAct()) return;
  const a = nearRite(); if (a) return beginRite(a);
  if (ch) { const r = ch.nearRite(player.pos); if (r) return beginChapterRite(r); }
  const L = riteList();
  if (!L.length) return toast('You know no rites yet. Each of six altars holds a puzzle that teaches one.', 3400);
  if (!L.includes(S.spell)) S.spell = L[0];
  const say = ch && ch.spell(S.spell) ? ch.castRite(S.spell, player, camFwd()) : field.cast(S.spell, player, camFwd()); if (say) toast(say, 3400);
}
function beginChapterRite(r) {
  S.paused = true; try { document.exitPointerLock && document.exitPointerLock(); } catch (_) { }
  closeRite = ch.openRite(r, {
    onSolve: sp => { deed('solveRite'); deed('lightAltar'); S.found.add('rite:' + sp); S.spell = sp; grim.show && grim.show(grim.cur); },
    onLeave: solved => { closeRite = null; S.paused = false; if (solved) { const sp = riteInfo(S.spell); if (sp) toast(`You learned ${sp.name}. ${sp.text} Press T to cast.`, 5200); } updateRiteBtn(true); },
  });
}
function pickSpell(n) { const sp = riteList()[n]; if (!sp) return; S.spell = sp; toast(`Rite ready: ${riteInfo(sp).name}`, 1600); updateRiteBtn(true); }
function cycleSpell() { const L = riteList(); if (L.length < 2) return; const i = L.indexOf(S.spell); pickSpell((i + 1) % L.length); }
function updateRiteBtn(force) {
  const b = $('#bRite'), c = $('#bRiteNext'); if (!b) return;
  const act = altarLabel();
  if (act) { riteNear = 'act:' + act; b.classList.remove('gone'); c.classList.add('gone'); b.textContent = act; b.classList.add('glow'); b.style.opacity = 1;
    const chip = $('#cdRite'); chip.classList.remove('gone'); chip.classList.add('glow'); chip.textContent = 'T · ' + act; return; }
  const near = nearRite() || (ch && ch.nearRite(player.pos)), L = riteList(), key = (near ? 'n' + (near.i ?? near.id) : '') + '|' + (S.spell || '') + '|' + L.length;
  if (!force && key === riteNear) { if (S.spell && field) b.style.opacity = (ch && ch.spell(S.spell) ? ch.riteReady(S.spell) : field.ready(S.spell)) || near ? 1 : 0.45; return; }
  riteNear = key; const has = L.length > 0;
  b.classList.toggle('gone', !near && !has); c.classList.toggle('gone', near || L.length < 2);
  b.textContent = near ? 'Rite' : has ? riteInfo(L.includes(S.spell) ? S.spell : L[0]).short : '';
  b.classList.toggle('glow', !!near);
  const chip = $('#cdRite'); chip.classList.toggle('gone', !near && !has); chip.classList.toggle('glow', !!near); chip.textContent = near ? 'T · Rite' : has ? 'T · ' + b.textContent + (L.length > 1 ? '  (1–' + L.length + ')' : '') : '';
}
const wlAt = (x, z) => (ch && ch.wlAt ? ch.wlAt(x, z) : ch && world.wlAt ? world.wlAt(x, z) : WL);   // still water at several levels (Bogmire's fen, the Heartwood's lakes); one level elsewhere
function stepWitch(w, dt, want, jumpHeld) {
  for (const k in w.cd) w.cd[k] = Math.max(0, w.cd[k] - dt);
  w.invT -= dt; w.hurtT -= dt; w.regenWait = (w.regenWait || 0) - dt;
  if (w.faint > 0) { w.faint -= dt; if (w === ally && w.faint <= 0) { w.light = 60; w.pos.copy(player.pos).add(V3(-2, 0, -2)); parts.burst(w.pos.clone().add(V3(0, 1, 0)), COL.kore, 40, 4, 0.4, 0.8); } return; }
  if (w.regenWait <= 0) w.light = Math.min(100, w.light + dt * 5);
  let v = w.ritualHold ? V3() : want.clone();
  if (w.soar && !w.ground) {
    const tv = want.clone().multiplyScalar(15 / 7);
    if (tv.lengthSq() < 0.01) tv.copy(w.flyV || V3()).multiplyScalar(0.6);
    w.flyV = (w.flyV || V3()).lerp(tv, Math.min(1, dt * 1.6)); v = w.flyV.clone();
    if (Math.random() < dt * 40) parts.emit(w.pos.x + (Math.random() - 0.5) * 0.6, w.pos.y + 0.6 + Math.random(), w.pos.z + (Math.random() - 0.5) * 0.6, -v.x * 0.1, 0.2, -v.z * 0.1, w.kind === 'io' ? (Math.random() < 0.5 ? COL.ioB : COL.free) : (Math.random() < 0.5 ? COL.koreB : COL.kore), 0.35, 1.4, 0.4);
  }
  if (w.dashT > 0) { w.dashT -= dt; v = w.dashDir.clone().multiplyScalar(w.soar ? 26 : 19); if (w.soar) w.flyV = v.clone().multiplyScalar(0.8); if (Math.random() < 0.8) parts.emit(w.pos.x, w.pos.y + 1, w.pos.z, 0, 0.5, 0, w.kind === 'io' ? COL.ioB : COL.koreB, 0.5, 0.4); }
  if (w.knock) { v.add(w.knock); w.knock.multiplyScalar(Math.exp(-dt * 6)); if (w.knock.length() < 0.2) w.knock = null; }
  const moon = w === player && field && field.moon > 0;
  const swim = !moon && w.ground && world.h(w.pos.x, w.pos.z) < wlAt(w.pos.x, w.pos.z) - 0.9; if (swim) v.multiplyScalar(0.6); // deep water: a slow swim, never stuck
  const nx = w.pos.x + v.x * dt, nz = w.pos.z + v.z * dt, sfN = solids.floor(nx, w.pos.y, nz, 0.55, 2.5);
  if (world.h(nx, nz) > wlAt(nx, nz) - 0.9 || w.dashT > 0 || !w.ground || swim || (sfN !== null && sfN > WL - 0.9)) { w.pos.x = nx; w.pos.z = nz; }
  if (edges) edges.step(w, dt, w === player ? want : null); // the edge: on foot the rim, in the air the wind (game/src/edges)
  else { const ed = edgeD(w.pos.x, w.pos.z); if (ed > 0.985) { const k = 0.985 / ed; w.pos.x *= k; w.pos.z *= k; } }
  world.collide(w.pos, 0.35);
  if (solids.push(w.pos, 0.35, 1.6) && w.vy > 0) w.vy = 0;           // walls and ceilings of towers, islands, the cave
  const sf = solids.floor(w.pos.x, w.pos.y, w.pos.z, w.ground ? 0.55 : 0.15);
  const wlw = wlAt(w.pos.x, w.pos.z), g = Math.max(world.h(w.pos.x, w.pos.z), ch ? ch.swimFloor(w, wlw - 0.9) : field.swimFloor(w, wlw - 0.9), sf ?? -1e9, moon ? field.waterFloor() - WL + wlw : -1e9); // Reedbreath may take her under
  // updraft wells: the wind lifts her, and she can Moonleap again from the top
  const up = landmarks && landmarks.updraft(w.pos);
  if (up) { if (w.ground) { w.ground = false; w.vy = Math.max(w.vy, 5); } w.soar = true; w.leapUsed = false; w.pos.x += (up.x - w.pos.x) * Math.min(1, dt * 0.8); w.pos.z += (up.z - w.pos.z) * Math.min(1, dt * 0.8);
    if (w === player && !S.windHint) { S.windHint = true; toast('An updraft! Ride it up, then hold jump to glide, or Moonleap from the top.', 4200); } }
  if (jumpHeld && w === player && !w.jumpLatch && w.faint <= 0) {
    w.jumpLatch = true;
    if (w.ground) { w.vy = 7.8; w.ground = false; parts.burst(w.pos.clone(), COL.free, 10, 2, 0.3, 0.4); }
    else if (!w.leapUsed) moonleap(w);
  }
  if (!jumpHeld) w.jumpLatch = false;
  if (!w.ground) {
    if (w.soar) {
      // dream flight: a soaring rise, then a long steerable glide
      if (w.vy > 0) w.vy -= 13 * dt;
      else if (jumpHeld) { w.vy += (-2.4 - w.vy) * Math.min(1, dt * 3); } // holding jump: the glide
      else { w.vy -= 14 * dt; w.vy = Math.max(w.vy, w.dashT > 0 ? -10 : -7.5); } // let go: drop about three times faster
    } else {
      const glide = jumpHeld && w.vy < 0;
      w.vy -= (glide ? 4 : 20) * dt; if (glide) w.vy = Math.max(w.vy, -2.2);
    }
    if (up) { const want = w.pos.y < up.top - 3 ? 16 * (0.4 + 0.6 * up.k) : Math.max(0, (up.top - w.pos.y) * 4); w.vy += (want - w.vy) * Math.min(1, dt * 2.5); }
    const prevY = w.pos.y;
    w.pos.y += w.vy * dt;
    let gl = g; if (w.vy < 0) { const s2 = solids.floor(w.pos.x, prevY, w.pos.z, 0.15, prevY - w.pos.y + 1); if (s2 !== null) gl = Math.max(gl, s2); } // never fall through a thin floor
    if (w.pos.y <= gl) { const g = gl;
      if (w.soar) { parts.ring(V3(w.pos.x, g + 0.2, w.pos.z), w.kind === 'io' ? COL.ioB : COL.koreB, 40, 0.4, 6, 0.4, 0.6); }
      w.pos.y = g; w.ground = true; w.vy = 0; w.soar = false; w.leapUsed = false;
    }
  } else { if (g < w.pos.y - 0.6) { w.ground = false; w.vy = 0; } else { w.pos.y = g; w.leapUsed = false; } }
  const hs = Math.hypot(v.x, v.z);
  w.speed = hs;
  if (hs > 0.3 && w.m.cast <= 0.3) { let d = ((Math.atan2(v.x, v.z) - w.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; w.yaw += d * Math.min(1, dt * 12); }
  w.m.root.position.copy(w.pos); w.m.root.rotation.y = w.yaw;
  w.m.root.visible = w.faint <= 0;
  animateWitch(w.m, dt, w.soar ? 0 : hs, !w.ground, S.t);
  // flying pose: lean into the wind, arms spread, cloak streaming
  const fk = w.flyK = (w.flyK || 0) + ((w.soar && !w.ground ? 1 : 0) - (w.flyK || 0)) * Math.min(1, dt * 4);
  w.m.root.rotation.x = fk * (w.vy > 0 ? 0.15 : 0.55);
  if (fk > 0.01) {
    const L = (o, k, val) => { o.rotation[k] += (val - o.rotation[k]) * fk; };
    L(w.m.arms[0].sh, 'x', -0.5); L(w.m.arms[1].sh, 'x', -0.5); L(w.m.arms[0].sh, 'z', -1.25); L(w.m.arms[1].sh, 'z', 1.25);
    L(w.m.cloak, 'x', 1.1 + Math.sin(S.t * 9) * 0.08); L(w.m.legs[0].hp, 'x', 0.35); L(w.m.legs[1].hp, 'x', 0.15);
  }
}
function moonleap(w) {
  w.vy = 24; w.soar = true; w.leapUsed = true; w.ground = false;
  w.flyV = V3(Math.sin(w.yaw), 0, Math.cos(w.yaw)).multiplyScalar(Math.max(4, w.speed));
  const c1 = w.kind === 'io' ? COL.ioB : COL.koreB, c2 = w.kind === 'io' ? COL.free : COL.kore;
  parts.ring(w.pos.clone().add(V3(0, 0.2, 0)), c1, 60, 0.5, 9, 0.5, 0.8);
  for (let k = 0; k < 50; k++) parts.emit(w.pos.x + (Math.random() - 0.5) * 0.8, w.pos.y + Math.random(), w.pos.z + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 2, -2 - Math.random() * 6, (Math.random() - 0.5) * 2, Math.random() < 0.5 ? c1 : c2, 0.45, 1.2, 0.6);
  if (w === player && !S.leapHint) { S.leapHint = true; toast('Moonleap! Hold jump to glide, let go to drop faster, dash to swoop.', 4000); }
}
function allyAI(dt) {
  const a = ally, p = player;
  if (a.faint > 0) { stepWitch(a, dt, V3(), false); return; }
  const side = V3(-Math.cos(S.camYaw), 0, Math.sin(S.camYaw));
  const goal = p.pos.clone().addScaledVector(V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), -2.4).addScaledVector(side, 2.2);
  const d = Math.hypot(goal.x - a.pos.x, goal.z - a.pos.z);
  if (!p.soar && p.ground && Math.abs(p.pos.y - a.pos.y) > 3.5 && d < 60) { a.lagT = (a.lagT || 0) + dt; if (a.lagT > 1.2) { a.lagT = 0;
      const fl = solids.floor(goal.x, p.pos.y, goal.z, 0.8, 3), ok = fl !== null && Math.abs(fl - p.pos.y) < 1, at = ok ? V3(goal.x, fl, goal.z) : p.pos.clone().add(V3(Math.sin(p.yaw) * -0.9, 0, Math.cos(p.yaw) * -0.9));
      a.pos.copy(at); a.vy = 0; a.ground = true; a.soar = false; parts.burst(a.pos.clone().add(V3(0, 1, 0)), a.kind === 'io' ? COL.io : COL.kore, 30, 4, 0.4, 0.8); } } else a.lagT = 0;
  if (d > 45) { a.pos.copy(goal); { const fl = solids.floor(goal.x, p.pos.y, goal.z, 0.8, 3); a.pos.y = Math.max(world.h(goal.x, goal.z), fl !== null && Math.abs(fl - p.pos.y) < 2 ? fl : -1e9); } parts.burst(a.pos.clone().add(V3(0, 1, 0)), a.kind === 'io' ? COL.io : COL.kore, 30, 4, 0.4, 0.8); }
  if (p.soar && !a.soar && a.faint <= 0) { a.soar = true; a.ground = false; a.vy = 0; parts.ring(a.pos.clone().add(V3(0, 0.2, 0)), a.kind === 'io' ? COL.ioB : COL.koreB, 40, 0.5, 8, 0.4, 0.7); }
  if (a.soar && p.soar) {
    const tgt = V3(goal.x, p.pos.y - 0.4 + Math.sin(S.t * 1.3) * 0.4, goal.z);
    const dv = tgt.sub(a.pos); a.pos.addScaledVector(dv, Math.min(1, dt * 2.5));
    const hv = Math.hypot(dv.x, dv.z); if (hv > 0.2) a.yaw += ((((Math.atan2(dv.x, dv.z) - a.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI)) * Math.min(1, dt * 6);
    a.vy = 0; a.ground = false; a.flyV = V3();
    for (const k in a.cd) a.cd[k] = Math.max(0, a.cd[k] - dt);
    a.m.root.position.copy(a.pos); a.m.root.rotation.y = a.yaw;
    animateWitch(a.m, dt, 0, true, S.t);
    const L = (o, k, val) => { o.rotation[k] += (val - o.rotation[k]) * 0.6; };
    a.m.root.rotation.x = 0.45; L(a.m.arms[0].sh, 'z', -1.25); L(a.m.arms[1].sh, 'z', 1.25); L(a.m.cloak, 'x', 1.1);
    if (Math.random() < dt * 30) parts.emit(a.pos.x, a.pos.y + 1, a.pos.z, 0, 0.2, 0, a.kind === 'io' ? COL.ioB : COL.koreB, 0.35, 1.2, 0.4);
    return;
  }
  if (a.soar && !p.soar) { a.soar = true; a.vy = Math.min(a.vy, 0); } // glide down beside her
  let want = V3();
  if (d > 1.2) want = V3(goal.x - a.pos.x, 0, goal.z - a.pos.z).normalize().multiplyScalar(Math.min(10, d * 2.2));
  a.ground = Math.abs(a.pos.y - world.h(a.pos.x, a.pos.z)) < 0.7 ? true : a.ground;
  stepWitch(a, dt, want, false);
  a.think = (a.think || 0) - dt;
  if (a.think <= 0) {
    a.think = 0.85 + Math.random() * 0.4;
    const fwd = V3(Math.sin(a.yaw), 0, Math.cos(a.yaw));
    const t = autoTarget(a, fwd, 26, -1.5);
    if (t && !t.mote) {
      const near = creatures.list.filter(c => c.cursed && c.active && Math.hypot(c.x - a.pos.x, c.z - a.pos.z) < 9).length;
      const crowd = creatures.list.filter(c => c.cursed && c.active && Math.hypot(c.x - p.pos.x, c.z - p.pos.z) < 14).length;
      if (a.cd.ult <= 0 && greatTarget(a.pos, 70)) ultimate(a);
      else if (a.kind === 'io' && near >= 2 && a.cd.special <= 0) special(a);
      else if (a.kind === 'kore' && p.light < 45 && a.cd.special <= 0) special(a);
      else if (Math.hypot(t.point().x - a.pos.x, t.point().z - a.pos.z) < (t.entity ? 5 : 2.6) && !t.mote) { blades.press(a); setTimeout(() => blades.release(a), 60); }
      else cast(a, t);
    } else if (t) cast(a, t);
  }
}

// ---------------------------------------------------------------- loop
const frustum = new THREE.Frustum(), pm = new THREE.Matrix4();
let fpsAcc = 0, fpsN = 0, fps = 0, lastCam = V3(1e9, 0, 0), lastYaw = 99;
function loop() {
  requestAnimationFrame(loop);
  if (S.building && !(airship && airship.busy)) { clock.update(); return; } // the valley rests: nothing is drawn while the workshop is open
  // (the airship's scenes also hold the game with S.building, but they must go on playing: they draw themselves below)
  clock.update(); const rawDt = Math.min(S.dtMax || 0.05, clock.getDelta()); const dt = S.paused ? 0 : rawDt;
  if (airship && airship.update(rawDt)) return; // a landing, a greeting or a take-off is playing
  S.t += dt; S.frame++;
  U.uTime.value = S.t;
  // player
  const want = moveVec().multiplyScalar(7);
  if (player.faint <= 0) stepWitch(player, dt, want, input.jump || input.keys.Space); else stepWitch(player, dt, V3(), false);
  allyAI(dt);
  blades.update(dt, { targets: bladeTargets, hit: bladeHit, trance: w => hour.active(w), camera });
  hour.update(dt, camera, innerHeight);
  // decoy
  if (decoy) {
    decoy.t -= dt; decoy.pulse -= dt;
    if (Math.random() < 0.9) parts.emit(decoy.pos.x + (Math.random() - 0.5) * 0.6, decoy.pos.y + Math.random() * 2, decoy.pos.z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 3, 1.5, (Math.random() - 0.5) * 3, [COL.kore, COL.koreB, COL.free][Math.floor(Math.random() * 3)], 0.4, 0.9);
    if (decoy.pulse <= 0) { decoy.pulse = 0.5; for (const c of creatures.list) if (c.cursed && c.active && Math.hypot(c.x - decoy.pos.x, c.z - decoy.pos.z) < 6) onFree(creatures.hit(c, 6, decoy), c); }
    if (decoy.t <= 0) decoy = null;
  }
  const ctx = {
    camera, player: { pos: player.pos, speed: player.speed, light: player.light, asTarget: player.target }, maxCreatures: Q.maxCreatures,
    targets: () => [player.faint > 0 ? null : player.target, ally.faint > 0 ? null : ally.target, decoy].filter(Boolean),
    taint: (t, dmg, c) => { if (t.witch) taint(t.witch, dmg, { x: c.x, z: c.z }); },
    summon: () => { for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28; creatures.spawn('moth', player.pos.x + Math.cos(a) * 25, player.pos.z + Math.sin(a) * 25, true); } },
    won: () => win(),
  };
  creatures.update(dt, S.t, ctx);
  bolts.update(dt, boltTargets, (b, t) => { if (t.shell) { star.hit(0); parts.burst(b.pos, COL.curseB, 12, 4, 0.3, 0.5); return; } onHit(b, t); }, (x, z) => world.h(x, z));
  great.update(dt, {
    camera, screenH: innerHeight, motes: () => bolts.list.filter(b => b.hostile),
    findGreatTarget: (p, r) => greatTarget(p, r),
    great: (t, p, c) => { if (t === star) { if (star.hit(p) === 'unbound') toast('The Hollow Star… remembers it was a star.', 5000); } else if (t.entity && wraiths.hit(t, p * (c ? R.greatScale(RS, c.kind, 'wraith', c.kind === 'io' ? 450 : 270) : 1), true, 'great') === 'banished' && ch) deed('cutEntity'); },
    mend: k => { for (const w of [player, ally]) if (w.faint <= 0) w.light = Math.min(100, w.light + k); },
  });
  curtain.update(dt, camera);
  wraiths.update(dt, S.t, {
    player: ctx.player, targets: ctx.targets, taint: ctx.taint,
    announce: w => toast(`The ${w.name} rises from the corrupted ground!`, 3500),
    banished: w => toast(`The ${w.name} is banished. The Spire's shield falls.`, 3800),
  });
  spires.update(dt, S.t);
  growthTick(dt);
  if (ch) ch.update(dt, S.t, ctx);
  if (field) field.update(dt, player);
  if (S.frame % 6 === 0) updateRiteBtn();
  if (landmarks) { const ev = landmarks.update(dt, camera.position, player.pos); if (ev === 'library') { toast('You found the Hidden Library, a cave of books and crystals behind the Veilfall.', 4600); mapUI.refresh && mapUI.refresh(); }
    else { const say = landmarks.discover(player.pos); if (say) { toast(say, 3800); deed('findPlace'); } } }
  for (const b of BUILT.list) { const d = Math.hypot(player.pos.x - b.x, player.pos.z - b.z); b.grp.visible = d < 300; if (d < 120) animateSpins(b.spins, dt, 1); b.light.intensity = d < 70 ? 3 + 0.3 * Math.sin(S.t * 9 + b.i) : 0; }
  altars.update(dt, S.t, player.pos, k => { for (const w of [player, ally]) w.light = Math.min(100, w.light + k * 25); });
  star.update(dt, S.t, ctx);
  parts.update(dt);
  // camera
  const tgt = player.pos.clone().add(V3(0, 1.55, 0));
  S.flyCam = (S.flyCam || 0) + ((player.soar && !player.ground ? 1 : 0) - (S.flyCam || 0)) * Math.min(1, rawDt * 2);
  const fov = 62 + S.flyCam * 10; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const cp = Math.cos(S.camPitch), off = V3(-Math.sin(S.camYaw) * cp, Math.sin(S.camPitch), -Math.cos(S.camYaw) * cp).multiplyScalar(S.camDist + S.flyCam * 4);
  const want2 = tgt.clone().add(off);
  want2.y = Math.max(want2.y, world.h(want2.x, want2.z) + 0.6, ch ? ch.camFloor(wlAt(want2.x, want2.z) + 0.4) : field.camFloor(WL + 0.4));
  { const cf = solids.clear(tgt, want2); if (cf < 1) want2.lerpVectors(tgt, want2, Math.max(0.12, cf));
    for (let i = 1; i <= 12; i++) { const t = i / 12, px = tgt.x + (want2.x - tgt.x) * t, py = tgt.y + (want2.y - tgt.y) * t, pz = tgt.z + (want2.z - tgt.z) * t; if (py < world.h(px, pz) + 0.25) { want2.lerpVectors(tgt, want2, Math.max(0.15, (i - 1) / 12)); break; } } }
  if (S.frame < 3) camera.position.copy(want2); else camera.position.lerp(want2, Math.min(1, dt * 12));
  camera.lookAt(tgt.clone().add(V3(0, 0.2, 0)));
  if (S.shot) { camera.position.set(...S.shot.p); camera.lookAt(...S.shot.l); } // test pictures: a camera placed by hand
  world.sky.position.copy(camera.position);
  if (edges) edges.update(dt, player, camera.position);
  U.uCam.value.copy(camera.position); U.uPlayer.value.copy(player.pos); if (ally.faint > 0) U.uAlly.value.set(1e5, 0, 1e5); else U.uAlly.value.copy(ally.pos);
  camera.updateMatrixWorld();
  pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
  world.updateTiles(camera, frustum);
  if (camera.position.distanceTo(lastCam) > 1.2 || Math.abs(S.camYaw - lastYaw) > 0.03 || S.frame % 20 === 0) { world.updateKinds(camera, frustum); lastCam.copy(camera.position); lastYaw = S.camYaw; }
  renderer.info.reset();
  composer.render();
  // hud
  fpsAcc += dt; fpsN++; if (fpsAcc > 0.5) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
  if (S.frame % 6 === 0) { hud(); mapUI.drawMini(); }
}
function hud() {
  $('#lightFill').style.width = Math.max(0, player.light) + '%';
  if (RS) { const n = R.nextLevel(RS), prev = R.xpFor(RS.level), h = R.witchingNow(RS, player.kind);
    $('#lvl').textContent = 'Level ' + RS.level; $('#xpFill').style.width = Math.min(100, 100 * (RS.xp - prev) / Math.max(1, n.xpNeeded - prev)) + '%';
    $('#hourFill').style.width = h.gauge + '%'; $('#hourMeter').classList.toggle('full', h.gauge >= 100 && !h.active); $('#hourMeter').classList.toggle('on', h.active); }
  $('#allyFill').style.width = Math.max(0, ally.light) + '%';
  $('#cdSpec').style.setProperty('--p', player.cd.special / (player.kind === 'io' ? 7 : 9));
  $('#cdDash').style.setProperty('--p', player.cd.dash);
  $('#cdUlt').style.setProperty('--p', player.cd.ult / (player.kind === 'io' ? 22 : 16));
  $('#bUlt').style.opacity = player.cd.ult > 0 ? 0.45 : 1;
  // objective + compass
  let obj, tx, tz;
  const open = spires.list.filter(s => !s.cleansed);
  if (ch) { const o = ch.objective(player); obj = o.text; tx = o.x; tz = o.z; }
  else if (open.length) { open.sort((a, b) => Math.hypot(a.x - player.pos.x, a.z - player.pos.z) - Math.hypot(b.x - player.pos.x, b.z - player.pos.z)); obj = `Unbind the Spires ${3 - open.length}/3`; tx = open[0].x; tz = open[0].z; }
  else if (star.phase < 2) { obj = 'Unbind the Hollow Star'; tx = 0; tz = 0; }
  else { obj = 'The Moonwood is free'; }
  $('#obj').textContent = obj + (ch && !ch.showFreed ? '' : ` · ${creatures.freedCount} freed`);
  if (tx !== undefined) {
    const d = Math.hypot(tx - player.pos.x, tz - player.pos.z), ang = Math.atan2(tx - player.pos.x, tz - player.pos.z) - S.camYaw;
    $('#arrow').style.transform = `rotate(${-ang}rad)`; $('#dist').textContent = Math.round(d) + ' m'; $('#compass').classList.remove('gone');
  } else $('#compass').classList.add('gone');
  const wr = wraiths.list.find(w => w.state === 'fight' || w.state === 'rising');
  if (wr) { $('#boss').classList.remove('gone'); $('#bossName').textContent = wr.name; $('#bossFill').style.width = Math.max(0, wr.hp / wr.max * 100) + '%'; }
  else if (star.phase === 1) { $('#boss').classList.remove('gone'); $('#bossName').textContent = 'The Hollow Star'; $('#bossFill').style.width = Math.max(0, star.curse / star.max * 100) + '%'; } else $('#boss').classList.add('gone');
  if (S.showStats) {
    const view = world.viewGrass + world.viewProps + world.terrainTris + altars.list.reduce((s, a) => s + (a.grp.visible ? a.tris : 0), 0) + BUILT.list.reduce((s, b) => s + (b.grp.visible ? b.tris : 0), 0);
    if (!S.loadedT || S.t - S.loadedT > 2) { S.loadedT = S.t; S.loaded = countLoaded(scene); }
    $('#stats').innerHTML = `<b>${fmt(renderer.info.render.triangles)}</b> triangles drawn now<br><b>${fmt(S.loaded)}</b> loaded<br><b>${fmt(world.stats.world)}</b> in the whole ${ch ? 'place' : 'valley'} at full detail<br>${fps.toFixed(0)} frames a second · ${renderer.info.render.calls} draws · ${creatures.activeCount} creatures awake`;
  }
}
function win() {
  setTimeout(() => { const g = rests.byId('great-home'); if (g && !rests.isLit(g)) rests.light(g); setTimeout(() => airship && airship.arrive(), 9000); }, 6000);
  if (S.won) return; S.won = true;
  world.skyMat.uniforms.uFreed.value = 1;
  setTimeout(() => mapUI.refresh(), 9000);
  let k = 0;
  for (const c of creatures.list) if (c.cursed) { setTimeout(() => { if (c.cursed) { creatures.setFree(c, false); creatures.freedCount++; } }, 200 + Math.hypot(c.x, c.z) * 8 + (k++) * 5); }
  setTimeout(() => { $('#winFreed').textContent = creatures.freedCount; $('#win').classList.remove('gone'); }, 3000);
}

// ---------------------------------------------------------------- start screen
for (const b of document.querySelectorAll('[data-q]')) b.addEventListener('click', () => start(b.dataset.q));
$('#suggest').textContent = TOUCH ? 'Phone is a good start on a phone.' : 'Laptop fits most laptops. 10M View is the full benchmark.';
$('#controlsHint').innerHTML = TOUCH
  ? 'Left thumb moves · right thumb looks · buttons cast, blade (hold it for a heavy swing), spell, great spell, dash, jump (hold to glide, tap again in the air to Moonleap) · Build raises an altar'
  : 'WASD move · mouse look (click to lock) · click cast · C blade (hold for a heavy swing) · right-click / E special · R great spell · Shift dash · Space jump, hold to glide, press again in the air to Moonleap (hold to glide) · Esc pause · Q swap witch · M map · G grimoire · Tab stats · B build an altar';
// test hook: #auto-phone / #auto-laptop / #auto-ultra starts immediately
if (/^#auto-(phone|laptop|ultra)$/.test(location.hash)) start(location.hash.slice(6));
// the benchmark: #bench-phone / #bench-laptop / #bench-ultra starts on that setting and runs the route
function benchRun() { if (ch) ch.bench({ S, player, ally, world, renderer, scene, solids, preset: S.preset }); else runBench({ S, player, world, renderer, scene, solids, preset: S.preset }); }
if (/^#bench-(phone|laptop|ultra)$/.test(location.hash)) { const q = location.hash.slice(7); start(q).then(() => setTimeout(benchRun, 2500)); }
window.__ult = w => ultimate(w); window.__great = () => great;
window.__A = () => altars.list; window.__A.kindle = a => altars.kindle(a);
window.__G = () => ({ gear, ch, PLACE, bench, RS, R, rests, levelUp, airship, edges, blades, hour, startHour, altarAct, altarLabel, S, player, ally, world, creatures, spires, star, camera, U, fps, renderer, look, cast, special, swap, toggleStats, hud, scene, solids, landmarks, altars, input, field, progress: () => progress, riteKey, beginRite, nearRite, pickSpell, updateRiteBtn });
