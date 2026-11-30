// The Red Mesas (region 9, Chapter IX: The Third Sun): red stone tablelands cut by deep canyons, the high mesa top at
// about 850 m on the map and the canyon floors 600 m below it. The wall from the edges' wall kit (game/src/edges/
// places.js: canyon walls rising in steps, red rock faces), the stone itself (bedded sandstone breaking in ledges,
// desert varnish streaking the cliffs, bare slickrock on the tops, sand in the washes), dry tufts and scrub, and its
// kits (game/src/kits/mesa/). Dry: no still water anywhere.
import { PLACES } from '../../edges/places.js';
import { FARLAND } from '../../edges/farland_mesas.js';
import ROCKFACE from '../../edges/bake/rockface.baked.js';
import { SHAPES } from '../../edges/wallkit.js';
import { fbm, noise, smooth } from '../../noise.js';
import { MESAS as PHOTO } from '../../kits/tex/ground.js';
import { groundTexture, drySpawn, dryStops, grassLook } from '../../kits/dry/index.js';
import { mesaKinds, mesaScatter } from '../../kits/mesa/index.js';

const TUFT = 1.0;                                                 // the tufts' density (the budget lever)
const P = PLACES.mesas, CANYON = P.walls.find(L => L.shape === 'canyon');
// the beds of the sandstone: a soft bed every 7 to 11 m, worn back into a ledge where the ground is steep
function beds(h, x, z) {
  const t = h / 8.6 + 0.25 * noise(x * 0.004, z * 0.004), f = t - Math.floor(t);
  return (smooth(0.18, 0.32, f) - f) * 8.6 * 0.55;
}
// the sun temple (kits/mesa: TEMPLE) stands on the great altar's site, "The sun temple" in regions.json
export const TEMPLE = { yaw: 0.4, ring: 6.4, top: 1.6 };
const templeSite = world => world.sites && world.sites.find(t => /temple/i.test(t.name));
export default {
  ...P,
  // its standing columns are solid (where they stand: kits/mesa sets world.temple)
  collide(world, p, r) { const T = world.temple; if (!T) return; for (const c of T.cols) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), rr = 0.7 + r; if (d < rr && d > 1e-4 && p.y < c.top) { p.x = c.x + dx / d * rr; p.z = c.z + dz / d * rr; } } },
  farland: FARLAND,
  dry: true,
  pieces: { rockface: { tall: 16, solid: 4.5, wide: 10, low: 4, sink: 8.5, baked: ROCKFACE } },
  ground(world, x, z, h, L, sd, w, slope) {
    const steep = smooth(0.35, 0.9, slope || 0), flat = 1 - smooth(0.08, 0.3, slope || 0);
    // the cliffs break in ledges along the beds; the tops are slickrock, swelling in low domes, with the odd pothole
    h += beds(h, x, z) * steep;
    h += flat * w.mesa * (fbm(x * 0.03, z * 0.03, 3) * 0.9 - 0.9 * smooth(0.72, 0.8, noise(x * 0.06 + 3, z * 0.06)));
    // the canyon floors: a sandy wash, nearly level, with a braided channel
    h += flat * w.desert * (-0.6 * smooth(0.42, 0.5, 1 - Math.abs(noise(x * 0.006 + 9, z * 0.006) * 2 - 1)) + fbm(x * 0.05, z * 0.05, 2) * 0.25);
    // the wall: canyon walls rising in steps toward the border, falling back to the map's land past it (so the far
    // land meets it at its own height)
    if (CANYON) { const d = world.edgeD(x, z); h += SHAPES.canyon(d, x, z, CANYON) * (1 - smooth(1.02, 1.11, d)); }
    // the sun temple's platform: its three steps in the ground itself, so you walk up them (the baked temple stands on
    // them: kits/mesa); its top is 1.6 m over the site, kept clear for the great altar
    const T = templeSite(world);
    if (T) { const c = Math.cos(TEMPLE.yaw), s = Math.sin(TEMPLE.yaw), lx = (x - T.x) * c - (z - T.z) * s, lz = (x - T.x) * s + (z - T.z) * c, q = Math.max(Math.abs(lx), Math.abs(lz));
      if (q < 11) h = Math.max(h, T.h + (q < 7.8 ? 1.6 : q < 9.2 ? 1.1 : q < 10.6 ? 0.55 : 0) - 0.04); }
    return h;
  },
  // bunch grass and scrub tufts: in stands along the canyon floors, in the cracks and hollows of the mesa tops
  grassKind(w, x, z, h, slope) {
    const clump = smooth(0.44, 0.63, noise(x * 0.4, z * 0.4) * 0.75 + noise(x * 1.2 + 7, z * 1.2) * 0.25);
    const k = w.desert * 0.95 + w.mesa * (0.55 + 0.4 * smooth(0.35, 0.6, noise(x * 0.02 + 4, z * 0.02)));
    return TUFT * k * clump * (1 - smooth(0.25, 0.55, slope));
  },
  paint(world, x, z, h, slope, sd, w, BM, BM2, o) {
    const steep = smooth(0.3, 0.8, slope);
    BM[o + 1] = 0; BM[o + 3] = Math.max(steep, w.mesa * 0.7) * 255;
    BM[o + 2] = BM[o + 2] * 0.15;                                                  // a few desert flowers
    BM2[o + 3] = Math.min(1, w.desert + w.sand + 0.25 * (1 - steep) * w.mesa * smooth(0.5, 0.7, noise(x * 0.015, z * 0.015 + 7))) * 255; // sand
    BM2[o] = 0; BM2[o + 1] = 0;
  },
  terrain: {
    uniforms: { uGround: { value: groundTexture(PHOTO.url) } },
    decl: 'uniform sampler2D uGround;',
    // red sandstone in beds (the colour changes bed by bed), desert varnish streaking down the cliffs, pale slickrock
    // on the tops, sand in the washes; the photos (mesa, desert, cliff) for the light and dark
    glsl: `{ vec3 p1=texture2D(uGround,vW.xz/8.1).rgb, p2=texture2D(uGround,vW.xz/43.+0.17).rgb; vec3 pv=texture2D(uGround,vec2(vW.x+vW.z,vW.y*2.2)/23.).rgb; float pf=1.-fd*0.7;
      float rk=b.a, sa=b2.a, st=1.-smoothstep(0.45,0.85,n.y);
      float bed=floor(vW.y/8.6+0.25*vnoise(vW.xz*0.004)); float bh=hash12(vec2(bed,3.1));
      vec3 red=mix(vec3(0.15,0.045,0.025),vec3(0.24,0.09,0.045),bh)*(0.85+0.3*(p1.r-0.5)*pf+0.25*(p2.r-0.5));
      red=mix(red,vec3(0.26,0.15,0.09),step(0.82,bh)*0.7);                                // a pale bed now and then
      float varn=smoothstep(0.45,0.75,vnoise(vec2((vW.x+vW.z)*0.09,vW.y*0.012)))*st;      // desert varnish, streaks down the faces
      red=mix(red,vec3(0.035,0.02,0.02),varn*0.6);
      red*=0.85+0.4*(pv.b-0.5)*st*pf;
      vec3 slick=mix(vec3(0.2,0.1,0.06),vec3(0.3,0.17,0.1),n2)*(0.9+0.35*(p1.r-0.5)*pf);
      vec3 sand=mix(vec3(0.19,0.11,0.065),vec3(0.27,0.17,0.1),n2)*(0.9+0.4*(p1.g-0.5)*pf+0.2*(p2.g-0.5));
      vec3 g=mix(slick,red,max(st,0.25));
      c=mix(g,sand,sa*(1.-st*0.8)); }`,
  },
  grassLook: world => grassLook(world, { root: [0.06, 0.035, 0.02], tipA: [[0.22, 0.15, 0.075], [0.31, 0.22, 0.11]], tipB: [[0.12, 0.13, 0.075], [0.18, 0.18, 0.1]], height: 0.46, width: 0.5 }),
  treeK: 0, tree: () => false,
  valleyK: { fern: 0, shroom: 0, crystal: 0, bush: 0, rock: 0 },
  kinds: Q => mesaKinds(Q),
  scatter: (world, K, R, f) => mesaScatter(world, K, R, f),
  scatterLabel: 'the canyons',
  spawn: world => drySpawn(world, { score: (x, z) => -0.004 * world.h(x, z) }),
  benchStops: world => dryStops(world, { spawn: 'Start, on the mesa top', middle: 'Across the tableland', shore: 'Across the mesa, looking back', crest: 'On a high rim, looking in', air: 'In the air over the canyons' }),
  mapColour(world, x, z, c) { const m = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    return m(m([170, 92, 60], [120, 54, 36], world.b(x, z, 3) * 0.6), [196, 150, 102], world.b2(x, z, 3)); },
  where(world, p) {
    for (const t of world.sites) if (Math.hypot(p.x - t.x, p.z - t.z) < t.r + 12) return t.name;
    const w = world.weights(p.x, p.z, ['desert']);
    return world.slopeAt(p.x, p.z) > 0.6 ? 'On a canyon wall' : w.desert > 0.5 ? 'In a canyon' : 'On the mesa';
  },
};
