// Frostcrown Peaks (region 8, Chapter VIII: Crown of Frost): the snowfield high in the north-east peaks, 1.9 to 2.6 km
// up on the map, cut along its own snow line. The wall from the edges' wall kit (game/src/edges/places.js: crevasses,
// seracs of blue ice, a whiteout that drives you back), the snow itself (wind-carved drifts and sastrugi, blue ice where
// it is steep, bare rock where the map has rock), frost-rimed heather where the wind has scoured the snow thin, and its
// kits (game/src/kits/frost/). Dry: no still water anywhere.
import { PLACES } from '../../edges/places.js';
import { FARLAND } from '../../edges/farland_frostcrown.js';
import ICEBLOCK from '../../edges/bake/iceblock.baked.js';
import { SHAPES } from '../../edges/wallkit.js';
import { fbm, noise, smooth } from '../../noise.js';
import { FROSTCROWN as PHOTO } from '../../kits/tex/ground.js';
import { groundTexture, drySpawn, dryStops, grassLook } from '../../kits/dry/index.js';
import { frostKinds, frostScatter } from '../../kits/frost/index.js';

const HOAR = 0.9;                                                  // the hoarfrost's density on open snow (the budget lever)
const P = PLACES.frostcrown, CREV = P.walls.find(L => L.shape === 'crevasse');
const WA = 0.62, WC = Math.cos(WA), WS = Math.sin(WA);           // the prevailing wind (the drifts and sastrugi lie along it)
// the snow's own shape: long drifts lying along the wind, sastrugi (sharp wind-cut ridges) across them, the snow
// smoothing the map's crags where it lies deep
function snowShape(x, z) {
  const u = x * WC + z * WS, v = -x * WS + z * WC;
  const drift = (fbm(u * 0.004, v * 0.012, 3)) * 2.4;                                         // long, low drifts
  const sv = v * 0.21 + 1.8 * noise(u * 0.02, v * 0.02), sf = sv - Math.floor(sv);            // sastrugi: a sharp crest, a long gentle back
  const sas = (sf < 0.25 ? sf / 0.25 : 1 - (sf - 0.25) / 0.75) * 0.32 * smooth(0.35, 0.7, noise(u * 0.012 + 4, v * 0.03));
  return drift + sas;
}
// where the white heather grows (the wind has scoured the snow thin): 0 hoarfrost .. 1 heather
function heatherAt(w, x, z) { return smooth(0.2, 0.45, smooth(0.55, 0.78, noise(x * 0.008 + 13, z * 0.008 - 5) * 0.6 + fbm(x * 0.03, z * 0.03, 2) * 0.5 + w.rock * 0.5)); }
// the crevasse field: one stretch of the snowfield where the ice is cracked across its flow (the "crevasse bridges"
// of the lore), away from the start and the ruins; 0 (none) to 1 (the middle of a crack)
let FIELD = null;
function crevAt(x, z) {
  if (!FIELD) return 0;
  const k = smooth(0.32, 0.5, noise(x * 0.0024 + 5.3, z * 0.0024 + 1.7)) * smooth(260, 340, Math.hypot(x - FIELD.sx, z - FIELD.sz)) * smooth(110, 170, FIELD.world.wallDist(x, z));
  if (k <= 0) return 0;
  for (const t of FIELD.world.sites) if (Math.hypot(x - t.x, z - t.z) < t.r + 70) return 0;
  const u = x * WC + z * WS, v = -x * WS + z * WC, r = Math.abs(noise(u * 0.004 + 3, v * 0.021) * 2 - 1 + 0.08 * noise(u * 0.05, v * 0.05));
  return k * (1 - smooth(0.035, 0.085, r));
}
export default {
  ...P,
  crevAt,
  crevWall: (world, x, z) => CREV ? Math.min(1, -SHAPES.crevasse(world.edgeD(x, z), x, z, CREV) / CREV.depth * 1.4) : 0,
  farland: FARLAND,
  dry: true,
  pieces: { iceblock: { tall: 9.5, solid: 3.5, wide: 10, baked: ICEBLOCK } },
  ground(world, x, z, h, L, sd, w, slope) {
    const snow = Math.min(1, w.snow + w.rock * 0.35), steep = smooth(0.45, 1.0, slope || 0);
    // deep snow lies smooth: the map's own shape with the snow's drifts, the valley's crags only where it is steep
    const soft = snow * (1 - steep);
    h = h * (1 - soft * 0.8) + (world.mapH(x, z) + snowShape(x, z)) * soft * 0.8;
    // the wall: crevasses (the edges' wall kit, placed by the distance to the wall)
    if (CREV) h += SHAPES.crevasse(world.edgeD(x, z), x, z, CREV);
    // the crevasse field: cracks 14 m deep (a Moonleap gets you out)
    if (!FIELD && world.D.spawn) FIELD = { world, sx: world.D.spawn.x, sz: world.D.spawn.z };
    h -= 14 * crevAt(x, z);
    return h;
  },
  // what covers the ground: snow (sand channel B2.a), rock where it is steep or the map has rock (B.a), frost-rimed
  // heather (B.r, the grass) where the wind has scoured the snow thin: on ridges, near rock, in patches
  // two covers (the grass channel is how thick, the forest channel, unused here, which): the snow's own crust of
  // hoarfrost feathers, short and glittering, on all the open snow; the white heather, frost-rimed, where the wind has
  // scoured the snow thin (on ridges, near rock, in patches)
  grassKind(w, x, z, h, slope) {
    const hth = heatherAt(w, x, z);
    return (HOAR * smooth(0.3, 0.6, noise(x * 0.05 + 2, z * 0.05) * 0.5 + 0.5) * Math.min(1, w.snow + w.rock * 0.7) * (1 - smooth(0.45, 0.75, slope))) * (1 - hth) + (0.9 + 0.1 * hth) * (1 - smooth(0.6, 0.95, slope)) * hth;
  },
  paint(world, x, z, h, slope, sd, w, BM, BM2, o) {
    const steep = smooth(0.55, 1.1, slope), crev = Math.min(1, (CREV ? -SHAPES.crevasse(world.edgeD(x, z), x, z, CREV) / 3 : 0) + crevAt(x, z) * 2);
    const rock = Math.max(w.rock * 0.85 * smooth(0.25, 0.6, slope + 0.2 * noise(x * 0.02, z * 0.02)), steep * 0.9);
    BM[o + 1] = heatherAt(w, x, z) * 255; BM[o + 2] = 0; BM[o + 3] = rock * 255;   // (the forest channel: which cover)
    BM[o] = BM[o] * (1 - crev);
    BM2[o + 3] = Math.min(1, w.snow + w.rock * 0.4) * (1 - steep * 0.5) * 255;   // snow
    BM2[o] = 0; BM2[o + 1] = crev * 255;                                         // (gravel channel: the crevasses' blue)
  },
  terrain: {
    uniforms: { uGround: { value: groundTexture(PHOTO.url) } },
    decl: 'uniform sampler2D uGround;',
    // snow from the snow photo's light and dark at two scales; blue where it is in shadow and in the crevasses; rock
    // from the cliff photo; ice where snow lies steep
    glsl: `{ vec3 p1=texture2D(uGround,vW.xz/7.3).rgb, p2=texture2D(uGround,vW.xz/37.+0.31).rgb; float pf=1.-fd*0.75;
      float sn=b2.a, rk=b.a, cv=b2.g, sh=(p1.r-0.5)*0.55*pf+(p2.r-0.5)*0.6;
      vec3 snowc=mix(vec3(0.26,0.29,0.37),vec3(0.36,0.39,0.47),n2)*(1.+sh*0.4);
      snowc=mix(snowc,vec3(0.16,0.22,0.36),(1.-smoothstep(0.55,0.95,n.y))*0.55);      // wind-blown slopes: bluer
      vec3 icec=mix(vec3(0.05,0.13,0.24),vec3(0.13,0.26,0.4),p1.g)*(0.8+0.4*n3);
      vec3 rockc=mix(vec3(0.055,0.055,0.07),vec3(0.15,0.145,0.17),p1.b*0.8+n3*0.3)*(0.85+0.3*p2.b);
      vec3 s=mix(snowc,icec,smoothstep(0.62,0.38,n.y)*0.8);
      c=mix(s,rockc,rk*(1.-sn*0.35));
      c=mix(c,rockc*0.6+vec3(0.,0.012,0.03),clamp(rk-sn,0.,1.)*0.3);
      c=mix(c,vec3(0.01,0.05,0.13),cv*0.85); }`,
    // moonlight glinting off the snow's crystals, close by
    lit: `{ float sn=b2.a*(1.-b.a); vec2 q=floor(vW.xz*5.), f=fract(vW.xz*5.)-0.5-0.3*(vec2(hash12(q+3.),hash12(q+7.))-0.5);
      float g=step(0.975,hash12(q))*smoothstep(0.09,0.0,length(f))*(1.-smoothstep(4.,22.,distance(vW,uCam)));
      float sp=pow(max(dot(reflect(-uMoonDir,n),v),0.),3.);
      col+=vec3(0.75,0.82,1.)*g*(0.4+sp)*1.6*sn+vec3(0.22,0.25,0.35)*pow(max(dot(reflect(-uMoonDir,n),v),0.),12.)*sn*0.35; }`,
  },
  grassLook: world => grassLook(world, { root: [0.16, 0.16, 0.21], tipA: [[0.4, 0.44, 0.56], [0.56, 0.6, 0.72]], tipB: [[0.13, 0.08, 0.11], [0.22, 0.15, 0.19]], height: 0.22, width: 0.62,
    hg: 'mix(0.16,0.75,b.g)', mix: 'b.g*(0.6+0.4*step(0.3,r2))' }),
  grassK: () => 1,
  treeK: 0, tree: () => false,                        // no trees this high
  valleyK: { fern: 0, shroom: 0, bush: 0, crystal: 0, rock: 0 },
  kinds: Q => frostKinds(Q),
  scatter: (world, K, R, f) => frostScatter(world, K, R, f),
  scatterLabel: 'the drifts and the ice',
  spawn: world => drySpawn(world, { score: (x, z) => -0.002 * world.h(x, z) }),
  benchStops: world => dryStops(world, { spawn: 'Start, on the snowfield', middle: 'The deep snowfield', shore: 'Across the snow, looking back', crest: 'High on the peaks, looking in', air: 'In the air over the peaks' }),
  storm: { from: 0.88, to: 1.0, thick: 5, col: [0.5, 0.54, 0.64], mix: 0.85 },
  pushNote: 'The whiteout drives you back.',
  mapColour(world, x, z, c) { const sn = world.b2(x, z, 3), rk = world.b(x, z, 3), m = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    return m(m([206, 214, 232], [120, 118, 134], rk), [70, 110, 160], world.b2(x, z, 1) * 0.8).map((v, i) => v * (0.85 + 0.15 * sn)); },
  where(world, p) {
    const e = world.edgeD(p.x, p.z);
    if (e > 0.9) return 'In the whiteout';
    for (const t of world.sites) if (Math.hypot(p.x - t.x, p.z - t.z) < t.r + 12) return t.name;
    return world.b(p.x, p.z, 3) > 0.5 ? 'On the rock' : world.slopeAt(p.x, p.z) > 0.6 ? 'On the ice' : 'On the snowfield';
  },
};
