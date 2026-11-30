// What the viewer page shows for each of Mirrormere's places (./viewer/): how to put the baked model together on its
// own, and where the camera goes. orbit / close: { cx, cz (the middle), r (distance), y (camera height), ty (looked at), a }.
import * as THREE from 'three';
import JETTY from './baked/jetty.baked.js';
import { jettyLayout } from './jetty.js';
import LODGE from './baked/lodge.baked.js';
import CAIRN from './baked/cairn.baked.js';
import SPRING from './baked/spring.baked.js';
import NESTD from './baked/nest.baked.js';
import VILLAGE from './baked/village.baked.js';

const single = (D, extra = {}) => ({ placeMesh, lod, mat }) => { const grp = new THREE.Group(); let tris = 0; for (const g of D.meta.order) { const m = placeMesh(D, g, lod, { ...mat, ...extra }); if (m) { m.position.fromArray(D.groups[g].pivot); grp.add(m); tris += m.userData.tris; } } return { grp, tris }; };
export const PIECES = {
  lodge: {
    short: 'Lodge', data: LODGE, groundY: -0.05, groundR: 22,
    orbit: { cx: 0, cz: 0, r: 17, y: 7.5, ty: 1.2, a: 2.6 }, close: { cx: 1.4, cz: 1.0, r: 4.2, y: 1.9, ty: 2.2, a: 3.0, spin: 0.04 },
    build: single(LODGE, { glow: 0.6 }),
  },
  cairn: {
    short: 'Cairn', data: CAIRN, groundR: 6,
    orbit: { cx: 0, cz: 0, r: 5.2, y: 2.2, ty: 1.3, a: 0.5 }, close: { cx: 0, cz: 0, r: 2.2, y: 2.0, ty: 1.7, a: 0.9, spin: 0.05 },
    build: single(CAIRN),
  },
  spring: {
    short: 'Spring', data: SPRING, groundR: 7, groundY: -0.01,
    orbit: { cx: 0, cz: 0, r: 6.5, y: 3.4, ty: 0, a: 0.7 }, close: { cx: 1.2, cz: 0.8, r: 2.4, y: 1.3, ty: 0, a: 0.8, spin: 0.05 },
    build(o) { const M = single(SPRING, { glow: 0.5 })(o); const w = new THREE.Mesh(new THREE.CircleGeometry(2.28, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#9fc8e0', transparent: true, opacity: 0.35, depthWrite: false })); w.position.y = 0.02; M.grp.add(w); return M; },
  },
  nest: {
    short: 'Nest', data: NESTD, groundR: 9,
    orbit: { cx: 0, cz: 0, r: 8.5, y: 4.2, ty: 0.6, a: 0.8 }, close: { cx: 1.6, cz: 1.0, r: 2.4, y: 1.9, ty: 0.8, a: 0.9, spin: 0.05 },
    build: single(NESTD),
  },
  village: {
    short: 'Village', data: VILLAGE, groundR: 14,
    orbit: { cx: 0, cz: 1, r: 13, y: 6.5, ty: 0.6, a: 0.6 }, close: { cx: -4.0, cz: 1.0, r: 4.2, y: 2.2, ty: 1.0, a: 0.7, spin: 0.04 },
    build: single(VILLAGE),
  },
  jetty: {
    short: 'Jetties', data: JETTY, water: -0.55, groundY: -3.2, groundR: 30,
    orbit: { cx: 0, cz: 7, r: 10.5, y: 2.6, ty: -0.6, a: 0.9 }, close: { cx: 0.2, cz: 9.5, r: 2.6, y: 0.9, ty: -0.3, a: 0.6, spin: 0.05 },
    build({ placeInstances, lod, mat }) {
      const grp = new THREE.Group(), L = jettyLayout(14, 3); let tris = 0;
      for (const [g, list] of Object.entries(L.groups)) { const m = placeInstances(JETTY, g, lod, list, mat); if (m) { grp.add(m); tris += m.userData.tris; } }
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd890' })); lamp.position.fromArray(L.lamp); grp.add(lamp);
      return { grp, tris, note: `a 14 m length of jetty laid from the pieces: ${tris.toLocaleString('en-GB')} triangles drawn` };
    },
  },
};
