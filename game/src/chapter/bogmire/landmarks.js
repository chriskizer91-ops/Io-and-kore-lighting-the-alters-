// Bogmire Fen's places to find (docs/lore/3-places.md 3): the drowned stilt town (its rooftops out of the water), the
// ferry chain across a channel, the eel weirs, the bell buoy, the peat cutters' huts by the mire, and the dead
// lamp-poles all over the fen whose flames lean toward the dark heart (they point the way; when the Choir is cut loose
// they stand straight and burn warm again).
// The stilt town's houses are the lands session's ruined house and roof (game/src/kits/bake: a source model of 3.5 and
// 1.3 million triangles baked onto 4,352 and 1,496), sunk to the upper storey, with the strange light in their windows
// (kits/ruins/glow.js). The rest are simple shapes in the valley's kit style, a first pass (as Mirrormere's lodge and
// jetties are): on the list for the model pass by CLAUDE.md's rules.
import * as THREE from 'three';
import { fbm } from '../../noise.js';
import { U } from '../../world.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bakedGeometry, bakedMaterial } from '../../edges/bake/baked.js';
import RUINHOUSE from '../../kits/bake/ruinhouse.baked.js';
import RUINROOF from '../../kits/bake/ruinroof.baked.js';
import { windowGlow } from '../../kits/ruins/glow.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const bogOakM = new THREE.MeshStandardMaterial({ color: '#2a221c', roughness: 0.95, flatShading: true });
const woodM = new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.92, flatShading: true });
const greyWoodM = new THREE.MeshStandardMaterial({ color: '#5e564c', roughness: 0.95, flatShading: true });
const ironM = new THREE.MeshStandardMaterial({ color: '#3a3836', roughness: 0.6, metalness: 0.6, flatShading: true });
const rustM = new THREE.MeshStandardMaterial({ color: '#6a3a22', roughness: 0.8, metalness: 0.3, flatShading: true });
const turfM = new THREE.MeshStandardMaterial({ color: '#3e4a2a', roughness: 1, flatShading: true });
const peatM = new THREE.MeshStandardMaterial({ color: '#2c2018', roughness: 1, flatShading: true });
const wattleM = new THREE.MeshStandardMaterial({ color: '#5a4a32', roughness: 1, flatShading: true });
const bronzeM = new THREE.MeshStandardMaterial({ color: '#8a6a3a', roughness: 0.45, metalness: 0.8, flatShading: true });

