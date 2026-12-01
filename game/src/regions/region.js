// A region of Aethermoor, made playable at the home valley's level of detail.
//
// The coarse cut (one file per region, written by tools/regionkit/cut.py from the map's own height and ground pictures)
// gives the big shape on a 40 m grid. This module upscales it smoothly to the valley's fine grid (about 1.6 m) and adds
// the detail the map can't hold, by kind of ground: crags and ledges where it is steep, hummocks on the forest floor,
// soft rolls in meadows, gullies where streams run, a lake bed and a gentle bank at the water. The map's shape is kept:
// the added detail averages out over each 40 m square, so the map stays a true picture of the region.
//
// RegionWorld stands in for the valley's World (game/src/world.js): it has the same methods the game calls (build, h, b,
// normal, curse, updateTiles, updateKinds, collide, stats, sky, ffMat...) and reuses the valley's sky, grass, flowers,
// fireflies and prop shaders, so a region looks and runs like the valley. Its own parts: the land (in chunks with
// distance detail, so a bigger region costs no more each frame), the water (masked to the lake), the wall on foot
// (thick pines and rocks along the border) and the edge measure: edgeD(x, z) is 0 in the middle and 1 at the wall,
// wallDist(x, z) is metres in from the wall (negative outside it).
import * as THREE from 'three';
import { World, U, GLSL, WL } from '../world.js';
import { noise, fbm, rng, smooth } from '../noise.js';
import * as G from '../geo.js';
import { SHAPES } from '../edges/wallkit.js';

const FINISH = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
export const FINE = 2000 / 1279;          // the valley's height grid spacing (about 1.56 m)
// the map's ground kinds (coarse.k) and the groups the land is made from
const KG = { 0: 'sea', 1: 'river', 2: 'lake', 3: 'pine', 4: 'leafy', 5: 'grass', 6: 'farm', 7: 'fen', 8: 'sand', 9: 'desert', 10: 'mesa', 11: 'rock', 12: 'snow' };
const GROUPS = ['sea', 'river', 'lake', 'pine', 'leafy', 'grass', 'farm', 'fen', 'sand', 'desert', 'mesa', 'rock', 'snow'];
const WATERS = ['lake', 'sea'];
// the wall on foot, in metres from the border (wallDist): pines too thick to pass from `inner` in to `outer` beyond it;
// walking stops `stop` metres inside the border (the edges slip adds the wind above it)
export const WALL = { inner: 38, outer: -22, stop: 12 };
// the wind at the wall: it starts `start` metres in from the border and blows straight back in, strongest at the stop
// (`speed` metres a second, faster than a witch can walk); the wall's trees are seen but never snag a witch
export const WIND = { start: 60, speed: 11 };

// Catmull-Rom weights
function cr(t) { const t2 = t * t, t3 = t2 * t; return [-0.5 * t3 + t2 - 0.5 * t, 1.5 * t3 - 2.5 * t2 + 1, -1.5 * t3 + 2 * t2 + 0.5 * t, 0.5 * t3 - 0.5 * t2]; }

export class RegionWorld extends World {
  // place (optional, game/src/regions/places/<id>.js): the region's own wall from the edges' wall kit (then the pine
  // wall is left out), its water's look, and its own kits (what grows and stands there)
  constructor(scene, Q, data, place = null) {
    super(scene, Q);
    this.D = data; this.name = data.name; this.place = place;
    // the frame: a square SIZE metres across, centred on the local origin; the fine grid matches the valley's
    this.SIZE = data.size; this.HALF = data.size / 2;
    this.N = Math.round(this.SIZE / FINE) + 1; this.STEP = this.SIZE / (this.N - 1);
    this.WL = WL; this.seaLevel = data.yOffset;   // the map's sea, lifted with everything else
    // no curse in a fresh region (the valley's rift and spires live in the shared uniforms)
    U.uRift.value = 0; for (const s of U.uSpire.value) s.w = 0;
    U.uSize.value = this.SIZE;
    this.coarse();
    this.edgeField();
    // the wall's ground shapes (deep water round the fen...), placed by d = edgeD (0 middle, 1 wall)
    this.shapes = (place && place.walls || []).filter(L => L.shape && SHAPES[L.shape]);
    // places kept for later (ruins, the great altar): level ground out to r, blending back to the land by r + 25 m; no
    // trees, rocks or long grass on them. From regions.json "sites" (atlas pixels), written by the cutter.
    this.sites = (data.sites || []).map(t => ({ ...t, h: Math.max(this.wlAt(t.x, t.z) + 1, this.mapH(t.x, t.z)) }));
  }

  // ---------------------------------------------------------------- the cut, read back
  coarse() {
    const C = this.D.coarse, n = C.n;
    this.cn = n; this.cH = Float32Array.from(C.h, v => v / 10);
    this.cK = Uint8Array.from(C.k, c => parseInt(c, 16));
    // still water at several levels (cut.py's level field: each small lake at its own height, a fen's channels sloping
    // gently downstream); without it, one level (WL) as in the valley
    this.cL = C.w ? Float32Array.from(C.w, v => v / 10) : null;
    // one weight grid per ground group present, for smooth blending between kinds. Only water at the region's own level
    // is the lake; a pond standing higher or lower on the map becomes wet fen ground instead (it has no water plane).
    this.cW = {};
    for (let i = 0; i < n * n; i++) {
      let g = KG[this.cK[i]];
      if (g === 'river' && this.D.fen) g = 'lake';                        // the fen's channels hold black water
      if (g === 'sea' && this.D.island) g = 'lake';                       // an island's water is the sea round it (the Heartisle)
      if (g === 'lake' && !this.cL && Math.abs(this.cH[i] - WL) > 4 && !(this.D.island && this.cK[i] === 0)) g = 'fen';
      if (!this.cW[g]) this.cW[g] = new Float32Array(n * n); this.cW[g][i] = 1;
    }
    this.groups = Object.keys(this.cW);
    this.W0 = Object.fromEntries(GROUPS.map(g => [g, 0]));
  }
  // the map's height at (x, z), smoothly upscaled (bicubic through the 40 m samples)
  mapH(x, z) {
    const C = this.D.coarse, n = this.cn, u = (x - C.x0) / C.step, v = (C.z0 - z) / C.step;
    const i = Math.floor(u), j = Math.floor(v), wu = cr(u - i), wv = cr(v - j), H = this.cH;
    let s = 0;
    for (let b = 0; b < 4; b++) {
      const jj = Math.min(n - 1, Math.max(0, j - 1 + b)) * n; let r = 0;
      for (let a = 0; a < 4; a++) r += H[jj + Math.min(n - 1, Math.max(0, i - 1 + a))] * wu[a];
      s += r * wv[b];
    }
    return s;
  }
  // the still water's level at (x, z): the nearest water body's (bilinear on the 40 m grid); WL with one level
  wlAt(x, z) {
    const L = this.cL; if (!L) return WL;
    const C = this.D.coarse, n = this.cn, u = Math.min(n - 1.001, Math.max(0, (x - C.x0) / C.step)), v = Math.min(n - 1.001, Math.max(0, (C.z0 - z) / C.step));
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, k = j * n + i;
    return (L[k] * (1 - fu) + L[k + 1] * fu) * (1 - fv) + (L[k + n] * (1 - fu) + L[k + n + 1] * fu) * fv;
  }
  // the wall's ground shape at (x, z): metres to add, and whether it is open water there (edges' wall kit, SHAPES)
  shapeAt(x, z) {
    let dh = 0, water = false; if (!this.shapes.length) return { dh, water };
    const d = this.edgeD(x, z);
    for (const L of this.shapes) { const r = SHAPES[L.shape](d, x, z, L); if (typeof r === 'number') dh += r; else { dh += r.dh; if (r.dh < -1) water = true; } }
    return { dh, water };
  }
  // how much of each ground group is at (x, z): bilinear between the 40 m cells, the boundary wobbled so it never shows
  // the grid. `only` limits it to some groups (faster).
  weights(x, z, only) {
    const C = this.D.coarse, n = this.cn, o = { ...this.W0 };
    const wx = x + fbm(x * 0.011, z * 0.011, 3) * 24, wz = z + fbm(x * 0.011 + 40, z * 0.011 - 17, 3) * 24;
    const u = (wx - C.x0) / C.step, v = (C.z0 - wz) / C.step;
    const i = Math.min(n - 2, Math.max(0, Math.floor(u))), j = Math.min(n - 2, Math.max(0, Math.floor(v))), fu = Math.min(1, Math.max(0, u - i)), fv = Math.min(1, Math.max(0, v - j));
    const k0 = j * n + i, k1 = k0 + 1, k2 = k0 + n, k3 = k2 + 1;
    const wa = (1 - fu) * (1 - fv), wb = fu * (1 - fv), wc = (1 - fu) * fv, wd = fu * fv;
    for (const g of (only || this.groups)) { const W = this.cW[g]; if (W) o[g] = W[k0] * wa + W[k1] * wb + W[k2] * wc + W[k3] * wd; }
    return o;
  }

