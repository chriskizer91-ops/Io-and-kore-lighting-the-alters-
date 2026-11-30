// The Glass Desert (region 10, Chapter X: The Hourglass): open desert ringed by red mesas, where long stretches of the
// dunes are glass: the First Coven burned the first Gnaw here and the sand melted. The wall from the edges' wall kit
// (game/src/edges/places.js: a wall of sandstorm that walks you back out), the sand itself (dunes lying across the
// wind, a gentle back and a steep slip face, ripples on them), the glass (dark, glossy, catching the moon), the Old
// Burn (a crater of black glass, the first war's scar), dry tufts, and its kits (game/src/kits/glass/). Dry.
import * as THREE from 'three';
import { PLACES } from '../../edges/places.js';
import { FARLAND } from '../../edges/farland_glass.js';
import { fbm, noise, smooth } from '../../noise.js';
import { GLASS as PHOTO } from '../../kits/tex/ground.js';
import { groundTexture, drySpawn, dryStops, grassLook } from '../../kits/dry/index.js';
import { glassKinds, glassScatter } from '../../kits/glass/index.js';

const P = PLACES.glass;
const WA = 0.35, WC = Math.cos(WA), WS = Math.sin(WA);                  // the wind the dunes lie across
export const BURN = { x: -700, z: 520, r: 115 };                          // the Old Burn: a crater of black glass
const TUFT = 0.85;                                                        // the tufts' density (the budget lever)
// how much of the ground here is glass (0 sand .. 1 glass): long stretches of fused dunes, and the Old Burn
export function glassAt(x, z) {
  const g = smooth(0.58, 0.66, noise(x * 0.0032 + 41, z * 0.0032 - 13) * 0.75 + fbm(x * 0.01, z * 0.01, 2) * 0.35);
  return Math.max(g, 1 - smooth(BURN.r * 0.95, BURN.r * 1.35, Math.hypot(x - BURN.x, z - BURN.z)));
}
// the dunes: transverse ridges across the wind, a long gentle back (stoss) and a steep slip face (lee)
export function duneAt(x, z) {
  const u = x * WC + z * WS, v = -x * WS + z * WC;
  const ph = u / 150 + 0.9 * noise(v * 0.0035, u * 0.0016) + 0.25 * noise(v * 0.012, 7), f = ph - Math.floor(ph);
  const prof = f < 0.82 ? f / 0.82 : 1 - (f - 0.82) / 0.18;                 // 0 at the trough, 1 at the crest
  const amp = 4 + 6 * smooth(0.3, 0.7, noise(v * 0.004 + 3, u * 0.002));
  return (prof * prof * (3 - 2 * prof) - 0.5) * amp;
}
export default {
  ...P,
  farland: FARLAND,
  dry: true,
  pieces: {},
  ground(world, x, z, h, L, sd, w, slope) {
    const open = w.desert * (1 - smooth(0.25, 0.6, slope || 0));
    // the map's own land (it is nearly level) with the dunes on it; fused glass keeps its dune's shape, smoother
    h = h * (1 - open * 0.7) + world.mapH(x, z) * open * 0.7;
    h += duneAt(x, z) * open + fbm(x * 0.05, z * 0.05, 2) * 0.25 * open * (1 - glassAt(x, z));
    // the Old Burn: a bowl of black glass 15 m deep in the middle, a raised rim of splashed glass round it
    const r = Math.hypot(x - BURN.x, z - BURN.z) / BURN.r;
    if (r < 1.8) h += -15 * Math.max(0, 1 - r * r) + 5.5 * Math.exp(-Math.pow((r - 1.02) / 0.16, 2)) * (0.8 + 0.4 * noise(x * 0.05, z * 0.05));
    return h;
  },
  // bunch grass: tufts a metre or two across, in loose stands between the dunes; none on the glass
  grassKind(w, x, z, h, slope) {
    const clump = smooth(0.52, 0.68, noise(x * 0.42, z * 0.42) * 0.75 + noise(x * 1.3 + 7, z * 1.3) * 0.25), stand = smooth(0.3, 0.6, noise(x * 0.012 + 8, z * 0.012));
    return (w.desert + w.mesa * 0.5) * TUFT * (0.25 + 0.75 * stand) * clump * (1 - glassAt(x, z)) * (1 - smooth(0.3, 0.5, slope));
  },
  paint(world, x, z, h, slope, sd, w, BM, BM2, o) {
    const steep = smooth(0.5, 1.0, slope), g = glassAt(x, z) * w.desert * (1 - steep);
    BM[o + 1] = 0; BM[o + 2] = 0; BM[o + 3] = Math.max(steep, w.mesa * 0.8) * 255;
    BM2[o + 3] = Math.min(1, w.desert + w.sand) * 255; BM2[o + 1] = g * 255; BM2[o] = 0;     // sand; the glass (gravel channel)
  },
  terrain: {
    uniforms: { uGround: { value: groundTexture(PHOTO.url) }, uBurn: { value: new THREE.Vector3(BURN.x, BURN.z, BURN.r) }, uWind: { value: new THREE.Vector2(WC, WS) } },
    decl: 'uniform sampler2D uGround; uniform vec3 uBurn; uniform vec2 uWind;',
    // sand from the sand and desert photos, rippled across the wind (the ripples bend the light); the glass dark and
    // coloured in long flows (bottle green, amber, smoke), cracked; the Old Burn black; the mesas' red where it is rock
    glsl: `{ vec3 p1=texture2D(uGround,vW.xz/6.7).rgb, p2=texture2D(uGround,vW.xz/39.+0.53).rgb; float pf=1.-fd*0.75;
      float sa=b2.a, gl=b2.g, rk=b.a;
      float u=dot(vW.xz,uWind), vv=dot(vW.xz,vec2(-uWind.y,uWind.x));
      float rp=sin(u*2.9+vnoise(vec2(vv,u)*0.35)*5.)*(1.-fd)*(1.-gl)*sa;              // ripples
      n=normalize(n+vec3(uWind.x,0.,uWind.y)*rp*0.22);
      vec3 sand=mix(vec3(0.21,0.16,0.095),vec3(0.3,0.235,0.145),n2)*(0.88+0.35*(p1.r-0.5)*pf+0.25*(p2.g-0.5));
      sand=mix(sand,sand*vec3(1.05,0.88,0.75),smoothstep(0.6,0.8,vnoise(vW.xz*0.004)));   // redder sand near the mesas
      float hue=vnoise(vW.xz*0.0045+7.), burn=1.-smoothstep(uBurn.z*0.9,uBurn.z*1.3,distance(vW.xz,uBurn.xy));
      vec3 glc=mix(mix(vec3(0.012,0.04,0.028),vec3(0.06,0.035,0.01),smoothstep(0.35,0.65,hue)),vec3(0.02,0.02,0.026),smoothstep(0.7,0.9,hue));
      glc=mix(glc,vec3(0.006,0.005,0.008),burn);
      glc*=0.75+0.6*p1.b*pf;                                                             // flow lines and cracks (the ice photo)
      vec3 rock=mix(vec3(0.14,0.05,0.03),vec3(0.22,0.1,0.055),p2.r);
      c=mix(mix(rock,sand,sa*(1.-rk*0.7)),glc,gl); }`,
    // the glass: a sharp glint of the moon and a sheen of the sky at a glancing look
    lit: `{ float gl=b2.g; float fr=pow(1.-max(dot(n,v),0.),4.);
      col+=gl*(uFogColor*1.6*fr+MOON*pow(max(dot(reflect(-uMoonDir,n),v),0.),90.)*3.5);
      vec2 q=floor(vW.xz*5.); col+=vec3(0.9,0.85,0.7)*step(0.992,hash12(q))*(1.-fd)*b2.a*(1.-gl)*pow(max(dot(reflect(-uMoonDir,n),v),0.),3.)*1.2; }`,
  },
  grassLook: world => grassLook(world, { root: [0.06, 0.045, 0.025], tipA: [[0.22, 0.17, 0.085], [0.32, 0.25, 0.13]], tipB: [[0.13, 0.13, 0.08], [0.19, 0.18, 0.11]], height: 0.5, width: 0.5 }),
  treeK: 0, tree: () => false,
  valleyK: { fern: 0, shroom: 0, crystal: 0, bush: 0, rock: 0 },
  kinds: Q => glassKinds(Q),
  scatter: (world, K, R, f) => glassScatter(world, K, R, f, { glassAt, duneAt, wind: [WC, WS], burn: (x, z) => 1.5 * (1 - smooth(BURN.r * 0.9, BURN.r * 1.5, Math.hypot(x - BURN.x, z - BURN.z))) }),
  scatterLabel: 'the glass fields',
  spawn: world => drySpawn(world, { score: (x, z) => 2 * glassAt(x, z) }),
  benchStops: world => dryStops(world, { spawn: 'Start, on the sand', middle: 'Among the dunes', shore: 'Across the desert, looking back', crest: 'On a mesa foot, looking in', air: 'In the air over the glass' }),
  storm: { from: 0.86, to: 1.0, thick: 6, col: [0.36, 0.28, 0.17], mix: 0.85 },
  pushNote: 'The sandstorm walks you back out.',
  mapColour(world, x, z, c) { const m = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    return m(m([150, 88, 60], [200, 172, 122], world.b2(x, z, 3) * (1 - world.b(x, z, 3) * 0.7)), [40, 66, 58], world.b2(x, z, 1)); },
  where(world, p) {
    if (world.edgeD(p.x, p.z) > 0.9) return 'In the sandstorm';
    for (const t of world.sites) if (Math.hypot(p.x - t.x, p.z - t.z) < t.r + 12) return t.name;
    if (Math.hypot(p.x - BURN.x, p.z - BURN.z) < BURN.r * 1.2) return 'The Old Burn';
    return glassAt(p.x, p.z) > 0.5 ? 'On the glass' : 'On the sand';
  },
};
