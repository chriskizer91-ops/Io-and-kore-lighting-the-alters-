// The two altar kinds, ready to stand in a scene:
//   greatAltar({ region })   the dais you step onto under a big arch (one per region)
//   greatestAltar()          the Heartisle's: a bigger dais, ten arches meeting in one crown, each in its region's stone
//   lesserAltar({ region })  the little table altar, the save and rest point. It sleeps sunk in the ground until it is
//                            raised (raise(0..1) animates it up in about a second and a half)
// Each returns { grp, lit, surfaces (meshes pieces can be set on), top (where the pieces go), tris, update(dt, t) }.
import * as THREE from 'three';
import { KIT, kitMaterials, pieceGeometry, pieceInstance, animateSpins } from '../altars.js';
import { V3 } from '../kit.js';
import { io_robe } from '../tex.js';
import { BAKED as GREAT } from './baked/great.js';
import { BAKED as LESSER } from './baked/lesser.js';
import { stoneGeometry, stoneMaterial, stoneTextures, bakedBytes } from './stone.js';
import { REGIONS, ORDER, regionOf } from './regions.js';
import * as P from './props.js';

const { sin, cos, PI, abs, min, max, hypot } = Math, TAU = PI * 2, DEG = PI / 180;
const triCount = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
const ease = t => { t = Math.max(0, Math.min(1, t)); return 1 - Math.pow(1 - t, 3); };

function propsOf(build, seed, M) {
  const G = pieceGeometry(build, seed), inst = pieceInstance(G, M);
  return { G, inst, grp: inst.grp, tris: G.tris, lights: G.lights };
}
// a candle light for each bunch of flames (the workshop does the same), so a dressed altar lights its own stone
function candleLights(grp, flames, n = 3, color = '#ffc6e0', dist = 6) {
  const cells = new Map(); for (const p of flames) { const k = Math.round(p[0] / 1.2) + ',' + Math.round(p[2] / 1.2); let c = cells.get(k); if (!c) cells.set(k, c = { x: 0, y: 0, z: 0, n: 0 }); c.x += p[0]; c.y += p[1]; c.z += p[2]; c.n++; }
  return [...cells.values()].sort((a, b) => b.n - a.n).slice(0, n).map(c => { const l = new THREE.PointLight(color, 0, dist, 1.6); l.position.set(c.x / c.n, c.y / c.n + 0.15, c.z / c.n); l.userData.n = c.n; grp.add(l); return l; });
}
function flicker(lights, lit, t, k = 1) { lights.forEach((l, i) => { l.intensity = lit * k * min(4, 1.1 + l.userData.n * 0.45) * (0.92 + 0.05 * sin(t * 9 + i * 2) + 0.03 * sin(t * 17 + i)); }); }

