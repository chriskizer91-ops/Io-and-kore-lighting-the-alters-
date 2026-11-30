// Mirrormere's places on their own (CLAUDE.md: every model gets a viewer page and pictures before it goes into the game).
//   #<piece>            the model, the camera turning slowly round it      (pieces: see PIECES below; the list on the right)
//   #<piece>-close      up close
//   #<piece>-far        the far model (what is drawn from a distance)
//   #<piece>-clay       no colour: only the baked normal map and the occlusion
//   #<piece>-maps       the baked maps flat on the page
// Options after '?': game (the game's own exposure), a=<angle> (hold the camera), shot (no list)
import * as THREE from 'three';
import { U } from '../../../../world.js';
import { propTextures } from '../../../../props/baked.js';
import { placeMesh, placeInstances, groupTris } from '../model.js';
import { PIECES } from '../catalog.js';

const [h, q = ''] = location.hash.slice(1).split('?'), OPT = Object.fromEntries(q.split('&').filter(Boolean).map(kv => { const [k, v = '1'] = kv.split('='); return [k, v]; }));
const [name, mode = 'all'] = (h || Object.keys(PIECES)[0]).split('-');
const P = PIECES[name] || PIECES[Object.keys(PIECES)[0]], D = P.data;
if (OPT.shot !== undefined) document.body.classList.add('shot');
const R = new THREE.WebGLRenderer({ antialias: true }); R.setSize(innerWidth, innerHeight); R.setPixelRatio(Math.min(2, devicePixelRatio));
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = OPT.game ? 1.15 : 2.0; document.body.appendChild(R.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#141126');
const cam = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 800);
U.uFogDensity.value = 0.0015;
const label = document.getElementById('label'), fmt = n => Math.round(n).toLocaleString('en-GB');
document.getElementById('list').innerHTML = Object.entries(PIECES).map(([k, p]) => `<a href="#${k}">${p.short}</a>`).join('') + `<a href="#${name}-close">close</a><a href="#${name}-far">far</a><a href="#${name}-clay">clay</a><a href="#${name}-maps">maps</a>`;
addEventListener('hashchange', () => location.reload());

const o = { lod: mode === 'far' ? 1 : 0, clay: mode === 'clay' };
const M = P.build({ placeMesh, placeInstances, lod: o.lod, mat: o.clay ? { clay: true } : {} });
scene.add(M.grp);
if (P.ground !== false) { const gr = new THREE.Mesh(new THREE.CircleGeometry(P.groundR || 14, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1e1a34' })); gr.position.y = P.groundY || 0; scene.add(gr); }
if (P.water) { const w = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#203048', transparent: true, opacity: 0.55, depthWrite: false })); w.position.y = P.water; scene.add(w); }
const kb = Math.round(JSON.stringify(D).length / 1024), mt = D.meta;
const groupList = mt.order.map(g => `${g.replace(/_/g, ' ')} ${fmt(groupTris(D, g, 0))}`).join(' · ');
label.innerHTML = `<b>${mt.title}</b><br>source model ${fmt(mt.hiTris)} triangles · game model ${fmt(mt.near)} triangles (far ${fmt(mt.far)})<br>${kb} KB · ${mt.texelsPerMetre} texels a metre · maps ${mt.atlas[0]}²` +
  (M.note ? `<br>${M.note}` : '') + `<br><span style="font-size:12px;opacity:.8">${groupList}</span>`;
let orbit = { ...P.orbit };
if (mode === 'close' || mode === 'clay') orbit = { ...P.close };
if (mode === 'maps') {
  const T = propTextures(D); document.body.style.background = '#111';
  T.ready.then(() => { for (const t of [T.col, T.nrm, T.mask]) { const c = t.image; c.style.cssText = 'width:32vw;margin:0.5vw;display:inline-block;vertical-align:top'; document.body.appendChild(c); } R.domElement.remove(); window.__ready = true; });
}
if (OPT.a) { orbit.a = +OPT.a; orbit.spin = 0; }
const t0 = performance.now();
(function loop() {
  requestAnimationFrame(loop); const t = (performance.now() - t0) / 1000, a = orbit.a + t * (orbit.spin ?? 0.12);
  cam.position.set(orbit.cx + Math.sin(a) * orbit.r, orbit.y, orbit.cz + Math.cos(a) * orbit.r); cam.lookAt(orbit.cx, orbit.ty, orbit.cz);
  U.uCam.value.copy(cam.position); U.uTime.value = t; if (M.update) M.update(t);
  R.render(scene, cam);
})();
Promise.resolve(propTextures(D).ready).then(() => setTimeout(() => { window.__ready = true; }, 900));
