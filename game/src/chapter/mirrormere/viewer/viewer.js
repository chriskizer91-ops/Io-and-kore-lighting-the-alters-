// The standing stones of the Still Mere, on their own (CLAUDE.md: every model gets a viewer page and pictures).
//   #all        the three stones on their plinths, turning slowly round them
//   #close      the middle stone up close (its carved sign and the silver inlay)
//   #clay       no colour: only the baked normal map and the occlusion
//   #maps       the baked maps flat on the page
//   #lit        the rite answered: the silver glows
// Options after '?': game (the game's own exposure), a=<angle> (hold the camera), turn=<0..3> (each stone's face)
import * as THREE from 'three';
import { U } from '../../../world.js';
import STONES_BAKED from '../bake/stones.baked.js';
import PLINTHS_BAKED from '../bake/plinths.baked.js';
import { bakedMaterial, bakedTextures } from '../../../edges/bake/baked.js';
import { stonesModel } from '../stonesmodel.js';
import { STONES, SIGNS } from '../glyphs.js';

const [h, q = ''] = location.hash.slice(1).split('?'), OPT = Object.fromEntries(q.split('&').filter(Boolean).map(kv => { const [k, v = '1'] = kv.split('='); return [k, v]; })), view = h || 'all';
const R = new THREE.WebGLRenderer({ antialias: true }); R.setSize(innerWidth, innerHeight); R.setPixelRatio(Math.min(2, devicePixelRatio));
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = OPT.game ? 1.15 : 2.2; document.body.appendChild(R.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#141126');
const cam = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 500);
U.uFogDensity.value = 0.002;
const ground = new THREE.Mesh(new THREE.CircleGeometry(9, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1e1a34' })); scene.add(ground);
const label = document.getElementById('label'), fmt = n => Math.round(n).toLocaleString('en-GB');
const M = stonesModel({ glow: view === 'lit' ? 1 : 0 }); scene.add(M.grp);
const turn = +(OPT.turn || 0); M.stones.forEach(s => { s.pivot.rotation.y = -turn * Math.PI / 2; });
if (view === 'clay') M.grp.traverse(m => { if (m.isMesh) m.material = bakedMaterial(m.material.userData.baked === 'plinths' ? PLINTHS_BAKED : STONES_BAKED, { clay: true }); });
const meta = STONES_BAKED ? STONES_BAKED.meta : null, pm = PLINTHS_BAKED ? PLINTHS_BAKED.meta : null;
const kb = d => d ? Math.round(JSON.stringify(d).length / 1024) : 0;
const face = STONES.map(f => SIGNS[f[turn]].name).join(' · ');
label.innerHTML = `<b>The standing stones of the Still Mere</b><br>` + (meta ? `source ${fmt(meta.hiTris + (pm ? pm.hiTris : 0))} triangles (stones ${fmt(meta.hiTris)}, plinths ${pm ? fmt(pm.hiTris) : 0})<br>game ${fmt(M.tris)} triangles · ${kb(STONES_BAKED) + kb(PLINTHS_BAKED)} KB · ${meta.texelsPerMetre} texels a metre<br>` : 'not baked yet<br>') + `facing the lake: ${face}`;
let orbit = { r: 9.5, y: 3.0, ty: 1.4, a: 0.35, spin: 0.18 };
if (view === 'close' || view === 'lit' || view === 'clay') orbit = { r: 2.6, y: 1.6, ty: 1.45, a: 0.12, spin: 0.0 };
if (view === 'maps') {
  const T = bakedTextures(STONES_BAKED); document.body.style.background = '#111';
  T.ready.then(() => { for (const t of [T.col, T.nrm, T.mask]) { const c = t.image; c.style.cssText = 'width:32vw;margin:0.5vw;display:inline-block'; document.body.appendChild(c); } R.domElement.remove(); window.__ready = true; });
}
if (OPT.a) { orbit.a = +OPT.a; orbit.spin = 0; }
const t0 = performance.now();
(function loop() {
  requestAnimationFrame(loop); const t = (performance.now() - t0) / 1000, a = orbit.a + t * orbit.spin;
  cam.position.set(Math.sin(a) * orbit.r, orbit.y, Math.cos(a) * orbit.r); cam.lookAt(0, orbit.ty, 0);
  U.uCam.value.copy(cam.position); U.uTime.value = t; M.update(1 / 60, t, view === 'lit' ? 1 : 0);
  R.render(scene, cam);
})();
Promise.resolve(bakedTextures(STONES_BAKED).ready).then(() => setTimeout(() => { window.__ready = true; }, 800));