// ------------------------------------------------------------------ the great altar
export function greatAltar(o = {}) {
  const key = o.region || 'home', R = regionOf(key), lit = o.lit || { value: 0 }, M = o.mats || kitMaterials(lit), meta = GREAT.meta.META;
  const grp = new THREE.Group(); grp.name = 'great altar · ' + R.name;
  const stone = new THREE.Mesh(stoneGeometry(GREAT, 'great'), stoneMaterial(GREAT, R.stone, { lit, glowGain: 0.8 }));
  stone.castShadow = stone.receiveShadow = true; grp.add(stone);
  const A_ = meta.arch, fy = meta.floorY;
  const props = propsOf(A => {
    // lanterns in the ten corners of the star floor
    for (let k = 0; k < 10; k++) { const an = (18 + 36 * k) * DEG; P.lantern(A, sin(an) * 3.7, fy, cos(an) * 3.7, 1, R.stone.metal); }
    // the brass sky in the arch, held by four rods
    const ring = P.skyRing(A, 0, A_.spring + 1.25, A_.z, 1.15, R.stone.metal);
    // rods from the ring out to the underside of the arch
    const inside = (x, y) => abs(x) < Math.sqrt(Math.max(0, A_.rho * A_.rho - (y - A_.spring) ** 2)) - A_.c;
    for (const a of [-1.25, 1.25, -2.05, 2.05, 0]) { const p0 = V3(sin(a) * 1.15, ring.cy + cos(a) * 1.15, A_.z), dir = V3(sin(a), cos(a), 0), p1 = p0.clone(); for (let i = 0; i < 200 && inside(p1.x, p1.y) && p1.y > A_.spring; i++) p1.addScaledVector(dir, 0.01); A.add(KIT.wire([p0, p1.addScaledVector(dir, 0.06)], 0.012, R.stone.metal, -0.2, 3, 5), null); }
    // Kore's threads with bells between the pillars, and from the pillars down to the centre stone
    P.threads(A, V3(-A_.x + 0.3, 3.3, A_.z + 0.3), V3(A_.x - 0.3, 3.3, A_.z + 0.3), 0.55, 5);
    P.threads(A, V3(-A_.x + 0.29, 2.4, A_.z + 0.3), V3(-0.55, meta.topY + 0.05, 0.25), 0.12, 2);
    P.threads(A, V3(A_.x - 0.29, 2.4, A_.z + 0.3), V3(0.55, meta.topY + 0.05, 0.25), 0.12, 2);
    // drip candles on the centre stone's foot, roots creeping out over the floor
    for (const k of [0, 1, 2, 8, 9, 4, 6]) { const an = k * 36 * DEG, r = 0.83; for (let j = 0; j < 2; j++) { const b = an + (j - 0.5) * 0.16; KIT.candle(A, sin(b) * r, meta.steps[2].y + 0.2, cos(b) * r, 0.12 + 0.12 * A.R(), 0.026, KIT.WAX.lilac, { smoke: j === 0 && k % 4 === 0 ? 1.6 : 0, drips: 6 }); } }
    P.roots(A, 0, fy, 0, 0.98, 7, 1.0, 0.042, 2);
    // the region's own touch, set in the star's inner corners (not where the pillars stand)
    const spots = [0, 1, 2, 4, 5, 6, 8, 9].map(k => { const an = k * 36 * DEG; return [sin(an) * 2.05, fy, cos(an) * 2.05, an]; });
    if (R.touch === 'lilac') {
      for (const [x, y, z] of spots.filter((_, i) => i % 2 === 0)) { KIT.candle(A, x - 0.06, y, z, 0.18, 0.03, KIT.WAX.lilac, { drips: 7 }); KIT.candle(A, x + 0.07, y, z + 0.04, 0.11, 0.026, KIT.WAX.lilac, { drips: 5 }); }
      // lilac round the dais, the approach (the front) left clear
      for (let k = 0; k < 9; k++) { const an = (40 + k * 31) * DEG + (A.R() - 0.5) * 0.2, r = 5.0 + A.R() * 0.7; P.lilacBush(A, sin(an) * r, 0, cos(an) * r, 1.1 + A.R() * 0.4, R.flowers); }
      P.lilacBush(A, -A_.x + 0.55, fy, A_.z - 0.35, 0.8, R.flowers); P.lilacBush(A, A_.x - 0.55, fy, A_.z - 0.4, 0.75, R.flowers);
    } else {
      (P.TOUCH[R.touch] || (() => { }))(A, spots, R.flowers, { arch: A_ });
      for (let k = 0; k < 9; k++) { const an = (40 + k * 31) * DEG, r = 5.0 + A.R() * 0.6; for (let i = 0; i < 6; i++) KIT.flower(A, sin(an) * r + (A.R() - 0.5) * 0.4, 0, cos(an) * r + (A.R() - 0.5) * 0.4, 0.08 + A.R() * 0.14, { col: R.flowers[i % R.flowers.length], s: 1 }); }
    }
  }, 31 + R.n * 7, M);
  grp.add(props.grp);
  const lights = candleLights(grp, props.lights, 4, '#ffc6e0', 7);
  const glow = new THREE.PointLight(R.stone.glow, 0, 9, 1.4); glow.position.set(0, meta.topY + 0.6, 0.4); grp.add(glow);
  const tris = triCount(stone.geometry) + props.tris, sU = stone.material.userData.U;
  let pulse = 0, pulseLen = 1; // the star floor running gold: 3 s when rested at, 7 s the night it is lit
  return {
    kind: 'great', region: key, grp, lit, mats: M, stone, props, meta, tris, top: { y: meta.topY, r: meta.topR }, floor: { y: fy, r: meta.floorR },
    surfaces: [stone, ...props.inst.surfaces], ready: stoneTextures(GREAT).ready,
    rest() { pulse = pulseLen = 3; },
    milestone() { pulse = pulseLen = 7; },
    update(dt, t) {
      pulse = max(0, pulse - dt); const k = pulse > 0 ? sin((1 - pulse / pulseLen) * PI) : 0;
      sU.uGlowGain.value = 0.8 + k * (pulseLen > 5 ? 3.2 : 1.8);
      M.skull.userData.glow.value = 0.3 + lit.value * (2.2 + 0.4 * sin(t * 2)); M.painted.emissiveIntensity = 0.16 + 0.5 * lit.value; flicker(lights, lit.value, t); glow.intensity = lit.value * (1.6 + 0.2 * sin(t * 1.3)) + k * 4; animateSpins(props.inst.spins, dt, lit.value);
    },
  };
}

