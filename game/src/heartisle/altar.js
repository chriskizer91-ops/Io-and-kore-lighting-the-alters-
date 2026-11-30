// The greatest altar (the Heartisle, Chapter XI: The Eleventh Altar), in the middle of Hearthstone Keep's great hall:
// the grandest version of the great altars' shared design (game/src/altars2/, read only here).
//   the dais     the shared design's star floor at its greatest size (altars2's 'greatest' layout: its floor, its three
//                steps and its centre stone; the gold ten-pointed star in the floor, its points toward the ten towers)
//   the canopy   ten piers round it, ten pointed arches between them, each opening toward one of the ten towers and so
//                toward one great altar, in that region's stone and gold; ten ribs climbing from the piers to one gold
//                crown overhead (baked: altar/pieces/canopy.mjs, one bay set ten times, and the crown)
//   the touches  at the foot of every arch, inside, that region's own things (altars2's TOUCH: lilies and pearls,
//                rush-lights, acorns, owl feathers, sheaves, shells and sea glass, icicles, turquoise, astrolabes; the
//                home valley's lilac), lanterns round the dais, candles on the centre stone, the brass sky under the crown
// Dark until it is lit (the Rite of Ten Roots: the ten beams meet on the star); lit, the star floor runs gold, the
// lanterns and candles burn, each arch's gold and keystone glow in its region's light, the crown shines.
//   const A = greatestAltar2();  scene.add(A.grp);  A.setLit(0..1) (or A.light() to kindle it over a few seconds);
//   A.update(dt, t) each frame.  A.tris: triangles drawn (near).  A.floor: the dais' floor height and radius (for standing).
import * as THREE from 'three';
import { BAKED as GREAT } from '../altars2/baked/great.js';
import { stoneGeometry, stoneMaterial } from '../altars2/stone.js';
import { REGIONS } from '../altars2/regions.js';
import { kitMaterials, pieceGeometry, pieceInstance, animateSpins, KIT } from '../altars.js';
import * as P from '../altars2/props.js';
import { propGeometry, propMaterial, propTextures } from '../props/baked.js';
import CANOPY from './altar/baked/canopy.baked.js';
import { TOWERS } from './layout.mjs';

const { sin, cos, PI, max, min } = Math, DEG = PI / 180;
export const DAIS_K = 1.2;                           // the greatest layout (1.6 x the great altar) made larger again
const meta = GREAT.meta.META, gm = meta.greatest;
export const ALTAR_FLOOR = { y: gm.floorY * DAIS_K, r: meta.floorR * gm.k * DAIS_K, top: gm.topY * DAIS_K };
const ease = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };

// the dais: only the floor, steps and centre stone of the 'greatest' layout (its own ribs are left out: the canopy is
// this altar's arches)
function daisGeometry() {
  const g = stoneGeometry(GREAT, 'greatest'), r = GREAT.mesh_greatest.meta.ranges, n = r.centre[0] + r.centre[1];
  const s = g.clone(); s.setIndex(new THREE.BufferAttribute(g.index.array.slice(0, n * 3), 1)); s.computeBoundingSphere(); s.userData.tris = n; return s;
}
// the canopy's stone: the props' material, with each bay's arch tinted to its region's stone and metal
function canopyMaterial(group, R) {
  const m = propMaterial(CANOPY).clone(), T = propTextures(CANOPY);
  // (a clone gets copies of the textures, which never see the maps arrive: point it back at the shared ones)
  m.uniforms.uCol.value = T.col; m.uniforms.uNrm.value = T.nrm; m.uniforms.uMask.value = T.mask;
  const c = x => new THREE.Color(x);
  m.uniforms.uDark = { value: c(R ? R.stone.dark : '#2a2630') }; m.uniforms.uLight = { value: c(R ? R.stone.light : '#d8d2dc') }; m.uniforms.uMetalC = { value: c(R ? R.stone.metal : '#e0b450') };
  m.uniforms.uTint = { value: R ? 1 : 0.35 };
  m.uniforms.uGlow = { value: new THREE.Vector4(...c(R ? R.stone.glow : '#ffe8a8').toArray(), 0.05) };
  m.fragmentShader = m.fragmentShader.replace('uniform float uBright;', 'uniform float uBright; uniform vec3 uDark, uLight, uMetalC; uniform float uTint;')
    .replace('vec3 c=pow(texture2D(uCol,vUv).rgb,vec3(2.2))*uBright;', `vec3 c=pow(texture2D(uCol,vUv).rgb,vec3(2.2))*uBright;
    { float mtl=texture2D(uMask,vUv).g; float l=dot(c,vec3(0.2126,0.7152,0.0722))/0.12;
      vec3 dk=mix(uDark,vec3(dot(uDark,vec3(0.3,0.5,0.2))),0.3), lt=mix(uLight,vec3(dot(uLight,vec3(0.3,0.5,0.2))),0.3);
      vec3 st=mix(dk,lt,clamp(l*0.85,0.,1.15))*(0.42+0.16*l);
      vec3 me=uMetalC*(0.45+0.35*l);
      c=mix(c,mix(st,me,smoothstep(0.3,0.7,mtl)),uTint); }`);
  m.needsUpdate = true; return m;
}

