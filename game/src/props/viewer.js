// The props viewer (play/props-viewer.html): every prop on its own, turning slowly, at night, in the valley's own
// light. Tap the name at the top for the list; the buttons at the bottom work its moving parts; drag to turn it.
//   #<id>                 the whole prop (near model) with its far model beside it
//   #<id>-close           up close         #<id>-clay   its normal map and occlusion only (no colour)
//   #<id>-maps            the baked maps   #<id>-colour / -normal / -ao / -metal / -glow: one map on the model
//   #all                  every prop in a row
// Options after '?', joined by '&': pose=<name> (a named state, e.g. scrambled), act=<n> (press button n),
//   t=<seconds> (then let it run that long and hold still: a moving part caught in motion), a=<angle> (hold the
//   camera at that angle), r=, y=, ty= (the camera's distance, height, and the height it looks at), game (the game's
//   own exposure, darker than this page's), ui=0 (no buttons: pictures).
import * as THREE from 'three';
import { U } from '../world.js';
import { CATALOG } from './catalog.js';
import { propTextures } from './baked.js';

const W = innerWidth, H = innerHeight;
const [hashMain, hashOpt = ''] = location.hash.slice(1).split('?'), OPT = Object.fromEntries(hashOpt.split('&').filter(Boolean).map(kv => { const [k, v = '1'] = kv.split('='); return [k, v]; }));
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(W, H); renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = OPT.game ? 1.15 : 1.9; document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#14112a');
const camera = new THREE.PerspectiveCamera(OPT.fov ? +OPT.fov : 45, W / H, 0.05, 2000);
U.uFogDensity.value = 0.0016;
const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('en-GB'), mb = b => (b / 1048576).toFixed(2) + ' MB';