// ------------------------------------------------------------------ the greatest altar (the Heartisle)
export function greatestAltar(o = {}) {
  const R = REGIONS.heartisle, lit = o.lit || { value: 0 }, M = o.mats || kitMaterials(lit), meta = GREAT.meta.META, gm = meta.greatest;
  const grp = new THREE.Group(); grp.name = 'the greatest altar';
  // palette 0 is the Heartisle's own; rib k wears region k + 1's stone
  const pals = [R.stone, ...ORDER.slice(0, 10).map(k => REGIONS[k].stone)];
  const stone = new THREE.Mesh(stoneGeometry(GREAT, 'greatest'), stoneMaterial(GREAT, pals, { lit, glowGain: 0.8 }));
  stone.castShadow = stone.receiveShadow = true; grp.add(stone);
  const fy = gm.floorY, k = gm.k, rib = gm.ribDist, cy = gm.crownY;
  const props = propsOf(A => {
    for (let i = 0; i < 10; i++) { const an = (18 + 36 * i) * DEG; P.lantern(A, sin(an) * 3.7 * k, fy, cos(an) * 3.7 * k, 1.35, R.stone.metal); }
    // the crown where the ten arches meet: a gold ring of ten points and a great ten-pointed star hanging under it
    const mf = v => KIT.mix('#6a4a14', R.stone.metal, 0.55 + 0.35 * sin(v.y * 30));
    A.add(new THREE.TorusGeometry(1.25, 0.16, 10, 60).rotateX(PI / 2), mf, -0.4, [0, cy + 0.2, 0]);
    A.add(new THREE.CylinderGeometry(1.15, 1.3, 0.9, 10, 1, true), mf, -0.3, [0, cy + 0.55, 0]);
    for (let i = 0; i < 10; i++) { const an = i * 36 * DEG; A.add(new THREE.ConeGeometry(0.16, 0.9, 6), mf, -0.5, [sin(an) * 1.22, cy + 1.3, cos(an) * 1.22]); }
    A.add(KIT.star5(1.0, 0.14, 10, 0.45).rotateX(PI / 2), mf, -1.1, [0, cy - 0.35, 0]);
    // each rib's foot: its own region's touch, a little inside the pillar
    ORDER.slice(0, 10).forEach((rk, i) => { const an = (18 + 36 * i) * DEG, rr = rib - 1.5, spot = [[sin(an) * rr, fy, cos(an) * rr, an]], T = REGIONS[rk];
      if (T.touch === 'lilac') P.lilacBush(A, spot[0][0], fy, spot[0][2], 1.2, T.flowers); else (P.TOUCH[T.touch] || (() => { }))(A, spot, T.flowers, null); });
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) { const an = i * 36 * DEG, r = 0.83 * gm.centreK; KIT.candle(A, sin(an) * r, fy + 0.2 * gm.centreK, cos(an) * r, 0.16 + 0.1 * A.R(), 0.03, KIT.WAX.bone, { drips: 7, smoke: i % 3 === 0 ? 2.2 : 0 }); }
    P.roots(A, 0, fy, 0, 0.98 * gm.centreK, 9, 1.4, 0.05, 5);
  }, 77, M);
  grp.add(props.grp);
  // the sky ring, hung flat under the crown so it is seen from below
  const ringP = propsOf(A => { P.skyRing(A, 0, 0, 0, 2.6, R.stone.metal); }, 78, M); ringP.grp.rotation.x = -PI / 2; ringP.grp.position.set(0, cy - 2.2, 0); grp.add(ringP.grp);
  const lights = candleLights(grp, props.lights, 4, '#ffd8b0', 10);
  const tris = triCount(stone.geometry) + props.tris + ringP.tris, sU = stone.material.userData.U;
  let pulse = 0, pulseLen = 1;
  return {
    kind: 'greatest', region: 'heartisle', grp, lit, mats: M, stone, props, meta, tris, top: { y: gm.topY, r: meta.topR * gm.centreK }, floor: { y: fy, r: meta.floorR * k },
    surfaces: [stone, ...props.inst.surfaces], ready: stoneTextures(GREAT).ready,
    rest() { pulse = pulseLen = 3; }, milestone() { pulse = pulseLen = 9; },
    update(dt, t) { pulse = max(0, pulse - dt); const k = pulse > 0 ? sin((1 - pulse / pulseLen) * PI) : 0; sU.uGlowGain.value = 0.8 + k * 3.2; M.skull.userData.glow.value = 0.3 + lit.value * 2.4; flicker(lights, lit.value, t, 1.3); },
  };
}