  // ---------------------------------------------------------------- the edge measure
  // wallDist: metres in from the border (negative outside). edgeD: 0 at the point deepest inside, 1 at the wall.
  edgeField() {
    const P = this.D.border, E = this.EG = 8, n = this.EN = Math.ceil(this.SIZE / E) + 1, F = this.EF = new Float32Array(n * n);
    const segs = P.map((p, i) => [p, P[(i + 1) % P.length]]);
    let deep = 1;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = -this.HALF + i * E, z = -this.HALF + j * E;
      let inside = false, d2 = 1e18;
      for (const [[ax, az], [bx, bz]] of segs) {
        if ((az > z) !== (bz > z) && x < ax + (z - az) * (bx - ax) / (bz - az)) inside = !inside;
        const vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
        const dx = x - ax - vx * t, dz = z - az - vz * t; d2 = Math.min(d2, dx * dx + dz * dz);
      }
      const d = Math.sqrt(d2) * (inside ? 1 : -1); F[j * n + i] = d; deep = Math.max(deep, d);
    }
    this.deep = deep;
    let best = -1e9; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (F[j * n + i] > best) { best = F[j * n + i]; this.middle = { x: -this.HALF + i * E, z: -this.HALF + j * E }; }
    this.edgeD = (x, z) => 1 - this.wallDist(x, z) / this.deep;  // 0 at the deepest point inside, 1 at the wall, over 1 outside
  }
  wallDist(x, z) {
    const n = this.EN, gx = Math.min(n - 1.001, Math.max(0, (x + this.HALF) / this.EG)), gz = Math.min(n - 1.001, Math.max(0, (z + this.HALF) / this.EG));
    const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, F = this.EF;
    const a = F[j * n + i], b = F[j * n + i + 1], c = F[(j + 1) * n + i], d = F[(j + 1) * n + i + 1];
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  }
  inside(x, z) { return this.wallDist(x, z) > 0; }
  // the wall on foot, for the game's movement: past WALL.stop metres from the border a witch is set back in, along the
  // way in (replaces main.js's "the rim's crest is the edge of the world" line when in a region)
  holdInside(p) {
    const w = this.wallDist(p.x, p.z); if (w >= WALL.stop) return false;
    const e = 2, gx = this.wallDist(p.x + e, p.z) - this.wallDist(p.x - e, p.z), gz = this.wallDist(p.x, p.z + e) - this.wallDist(p.x, p.z - e), l = Math.hypot(gx, gz) || 1;
    p.x += gx / l * (WALL.stop - w); p.z += gz / l * (WALL.stop - w); return true;
  }

  // the wind at (x, z): which way it blows (unit vector, straight back into the region) and how hard (0 to 1)
  windAt(x, z) {
    const w = this.wallDist(x, z), s = smooth(WIND.start, WALL.stop, w);
    if (s <= 0) return { x: 0, z: 0, s: 0 };
    const e = 3, gx = this.wallDist(x + e, z) - this.wallDist(x - e, z), gz = this.wallDist(x, z + e) - this.wallDist(x, z - e), l = Math.hypot(gx, gz) || 1;
    return { x: gx / l, z: gz / l, s };
  }

  // seven fixed spots for the benchmark, found from the land itself (the valley's are in game/src/bench.js)
  benchStops() {
    if (this.place && this.place.benchStops) return this.place.benchStops(this);   // (lands8) a place with no lake names its own seven
    const W = this, sp = W.SPAWN, mid = W.middle, H = W.HALF;
    const pick = (score, step = 24) => { let best = null; for (let z = -H; z < H; z += step) for (let x = -H; x < H; x += step) { const s = score(x, z); if (s !== null && (!best || s > best.s)) best = { s, x, z }; } return best; };
    const forest = pick((x, z) => { const e = W.edgeD(x, z); return e > 0.35 && e < 0.8 && W.shoreAt(x, z) > 40 ? W.b(x, z, 1) * 2 - Math.abs(e - 0.6) : null; });
    // the ridge top: high, open (rock rather than thick forest) and on the lake's side of the crater
    const crest = pick((x, z) => { const d = W.wallDist(x, z); return d > WALL.inner + 6 && d < WALL.inner + 45 ? W.h(x, z) + 80 * W.b(x, z, 3) - 90 * W.b(x, z, 1) - 0.12 * Math.hypot(x - mid.x, z - mid.z) : null; }, 12);
    const wallIn = pick((x, z) => { const d = W.wallDist(x, z); return d > WALL.stop + 2 && d < WALL.stop + 8 ? -Math.hypot(x - crest.x, z - crest.z) : null; }, 6);
    // the far shore: across the lake from the spawn, through the middle
    let fx = sp.x, fz = sp.z; const dx = mid.x - sp.x, dz = mid.z - sp.z, L = Math.hypot(dx, dz) || 1; let wet = false;
    for (let t = 0; t < 4000; t += 4) { const x = sp.x + dx / L * t, z = sp.z + dz / L * t, s = W.shoreAt(x, z); if (s < 0) wet = true; if (wet && s > 8) { fx = x; fz = z; break; } }
    const lake = { x: (sp.x + fx) / 2, z: (sp.z + fz) / 2 };
    const NM = (this.place && this.place.bench) || {};
    const list = [
      { name: NM.spawn || 'Spawn on the shore', x: sp.x, z: sp.z, look: [mid.x, mid.z], pitch: 0.2 },
      { name: NM.lake || 'Swimming in the lake', x: lake.x, z: lake.z, look: [fx, fz], pitch: 0.15 },
      { name: NM.forest || 'Deep forest', x: forest.x, z: forest.z, look: [mid.x, mid.z], pitch: 0.2 },
      { name: NM.shore || 'Far shore, looking back', x: fx, z: fz, look: [sp.x, sp.z], pitch: 0.22 },
      { name: NM.crest || 'Ridge top, looking in', x: crest.x, z: crest.z, look: [mid.x, mid.z], pitch: 0.3 },
      { name: NM.wall || 'The wall, up close', x: wallIn.x, z: wallIn.z, look: [wallIn.x * 2 - mid.x, wallIn.z * 2 - mid.z], pitch: 0.12 },
      { name: NM.air || 'In the air over the crater', x: mid.x, z: mid.z, air: 180, look: [crest.x, crest.z], pitch: 0.45 },
    ];
    // a place without a lake picks its own spots for the ones that need water (Northwood, Harvest Downs)
    return this.place && this.place.stops ? this.place.stops(this, list) : list;
  }

  // ---------------------------------------------------------------- building the land
  async build(progress) {
    const N = this.N, step = this.STEP, H0 = this.HALF, HM = this.HM = new Float32Array(N * N), BM = this.BM = new Uint8Array(N * N * 4), BM2 = this.BM2 = new Uint8Array(N * N * 4);
    // 1. the map's shape, smooth; and where the still water is
    const water = new Uint8Array(N * N), sea = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) {
      const z = -H0 + j * step;
      for (let i = 0; i < N; i++) {
        const x = -H0 + i * step, k = j * N + i;
        HM[k] = this.mapH(x, z);
        const w = this.weights(x, z, WATERS);
        const dry = this.sites.some(t => Math.hypot(x - t.x, z - t.z) < t.r + 6);          // a site is dry ground (the fen's peat island)
        if (!dry && (w.lake > 0.5 || (this.shapes.length && this.shapeAt(x, z).water))) water[k] = 1; else if (w.sea > 0.5) sea[k] = 1;
      }
      if (j % 160 === 0) await progress('Reading the map', j / N * 0.12);
    }
    // 2. distance to the shore, both ways (metres): positive on land, negative in the water
    this.shore = shoreDistance(water, N, step);
    await progress('Finding the shore', 0.15);
    // 3. detail by kind of ground
    const base = HM.slice(), SD = this.shore, s2 = 2 * step * 2;
    for (let j = 0; j < N; j++) {
      const z = -H0 + j * step;
      for (let i = 0; i < N; i++) {
        const x = -H0 + i * step, k = j * N + i;
        const hx = base[j * N + Math.min(N - 1, i + 2)] - base[j * N + Math.max(0, i - 2)], hz = base[Math.min(N - 1, j + 2) * N + i] - base[Math.max(0, j - 2) * N + i];
        const slope = Math.hypot(hx, hz) / s2;
        HM[k] = this.detail(x, z, base[k], slope, SD[k], sea[k]);
      }
      if (j % 160 === 0) await progress('Carving ridges and banks', 0.15 + j / N * 0.2);
    }
    // 4. what grows where
    for (let j = 0; j < N; j++) {
      const z = -H0 + j * step;
      for (let i = 0; i < N; i++) {
        const x = -H0 + i * step, k = j * N + i, h = HM[k];
        const hx = HM[j * N + Math.min(N - 1, i + 1)] - HM[j * N + Math.max(0, i - 1)], hz = HM[Math.min(N - 1, j + 1) * N + i] - HM[Math.max(0, j - 1) * N + i];
        const slope = Math.hypot(hx, hz) / (2 * step);
        this.paint(x, z, h, slope, SD[k], sea[k], BM, BM2, k * 4);
      }
      if (j % 160 === 0) await progress('Painting the ground', 0.35 + j / N * 0.17);
    }
    const tex = (data, fmt, type) => { const t = new THREE.DataTexture(data, N, N, fmt, type); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
    U.uH.value = tex(toHalf(HM), THREE.RedFormat, THREE.HalfFloatType); U.uB.value = tex(BM, THREE.RGBAFormat);
    this.uB2 = { value: tex(BM2, THREE.RGBAFormat) };
    // the water's level over the frame (256 x 256), for the ground's wet darkening at each lake's own level
    { const n = 256, a = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = this.wlAt(-H0 + (i + 0.5) / n * this.SIZE, -H0 + (j + 0.5) / n * this.SIZE);
      const t = new THREE.DataTexture(toHalf(a), n, n, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; this.uWLT = { value: t }; }
    this.tileDensity();
    this.spawnSpot();
    this.makeSky(); this.makeTerrain(); this.makeWater(); this.makeFireflies();
    await progress('Sowing grass', 0.55);
    this.makeGrass();
    if (this.place && this.place.grassLook) this.place.grassLook(this);   // (lands8) the place's own ground cover look (frost, dry tufts)
    await progress('Growing the forest', 0.6);
    await this.makeKinds(progress);
    this.count();
  }

  // the height at one spot: the map's shape plus the detail its 40 m grid can't hold
  detail(x, z, h, slope, sd, isSea) {
    const w = this.weights(x, z);
    const steep = smooth(0.3, 0.95, slope);
    const forest = w.pine + w.leafy * 0.8;
    // the 10 to 60 m shapes between the map's samples: more of them on steep ground (spurs, gullies, knolls)
    h += fbm(x * 0.024, z * 0.024, 3) * (0.8 + 4 * steep);
    // crags and ribs on the crater's walls
    const rd = 1 - Math.abs(noise(x * 0.031 + 7, z * 0.031) * 2 - 1), rd2 = 1 - Math.abs(noise(x * 0.09, z * 0.09 + 3) * 2 - 1);
    h += ((rd * rd - 0.33) * 6 + (rd2 * rd2 - 0.33) * 1.6) * steep * (0.55 + w.rock);
    // ledges: the rock breaks in steps where it is steep
    if (steep > 0.02) { const s = 4.2 + 1.5 * noise(x * 0.01, z * 0.01), t = h / s, f = t - Math.floor(t); h += (smooth(0.3, 0.7, f) - f) * s * 0.5 * steep; }
    // the forest floor: roots and hummocks
    h += fbm(x * 0.12, z * 0.12, 2) * 0.42 * forest + fbm(x * 0.33, z * 0.33, 2) * 0.12 * forest;
    // meadows and fields: soft rolls
    h += fbm(x * 0.028, z * 0.028, 2) * 0.9 * (w.grass + w.farm + w.fen * 0.5);
    // fine grain everywhere
    h += fbm(x * 0.45, z * 0.45, 2) * 0.1;
    // streams: a gully along the river cells
    if (w.river > 0.2) h -= smooth(0.25, 0.75, w.river) * (1.8 + 0.8 * noise(x * 0.05, z * 0.05));
    // the wall: a lip along the border, so the crest reads as one ridge even where the border crosses a slope
    const wd = this.wallDist(x, z);
    h += smooth(70, 0, wd) * (1 - smooth(0, -70, wd)) * (3.5 + 3 * fbm(x * 0.02, z * 0.02, 2));
    for (const t of this.sites) { const k = 1 - smooth(t.r, t.r + 25, Math.hypot(x - t.x, z - t.z)); if (k > 0) h = h * (1 - k) + (t.h + fbm(x * 0.1, z * 0.1, 2) * 0.15) * k; }
    if (isSea) return Math.min(h, this.seaLevel - 1.5);
    const L = this.wlAt(x, z), P = this.place;
    // a dry place (the snowfield, the mesas, the desert: no still water anywhere): no banks and no floor at the water
    // line, the place's own ground on the map's shape (lands8)
    if (P && P.dry) return P.ground ? P.ground(this, x, z, h, L, sd, w, slope) : h;
    // the lake: a bowl deepening from the shore, a gentle bank rising out of it (a fen's channels are shallower, and its
    // deep water at the wall deeper: `bowl` from the place)
    if (sd < 0) { const d = -sd, B = P && P.bowl ? P.bowl(this, x, z, d) : null; if (B !== null && B !== undefined) return L - B; return L - Math.min(12, 0.35 + d * 0.085 + d * d * 0.0003) + fbm(x * 0.06, z * 0.06, 2) * 0.35 * smooth(2, 12, d); }
    // a wide bank where the map's shore is gentle; where the crater wall drops straight into the lake, a narrow ledge
    // at the water's edge and then the cliff, as the map has it
    const bank = L + 0.3 + sd * 0.2 + fbm(x * 0.07, z * 0.07, 2) * 0.25;
    const k = smooth(2, 5 + 30 * (1 - steep) * (1 - steep), sd);
    h = h * k + Math.min(h, bank + 0.5 * sd) * (1 - k);
    // the place's own ground (the fen's peat banks and tussocks), on top of the map's shape
    if (P && P.ground) h = P.ground(this, x, z, h, L, sd, w);
    return Math.max(h, L + 0.25 + Math.min(sd, 3) * 0.08);
  }

  // the ground's channels: grass (R), forest litter (G), flowers (B), rock (A); and wet bank, gravel, water, sand
  paint(x, z, h, slope, sd, isSea, BM, BM2, o) {
    const w = this.weights(x, z), wd = this.wallDist(x, z);
    const glade = smooth(-0.3, 0.12, fbm(x * 0.0045 + 50, z * 0.0045 - 20, 3));
    const forest = Math.min(1, (w.pine + w.leafy * 0.85 + w.fen * 0.3) * (0.55 + 0.45 * glade) + smooth(WALL.inner + 20, WALL.stop, wd) * 0.5);
    const rock = Math.max(smooth(0.5, 1.0, slope), w.rock * 0.9, w.mesa * 0.6);
    const L = this.wlAt(x, z), dry = smooth(L + 0.2, L + 1.0, h) * (isSea ? 0 : 1);
    const lush = 0.75 + 0.25 * noise(x * 0.02, z * 0.02);
    let kindG = w.grass + w.farm * 0.9 + w.leafy * 0.85 + w.pine * 0.55 + w.fen * 0.75 + w.river * 0.7 + w.sand * 0.15 + w.desert * 0.05 + w.mesa * 0.1;
    if (this.place && this.place.grassKind) kindG = this.place.grassKind(w, x, z, h, slope);   // (lands8) a place's own ground cover where the valley's has none (snow, sand, mesa)
    if (this.place && this.place.grassK) kindG *= this.place.grassK(w, x, z);   // a place may grow less grass (the fen: reeds instead)
    const shoreBare = sd >= 0 ? smooth(1.2, 5, sd) : 0;
    let out = smooth(-45, 0, wd);                          // past the wall's foot nothing is walked on: no long grass
    for (const t of this.sites) out *= smooth(t.r * 0.8, t.r + 4, Math.hypot(x - t.x, z - t.z));
    const grass = Math.min(1, dry * (1 - rock) * kindG * (0.45 + 0.55 * (1 - forest * 0.6)) * lush * shoreBare * out * 1.05);
    const flowers = (1 - forest) * grass * smooth(0.42, 0.7, noise(x * 0.012 + 300, z * 0.012));
    BM[o] = grass * 255; BM[o + 1] = forest * 255; BM[o + 2] = flowers * 255; BM[o + 3] = rock * 255;
    const wet = Math.max(sd >= 0 ? 1 - smooth(1.5, 9, sd) : 1, smooth(0.3, 0.7, w.river), this.D.fen ? 0.35 * w.fen + 0.25 * (1 - smooth(0.6, 2.5, h - L)) : 0);
    const gravel = sd >= 0 ? (1 - smooth(0.5, 3.5 + 2 * noise(x * 0.05, z * 0.05), sd)) * smooth(0.35, 0.6, noise(x * 0.03 + 9, z * 0.03)) : 0;
    const still = sd < 1.5 ? 1 : 0;
    const sand = Math.max(w.sand, w.desert);
    BM2[o] = wet * 255; BM2[o + 1] = gravel * 255; BM2[o + 2] = still * 255; BM2[o + 3] = sand * 255;
    // the place's own ground colours on top (Harvest Downs' fields, the Stormwall's shingle and heath)
    if (this.place && this.place.paint) this.place.paint(this, x, z, h, slope, sd, w, BM, BM2, o);
  }

  // a dry, gentle spot on the shore, from the cut's suggestion; the trees keep clear of it
  spawnSpot() {
    if (this.place && this.place.spawn) { this.SPAWN = this.place.spawn(this); return; }   // (lands8) a dry place picks its own
    const S = this.D.spawn || { x: this.middle.x, z: this.middle.z, lookX: this.middle.x, lookZ: this.middle.z };
    // the flattest dry ground 6 to 30 m from the water, near the cut's suggestion
    let best = null;
    for (let dz = -260; dz <= 260; dz += 4) for (let dx = -260; dx <= 260; dx += 4) {
      const x = S.x + dx, z = S.z + dz, sd = this.shoreAt(x, z);
      if (sd < 6 || sd > 30 || this.wallDist(x, z) < 60) continue;
      const score = this.slopeAt(x, z) * 6 + Math.abs(sd - 12) / 12 + Math.hypot(dx, dz) / 260 + this.weights(x, z, ['river']).river * 4;
      if (!best || score < best.score) best = { x, z, score };
    }
    const x = best ? best.x : S.x, z = best ? best.z : S.z;
    this.SPAWN = { x, z, yaw: Math.atan2(S.lookX - x, S.lookZ - z) };
  }
  slopeAt(x, z) { const e = 2; return Math.hypot(this.h(x + e, z) - this.h(x - e, z), this.h(x, z + e) - this.h(x, z - e)) / (2 * e); }
  shoreAt(x, z) {
    const N = this.N, i = Math.round(Math.min(N - 1, Math.max(0, (x + this.HALF) / this.STEP))), j = Math.round(Math.min(N - 1, Math.max(0, (z + this.HALF) / this.STEP)));
    return this.shore[j * N + i];
  }

  // ---------------------------------------------------------------- samplers on the region's own grid
  h(x, z) {
    const N = this.N, gx = Math.min(N - 1.001, Math.max(0, (x + this.HALF) / this.STEP)), gz = Math.min(N - 1.001, Math.max(0, (z + this.HALF) / this.STEP));
    const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, H = this.HM;
    const a = H[j * N + i], b = H[j * N + i + 1], c = H[(j + 1) * N + i], d = H[(j + 1) * N + i + 1];
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  }
  b(x, z, ch) {
    const N = this.N, i = Math.round(Math.min(N - 1, Math.max(0, (x + this.HALF) / this.STEP))), j = Math.round(Math.min(N - 1, Math.max(0, (z + this.HALF) / this.STEP)));
    return this.BM[(j * N + i) * 4 + ch] / 255;
  }
  b2(x, z, ch) {
    const N = this.N, i = Math.round(Math.min(N - 1, Math.max(0, (x + this.HALF) / this.STEP))), j = Math.round(Math.min(N - 1, Math.max(0, (z + this.HALF) / this.STEP)));
    return this.BM2[(j * N + i) * 4 + ch] / 255;
  }
  curse() { return 0; }

  tileDensity() {
    const T = this.TILE = 8, n = this.TN = Math.round(this.SIZE / T);
    this.td = new Float32Array(n * n); this.tf = new Float32Array(n * n); this.th = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let g = 0, f = 0, hh = 0;
      for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) { const x = -this.HALF + i * T + (a + 0.5) * T / 3, z = -this.HALF + j * T + (c + 0.5) * T / 3; g += this.b(x, z, 0); f += this.b(x, z, 2); hh += this.h(x, z); }
      this.td[j * n + i] = g / 9; this.tf[j * n + i] = f / 9; this.th[j * n + i] = hh / 9;
    }
  }

  // ---------------------------------------------------------------- the land: chunks, each with four levels of detail
  terrainMaterial() {
    // (lands8) a place may paint its own ground: place.terrain = { uniforms, decl, glsl (sets c, the ground's colour),
    // lit (after the light: col) }
    const PT = (this.place && this.place.terrain) || {};
    return new THREE.ShaderMaterial({
      uniforms: { ...U, uB2: this.uB2, uWLT: this.uWLT, uSandC: { value: new THREE.Color(...(this.place && this.place.sandColor || [0.16, 0.13, 0.09])) }, ...(PT.uniforms || {}) },   // a place may tint its bare ground (lands5) and add its own (lands8)
      vertexShader: `varying vec3 vW; varying vec3 vN; void main(){ vW=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: GLSL + `uniform sampler2D uB2; uniform sampler2D uWLT; uniform vec3 uSandC; varying vec3 vW; varying vec3 vN; ${PT.decl || ''}
      void main(){ vec2 uv=hmUV(vW.xz); vec4 b=texture2D(uB,uv); vec4 b2=texture2D(uB2,uv); vec3 n=normalize(vN);
        float fd=smoothstep(40.,160.,distance(vW,uCam)); float n1=mix(vnoise(vW.xz*0.35),0.5,fd*0.7), n2=vnoise(vW.xz*0.05), n3=mix(vnoise(vW.xz*1.9),0.5,fd);
        vec3 moss=mix(vec3(0.05,0.12,0.04),vec3(0.08,0.17,0.05),n2);
        vec3 litter=mix(vec3(0.035,0.04,0.025),vec3(0.08,0.04,0.09),n1);
        litter=mix(litter,vec3(0.07,0.045,0.03),smoothstep(0.55,0.8,n2)*0.6);   // pine needles: a warmer brown
        vec3 rockc=mix(vec3(0.07,0.065,0.095),vec3(0.13,0.12,0.16),n3);
        vec3 c=mix(moss,litter,b.g); c=mix(c,vec3(0.11,0.06,0.16),smoothstep(0.6,0.85,n2)*0.5*(1.-b.g));
        c=mix(c,uSandC*(0.8+0.4*n3),b2.a);                                          // sand
        c=mix(c,rockc,max(b.a,smoothstep(0.65,0.45,n.y)));
        float pebble=smoothstep(0.35,0.75,vnoise(vW.xz*3.1))*0.6+0.4*n3;
        c=mix(c,mix(vec3(0.09,0.085,0.1),vec3(0.17,0.15,0.17),pebble),b2.g*(1.-fd*0.6));  // gravel on the beaches
        c=mix(c,vec3(0.035,0.03,0.025),b2.r*0.55);                                 // the wet bank and stream beds
        float wl=texture2D(uWLT,(vW.xz/uSize+0.5)).r;
        c=mix(c,vec3(0.05,0.04,0.035),1.-smoothstep(wl-0.3,wl+0.9,vW.y));
        c*=0.75+0.5*n3;
        ${PT.glsl || ''}
        float ndl=max(dot(n,uMoonDir),0.);
        vec3 col=c*(hemi(n)*2.2+MOON*ndl*1.6);
        float wet=b2.r*(1.-fd); vec3 v=normalize(uCam-vW);                          // a faint sheen on wet ground
        col+=pow(max(dot(reflect(-uMoonDir,n),v),0.),24.)*vec3(0.5,0.5,0.7)*wet*0.6;
        ${PT.lit || ''}
        gl_FragColor=vec4(fogIt(col,vW),1.); ${FINISH} }`,
    });
  }
  // The land is drawn on the very grid the witches walk on (the region's 1.56 m height grid), so what you see and
  // what you stand on are the same ground. Pieces of 128 x 128 grid squares (200 m); near the witch every grid point,
  // further off every 2nd, 4th, 8th. The two finest levels are built only near the witch and let go further off, so
  // a phone never holds the whole region at full detail.
  makeTerrain() {
    const CG = this.CG = 128, N = this.N, cn = this.CHN = Math.ceil((N - 1) / CG);
    this.CHUNK = CG * this.STEP;
    this.tmat = this.terrainMaterial(); const grp = new THREE.Group(); this.terrain = grp; this.scene.add(grp);
    this.chunks = []; let full = 0;
    for (let cj = 0; cj < cn; cj++) for (let ci = 0; ci < cn; ci++) {
      const i0 = ci * CG, j0 = cj * CG, i1 = Math.min(N - 1, i0 + CG), j1 = Math.min(N - 1, j0 + CG);
      let lo = 1e9, hi = -1e9;
      for (let j = j0; j <= j1; j += 2) for (let i = i0; i <= i1; i += 2) { const h = this.HM[j * N + i]; lo = Math.min(lo, h); hi = Math.max(hi, h); }
      const c = { i0, j0, i1, j1, x: -this.HALF + (i0 + i1) / 2 * this.STEP, z: -this.HALF + (j0 + j1) / 2 * this.STEP, lo: lo - 3, hi: hi + 1, lods: [null, null, null, null], shown: -1 };
      c.box = new THREE.Box3(new THREE.Vector3(-this.HALF + i0 * this.STEP, c.lo, -this.HALF + j0 * this.STEP), new THREE.Vector3(-this.HALF + i1 * this.STEP, c.hi, -this.HALF + j1 * this.STEP));
      full += (i1 - i0) * (j1 - j0) * 2;
      this.buildLod(c, 2); this.buildLod(c, 3);
      this.chunks.push(c);
    }
    this.terrainTris = full;                                 // the whole region at full detail
    this.terrainDrawn = 0;
  }
  buildLod(c, l) {
    const s = 1 << l, N = this.N, H = this.HM, st = this.STEP, H0 = this.HALF;
    const xs = [], zs = [];
    for (let i = c.i0; i < c.i1; i += s) xs.push(i); xs.push(c.i1);
    for (let j = c.j0; j < c.j1; j += s) zs.push(j); zs.push(c.j1);
    const nx = xs.length, nz = zs.length, nv = nx * nz, sk = 2 * (nx + nz), skirt = l === 0 ? 0.6 : 2.5 * l;
    const pos = new Float32Array((nv + sk) * 3), nor = new Float32Array((nv + sk) * 3), idx = [];
    const at = (i, j) => H[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
    let k = 0;
    for (const j of zs) for (const i of xs) {
      pos[k * 3] = -H0 + i * st; pos[k * 3 + 1] = H[j * N + i]; pos[k * 3 + 2] = -H0 + j * st;
      const gx = at(i - s, j) - at(i + s, j), gz = at(i, j - s) - at(i, j + s), gy = 2 * s * st, L = Math.hypot(gx, gy, gz);
      nor[k * 3] = gx / L; nor[k * 3 + 1] = gy / L; nor[k * 3 + 2] = gz / L; k++;
    }
    for (let b = 0; b < nz - 1; b++) for (let a = 0; a < nx - 1; a++) { const p = b * nx + a, q = p + 1, r = p + nx, d = r + 1; idx.push(p, r, q, q, r, d); }
    // skirts hanging from the four edges, so a neighbour drawn coarser never shows a crack
    const edges = [[...Array(nx).keys()], [...Array(nx).keys()].map(a => (nz - 1) * nx + a), [...Array(nz).keys()].map(b => b * nx), [...Array(nz).keys()].map(b => b * nx + nx - 1)];
    for (const E of edges) {
      const s0 = k;
      for (const v of E) { pos[k * 3] = pos[v * 3]; pos[k * 3 + 1] = pos[v * 3 + 1] - skirt; pos[k * 3 + 2] = pos[v * 3 + 2]; nor[k * 3] = nor[v * 3]; nor[k * 3 + 1] = nor[v * 3 + 1]; nor[k * 3 + 2] = nor[v * 3 + 2]; k++; }
      for (let t = 0; t < E.length - 1; t++) { const a = E[t], b = E[t + 1], c2 = s0 + t, d = s0 + t + 1; idx.push(a, b, c2, b, d, c2, a, c2, b, b, c2, d); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(nv + sk > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    const m = new THREE.Mesh(g, this.tmat); m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; this.terrain.add(m);
    c.lods[l] = { mesh: m, tris: idx.length / 3 };
  }
  dropLod(c, l) { const L = c.lods[l]; if (!L) return; this.terrain.remove(L.mesh); L.mesh.geometry.dispose(); c.lods[l] = null; }
  // which detail each piece wants, given where the camera is; builds at most `budget` fine pieces a frame (nearest first)
  updateTerrain(cam, frustum, budget = 3) {
    const CH = this.CHUNK; let drawn = 0; const want = [];
    for (const c of this.chunks) {
      const d = Math.hypot(c.x - cam.position.x, c.z - cam.position.z, Math.max(0, cam.position.y - c.hi) * 0.7);
      c.want = d < CH * 1.3 ? 0 : d < CH * 3.2 ? 1 : d < CH * 6.5 ? 2 : 3; c.d = d;
      if (!c.lods[c.want]) want.push(c);
      if (c.lods[0] && d > CH * 2.2) this.dropLod(c, 0);       // let go of fine pieces left far behind
      if (c.lods[1] && d > CH * 5) this.dropLod(c, 1);
    }
    want.sort((a, b) => a.d - b.d);
    for (let n = 0; n < Math.min(budget, want.length); n++) this.buildLod(want[n], want[n].want);
    for (const c of this.chunks) {
      let l = c.want; while (!c.lods[l]) l++;                  // the finest built level at or past the one wanted
      const vis = frustum.intersectsBox(c.box);
      c.lods.forEach((L, i) => { if (L) L.mesh.visible = vis && i === l; });
      if (vis) drawn += c.lods[l].tris;
    }
    this.terrainDrawn = drawn;
  }
  // build every fine piece the camera wants right now (used once before the first frame)
  readyTerrain(cam, frustum) { this.updateTerrain(cam, frustum, 1e9); }

  // the lake: the valley's water, shown only where the region's still water is; the sea (if the frame holds any) at its own level
  makeWater() {
    const mk = (level, masked) => {
      const g = new THREE.PlaneGeometry(this.SIZE, this.SIZE, 1, 1); g.rotateX(-Math.PI / 2);
      const m = new THREE.ShaderMaterial({
        uniforms: { ...U, uB2: this.uB2, uLevel: { value: level } }, transparent: true, depthWrite: false,
        vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: GLSL + `uniform sampler2D uB2; uniform float uLevel; varying vec3 vW;
        void main(){ vec2 uv=hmUV(vW.xz); float d=uLevel-texture2D(uH,uv).r; if(d<-0.2) discard; ${masked ? 'if(texture2D(uB2,uv).b<0.5) discard;' : ''}
          vec2 p=vW.xz; float e=0.4;
          float a=vnoise(p*0.35+uTime*0.3)+vnoise(p*0.9-uTime*0.45)*0.5;
          float bx=vnoise((p+vec2(e,0.))*0.35+uTime*0.3)+vnoise((p+vec2(e,0.))*0.9-uTime*0.45)*0.5;
          float bz=vnoise((p+vec2(0.,e))*0.35+uTime*0.3)+vnoise((p+vec2(0.,e))*0.9-uTime*0.45)*0.5;
          vec3 n=normalize(vec3((a-bx)*0.8,1.,(a-bz)*0.8));
          vec3 v=normalize(uCam-vW); float fr=pow(1.-max(dot(n,v),0.),3.);
          vec3 deep=vec3(0.01,0.04,0.06), sky=uFogColor*1.4;
          vec3 col=mix(deep,sky,0.25+0.75*fr);
          float sp=pow(max(dot(reflect(-v,n),uMoonDir),0.),180.); col+=sp*vec3(1.,0.95,1.2)*6.;
          float shore=smoothstep(0.,0.5,d);
          col+=(1.-shore)*vec3(0.3,0.35,0.5)*0.15;
          gl_FragColor=vec4(fogIt(col,vW),mix(0.35,0.92,shore)); ${FINISH} }`,
      });
      const w = new THREE.Mesh(g, m); w.position.y = level; w.renderOrder = 2; this.scene.add(w); return w;
    };
    if (this.cL) this.water = this.levelWater(); else this.water = mk(WL, true);
    if (this.cW.sea) this.sea = mk(this.seaLevel, false);
  }
  // still water at several levels: a sheet of 16 m squares wherever there is water, each corner at the water's own
  // level there (each small lake flat at its height; a fen's channels sloping gently). The place may tint it (black
  // water in the fen, green lakes in the Heartwood).
  levelWater() {
    const T = 16, n = Math.ceil(this.SIZE / T), H0 = this.HALF, N = this.N, B2 = this.BM2, st = this.STEP;
    const has = new Uint8Array(n * n);
    for (let j = 0; j < N; j += 2) for (let i = 0; i < N; i += 2) if (B2[(j * N + i) * 4 + 2] > 127) { const a = Math.min(n - 1, Math.floor(i * st / T)), b = Math.min(n - 1, Math.floor(j * st / T)); for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const aa = a + di, bb = b + dj; if (aa >= 0 && bb >= 0 && aa < n && bb < n) has[bb * n + aa] = 1; } }
    const vid = new Int32Array((n + 1) * (n + 1)).fill(-1), pos = [], idx = [];
    const V = (i, j) => { const k = j * (n + 1) + i; if (vid[k] < 0) { const x = -H0 + i * T, z = -H0 + j * T; vid[k] = pos.length / 3; pos.push(x, this.wlAt(x, z), z); } return vid[k]; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (has[j * n + i]) { const a = V(i, j), b = V(i + 1, j), c = V(i, j + 1), d = V(i + 1, j + 1); idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const P = this.place && this.place.water || {}, deep = new THREE.Color(...(P.deep || [0.01, 0.04, 0.06])), skyK = P.sky ?? 0.25;
    const m = new THREE.ShaderMaterial({
      uniforms: { ...U, uB2: this.uB2, uDeep: { value: deep }, uSkyK: { value: skyK }, uMurk: { value: P.murk ?? 0 }, uFres: { value: P.fres ?? 1 } }, transparent: true, depthWrite: false,
      vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: GLSL + `uniform sampler2D uB2; uniform vec3 uDeep; uniform float uSkyK, uMurk, uFres; varying vec3 vW;
      void main(){ vec2 uv=hmUV(vW.xz); float d=vW.y-texture2D(uH,uv).r; if(d<-0.2) discard; if(texture2D(uB2,uv).b<0.5) discard;
        vec2 p=vW.xz; float e=0.4;
        float a=vnoise(p*0.35+uTime*0.3)+vnoise(p*0.9-uTime*0.45)*0.5;
        float bx=vnoise((p+vec2(e,0.))*0.35+uTime*0.3)+vnoise((p+vec2(e,0.))*0.9-uTime*0.45)*0.5;
        float bz=vnoise((p+vec2(0.,e))*0.35+uTime*0.3)+vnoise((p+vec2(0.,e))*0.9-uTime*0.45)*0.5;
        vec3 n=normalize(vec3((a-bx)*0.8,1.,(a-bz)*0.8));
        vec3 v=normalize(uCam-vW); float fr=pow(1.-max(dot(n,v),0.),3.);
        vec3 sky=uFogColor*1.4;
        vec3 col=mix(uDeep,sky,uSkyK+(1.-uSkyK)*fr*uFres);
        col=mix(col,uDeep*0.6,uMurk*(1.-fr)*vnoise(p*0.02+3.)) ;                 // murk: darker patches of peat-stained water
        float sp=pow(max(dot(reflect(-v,n),uMoonDir),0.),180.); col+=sp*vec3(1.,0.95,1.2)*6.;
        float shore=smoothstep(0.,0.5,d);
        col+=(1.-shore)*vec3(0.3,0.35,0.5)*0.15;
        gl_FragColor=vec4(fogIt(col,vW),mix(0.35,0.95,shore)); ${FINISH} }`,
    });
    const w = new THREE.Mesh(g, m); w.renderOrder = 2; w.frustumCulled = false; this.scene.add(w); this.waterTris = idx.length / 3; return w;
  }

  updateTiles(cam, frustum) {
    this.updateTerrain(cam, frustum);
    const T = this.TILE, n = this.TN, Q = this.Q, H0 = this.HALF;
    const cx = cam.position.x, cz = cam.position.z;
    const R1 = Q.grassR1, ri = Math.ceil(R1 / T) + 1;
    const ci = Math.floor((cx + H0) / T), cj = Math.floor((cz + H0) / T);
    let nN = 0, nF = 0, nFl = 0, triN = 0, triF = 0, triFl = 0;
    const sph = this._s || (this._s = new THREE.Sphere(new THREE.Vector3(), 7));
    const aN = this.gNear.it.array, aF = this.gFar.it.array, aL = this.fl.it.array;
    for (let j = cj - ri; j <= cj + ri; j++) for (let i = ci - ri; i <= ci + ri; i++) {
      if (i < 0 || j < 0 || i >= n || j >= n) continue;
      const k = j * n + i, dens = this.td[k];
      const x0 = -H0 + i * T, z0 = -H0 + j * T;
      const dx = Math.max(Math.abs(cx - (x0 + T / 2)) - T / 2, 0), dz = Math.max(Math.abs(cz - (z0 + T / 2)) - T / 2, 0);
      const d = Math.hypot(dx, dz);
      if (d > R1) continue;
      sph.center.set(x0 + T / 2, this.th[k] + 0.5, z0 + T / 2);
      if (!frustum.intersectsSphere(sph)) continue;
      if (dens > 0.02) {
        if (d < Q.grassR0 && nN < this.gNear.cap) { aN[nN * 2] = x0; aN[nN * 2 + 1] = z0; nN++; triN += dens; }
        else if (d >= Q.grassR0 - 8 && nF < this.gFar.cap) { aF[nF * 2] = x0; aF[nF * 2 + 1] = z0; nF++; triF += dens; }
      }
      if (this.tf[k] > 0.02 && d < Q.flowerR && nFl < this.fl.cap) { aL[nFl * 2] = x0; aL[nFl * 2 + 1] = z0; nFl++; triFl += Math.min(1, this.tf[k] * 1.4); }
    }
    this.gNear.mesh.geometry.instanceCount = nN; this.gNear.it.needsUpdate = true;
    this.gFar.mesh.geometry.instanceCount = nF; this.gFar.it.needsUpdate = true;
    this.fl.mesh.geometry.instanceCount = nFl; this.fl.it.needsUpdate = true;
    this.viewGrass = triN * this.gNear.tris + triF * this.gFar.tris + triFl * this.fl.tris;
  }

  // ---------------------------------------------------------------- trees, rocks, ferns, reeds... with the valley's kits
  async makeKinds(progress) {
    const Q = this.Q, D = Q.detail, mat = this.propMaterial(), H0 = this.HALF, S = this.SIZE;
    const CELL = this.CELL = 40, CN = this.CN = Math.ceil(S / CELL);
    const defs = [
      { name: 'oak', lods: G.oakLODs(D), dist: Q.treeD, solid: 0.5, h: 14 },
      { name: 'birch', lods: G.birchLODs(D), dist: Q.treeD, solid: 0.3, h: 14 },
      { name: 'willow', lods: G.willowLODs(D), dist: Q.treeD, solid: 0.6, h: 9 },
      { name: 'pine', lods: G.pineLODs(D), dist: Q.treeD, solid: 0.45, h: 14 },
      { name: 'cap', lods: G.giantShroomLODs(D), dist: Q.treeD, solid: 0.8, h: 9 },
      { name: 'rock', lods: G.rockLODs(), dist: [Q.treeD[0] * 0.7, Q.treeD[1], Q.treeD[2]], solid: 1.3, h: 3 },
      { name: 'bush', lods: G.bushLODs(D), dist: [Q.treeD[0] * 0.6, Q.treeD[1] * 0.7, Q.treeD[2] * 0.5], h: 2 },
      { name: 'crystal', lods: G.crystalLODs(), dist: [Q.treeD[0], Q.treeD[2] * 0.6], h: 3 },
      { name: 'fern', lods: G.fernLODs(D), dist: [Q.smallD * 0.5, Q.smallD], h: 1.5 },
      { name: 'shroom', lods: G.shroomClusterLODs(), dist: [Q.smallD * 0.5, Q.smallD], h: 1 },
      { name: 'lily', lods: G.lilyLODs(), dist: [Q.smallD * 0.6, Q.smallD * 1.3], h: 1 },
      { name: 'reed', lods: reedLODs(D), dist: [Q.smallD * 0.6, Q.smallD * 1.4], h: 2.2 },
    ];
    // the place's own kits (reed beds and peat banks in the fen, ruins in the Heartwood...): each brings its geometry
    // per level of detail, and its own material when it is a baked model
    const own = this.place && this.place.kinds ? this.place.kinds(Q) : [];
    for (const d of own) defs.push(d);
    // the trees get one more, very light level: a few triangles each out to FAR metres, so the forest on the far side of
    // the crater still stands (the valley, being smaller, lets the night haze hide its far trees instead)
    const FAR = Q.treeD[2] * 2.6;
    for (const d of defs) if (FARTREE[d.name]) { d.lods = [...d.lods, FARTREE[d.name]()]; d.dist = [...d.dist, FAR]; }
    const K = this.kinds = {};
    for (const d of defs) { const kind = { ...d, items: [], geos: d.lods.map(b => b.build()) }; kind.tris = kind.geos.map(g => g.userData.tris ?? (g.index ? g.index.count / 3 : 0)); K[d.name] = kind; }
    const R = rng(4321);
    // (lands8) a place may keep only a share of some of the valley's own kinds (no ferns on the snow): place.valleyK
    const VK = this.place && this.place.valleyK;
    const add = (name, x, z, s, rot) => { if (VK && VK[name] !== undefined && R() >= VK[name]) return; const y = this.h(x, z); K[name].items.push([x, y, z, rot ?? R() * 6.283, s]); };
    const SP = this.SPAWN, clear = (x, z, r) => Math.hypot(x - SP.x, z - SP.z) < r || this.sites.some(t => Math.hypot(x - t.x, z - t.z) < t.r + r * 0.25);
    // trees on a jittered grid, by the map's forest; pines on the high and steep ground, willows by the water
    const TS = 7.5;
    for (let z = -H0 + 4; z < H0 - 4; z += TS) for (let x = -H0 + 4; x < H0 - 4; x += TS) {
      const px = x + (R() - 0.5) * TS * 0.9, pz = z + (R() - 0.5) * TS * 0.9;
      const wd = this.wallDist(px, pz); if (wd < -260) continue;
      const h = this.h(px, pz), sd = this.shoreAt(px, pz), f = this.b(px, pz, 1), rock = this.b(px, pz, 3);
      if (h < this.wlAt(px, pz) + 0.6 || sd < 3 || rock > 0.65 || clear(px, pz, 24) || this.b2(px, pz, 2) > 0.5) continue;
      if (this.place && this.place.tree && !this.place.tree(this, px, pz, h, sd, R)) continue;  // the place may thin its trees
      const w = this.weights(px, pz);
      const p = (f * 0.8 + 0.025) * (wd < WALL.outer ? 0.6 : 1) * (this.place && this.place.treeK ? this.place.treeK : 1);
      if (R() > p) continue;
      const glade = noise(px * 0.006 + 200, pz * 0.006 - 50);
      let sp;
      if (sd < 22 && R() < 0.55) sp = 'willow';
      else if (w.pine > w.leafy || h > 140 || wd < 140) sp = R() < 0.92 ? 'pine' : 'birch';
      else if (glade > 0.7 && R() < 0.35) sp = 'cap';
      else sp = noise(px * 0.01 - 70, pz * 0.01) > 0.55 ? 'birch' : 'oak';
      if (this.place && this.place.species) sp = this.place.species(this, px, pz, sp, w, sd, R) || sp;
      add(sp, px, pz, (0.75 + R() * 0.6) * (this.place && this.place.treeScale ? this.place.treeScale(sp, R) : 1));
    }
    await progress('Thickening the crater wall', 0.7);
    // the wall on foot: pines too thick to pass, rocks and brush between them, all along the border (a place with its
    // own wall from the edges' wall kit builds that instead: game/src/regions/edge.js)
    const WS = 3.4;
    if (!this.place) for (let z = -H0; z < H0; z += WS) for (let x = -H0; x < H0; x += WS) {
      const px = x + R() * WS, pz = z + R() * WS, wd = this.wallDist(px, pz);
      if (wd > WALL.inner || wd < WALL.outer) continue;
      if (this.h(px, pz) < this.wlAt(px, pz) + 0.6 || this.shoreAt(px, pz) < 3) continue;
      const r = R(), k = smooth(WALL.inner, WALL.stop + 6, wd);
      if (r < 0.62 * k) add('pine', px, pz, 0.8 + R() * 0.55);
      else if (r < 0.8 * k) add('rock', px, pz, 0.9 + R() * 1.6);
      else if (r < 0.92 * k) add('bush', px, pz, 0.8 + R() * 0.6);
    }
    await progress('Scattering stones and ferns', 0.75);
    for (let z = -H0; z < H0; z += 13) for (let x = -H0; x < H0; x += 13) {
      const px = x + R() * 13, pz = z + R() * 13, rock = this.b(px, pz, 3);
      if (this.wallDist(px, pz) < -150 || this.shoreAt(px, pz) < -2 || clear(px, pz, 18)) continue;
      const sd = this.shoreAt(px, pz);
      if (R() < 0.05 + rock * 0.6 + (sd < 6 ? 0.15 : 0)) add('rock', px, pz, 0.5 + R() * R() * 2.6);
      else if (R() < 0.12 * (1 - this.b(px, pz, 1)) && sd > 2) add('bush', px, pz, 0.7 + R() * 0.7);
      if (R() < 0.012 + rock * 0.03) add('crystal', px + 3, pz, 0.6 + R() * 0.9);
    }
    for (let z = -H0; z < H0; z += 3.2) for (let x = -H0; x < H0; x += 3.2) {
      const px = x + R() * 3.2, pz = z + R() * 3.2; if (this.wallDist(px, pz) < -30) continue;
      const sd = this.shoreAt(px, pz);
      if (sd < 0) { if (sd > -30 && sd < -2.5 && R() < (0.05 * smooth(-30, -8, sd) + 0.02) * (this.place && this.place.lilyK !== undefined ? this.place.lilyK : 1)) K.lily.items.push([px, this.wlAt(px, pz), pz, R() * 6.28, 0.8 + R() * 0.5]); continue; }
      const h = this.h(px, pz), f = this.b(px, pz, 1);
      if (h < this.wlAt(px, pz) + 0.4 || clear(px, pz, 14)) continue;
      const r = R();
      if (r < f * 0.32) add('fern', px, pz, 0.7 + R() * 0.8);
      else if (r < f * 0.32 + 0.012 + f * 0.04) add('shroom', px, pz, 0.8 + R() * 0.9);
    }
    // reeds: in clumps along the shore, from the shallows up onto the bank
    for (let z = -H0; z < H0; z += 1.7) for (let x = -H0; x < H0; x += 1.7) {
      const px = x + R() * 1.7, pz = z + R() * 1.7, sd = this.shoreAt(px, pz);
      if (sd < -4 || sd > 2.5) continue;
      if (clear(px, pz, 9) || this.wallDist(px, pz) < -15) continue;
      const patch = smooth(0.4, 0.62, noise(px * 0.045 + 11, pz * 0.045));
      if (R() < patch * 0.7 * (this.place && this.place.reedK !== undefined ? this.place.reedK : 1)) K.reed.items.push([px, Math.max(this.h(px, pz), this.wlAt(px, pz) - 0.6), pz, R() * 6.28, 0.7 + R() * 0.6]);
    }
    // the place's own scattering (its kits, and anything of the valley's it wants more of)
    if (this.place && this.place.scatter) { await progress('Laying out ' + (this.place.scatterLabel || 'the land'), 0.8); this.place.scatter(this, K, R, { add, clear }); }
    // cells + matrices + meshes (as in the valley)
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
    const CAPS = this.Q.caps;
    for (const kind of Object.values(K)) {
      const n = kind.items.length;
      kind.mats = new Float32Array(n * 16); kind.pos = new Float32Array(n * 4);
      kind.cells = Array.from({ length: CN * CN }, () => []);
      kind.items.forEach((it, i) => {
        const [x, y, z, rot, s] = it;
        const sink = kind.sink !== undefined ? kind.sink : (kind.name === 'reed' || kind.name === 'lily' ? 0 : 0.15);
        q.setFromEuler(e.set(0, rot, 0)); m4.compose(pv.set(x, y - sink * s, z), q, sv.set(s, s, s)); m4.toArray(kind.mats, i * 16);
        kind.pos.set([x, y, z, s], i * 4);
        const cx = Math.min(CN - 1, Math.max(0, Math.floor((x + H0) / CELL))), cz = Math.min(CN - 1, Math.max(0, Math.floor((z + H0) / CELL)));
        kind.cells[cz * CN + cx].push(i);
      });
      kind.cells = kind.cells.map(a => Int32Array.from(a));
      kind.meshes = kind.geos.map((g, l) => {
        const cap = l === 3 ? CAPS[2] * 3 : (CAPS[l] ?? CAPS[CAPS.length - 1]);
        const mesh = new THREE.InstancedMesh(g, kind.material ? kind.material(l) : mat, Math.max(1, Math.min(n, kind.cap ? kind.cap[l] ?? cap : cap)));
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; mesh.frustumCulled = false;
        this.scene.add(mesh); return mesh;
      });
    }
    this.cellH = new Float32Array(CN * CN * 2);
    for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) {
      let lo = 1e9, hi = -1e9;
      for (let a = 0; a <= 4; a++) for (let c = 0; c <= 4; c++) { const hh = this.h(-H0 + (i + a / 4) * CELL, -H0 + (j + c / 4) * CELL); lo = Math.min(lo, hh); hi = Math.max(hi, hh); }
      this.cellH[(j * CN + i) * 2] = Math.min(lo, this.wlAt(-H0 + (i + 0.5) * CELL, -H0 + (j + 0.5) * CELL)); this.cellH[(j * CN + i) * 2 + 1] = hi;
    }
    const maxR = Math.ceil(Math.max(...Object.values(K).map(k => k.dist[k.dist.length - 1])) / CELL) + 1;
    const offs = [];
    for (let j = -maxR; j <= maxR; j++) for (let i = -maxR; i <= maxR; i++) if (Math.hypot(i, j) <= maxR + 0.5) offs.push([i, j, Math.hypot(i, j)]);
    offs.sort((a, b) => a[2] - b[2]);
    this.offs = offs;
  }

  updateKinds(cam, frustum) {
    const CELL = this.CELL, CN = this.CN, H0 = this.HALF, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
    const ci = Math.floor((cx + H0) / CELL), cj = Math.floor((cz + H0) / CELL);
    const box = this._box || (this._box = new THREE.Box3()), sph = this._sp || (this._sp = new THREE.Sphere());
    let view = 0;
    for (const kind of Object.values(this.kinds)) {
      const D = kind.dist, maxD = D[D.length - 1], maxD2 = maxD * maxD, nL = kind.meshes.length;
      const counts = new Array(nL).fill(0), arrs = kind.meshes.map(m => m.instanceMatrix.array), caps = kind.meshes.map(m => m.instanceMatrix.count);
      const d2s = D.map(d => d * d);
      for (const [oi, oj, od] of this.offs) {
        if ((od - 1.5) * CELL > maxD) break;
        const i = ci + oi, j = cj + oj;
        if (i < 0 || j < 0 || i >= CN || j >= CN) continue;
        const list = kind.cells[j * CN + i];
        if (!list.length) continue;
        const x0 = -H0 + i * CELL, z0 = -H0 + j * CELL, ch = (j * CN + i) * 2;
        box.min.set(x0 - 6, this.cellH[ch] - 2, z0 - 6); box.max.set(x0 + CELL + 6, this.cellH[ch + 1] + kind.h * 1.6, z0 + CELL + 6);
        if (!frustum.intersectsBox(box)) continue;
        for (let t = 0; t < list.length; t++) {
          const idx = list[t], P = kind.pos, px = P[idx * 4], py = P[idx * 4 + 1], pz = P[idx * 4 + 2], s = P[idx * 4 + 3];
          const dx = px - cx, dy = py - cy, dz = pz - cz, d2 = dx * dx + dy * dy * 0.3 + dz * dz;
          if (d2 > maxD2) continue;
          let l = 0; while (l < nL - 1 && d2 > d2s[l]) l++;
          if (l < 2 || nL === 2) { sph.center.set(px, py + kind.h * 0.5 * s, pz); sph.radius = kind.h * 0.7 * s + 1; if (!frustum.intersectsSphere(sph)) continue; }
          if (counts[l] >= caps[l]) continue;
          arrs[l].set(kind.mats.subarray(idx * 16, idx * 16 + 16), counts[l] * 16);
          counts[l]++;
        }
      }
      kind.meshes.forEach((m, l) => { m.count = counts[l]; m.instanceMatrix.needsUpdate = true; view += counts[l] * kind.tris[l]; });
      kind.view = counts;
    }
    this.viewProps = view;
  }

  collide(p, r) {
    if (this.place && this.place.collide) this.place.collide(this, p, r);   // the place's own solid things (the ruins' walls)
    if (this.wallDist(p.x, p.z) < WALL.inner + 2) return;      // in the wall's band only the wind holds a witch back
    const CELL = this.CELL, CN = this.CN, H0 = this.HALF;
    const ci = Math.floor((p.x + H0) / CELL), cj = Math.floor((p.z + H0) / CELL);
    for (const kind of Object.values(this.kinds)) {
      if (!kind.solid) continue;
      for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
        if (i < 0 || j < 0 || i >= CN || j >= CN) continue;
        for (const idx of kind.cells[j * CN + i]) {
          const P = kind.pos, dx = p.x - P[idx * 4], dz = p.z - P[idx * 4 + 2], rr = kind.solid * P[idx * 4 + 3] + r;
          const d2 = dx * dx + dz * dz;
          if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), k = (rr - d) / d; p.x += dx * k; p.z += dz * k; }
        }
      }
    }
  }

  // the region's triangles at full detail, counted as the valley counts its own (docs/design.md, Budget)
  count() {
    let total = this.terrainTris; const per = {};
    for (const [name, k] of Object.entries(this.kinds)) { per[name] = k.items.length; total += k.items.length * k.tris[0]; }
    let gsum = 0, fsum = 0; for (let i = 0; i < this.td.length; i++) { gsum += this.td[i]; fsum += Math.min(1, this.tf[i] * 1.4); }
    const grassBlades = gsum * this.Q.grassNear, flowers = fsum * this.Q.flowers;
    total += grassBlades * 5 + flowers * 8;
    const extra = this.place && this.place.extraTris ? this.place.extraTris(this) : 0; total += extra;   // the place's own things beyond its kinds (the Heartisle's altar, statues, braziers)
    this.stats = { extra, world: total, per, grassBlades, flowers, terrain: this.terrainTris, props: total - this.terrainTris - grassBlades * 5 - flowers * 8,
      trees: ['oak', 'birch', 'willow', 'pine', 'cap'].reduce((a, n) => a + this.kinds[n].items.length, 0) };
  }

  // checks against the map: the lake's area and the ridge's height, cut versus map (metres and square kilometres)
  measure() {
    const N = this.N, st = this.STEP; let lake = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -this.HALF + i * st, z = -this.HALF + j * st; if (this.HM[j * N + i] < this.wlAt(x, z) && this.BM2[(j * N + i) * 4 + 2] > 127 && this.wallDist(x, z) > 0) lake++; }
    const P = this.D.border, ridge = [];
    for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], L = Math.hypot(bx - ax, bz - az); for (let t = 0; t < L; t += 10) { const x = ax + (bx - ax) * t / L, z = az + (bz - az) * t / L; ridge.push(this.h(x, z) - this.wlAt(x, z)); } }
    ridge.sort((a, b) => a - b);
    // the cut's shape against the map's, square by square (40 m), on land inside the border
    const C = this.D.coarse; let se = 0, n = 0;
    for (let j = 0; j < C.n; j++) for (let i = 0; i < C.n; i++) {
      const cx = C.x0 + i * C.step, cz = C.z0 - j * C.step;
      if (this.cK[j * C.n + i] === 2 || this.cK[j * C.n + i] === 0 || this.wallDist(cx, cz) < 20) continue;
      let s = 0, m = 0; for (let b = -12; b <= 12; b += 3) for (let a = -12; a <= 12; a += 3) { s += this.h(cx + a * 1.6, cz + b * 1.6); m++; }
      const d = s / m - this.cH[j * C.n + i]; se += d * d; n++;
    }
    let area = 0; const E = this.EG; for (const v of this.EF) if (v > 0) area += E * E;
    return { lakeKm2: lake * st * st / 1e6, ridgeMedian: ridge[ridge.length >> 1], ridgeHighest: ridge[ridge.length - 1], ridgeLowest: ridge[0], shapeRms: Math.sqrt(se / Math.max(1, n)), areaKm2: area / 1e6 };
  }
}

// distance to the shore on the fine grid (two-pass chamfer), in metres: + on land, - in the water
function shoreDistance(water, N, step) {
  const INF = 1e9, d = new Float32Array(N * N), a = 1, b = Math.SQRT2;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, w = water[k];
    const edge = (i > 0 && water[k - 1] !== w) || (i < N - 1 && water[k + 1] !== w) || (j > 0 && water[k - N] !== w) || (j < N - 1 && water[k + N] !== w);
    d[k] = edge ? 0.5 : INF;
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i; let v = d[k];
    if (i > 0) v = Math.min(v, d[k - 1] + a);
    if (j > 0) { v = Math.min(v, d[k - N] + a); if (i > 0) v = Math.min(v, d[k - N - 1] + b); if (i < N - 1) v = Math.min(v, d[k - N + 1] + b); }
    d[k] = v;
  }
  for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) {
    const k = j * N + i; let v = d[k];
    if (i < N - 1) v = Math.min(v, d[k + 1] + a);
    if (j < N - 1) { v = Math.min(v, d[k + N] + a); if (i < N - 1) v = Math.min(v, d[k + N + 1] + b); if (i > 0) v = Math.min(v, d[k + N - 1] + b); }
    d[k] = v;
  }
  for (let k = 0; k < N * N; k++) d[k] = Math.min(d[k], 5000) * step * (water[k] ? -1 : 1);
  return d;
}

// the far trees: a cone or a rounded crown of a few triangles, coloured like the full tree
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const FARTREE = {
  pine: () => { const b = new G.B(); G.lathe(b, V3(0, 1.2, 0), [[3.9, 0], [2.6, 4.5], [1.4, 8.5], [0.02, 12.6]], 5, () => G.C('#1f4a43'), null, 0); return b; },
  oak: () => { const b = new G.B(); G.cyl(b, V3(0, 0, 0), V3(0, 4, 0), 0.4, 0.3, 3, G.C('#2a2030')); G.blob(b, V3(0, 7.5, 0), 4.6, 0, G.C('#41735a'), 0, 0, 0.2, V3(1, 0.8, 1)); return b; },
  birch: () => { const b = new G.B(); G.cyl(b, V3(0, 0, 0), V3(0, 6, 0), 0.22, 0.15, 3, G.C('#d9d2dc')); G.blob(b, V3(0, 9.5, 0), 3.2, 0, G.C('#6e5a8a'), 0, 0, 0.2, V3(1, 1.2, 1)); return b; },
  willow: () => { const b = new G.B(); G.blob(b, V3(0, 5, 0), 4.2, 0, G.C('#5f8a45'), 0, 0, 0.2, V3(1.1, 0.9, 1.1)); return b; },
  cap: () => { const b = new G.B(); G.lathe(b, V3(0, 6, 0), [[0.1, 1.4], [4.2, 0.2], [0.1, -0.4]], 6, () => G.C('#6b3fb0'), () => 0.4, 0); return b; },
};

// reeds and cattails, in the valley's kit style (vertex colour, glow, sway)
export function reedLODs(D, seed = 131) {
  const cols = ['#4c7a3a', '#5f8a42', '#3e6a3a', '#7a8a4a'].map(G.C), head = G.C('#5a3a28');
  return [0, 1].map(lod => {
    const b = new G.B(), R = rng(seed), n = lod ? 7 : Math.max(12, Math.round(D.fernLeaflets * 1.8));
    for (let k = 0; k < n; k++) {
      const a = R() * 6.283, r = R() * 0.45, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1.2 + R() * 1.1, lean = (R() - 0.5) * 0.35, la = R() * 6.283;
      const col = cols[Math.floor(R() * cols.length)], w = 0.035 + R() * 0.02, segs = lod ? 1 : 3;
      const P = t => new THREE.Vector3(x + Math.cos(la) * lean * t * t * h, t * h, z + Math.sin(la) * lean * t * t * h);
      const side = new THREE.Vector3(-Math.sin(la + 1.2), 0, Math.cos(la + 1.2)), up = new THREE.Vector3(0, 1, 0);
      let prev = null;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs, p = P(t), ww = w * (1 - t * 0.85);
        const i0 = b.v(p.clone().addScaledVector(side, -ww), up, col, 0, t * 0.8), i1 = b.v(p.clone().addScaledVector(side, ww), up, col, 0, t * 0.8);
        if (prev) { b.tri(prev[0], i0, prev[1]); b.tri(prev[1], i0, i1); }
        prev = [i0, i1];
      }
      if (k % 3 === 0) { const t0 = 0.72, p0 = P(t0), p1 = P(t0 + 0.14); G.cyl(b, p0, p1, 0.045, 0.04, lod ? 3 : 6, head, 0, 0.6, 0.7); }
    }
    return b;
  });
}

function toHalf(f) { const o = new Uint16Array(f.length); for (let i = 0; i < f.length; i++) o[i] = THREE.DataUtils.toHalfFloat(f[i]); return o; }