// the ground: a dark meadow disc with a soft edge
{ const g = new THREE.CircleGeometry(30, 96); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ uniforms: { uCam: U.uCam }, transparent: true, depthWrite: true,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vW; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ float r=length(vW.xz); float n=h(floor(vW.xz*14.))*0.5+h(floor(vW.xz*3.))*0.5; vec3 c=mix(vec3(0.028,0.04,0.03),vec3(0.05,0.055,0.06),n);
        gl_FragColor=vec4(c,1.-smoothstep(12.,30.,r)); }` });
  scene.add(new THREE.Mesh(g, m)); }

const id0 = hashMain || CATALOG[0].id;
let mode = ''; let id = id0; for (const m of ['close', 'clay', 'far', 'maps', 'colour', 'normal', 'ao', 'metal', 'glow']) if (id.endsWith('-' + m)) { mode = m; id = id.slice(0, -m.length - 1); }
const E = CATALOG.find(e => e.id === id) || CATALOG[0];
const rigs = [];
let orbit = { a: 0.7, spin: 0.12, cx: 0, cz: 0, ...E.view };
const label = $('label');
const bytesOf = D => JSON.stringify(D).length;

if (hashMain === 'all') {
  const rows = []; // a grid, four a row (the rings shown as one of their pieces)
  CATALOG.forEach((e, i) => { const r = (e.one || e.make)({}); r.root.position.set((i % 4 - 1.5) * 4.2, 0, (Math.floor(i / 4) - 1) * 4.6); scene.add(r.root); rigs.push(r); if (!e.one && e.poses?.show) e.poses.show(r); rows.push(e.title); });
  if (E.lights || CATALOG.some(e => e.lights)) CATALOG.find(e => e.lights).lights(scene);
  orbit = { r: 15, y: 9.5, ty: 0.6, a: -Math.PI / 2, spin: 0, cx: 0 };
  label.innerHTML = `<b>The props</b><br>${rows.join(' · ')}`;
} else if (mode === 'maps') {
  const D = E.make({}).D, T = propTextures(D); renderer.toneMapping = THREE.NoToneMapping;
  [[T.col, 'colour'], [T.nrm, 'normal map'], [T.mask, 'occlusion (red), metal (green), glow (blue)']].forEach(([t, n], i) => {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); q.position.set((i - 1) * 1.08, 1, 0); scene.add(q); });
  orbit = { r: 2.2, y: 1, ty: 1, a: Math.PI / 2, spin: 0, cx: 0 }; camera.fov = 45;
  label.innerHTML = `<b>${E.title}: the baked maps</b><br>colour ${D.meta.maps.col}² · normal map ${D.meta.maps.nx}² · occlusion ${D.meta.maps.ao}², metal ${D.meta.maps.metal}², glow ${D.meta.maps.glow}² · ${D.meta.texelsPerMetre} texels a metre`;
} else {
  if (E.lights) E.lights(scene); // pieces made with the Altar Workshop's kit (no bake) bring their own lights
  const o = mode === 'clay' ? { clay: true } : ['colour', 'normal', 'ao', 'metal', 'glow'].includes(mode) ? { view: mode } : {};
  const rig = E.make({ ...o, lod: mode === 'far' ? 1 : 0 }); scene.add(rig.root); rigs.push(rig);
  if (OPT.pose && E.poses?.[OPT.pose]) E.poses[OPT.pose](rig); else if (E.poses?.show) E.poses.show(rig);
  let farTxt = '';
  const narrow = W / H < 0.9; // a phone held upright: no far model beside it, and the camera stands back
  if (!mode && !E.kit && !narrow) { const far = E.make({ lod: 1 }); if (OPT.pose && E.poses?.[OPT.pose]) E.poses[OPT.pose](far); else if (E.poses?.show) E.poses.show(far);
    far.root.position.x = -(E.farOffset ?? (E.view.r * 0.62 + 0.4)); scene.add(far.root); rigs.push(far); orbit.cx = far.root.position.x / 2; farTxt = ` · far model (the other one): ${fmt(far.tris)}`; orbit.r *= 1.25; }
  if (mode === 'close' || mode === 'clay') orbit = { ...orbit, cx: 0, cz: 0, ...E.close };
  if (narrow) { const f = 1.05 / Math.pow(W / H, 0.7); orbit.r *= f; orbit.y = orbit.ty + (orbit.y - orbit.ty) * f; }
  for (const k of ['r', 'y', 'ty', 'a', 'cx', 'cz']) if (OPT[k] !== undefined) orbit[k] = +OPT[k];
  if (OPT.a !== undefined) orbit.spin = 0;
  const D = rig.D, groups = D ? D.meta.order.filter(g => g !== 'body') : [];
  if (E.kit) label.innerHTML = `<b id="name">${E.title}</b><br><span class="sub">${E.place}</span><br>${rig.count} pieces, ${fmt(rig.tris)} triangles in all, made with the Altar Workshop's own kit`;
  else label.innerHTML = `<b id="name">${E.title}</b>${mode ? ' · ' + ({ clay: 'clay: its normal map and occlusion only', close: 'up close', far: 'far model' }[mode] || mode) : ''}<br>` +
    `<span class="sub">${E.place}</span><br>source model ${fmt(D.meta.hiTris)} triangles · in the game ${fmt(rig.tris)}${farTxt} · ${mb(bytesOf(D))}` +
    (groups.length ? `<br><span class="sub">moving parts: ${groups.length}</span>` : '');
  // buttons
  if (OPT.ui !== '0' && E.acts?.length) { const bar = $('bar'); E.acts.forEach(([t, fn], i) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => fn(rig); bar.appendChild(b); }); }
  if (OPT.act) { const n = +OPT.act; E.acts[n]?.[1](rig); }
}
// the list (tap the name)
{ const list = $('list'); for (const e of CATALOG) { const a = document.createElement('a'); a.href = '#' + e.id; a.textContent = e.title; a.onclick = () => setTimeout(() => location.reload(), 10); list.appendChild(a); }
  label.addEventListener('click', () => { list.style.display = list.style.display === 'block' ? 'none' : 'block'; }); }
if (OPT.ui === '0') { $('bar').style.display = 'none'; }

// drag to turn
let drag = null; renderer.domElement.addEventListener('pointerdown', e => { drag = { x: e.clientX, a: orbit.a }; orbit.spin = 0; });
addEventListener('pointermove', e => { if (drag) orbit.a = drag.a - (e.clientX - drag.x) * 0.008; }); addEventListener('pointerup', () => { drag = null; });
addEventListener('wheel', e => { orbit.r *= Math.exp(e.deltaY * 0.001); });

// a moving part caught in motion: run the clock t seconds, then hold the props still
let hold = OPT.t !== undefined ? +OPT.t : null, held = hold === null;
if (hold !== null) (async () => { for (let k = 0; k < Math.round(hold / 0.02); k++) { for (const r of rigs) r.update(0.02); await null; } held = true; })(); // (await: a move chained on another starts too)
const t0 = performance.now(); let last = t0;
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now(), t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now; U.uTime.value = t;
  if (hold === null) for (const r of rigs) r.update(dt);
  const a = orbit.a + t * orbit.spin;
  const cz = orbit.cz || 0; camera.position.set(orbit.cx + Math.cos(a) * orbit.r, orbit.y, cz - Math.sin(a) * orbit.r); camera.lookAt(orbit.cx, orbit.ty, cz);
  U.uCam.value.copy(camera.position);
  renderer.render(scene, camera);
}
frame();
window.VIEWER = { rigs, get held() { return held; }, ready: Promise.all(rigs.map(r => r.P?.ready)) };
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