// ------------------------------------------------------------------ the lesser altar
// its crimson runner, from Chris's own cloth (the fabric tile cut from his character sheet for Io's robe), with a gold
// edge; it lies along the table and hangs over both ends, so the carved star on the front stays in view
let FABRIC = null;
function fabric() {
  if (FABRIC) return FABRIC;
  const t = new THREE.Texture(); const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = io_robe;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (FABRIC = t);
}
function clothGeometry(meta, Rslab, w = 0.42, hang = 0.27) {
  // the table's edge along x for a given z (the top is ten-sided, a side facing the front)
  const ap = Rslab * cos(18 * DEG);
  const edgeX = z => { let e = 9; for (let k = 0; k < 10; k++) { const an = k * 36 * DEG, sx = sin(an), cz = cos(an); if (sx > 0.2) e = min(e, (ap - z * cz) / sx); } return e; };
  const nu = 10, nv = 70, top = meta.topY + 0.004, pos = [], uv = [], edge = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const zf = (i / nu - 0.5) * w, ex = edgeX(zf), L = ex + hang, v = (j / nv) * 2 - 1, along = v * L; // along x, -L..L
    const side = Math.sign(along) || 1, d = abs(along) - ex, ed = abs(zf) > w / 2 - 0.016 ? 1 : 0;
    let x, y, z = zf;
    if (d <= 0) { x = along; y = top + 0.002 * sin(along * 30 + zf * 20); }
    else { const r = 0.02, ang = min(PI / 2, d / r); if (d < r * PI / 2) { x = side * (ex + sin(ang) * r); y = top - r + cos(ang) * r; } else { const dd = d - r * PI / 2; x = side * (ex + r + 0.012 * dd); y = top - r - dd; z = zf + 0.018 * sin(zf * 26 + side) * sst01(dd / hang) * (1 + 0.5 * sin(zf * 9)); x += side * 0.02 * Math.pow(sst01(dd / hang), 2) * (0.5 + 0.5 * sin(zf * 19 + 1)); } }
    pos.push(x, y, z); uv.push((zf + w / 2) / 0.22, (along + L) / 0.22); edge.push(ed || (abs(along) > L - 0.012 ? 1 : 0));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const sst01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function clothMaterial(R, lit) {
  const m = new THREE.MeshStandardMaterial({ map: fabric(), roughness: 0.82, side: THREE.DoubleSide, color: '#ffffff' });
  const tint = new THREE.Color(R.cloth[0]), gold = new THREE.Color(R.cloth[1]), home = R.n === 1;
  m.onBeforeCompile = sh => {
    sh.uniforms.uTint = { value: tint }; sh.uniforms.uGold = { value: gold }; sh.uniforms.uLit = lit; sh.uniforms.uHome = { value: home ? 1 : 0 };
    sh.vertexShader = 'attribute float edge;\nvarying float vEdge;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = edge;');
    sh.fragmentShader = 'uniform vec3 uTint, uGold; uniform float uLit, uHome; varying float vEdge;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        float lum = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
        diffuseColor.rgb = mix(lum * uTint * 3.2, diffuseColor.rgb * 1.15, uHome);
        diffuseColor.rgb = mix(diffuseColor.rgb, uGold * (0.7 + 0.6 * lum * 3.0), smoothstep(0.3, 0.7, vEdge));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGold * smoothstep(0.3, 0.7, vEdge) * 0.25 * uLit;')
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * 0.16;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'altarCloth2';
  return m;
}
function subGeometry(g, range) { const s = g.clone(); const I = g.index.array.slice(range[0] * 3, (range[0] + range[1]) * 3); s.setIndex(new THREE.BufferAttribute(I, 1)); s.computeBoundingSphere(); return s; }

export function lesserAltar(o = {}) {
  const key = o.region || 'home', R = regionOf(key), lit = o.lit || { value: 0 }, M = o.mats || kitMaterials(lit), meta = LESSER.meta.META, ranges = LESSER.mesh_main.meta.ranges;
  const grp = new THREE.Group(); grp.name = 'lesser altar · ' + R.name;
  const g = stoneGeometry(LESSER, 'main'), mat = stoneMaterial(LESSER, R.lesser, { lit, glowGain: 0.45, self: 0.22 });
  const table = new THREE.Group(), niche = new THREE.Group(); grp.add(table, niche);
  const tStone = new THREE.Mesh(subGeometry(g, ranges.table), mat), nStone = new THREE.Mesh(subGeometry(g, ranges.niche), mat);
  for (const m of [tStone, nStone]) { m.castShadow = m.receiveShadow = true; }
  table.add(tStone); niche.add(nStone);
  const cloth = new THREE.Mesh(clothGeometry(meta, 0.64), clothMaterial(R, lit)); cloth.castShadow = cloth.receiveShadow = true; table.add(cloth);
  const seed = 11 + (o.seed || 0);
  const pT = propsOf(A => P.lesserTable(A, meta), seed, M), pN = propsOf(A => P.lesserNiche(A, meta), seed + 1, M), pG = propsOf(A => P.lesserGround(A), seed + 2, M);
  table.add(pT.grp); niche.add(pN.grp); grp.add(pG.grp);
  const lights = [...candleLights(table, pT.lights, 1, '#ffc6e0', 4.5), ...candleLights(niche, pN.lights, 1, '#ffc6e0', 4.5)];
  const glow = new THREE.PointLight(R.lesser.glow, 0, 4, 1.6); glow.position.set(0, meta.topY + 0.35, 0.35); table.add(glow);
  const tris = triCount(g) + triCount(cloth.geometry) + pT.tris + pN.tris + pG.tris;
  let raised = 1, rest = 0;
  const api = {
    kind: 'lesser', region: key, grp, table, niche, cloth, lit, mats: M, meta, tris, top: { y: meta.topY + 0.01, r: meta.topR }, ready: stoneTextures(LESSER).ready,
    surfaces: [tStone, cloth, ...pT.inst.surfaces],
    get raised() { return raised; },
    // 0 = asleep in the ground (only the star stone's top shows), 1 = standing. The table comes up first, then the
    // standing stone, then the cloth settles and the things on it appear.
    raise(v) {
      raised = v; const a = ease(v * 1.25), b = ease(v * 1.4 - 0.3), c = ease((v - 0.62) / 0.38);
      table.position.y = -(meta.topY - 0.03) * (1 - a); niche.position.y = -1.45 * (1 - b);
      niche.visible = b > 0.001; cloth.visible = c > 0.01; cloth.position.y = 0.25 * (1 - c); cloth.scale.set(1, 1, 0.3 + 0.7 * c);
      pT.grp.visible = v > 0.75; pN.grp.visible = v > 0.5; for (const l of lights) l.visible = v > 0.5;
    },
    // rest: the star runs gold for a moment (the flipbook's last frames: "game saved")
    rest() { rest = 1; },
    update(dt, t) {
      rest = max(0, rest - dt / 3.2);
      M.skull.userData.glow.value = 0.3 + lit.value * 2.2; M.painted.emissiveIntensity = 0.16 + 0.5 * lit.value;
      mat.userData.U.uGlowGain.value = 0.45 + 2.6 * Math.sin(min(1, rest) * PI) * (rest > 0 ? 1 : 0);
      flicker(lights, lit.value * (raised > 0.6 ? 1 : 0), t, 0.45); glow.intensity = lit.value * 0.5 + 1.1 * sin(min(1, rest) * PI);
    },
  };
  api.raise(o.raised ?? 1);
  return api;
}

// numbers for the viewer: triangles drawn, and how big each kind's data is in the game file
export function altarNumbers() {
  return { great: { stone: GREAT.mesh_great.meta.tris, greatest: GREAT.mesh_greatest.meta.tris, hi: GREAT.meta.hiTris, bytes: bakedBytes(GREAT), atlas: GREAT.meta.atlas, mm: 1000 / GREAT.meta.density },
    lesser: { stone: LESSER.mesh_main.meta.tris, hi: LESSER.meta.hiTris, bytes: bakedBytes(LESSER), atlas: LESSER.meta.atlas, mm: 1000 / LESSER.meta.density } };
}
export { REGIONS, ORDER };