function box(grp, mat, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); grp.add(m); return m; }
function cyl(grp, mat, r0, r1, h, x, y, z, seg = 6, rx = 0, rz = 0) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); grp.add(m); return m; }
// plain pieces merged into one mesh per material (the weirs' stakes, the huts' turfs: a handful of draws)
function mergeStatic(grp) {
  grp.updateMatrixWorld(true);
  const inv = grp.matrixWorld.clone().invert(), by = new Map(), drop = [];
  grp.traverse(m => {
    if (!m.isMesh || !m.material || !m.material.isMeshStandardMaterial || m.userData.keep) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(g); drop.push(m);
  });
  for (const m of drop) m.removeFromParent();
  for (const [mat, list] of by) { const g = mergeGeometries(list); if (g) grp.add(new THREE.Mesh(g, mat)); for (const x of list) x.dispose(); }
}
// the lamps' flames: a soft teardrop on two crossed cards, leaning toward the dark heart while it is dark
function flameMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uLean: { value: 1 }, uWarm: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 lean; attribute float ph; uniform float uTime, uLean; varying vec2 vUv; varying float vPh;
      void main(){ vUv=uv; vPh=ph; vec3 p=position; float h=uv.y; p+=lean*h*h*uLean*(0.85+0.15*sin(uTime*3.+ph)); p.x+=sin(uTime*8.+ph)*0.03*h; p.y+=0.06*sin(uTime*11.+ph)*h;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float uWarm, uTime; varying vec2 vUv; varying float vPh;
      void main(){ vec2 q=vUv*2.-1.; q.y=q.y*0.75+0.15; float r=length(vec2(q.x*(1.4+q.y*0.8), q.y)); float a=smoothstep(1.,0.15,r)*smoothstep(-1.,-0.6,q.y);
        vec3 cold=mix(vec3(0.75,0.55,1.0), vec3(0.95,0.9,1.0), smoothstep(0.7,0.,r)), warm=mix(vec3(1.0,0.55,0.18), vec3(1.0,0.95,0.75), smoothstep(0.7,0.,r));
        float fl=0.85+0.15*sin(uTime*17.+vPh*5.);
        gl_FragColor=vec4(mix(cold,warm,uWarm)*a*1.6*fl, a); }`,
  });
}

export class Landmarks {
  // o: { scene, solids, world, S (the sites), quality }
  constructor(o) {
    Object.assign(this, o); this.marks = []; this.found = new Set(); this.wells = []; this.parts = []; this.tris = 0; this.lights = [];
    const { S } = o;
    this.flameMat = flameMaterial();
    this.poles(S.poles);
    if (S.town) this.town(S.town);
    if (S.ferry) this.ferry(S.ferry);
    if (S.weirs) this.weirs(S.weirs);
    if (S.buoy) this.buoy(S.buoy);
    if (S.huts) this.huts(S.huts);
    if (S.mire) this.mire(S.mire);
    this.marks.push({ x: S.heart.x, z: S.heart.z, r: 34, name: 'The dark heart', say: 'The dark heart of the fen: a low island of black peat, and on it, dark, the great altar.' });
    this.grp = new THREE.Group(); for (const p of this.parts) if (p.grp) this.grp.add(p.grp); o.scene.add(this.grp);
    this.grp.traverse(m => { if (m.isMesh && !m.isInstancedMesh) this.tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
    this.tris += this.townTris || 0;
  }
  wl(x, z) { return this.world.wlAt(x, z); }
  add(x, z, r, build, mark) { const grp = new THREE.Group(); grp.position.set(x, 0, z); build(grp); mergeStatic(grp); grp.updateMatrixWorld(true); this.parts.push({ grp, x, z, r }); if (mark) this.marks.push({ x, z, r: mark.r || 16, name: mark.name, say: mark.say, under: mark.under }); return grp; }
  solid(grp) { grp.updateMatrixWorld(true); grp.traverse(m => { if (m.isMesh && !m.userData.noSolid) { const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); this.solids.add(g); } }); }

  // the dead lamp-poles: crooked posts of bog oak with an iron arm and a lamp, its flame leaning toward the dark heart
  poles(list) {
    const C = this.S.heart, poleG = [], flames = { pos: [], uv: [], lean: [], ph: [], idx: [] };
    list.forEach((p, i) => {
      const y = Math.max(this.world.h(p.x, p.z), this.wl(p.x, p.z) - 0.6), ht = 3.2 + ((i * 37) % 10) / 10 * 1.4, tilt = Math.sin(i * 2.3) * 0.08, a = Math.atan2(C.x - p.x, C.z - p.z);
      const g = new THREE.CylinderGeometry(0.09, 0.14, ht, 5, 3); const pp = g.attributes.position; for (let k = 0; k < pp.count; k++) { const yy = pp.getY(k); pp.setX(k, pp.getX(k) + Math.sin(yy * 2.1 + i) * 0.04); }
      g.translate(0, ht / 2, 0); g.rotateZ(tilt); g.rotateY(i * 1.7); g.translate(p.x, y, p.z); poleG.push(g.toNonIndexed());
      const arm = new THREE.BoxGeometry(0.06, 0.06, 0.7); arm.translate(0, ht - 0.25, 0.3); arm.rotateY(a); arm.translate(p.x, y, p.z); poleG.push(arm.toNonIndexed());
      const lamp = new THREE.CylinderGeometry(0.12, 0.16, 0.32, 6); lamp.translate(0, ht - 0.55, 0.62); lamp.rotateY(a); lamp.translate(p.x, y, p.z); poleG.push(lamp.toNonIndexed());
      // the flame: two crossed cards over the lamp; its top leans toward the heart
      const fx = p.x + Math.sin(a) * 0.62, fz = p.z + Math.cos(a) * 0.62, fy = y + ht - 0.42, lx = Math.sin(a) * 0.3, lz = Math.cos(a) * 0.3, ph = i * 1.37;
      for (const r of [a, a + Math.PI / 2]) { const cx = Math.cos(r) * 0.11, cz = -Math.sin(r) * 0.11, b = flames.pos.length / 3;
        flames.pos.push(fx - cx, fy, fz - cz, fx + cx, fy, fz + cz, fx + cx, fy + 0.42, fz + cz, fx - cx, fy + 0.42, fz - cz);
        flames.uv.push(0, 0, 1, 0, 1, 1, 0, 1); for (let k = 0; k < 4; k++) { flames.lean.push(lx, -0.08, lz); flames.ph.push(ph); }
        flames.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    });
    for (const g of poleG) for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const pm = new THREE.Mesh(mergeGeometries(poleG), bogOakM); this.scene.add(pm); this.tris += pm.geometry.attributes.position.count / 3;
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(flames.pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(flames.uv, 2));
    fg.setAttribute('lean', new THREE.Float32BufferAttribute(flames.lean, 3)); fg.setAttribute('ph', new THREE.Float32BufferAttribute(flames.ph, 1)); fg.setIndex(flames.idx);
    this.flames = new THREE.Mesh(fg, this.flameMat); this.flames.frustumCulled = false; this.flames.renderOrder = 3; this.scene.add(this.flames); this.tris += flames.idx.length / 3;
    this.poleList = list;
  }
  // when the Choir is cut loose the lamps' flames straighten and burn warm
  warm(k) { this.flameMat.uniforms.uLean.value = 1 - k; this.flameMat.uniforms.uWarm.value = k; }

  // the drowned stilt town: the houses slid off their rotted stilts into a pool, the water at their upper floor; a few
  // stilts still stand, and the strange light burns in the windows
  town(T) {
    const W = this.world, L = this.wl(T.x, T.z), R = (s => () => (s = (s * 9301 + 49297) % 233280) / 233280)(17), houses = [];
    const plan = [[0, 0, 0.2, 1, 1], [-15, 6, 0.9, 0.95, 1], [13, -5, -0.4, 1.05, 0], [-6, -16, 2.6, 1, 1], [8, 15, 1.9, 0.9, 0], [-24, -6, -1.1, 1, 1], [22, 9, 0.5, 0.95, 1]];
    for (const [ox, oz, rot, s, roof] of plan) {
      const x = T.x + ox, z = T.z + oz, bed = W.h(x, z), sink = Math.max(L - 3.4, bed - 0.4);
      if (W.wallDist(x, z) < 120) continue;
      houses.push({ x, y: sink, z, rot, s, roof, hue: R() < 0.5 ? 0.1 + R() * 0.2 : 0.7 + R() * 0.25, lit: 0.8 + 0.2 * R(), tx: (R() - 0.5) * 0.08, tz: (R() - 0.5) * 0.08 });
    }
    const mk = (D, list) => {
      const m = new THREE.InstancedMesh(bakedGeometry(D, 0), bakedMaterial(D, {}), list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      list.forEach((h, i) => { e.set(h.tx, h.rot, h.tz); q.setFromEuler(e); m4.compose(V3(h.x, h.y, h.z), q, V3(h.s, h.s, h.s)); m.setMatrixAt(i, m4); });
      m.computeBoundingSphere(); this.scene.add(m); return m;
    };
    this.houses = mk(RUINHOUSE, houses); const roofs = houses.filter(h => h.roof); this.roofs = mk(RUINROOF, roofs);
    this.townTris = houses.length * RUINHOUSE.near.tris + roofs.length * RUINROOF.near.tris;
    const G = windowGlow(houses); this.scene.add(G.mesh); this.glowMesh = G.mesh;
    // the houses are solid (a box round each, from the bottom to the eaves)
    for (const h of houses) { const g = new THREE.BoxGeometry(8.6 * h.s, 9, 7.8 * h.s); g.rotateY(h.rot); g.translate(h.x - 0.5, h.y + 4.5, h.z); this.solids.add(g); }
    // what is left of the stilts and the walkways between them
    this.add(T.x, T.z, 60, grp => {
      for (let k = 0; k < 26; k++) { const a = R() * 6.28, r = 6 + R() * 30, x = Math.cos(a) * r, z = Math.sin(a) * r, bed = W.h(T.x + x, T.z + z), top = L + 0.4 + R() * 2.2;
        cyl(grp, bogOakM, 0.12, 0.16, top - bed, x, (top + bed) / 2, z, 5, (R() - 0.5) * 0.25, (R() - 0.5) * 0.25); }
      for (let k = 0; k < 5; k++) { const a = R() * 6.28, r = 8 + R() * 18; box(grp, greyWoodM, 0.8, 0.08, 5 + R() * 4, Math.cos(a) * r, L + 0.02, Math.sin(a) * r, R() * 3, (R() - 0.5) * 0.1, (R() - 0.5) * 0.1); }
    }, { r: 46, name: 'The drowned stilt town', say: 'The drowned stilt town: the houses slid off their rotten stilts into the black water, and the strange light still burns in their windows.' });
    this.houseList = houses;
  }
  // the ferry chain: an iron chain across the channel between two posts, sagging into the water; the ferry raft sunk
  // at one end
  ferry(F) {
    const W = this.world, [A, B] = F.ends, ya = W.h(A.x, A.z), yb = W.h(B.x, B.z), L = this.wl(F.x, F.z);
    this.add(F.x, F.z, 60, grp => {
      const P = (q, y) => { cyl(grp, bogOakM, 0.18, 0.24, 2.6, q.x - F.x, y + 1.1, q.z - F.z, 6); box(grp, ironM, 0.5, 0.08, 0.08, q.x - F.x, y + 2.1, q.z - F.z); };
      P(A, ya); P(B, yb);
      const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, x = A.x + (B.x - A.x) * t - F.x, z = A.z + (B.z - A.z) * t - F.z, y0 = (ya + 2.1) * (1 - t) + (yb + 2.1) * t, sag = Math.min(y0 - (L - 0.5), 0.6 + Math.hypot(B.x - A.x, B.z - A.z) * 0.05) * Math.sin(t * Math.PI); pts.push(V3(x, y0 - sag, z)); }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.05, 5, false), rustM); grp.add(tube);
      const rx = (A.x - F.x) * 0.72, rz = (A.z - F.z) * 0.72; box(grp, greyWoodM, 3.2, 0.35, 5.2, rx, L - 0.32, rz, F.yaw, 0.18, 0.05);
      box(grp, greyWoodM, 0.15, 0.6, 5.0, rx + 1.5, L - 0.05, rz, F.yaw, 0.18, 0.05);
    }, { r: 26, name: 'The ferry chain', say: 'The ferry chain, rusted through, sagging into the channel. The ferry itself lies sunk at the near bank.' });
    this.ferryRaft = { x: A.x + (F.x - A.x) * 0.28, z: A.z + (F.z - A.z) * 0.28 };
  }
  // the eel weirs: a line of stakes across a narrow channel with wattle woven between them, and a wicker eel trap
  weirs(Wr) {
    const W = this.world, L = this.wl(Wr.x, Wr.z), dx = Math.sin(Wr.yaw), dz = Math.cos(Wr.yaw), half = Wr.w / 2 + 1;
    this.add(Wr.x, Wr.z, 40, grp => {
      for (let s = -half; s <= half; s += 0.55) { const x = dx * s, z = dz * s, bed = W.h(Wr.x + x, Wr.z + z); cyl(grp, wattleM, 0.05, 0.07, L + 0.9 - bed, x, (L + 0.9 + bed) / 2, z, 5, Math.sin(s * 3) * 0.06, Math.cos(s * 2) * 0.06); }
      for (const hh of [0.15, 0.45, 0.75]) box(grp, wattleM, 0.05, 0.12, Wr.w + 2, 0, L + hh, 0, Wr.yaw);
      for (const k of [-1, 1]) { const tr = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.6, 8, 1, true), wattleM); tr.rotation.set(Math.PI / 2, 0, 0); tr.rotateOnWorldAxis(V3(0, 1, 0), Wr.yaw + Math.PI / 2); tr.position.set(dx * k * 2.5 + dz * 0.9, L - 0.2, dz * k * 2.5 - dx * 0.9); grp.add(tr); }
    }, { r: 18, name: 'The eel weirs', say: 'The eel weirs: stakes and wattle across the channel, the traps still set. Something long and pale is caught on a stake.' });
  }
  // the bell buoy: an iron cage on a float out in open water, a bell inside it that rings as it rocks
  buoy(Bu) {
    const L = this.wl(Bu.x, Bu.z);
    const grp = this.add(Bu.x, Bu.z, 40, g => {
      cyl(g, rustM, 1.1, 0.9, 0.8, 0, 0.1, 0, 10); cyl(g, ironM, 0.08, 0.08, 2.4, 0.7, 1.6, 0, 4); cyl(g, ironM, 0.08, 0.08, 2.4, -0.35, 1.6, 0.6, 4); cyl(g, ironM, 0.08, 0.08, 2.4, -0.35, 1.6, -0.6, 4);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.6, 10), rustM); cone.position.y = 3.0; g.add(cone);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 0.6, 10, 1, true), bronzeM); bell.position.y = 2.2; bell.userData.keep = true; g.add(bell); this.bell = bell;
    }, { r: 14, name: 'The bell buoy', say: 'The bell buoy, rocking on the black water. Its bell still rings now and then, for nobody.' });
    grp.position.y = L - 0.25; this.buoyGrp = grp; this.buoyL = L;
  }
  // the peat cutters' huts: two low huts of timber and turf by the mire, stacks of cut peat drying beside them
  huts(Hu) {
    const W = this.world, y = W.h(Hu.x, Hu.z);
    const grp = this.add(Hu.x, Hu.z, 30, g => {
      g.position.y = y; g.rotation.y = Hu.yaw;
      const hut = (x, z, r) => { const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = r; g.add(h);
        box(h, woodM, 3.4, 1.6, 0.18, 0, 0.8, -1.5); box(h, woodM, 0.18, 1.6, 3.0, -1.7, 0.8, 0); box(h, woodM, 0.18, 1.6, 3.0, 1.7, 0.8, 0); box(h, woodM, 1.2, 1.6, 0.18, -1.1, 0.8, 1.5); box(h, woodM, 1.2, 1.6, 0.18, 1.1, 0.8, 1.5);
        box(h, turfM, 4.0, 0.3, 2.3, 0, 2.05, -0.85, 0, 0.55); box(h, turfM, 4.0, 0.3, 2.3, 0, 2.05, 0.85, 0, -0.55); };
      hut(-3, 0, 0.1); hut(3.6, 1.2, -0.25);
      for (let k = 0; k < 4; k++) { const sx = -5 + k * 2.6, sz = 4.2; for (let l = 0; l < 3; l++) box(g, peatM, 1.6 - l * 0.3, 0.32, 0.7, sx, 0.16 + l * 0.32, sz, 0.1 * k); }
      cyl(g, woodM, 0.03, 0.03, 1.4, 1.2, 0.7, 3.4, 4, 0.3, 0.1); box(g, ironM, 0.25, 0.3, 0.03, 1.32, 0.12, 3.6, 0, 0.3);
    }, { r: 16, name: 'The peat cutters\' huts', say: 'The peat cutters\' huts, across the mire: turf roofs, cut peat stacked to dry a hundred years ago.' });
    this.solid(grp);
  }
  // the mire: soft black mud just above the water, glossy, slowly bubbling; it sucks at your feet (Featherfoot bears you)
  mire(M) {
    const W = this.world, g = new THREE.CircleGeometry(M.r + 9, 64, 0, Math.PI * 2); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + M.x, z = p.getZ(i) + M.z; p.setXYZ(i, x, W.h(x, z) + 0.05, z); }   // the ragged edge is drawn by the shader
    const mat = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uC: { value: new THREE.Vector2(M.x, M.z) }, uR: { value: M.r }, uMoonDir: U.uMoonDir, uCam: U.uCam, uFogColor: U.uFogColor, uFogDensity: U.uFogDensity }, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float uTime, uR, uFogDensity; uniform vec2 uC; uniform vec3 uMoonDir, uCam, uFogColor; varying vec3 vW;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ float d=length(vW.xz-uC), wob=3.*n(vW.xz*0.06)+1.5*n(vW.xz*0.3), edge=1.-smoothstep(uR-1.+wob, uR+3.5+wob, d); if(edge<0.01) discard;
          float bub=smoothstep(0.92,0.98,n(vW.xz*1.6+vec2(0.,uTime*0.05)))*(0.5+0.5*sin(uTime*2.+n(vW.xz)*20.));
          vec3 nn=normalize(vec3((n(vW.xz*0.7+0.3)-0.5)*0.3,1.,(n(vW.xz*0.7-0.4)-0.5)*0.3)), v=normalize(uCam-vW);
          float sp=pow(max(dot(reflect(-v,nn),normalize(uMoonDir)),0.),60.), fr=pow(1.-max(dot(nn,v),0.),4.);
          vec3 col=vec3(0.02,0.016,0.012)+sp*vec3(0.9,0.85,1.0)*2.2+fr*uFogColor*0.7+bub*vec3(0.06,0.05,0.035);
          float f=1.-exp(-uFogDensity*uFogDensity*dot(vW-uCam,vW-uCam)); col=mix(col,uFogColor,clamp(f,0.,1.));
          gl_FragColor=vec4(col, edge*0.92); }` });
    const m = new THREE.Mesh(g, mat); m.renderOrder = 1; this.scene.add(m); this.mireMesh = m; this.tris += g.index.count / 3;
    this.marks.push({ x: M.x, z: M.z, r: M.r, name: 'The black mire', say: 'Black mire, soft as porridge. It sucks at your feet with every step.' });
  }
  updraft(p) { for (const w of this.wells) { const d = Math.hypot(p.x - w.x, p.z - w.z); if (d < 2.1 && p.y < w.top && p.y > w.y0 - 1) return { k: 1 - Math.max(0, Math.min(1, (d - 1.2) / 0.9)), top: w.top, x: w.x, z: w.z }; } return null; }
  update(dt, cam) {
    for (const p of this.parts) p.grp.visible = Math.hypot(cam.x - p.x, cam.z - p.z) < p.r + 520;
    const t = performance.now() / 1000;
    if (this.buoyGrp) { this.buoyGrp.position.y = this.buoyL - 0.25 + Math.sin(t * 0.9) * 0.12; this.buoyGrp.rotation.z = Math.sin(t * 0.7) * 0.08; this.buoyGrp.rotation.x = Math.cos(t * 0.55) * 0.06; if (this.bell) this.bell.rotation.z = Math.sin(t * 1.4) * 0.25; }
    if (this.houses) { const far = Math.hypot(cam.x - this.S.town.x, cam.z - this.S.town.z) > (this.townFar || 1100); this.houses.visible = this.roofs.visible = this.glowMesh.visible = !far; }
    return null;
  }
  discover(p) { for (const m of this.marks) if (!this.found.has(m.name) && Math.hypot(p.x - m.x, p.z - m.z) < m.r && (!m.under || p.y < this.wl(p.x, p.z) - 1.4)) { this.found.add(m.name); if (this.onFound) this.onFound(m); return m.say; } return null; }
}
