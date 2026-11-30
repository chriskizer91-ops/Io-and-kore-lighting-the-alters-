// What the three dry places share (lands8: Frostcrown Peaks, the Red Mesas, the Glass Desert): none of them has still
// water to start beside or a lake to measure the benchmark round, and each paints its own ground and its own ground
// cover. The region builder (regions/region.js) calls these through the place file's hooks: spawn, benchStops,
// terrain (the ground's shader), grassLook (the ground cover's colours and height).
import * as THREE from 'three';
import { WALL } from '../../regions/region.js';

// a tiling ground picture (kits/tex/ground.js: three photos' light and dark in its red, green and blue)
export function groundTexture(url) {
  const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace;
  const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = url;
  // flat grey until the picture is decoded (a moment after the page starts)
  const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 4, 4); t.image = c; t.needsUpdate = true;
  return t;
}

// the start: the flattest open ground near the cut's start spot (regions.json spawnAt), well in from the wall
export function drySpawn(world, o = {}) {
  const S = world.D.spawn || { x: world.middle.x, z: world.middle.z, lookX: world.middle.x, lookZ: world.middle.z }, R = o.reach || 220;
  let best = null;
  for (let dz = -R; dz <= R; dz += 4) for (let dx = -R; dx <= R; dx += 4) {
    const x = S.x + dx, z = S.z + dz; if (world.wallDist(x, z) < (o.wall || 160)) continue;
    if (world.sites.some(t => Math.hypot(x - t.x, z - t.z) < t.r + 12)) continue;
    let sl = 0; for (const [ax, az] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) sl = Math.max(sl, Math.abs(world.h(x + ax, z + az) - world.h(x, z)) / 6);
    const score = sl * 8 + Math.hypot(dx, dz) / R + (o.score ? o.score(x, z) : 0);
    if (!best || score < best.score) best = { x, z, score };
  }
  const x = best ? best.x : S.x, z = best ? best.z : S.z;
  return { x, z, yaw: Math.atan2(S.lookX - x, S.lookZ - z) };
}

// seven benchmark stops for a place with no lake: the start, the place's site (or its own pick), the deep middle, high
// ground looking in, across from the start looking back, the wall up close, and in the air over the middle
export function dryStops(world, names = {}, extra = {}) {
  const W = world, sp = W.SPAWN, mid = W.middle, H = W.HALF;
  const pick = (score, step = 24) => { let best = null; for (let z = -H; z < H; z += step) for (let x = -H; x < H; x += step) { const s = score(x, z); if (s !== null && (!best || s > best.s)) best = { s, x, z }; } return best; };
  const high = pick((x, z) => { const d = W.wallDist(x, z); return d > WALL.inner + 20 && d < 320 ? W.h(x, z) - 0.05 * Math.hypot(x - mid.x, z - mid.z) : null; }, 16);
  const wallIn = pick((x, z) => { const d = W.wallDist(x, z); return d > WALL.stop + 2 && d < WALL.stop + 8 ? -Math.hypot(x - sp.x, z - sp.z) : null; }, 6);
  // across from the start: the far side of the middle, 120 m in from the wall
  const dx = mid.x - sp.x, dz = mid.z - sp.z, L = Math.hypot(dx, dz) || 1; let fx = mid.x, fz = mid.z;
  for (let t = 0; t < 5000; t += 6) { const x = mid.x + dx / L * t, z = mid.z + dz / L * t; if (W.wallDist(x, z) < 120) break; fx = x; fz = z; }
  const site = W.sites[0] ? { x: W.sites[0].x + 40, z: W.sites[0].z - 30, look: [W.sites[0].x, W.sites[0].z] } : { x: (sp.x + mid.x) / 2, z: (sp.z + mid.z) / 2, look: [mid.x, mid.z] };
  const S2 = extra.site || site;
  return [
    { name: names.spawn || 'The start', x: sp.x, z: sp.z, look: [mid.x, mid.z], pitch: 0.2 },
    { name: names.site || (W.sites[0] ? W.sites[0].name : 'On the way in'), x: S2.x, z: S2.z, look: S2.look, pitch: 0.18 },
    { name: names.middle || 'The deep middle', x: mid.x, z: mid.z, look: [sp.x, sp.z], pitch: 0.2 },
    { name: names.shore || 'Across, looking back', x: fx, z: fz, look: [sp.x, sp.z], pitch: 0.22 },
    { name: names.crest || 'High ground, looking in', x: high.x, z: high.z, look: [mid.x, mid.z], pitch: 0.3 },
    { name: names.wall || 'The wall, up close', x: wallIn.x, z: wallIn.z, look: [wallIn.x * 2 - mid.x, wallIn.z * 2 - mid.z], pitch: 0.12 },
    { name: names.air || 'In the air over the middle', x: mid.x, z: mid.z, air: 180, look: [high.x, high.z], pitch: 0.45 },
  ];
}

