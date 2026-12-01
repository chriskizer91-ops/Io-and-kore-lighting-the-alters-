// The region kits' viewer page (game/src/kits/kit-viewer.html): every new kit piece on its own, with its numbers.
//   #all                    every piece side by side (#lands8: the pieces for Frostcrown, the Mesas, the Glass Desert)
//   #piece-<name>           one piece, turning, near model (reedbed, bulrush, peatbank, lilypads, ruinhouse, ruinroof)
//   #piece-<name>-far       its far model     #piece-<name>-clay   normal map and occlusion only (no colour)
//   #piece-<name>-close     up close          #piece-<name>-maps   the baked maps, flat
//   #house                  a ruined house with its roof and the strange light in its windows (the game's own look)
// Options after '?', joined by '&': game (the game's own exposure, darker), a=<angle> (camera held still), r=, y=, ty=,
// open (no ground disc)
import * as THREE from 'three';
import { U } from '../world.js';
import { bakedGeometry, bakedMaterial, bakedTextures } from '../edges/bake/baked.js';
import { KIT } from './pieces.js';
import { windowGlow } from './ruins/glow.js';
import { icePieceMaterial } from '../edges/bake/ice_material.js';

const W = innerWidth, H = innerHeight;
const [hashMain, hashOpt = ''] = location.hash.slice(1).split('?'), OPT = Object.fromEntries(hashOpt.split('&').filter(Boolean).map(kv => { const [k, v = '1'] = kv.split('='); return [k, v]; }));
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(W, H); renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = OPT.game ? 1.15 : 2.0; document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#14112a');
const camera = new THREE.PerspectiveCamera(45, W / H, 0.05, 2000);
U.uFogDensity.value = 0.0016; U.uRift.value = 0; for (const s of U.uSpire.value) s.w = 0;
const label = document.getElementById('label');
const fmt = n => n.toLocaleString('en-GB'), mb = b => (b / 1048576).toFixed(2) + ' MB';
let orbit = { r: 6, y: 2, ty: 1, spin: 0.25, a: 0.6 };
const hash = hashMain || 'all';
function plinth(r, col = '#221c38') { const g = new THREE.CircleGeometry(r, 64); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col })); scene.add(m); return m; }
function water(r) { const g = new THREE.CircleGeometry(r, 64); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#06080a', transparent: true, opacity: 0.85 })); scene.add(m); return m; }
function numbers(k) { const D = KIT[k].data, m = D.meta; return `source <b>${fmt(m.hiTris)}</b> triangles · near <b>${fmt(m.near)}</b> · far <b>${fmt(m.far)}</b> · ${mb(KIT[k].bytes)} · ${m.texelsPerMetre} texels a metre`; }

if (hash === 'all' || hash === 'lands8') {
  const order = hash === 'lands8' ? ['snowdrift', 'icewall', 'crevasse', 'scrub', 'butte', 'canyonwall', 'cliffdwelling', 'suntemple', 'glassdune', 'glassshards'] : ['reedbed', 'bulrush', 'peatbank', 'lilypads', 'ruinhouse'];   // (lands8) #lands8: Frostcrown's, the Mesas' and the Glass Desert's pieces
  let x = 0; const rows = [];
  for (const k of order) { if (!KIT[k]) continue; const P = KIT[k], m = new THREE.Mesh(bakedGeometry(P.data, 0), bakedMaterial(P.data)); const w = P.width || 3; x += w / 2; m.position.x = x; scene.add(m);
    if (k === 'ruinhouse' && KIT.ruinroof) { const r = new THREE.Mesh(bakedGeometry(KIT.ruinroof.data, 0), bakedMaterial(KIT.ruinroof.data)); r.position.x = x; scene.add(r); }
    if (P.water) { const wa = water(w * 0.55); wa.position.set(x, P.water, 0); }
    rows.push(`${P.title}: ${fmt(P.data.meta.near)}`); x += w / 2 + 1.2; }
  plinth(40); orbit = { r: x * 0.95, y: x * 0.32, ty: 1.6, spin: 0, a: Math.PI / 2 - 0.25, cx: x / 2 };
  label.innerHTML = `<b>The region kits${hash === 'lands8' ? ': Frostcrown Peaks, the Red Mesas, the Glass Desert' : ''}</b><br>${rows.join(' · ')} triangles (near models)`;
} else if (hash === 'house') {
  const h = new THREE.Mesh(bakedGeometry(KIT.ruinhouse.data, 0), bakedMaterial(KIT.ruinhouse.data)); scene.add(h);
  const r = new THREE.Mesh(bakedGeometry(KIT.ruinroof.data, 0), bakedMaterial(KIT.ruinroof.data)); scene.add(r);
  const g = windowGlow([{ x: 0, y: 0, z: 0, rot: 0, s: 1, hue: 0 }]); scene.add(g.mesh);
  plinth(14, '#1a2018'); orbit = { r: 19, y: 6, ty: 3, spin: 0.12, a: -2.2 };
  label.innerHTML = `<b>A ruined house of the Heartwood, with its roof and the strange light in its windows</b><br>house: ${numbers('ruinhouse')}<br>roof: ${numbers('ruinroof')}`;
} else if (hash.startsWith('piece-')) {
  let id = hash.slice(6), mode = ''; for (const m of ['close', 'clay', 'maps', 'far']) if (id.endsWith('-' + m)) { mode = m; id = id.slice(0, -m.length - 1); }
  const P = KIT[id] || KIT.reedbed, D = P.data;
  if (mode === 'maps') {
    const T = bakedTextures(D); scene.background = new THREE.Color('#0d0816'); renderer.toneMapping = THREE.NoToneMapping;
    [[T.col, 'colour'], [T.nrm, 'normal map'], [T.mask, 'occlusion (red) and moss (green)']].forEach(([t], i) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShaderMaterial({ uniforms: { map: { value: t } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor=vec4(texture2D(map,vUv).rgb,1.); }' })); q.position.set((i - 1) * 10.6, 5, 0); scene.add(q); });
    orbit = { r: 34, y: 5, ty: 5, spin: 0, a: Math.PI / 2 };
    label.innerHTML = `<b>${P.title}: the baked maps</b> (colour · normal · occlusion and moss)<br>${numbers(id)}`;
  } else {
    const lod = mode === 'far' ? 1 : 0, g = bakedGeometry(D, lod), m = new THREE.Mesh(g, P.shine && mode !== 'clay' ? icePieceMaterial({ baked: D, useBake: true }) : bakedMaterial(D, { clay: mode === 'clay' }));   // (lands8) glass and ice glint
    scene.add(m); if (id === 'ruinhouse' && OPT.roof) scene.add(new THREE.Mesh(bakedGeometry(KIT.ruinroof.data, lod), bakedMaterial(KIT.ruinroof.data, { clay: mode === 'clay' })));
    if (P.water && !OPT.dry) { const wa = water(P.width * 0.7); wa.position.y = P.water; }
    if (!OPT.open) plinth(Math.max(4, P.width * 1.6));   // (lands8) ?open: no ground disc, to see down into a crevasse
    const bb = g.boundingBox, sz = new THREE.Vector3(); bb.getSize(sz); const big = Math.max(sz.x, sz.y, sz.z);
    orbit = mode === 'close' ? { r: big * 0.42, y: sz.y * 0.55, ty: sz.y * 0.45, spin: 0.08, a: 0.9 } : { r: big * 1.55, y: sz.y * 0.75 + big * 0.2, ty: sz.y * 0.4, spin: 0.2, a: 0.6 };
    label.innerHTML = `<b>${P.title}</b>${mode ? ' (' + { far: 'far model', clay: 'clay: the normal map and occlusion only', close: 'up close', '': '' }[mode] + ')' : ''}<br>${numbers(id)}<br>${fmt(g.userData.tris)} triangles drawn here`;
  }
}
for (const k of ['r', 'y', 'ty', 'a']) if (OPT[k] !== undefined) { orbit[k] = parseFloat(OPT[k]); if (k === 'a') orbit.spin = 0; }
const moon = new THREE.DirectionalLight('#aab0ff', 1.6); moon.position.copy(U.uMoonDir.value).multiplyScalar(100); scene.add(moon);
const t0 = performance.now();
function frame() {
  requestAnimationFrame(frame);
  const t = (performance.now() - t0) / 1000; U.uTime.value = t;
  const a = orbit.a + t * orbit.spin, cx = orbit.cx || 0;
  camera.position.set(cx + Math.cos(a) * orbit.r, orbit.y, Math.sin(a) * orbit.r); camera.lookAt(cx, orbit.ty, 0); camera.updateMatrixWorld();
  U.uCam.value.copy(camera.position);
  renderer.render(scene, camera);
}
frame();
window.__V = { scene, camera, KIT };
