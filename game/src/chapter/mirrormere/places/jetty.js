// A jetty laid out from the baked pieces (./pieces/jetty.mjs): planks every 0.55 m (three kinds, turned and jostled a
// little, a few missing or snapped toward the far end, one hanging into the water), two lines of stringers, a pair of
// posts every 2.6 m with cross braces under the deck, the lamp post at the far end. In the jetty's own frame: the
// deck's top at y = 0, the jetty running along +z from 0 to len, x across it.
//   jettyLayout(len, seed) -> { groups: { name: [Matrix4] }, solids: [box], lamp: [x, y, z] (the lantern), posts }
import * as THREE from 'three';

const hash = (a, b = 0) => { let n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const LANTERN_IN_LAMP = [-0.42, 1.43, 0];   // the lantern in the lamp group's frame (pieces/jetty.mjs LANTERN - its pivot)

export function jettyLayout(len, seed = 1) {
  const G = { plank_a: [], plank_b: [], plank_c: [], stringer: [], post: [], brace: [], lamp: [] }, solids = [];
  const m = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
  const n = Math.round(len / 0.55), present = [];
  for (let i = 0; i < n; i++) {
    const z = i * 0.55, far = i > n * 0.55, h = hash(i, seed), h2 = hash(i, seed + 7);
    if (far && (i * 7) % 11 === 0) {                                     // a plank gone; now and then it hangs from one end into the water
      if (h > 0.55) G.plank_a.push(m(0.15, -0.42, z, (h2 - 0.5) * 0.3, 0.1, 0.42 * (h2 > 0.5 ? 1 : -1)));
      continue;
    }
    const kind = far && h < 0.28 ? 'plank_c' : h < 0.55 ? 'plank_a' : 'plank_b', flip = h2 > 0.5 ? Math.PI : 0;
    const dy = (hash(i, seed + 3) - 0.5) * 0.012, yaw = flip + (hash(i, seed + 4) - 0.5) * 0.016, dx = (hash(i, seed + 5) - 0.5) * 0.03;
    const M = m(dx, dy, z, yaw, (hash(i, seed + 6) - 0.5) * 0.01, (hash(i, seed + 8) - 0.5) * 0.012);
    G[kind].push(M);
    present.push(i);
  }
  // to walk on: one deck under each run of planks (no falling through the narrow gaps between them; a missing plank
  // still leaves a hole), as the first pass's boards were solid
  for (let a = 0; a < present.length;) { let b = a; while (b + 1 < present.length && present[b + 1] === present[b] + 1) b++;
    const z0 = present[a] * 0.55 - 0.24, z1 = present[b] * 0.55 + 0.24; solids.push({ w: 2.2, h: 0.09, d: z1 - z0, x: 0, y: -0.045, z: (z0 + z1) / 2, ry: 0 }); a = b + 1; }
  // stringers under each side, end to end
  for (let z = 2.65; z < len + 1.5; z += 5.25) for (const s of [-1, 1]) G.stringer.push(m(s * 0.95, (hash(z * 10, s) - 0.5) * 0.02, Math.min(z, len - 2.0), s > 0 ? Math.PI : 0, 0, (hash(z * 10, s + 4) - 0.5) * 0.01));
  // post pairs, leaning a little this way and that; a brace across every other pair, the diagonal alternating
  const posts = [];
  for (let k = 0, z = 0.1; z < len - 0.2; k++, z += 2.6) {
    for (const s of [-1, 1]) { const M = m(s * 1.07, (hash(k, s + 20) - 0.5) * 0.16, z, hash(k, s + 21) * 6.28, (hash(k, s + 22) - 0.5) * 0.04, (hash(k, s + 23) - 0.5) * 0.04); G.post.push(M); posts.push([s * 1.07, z]); }
    if (k % 2 === 1) G.brace.push(m(0, 0, z + (k % 4 === 1 ? 0.16 : -0.16), k % 4 === 1 ? 0 : Math.PI));
  }
  // the lamp post at the far end, its lantern hanging over the deck
  const lz = (n - 1) * 0.55 - 0.45;
  G.lamp.push(m(0.98, 0, lz));
  solids.push({ w: 0.15, h: 2.4, d: 0.15, x: 0.98, y: 0.6, z: lz, ry: 0 });
  return { groups: G, solids, lamp: [0.98 + LANTERN_IN_LAMP[0], LANTERN_IN_LAMP[1], lz + LANTERN_IN_LAMP[2]], posts, end: lz };
}