// the ground cover's look: the valley's grass blades (world.js makeGrass) with the place's own colours, height and
// width (frost-rimed heather on the snow, dry tufts on the sand). look = { root, tipA: [a, b], tipB: [a, b], height, width,
// hg, mix (GLSL expressions: the height by b.r, the cover's density; the share of the second look) }
const GRASS_COL = /vec3 root=vec3\(0\.015,0\.04,0\.02\);\s*vec3 tipA=mix\(vec3\([^)]*\),vec3\([^)]*\),r1\);\s*vec3 tipB=mix\(vec3\([^)]*\),vec3\([^)]*\),r2\);/;
const v3 = c => `vec3(${c.map(x => x.toFixed(3)).join(',')})`;
export function grassLook(world, L) {
  for (const g of [world.gNear, world.gFar]) {
    const m = g.mesh.material;
    if (!GRASS_COL.test(m.vertexShader)) { console.warn('grassLook: the grass shader changed; the valley look stays'); return; }
    m.vertexShader = m.vertexShader.replace(GRASS_COL, `vec3 root=${v3(L.root)}; vec3 tipA=mix(${v3(L.tipA[0])},${v3(L.tipA[1])},r1); vec3 tipB=mix(${v3(L.tipB[0])},${v3(L.tipB[1])},r2);`);
    // optional: the height by the cover's density (hg: GLSL, of b.r), and which of the two looks (mix: GLSL)
    if (L.hg) m.vertexShader = m.vertexShader.replace('*(0.55+0.8*b.r)', '*(' + L.hg + ')');
    if (L.mix) m.vertexShader = m.vertexShader.replace('vec3 tip=mix(tipA,tipB,smoothstep(0.72,0.92,pt)*0.7+step(0.9,r2)*0.5);', 'vec3 tip=mix(tipA,tipB,' + L.mix + ');');
    if (L.height) m.uniforms.uHg.value = L.height;
    if (L.width) m.uniforms.uW.value *= L.width;
    m.needsUpdate = true;
  }
}

// a baked kit piece as a kind for the region builder (as kits/fen/index.js bakedKind), optionally with the ice
// material's glint (ice, glass: edges/bake/ice_material.js)
import { bakedGeometry, bakedMaterial } from '../../edges/bake/baked.js';
import { icePieceMaterial } from '../../edges/bake/ice_material.js';
export function dryKind(name, D, dist, o = {}) {
  return { name, lods: [{ build: () => bakedGeometry(D, 0) }, { build: () => bakedGeometry(D, 1) }], dist,
    material: () => o.shine ? icePieceMaterial({ baked: D, useBake: true }) : bakedMaterial(D), sink: o.sink ?? 0, h: o.h ?? 2, solid: o.solid, cap: o.cap };
}
// the turn that points a piece's own -z (its face) along (dx, dz)
export const faceTo = (dx, dz) => Math.atan2(-dx, -dz);
// the turn that lays a piece's own +x along (dx, dz)
export const alongTo = (dx, dz) => Math.atan2(-dz, dx);
// which way is downhill at (x, z), and how steep (rise over run), from the region's own ground
export function downhill(world, x, z, e = 3) {
  const gx = (world.h(x + e, z) - world.h(x - e, z)) / (2 * e), gz = (world.h(x, z + e) - world.h(x, z - e)) / (2 * e), l = Math.hypot(gx, gz) || 1e-6;
  return { x: -gx / l, z: -gz / l, s: l };
}