export function greatestAltar2(o = {}) {
  const lit = o.lit || { value: 0 }, M = o.mats || kitMaterials(lit), grp = new THREE.Group(); grp.name = 'the greatest altar';
  const home = REGIONS.heartisle;
  // ---- the dais
  const dais = new THREE.Mesh(daisGeometry(), stoneMaterial(GREAT, [home.stone, ...Array(10).fill(home.stone)], { lit, glowGain: 0.9 }));
  dais.scale.setScalar(DAIS_K); dais.receiveShadow = true; grp.add(dais);
  // ---- the canopy: ten bays (each arch toward tower k, in tower k's region), and the crown
  const pierMat = canopyMaterial('pier', null); pierMat.uniforms.uGlow.value.set(1, 0.82, 0.5, 0.05); const pierGeo = propGeometry(CANOPY, 'pier', 0), archGeo = propGeometry(CANOPY, 'arch', 0);
  const pierFar = propGeometry(CANOPY, 'pier', 1), archFar = propGeometry(CANOPY, 'arch', 1);
  const pierI = new THREE.InstancedMesh(pierGeo, pierMat, 10), pierIF = new THREE.InstancedMesh(pierFar, pierMat, 10), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), zero = new THREE.Vector3();
  const bays = [];
  TOWERS.forEach((t, k) => {
    const a = t.bearing * DEG; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a); m4.compose(zero, q, one); pierI.setMatrixAt(k, m4); pierIF.setMatrixAt(k, m4);
    const R = REGIONS[t.region], mat = canopyMaterial('arch', R), near = new THREE.Mesh(archGeo, mat), far = new THREE.Mesh(archFar, mat);
    for (const m of [near, far]) { m.rotation.y = a; grp.add(m); } far.visible = false;
    bays.push({ k, region: t.region, R, mat, near, far });
  });
  pierIF.visible = false; grp.add(pierI, pierIF);
  const crownMat = canopyMaterial('crown', null); crownMat.uniforms.uTint.value = 0; crownMat.uniforms.uGlow.value.set(1, 0.85, 0.5, 0.05);
  const crown = new THREE.Mesh(propGeometry(CANOPY, 'crown', 0), crownMat); grp.add(crown);
  // ---- the touches, lanterns, candles, the brass sky and the hanging star (the altar kit's own, from altars2)
  const CY = 24.6, FY = ALTAR_FLOOR.y;   // (the crown's height: altar/pieces/canopy.mjs C.crownY)
  const props = pieceGeometry(A => {
    // lanterns: one at the foot of each pier, on the floor outside the dais
    for (let k = 0; k < 10; k++) { const an = 36 * k * DEG; P.lantern(A, sin(an) * 9.55, 0, cos(an) * 9.55, 1.6, home.stone.metal); }
    // each arch's own region's touch, inside the arch on the lowest step
    TOWERS.forEach(t => { const an = t.bearing * DEG, rr = 8.0, R = REGIONS[t.region], spot = [[sin(an) * rr, 0.5, cos(an) * rr, an]];
      if (R.touch === 'lilac') P.lilacBush(A, spot[0][0], 0.5, spot[0][2], 1.4, R.flowers); else (P.TOUCH[R.touch] || (() => { }))(A, spot, R.flowers, null);
      for (let i = 0; i < 5; i++) KIT.flower(A, spot[0][0] + (A.R() - 0.5) * 0.9, 0.5, spot[0][2] + (A.R() - 0.5) * 0.9, 0.08 + A.R() * 0.12, { col: R.flowers[i % R.flowers.length], s: 1.2 }); });
    // ten bone candles round the centre stone, and roots creeping from it over the floor
    for (let i = 0; i < 10; i++) { const an = (i * 36 + 18) * DEG, r = 0.83 * gm.centreK * DAIS_K; KIT.candle(A, sin(an) * r, FY + 0.22 * gm.centreK * DAIS_K, cos(an) * r, 0.2 + 0.1 * A.R(), 0.036, KIT.WAX.bone, { drips: 7, smoke: i % 3 === 0 ? 2.4 : 0 }); }
    P.roots(A, 0, FY, 0, 0.98 * gm.centreK * DAIS_K, 10, 1.6, 0.06, 5);
    // the great ten-pointed star hanging under the crown
    const mf = v => KIT.mix('#6a4a14', home.stone.metal, 0.55 + 0.35 * sin(v.y * 30));
    A.add(KIT.star5(1.15, 0.16, 10, 0.45).rotateX(PI / 2), mf, -1.1, [0, CY - 3.4, 0]);
    A.add(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 4), mf, -0.2, [0, CY - 2.95, 0]);
  }, 1111, {}, null);
  const pInst = pieceInstance(props, M); grp.add(pInst.grp);
  // the brass sky, flat under the crown, seen from below
  const ringP = pieceGeometry(A => { P.skyRing(A, 0, 0, 0, 2.8, home.stone.metal); }, 1112), ringI = pieceInstance(ringP, M);
  ringI.grp.rotation.x = -PI / 2; ringI.grp.position.set(0, CY - 1.9, 0); grp.add(ringI.grp);
  // lights: warm candles at the middle, the star's own glow, and a light up in the crown
  const L1 = new THREE.PointLight('#ffd8b0', 0, 14, 1.5); L1.position.set(0, FY + 1.6, 0);
  const L2 = new THREE.PointLight('#ffe8a8', 0, 30, 1.2); L2.position.set(0, CY - 3.2, 0);
  const L3 = new THREE.PointLight('#c9a6e8', 0, 22, 1.4); L3.position.set(0, FY + 0.6, 0);
  grp.add(L1, L2, L3);
  const tris = dais.geometry.userData.tris + pierGeo.userData.tris * 10 + archGeo.userData.tris * 10 + crown.geometry.userData.tris + props.tris + ringP.tris;
  const farTris = dais.geometry.userData.tris + pierFar.userData.tris * 10 + archFar.userData.tris * 10 + crown.geometry.userData.tris;
  let kindle = -1, pulse = 0, far = false;
  const api = {
    grp, lit, tris, farTris, floor: ALTAR_FLOOR, bays, dais, crown, mats: M,
    ready: propTextures(CANOPY).ready,
    setLit(v) { lit.value = v; },
    /** the night it is lit: the star floor, the lanterns, the arches and the crown kindle over a few seconds */
    light(sec = 6) { kindle = 0; this.kindleLen = sec; },
    rest() { pulse = 3; },
    /** near or far (the region draws its far model from a distance) */
    setFar(f) { if (f === far) return; far = f; pierI.visible = !f; pierIF.visible = f; for (const b of bays) { b.near.visible = !f; b.far.visible = f; } pInst.grp.visible = !f; ringI.grp.visible = !f; },
    update(dt, t) {
      if (kindle >= 0) { kindle += dt; lit.value = ease(kindle / (this.kindleLen || 6)); if (kindle > (this.kindleLen || 6)) kindle = -1; }
      pulse = max(0, pulse - dt);
      const L = lit.value, k = pulse > 0 ? sin((1 - pulse / 3) * PI) : 0;
      dais.material.userData.U.uGlowGain.value = 0.9 + 2.4 * L + 2.2 * k;
      // each arch kindles in turn round the circle (its region's light), the crown last
      bays.forEach((b, i) => { const s = ease(L * 1.25 - i * 0.025); b.mat.uniforms.uGlow.value.w = 0.05 + 0.85 * s * (0.94 + 0.06 * sin(t * 1.7 + i)); });
      pierMat.uniforms.uGlow.value.w = 0.05 + 0.7 * ease(L * 1.2 - 0.1);
      crownMat.uniforms.uGlow.value.w = 0.05 + 1.3 * ease(L * 1.3 - 0.3);
      M.skull.userData.glow.value = 0.3 + L * 2.4; M.painted.emissiveIntensity = 0.16 + 0.5 * L;
      L1.intensity = L * (5 + 0.4 * sin(t * 9)); L2.intensity = L * 9 * ease(L * 1.3 - 0.3); L3.intensity = L * 3 + k * 6;
      animateSpins(pInst.spins, dt, L); animateSpins(ringI.spins, dt, L);
    },
  };
  return api;
}
// numbers for the viewer
export function altarNumbers2() {
  const m = CANOPY.meta, g = m.groups || {};
  return { canopyHi: m.hiTris, near: m.near, far: m.far, groups: g, dais: GREAT.mesh_greatest.meta.ranges.centre[0] + GREAT.mesh_greatest.meta.ranges.centre[1], daisHi: GREAT.meta.hiTris.greatest };
}
