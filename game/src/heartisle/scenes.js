// The viewer's scenes beyond single pieces (viewer.js): the keep put together, and the greatest altar dark and lit.
import * as THREE from 'three';
import { bakedGeometry, bakedMaterial } from '../edges/bake/baked.js';
import { PIECES } from './pieces.js';
import { keepPlan } from './keep.js';
import { greatestAltar2, altarNumbers2 } from './altar.js';
import { Statue } from '../props/statues.js';
import { Brazier } from '../props/braziers.js';
import { TOWERS, STATUE_HALL } from './layout.mjs';
import { U } from '../world.js';

const fmt = n => Math.round(n).toLocaleString('en-GB');
const DEG = Math.PI / 180;
window.__EXTRA_MENU = { keep: 'The whole keep', 'keep-night': 'The keep at night', altar: 'Greatest altar, dark', 'altar-lit': 'Greatest altar, lit' };
function floor(scene, r, col = '#2a2630') { const g = new THREE.CircleGeometry(r, 10); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 10); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 })); m.position.y = -0.01; scene.add(m); return m; }
function altarScene(lit) {
  return ({ scene, label, OPT }) => {
    scene.background = new THREE.Color('#151029');
    floor(scene, 22, '#3a3540');
    const A = greatestAltar2(); scene.add(A.grp); A.setLit(lit ? 1 : 0);
    if (OPT.kindle) { A.setLit(0); setTimeout(() => A.light(6), 600); }
    const N = altarNumbers2();
    label.innerHTML = `<b>The greatest altar, ${lit ? 'lit' : 'dark'}</b> (in the great hall of Hearthstone Keep)<br>` +
      `drawn: <b>${fmt(A.tris)}</b> triangles (near), ${fmt(A.farTris)} far · the canopy baked from <b>${fmt(N.canopyHi)}</b> triangles (one bay and the crown; the bay set ten times), game model ${fmt(N.near)} · the dais: the altars kit's greatest star floor (${fmt(N.dais)} triangles, baked from ${fmt(N.daisHi)})`;
    return { orbit: { r: 34, y: 8, ty: 9, spin: 0.1, a: 1.2 }, update: (dt, t) => A.update(dt, t), ready: [A.ready] };
  };
}
function keepScene(night) {
  return ({ scene, label, OPT, renderer }) => {
    scene.background = new THREE.Color(night ? '#0d0a1c' : '#151029');
    const g = new THREE.CircleGeometry(170, 64); g.rotateX(-Math.PI / 2); const gm = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#1c2a1a', roughness: 1 })); gm.position.y = -0.03; scene.add(gm);
    let tris = 0, n = 0; const ready = [];
    for (const [k, x, y, z, r] of keepPlan({ causeway: false })) {
      const P = PIECES[k]; if (!P) continue; const m = new THREE.Mesh(bakedGeometry(P.data, 0), bakedMaterial(P.data)); m.position.set(x, y, z); m.rotation.y = r; scene.add(m); tris += P.data.meta.near; n++; ready.push(m.material.userData.ready);
    }
    const A = greatestAltar2(); scene.add(A.grp); tris += A.tris; ready.push(A.ready);
    if (OPT.lit || night) A.setLit(OPT.lit ? 1 : 0);
    for (let i = 0; i < 5; i++) for (const side of [-1, 1]) { const st = new Statue((i + (side > 0 ? 1 : 0)) % 2 ? 'veiled' : 'hooded'); st.root.position.set(-side * 5.75, 0.5, STATUE_HALL.z0 + 6 + 12 * i); st.root.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2; st.root.scale.setScalar(1.3); scene.add(st.root); tris += st.P ? st.P.tris : 0; }
    const br = []; for (const t of TOWERS) { const b = new Brazier(); b.root.scale.setScalar(1.8); b.root.position.set(t.x, t.broken ? 16 : 22.2, t.z); scene.add(b.root); if (OPT.lit) { b.set(true); b.aimAt([0, 1.5, 0], 0.01); } br.push(b); tris += b.P ? b.P.tris : 0; }
    label.innerHTML = `<b>Hearthstone Keep</b>${OPT.lit ? ' (the Rite of Ten Roots done: the ten beams meet on the star, the greatest altar lit)' : ''}<br>${n} baked pieces, the greatest altar, ten statues of the First Coven, ten braziers · <b>${fmt(tris)}</b> triangles at near detail`;
    return { orbit: { r: 210, y: 120, ty: 4, spin: 0.05, a: 0.9 }, update: (dt, t) => { A.update(dt, t); for (const b of br) b.update(dt); }, ready };
  };
}
window.__SCENES = { altar: altarScene(false), 'altar-lit': altarScene(true), keep: keepScene(false), 'keep-night': keepScene(true) };
