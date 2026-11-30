// Hearthstone Keep in the game (the Heartisle, region 11): the ring wall and its ten towers, the gate, the great hall
// with the greatest altar in it, the keep tower, the hall of hats and veils and the drowned causeway, placed on the
// site the region cutter levelled for it (tools/regionkit/regions.json, "Hearthstone Keep"). The plan is layout.mjs.
// The region builder (game/src/regions/region.js) calls keepKinds (the baked pieces, near and far, as instanced kinds),
// keepScatter (where each stands, and the altar, statues and braziers), keepCollide (their stone is solid),
// keepFloor (what a witch stands on: the wall walk, the dais' steps, the causeway's paving), keepWhere (the HUD's
// "where you are"), keepBench (the benchmark's stops) and keepUpdate (each frame: the altar, the braziers).
// The Rite of Ten Roots, for the chapter: KEEP.rite.light(k), .aimIn(k), .solved(), .onSolved (then the altar is lit).
import * as THREE from 'three';
import { RING, TOWERS, WALLS, GATE, HALL, KEEP_TOWER, STATUE_HALL, ROAD, COAST, CAUSEWAY } from './layout.mjs';
import { bakedGeometry, bakedMaterial } from '../edges/bake/baked.js';
import { PIECES } from './pieces.js';
import { greatestAltar2, ALTAR_FLOOR } from './altar.js';
import { Statue } from '../props/statues.js';
import { Brazier } from '../props/braziers.js';
import { WL } from '../world.js';
import { smooth } from '../noise.js';

const DEG = Math.PI / 180, { sin, cos, atan2, hypot, abs, max, min, PI } = Math;
export const KEEP = { world: null, altar: null, braziers: [], statues: [], rite: null };
const site = world => world.sites.find(t => t.name === 'Hearthstone Keep') || world.sites[0];

// ------------------------------------------------------------------ the old road and the drowned causeway
// roadAt(world, x, z): the nearest point of the road to (x, z): how far from its middle (d), its level there (y, the
// map's own smooth slope), its width (w), and whether it is the drowned stretch. null when far from it.
let RD = null;
function roadOf(world) {
  if (RD && RD.world === world) return RD;
  const S = site(world), P = ROAD.map(([x, z]) => [S.x + x, S.z + z]);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of P) { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); }
  return (RD = { world, P, box: [x0 - 60, x1 + 60, z0 - 60, z1 + 60] });
}
export function roadAt(world, x, z, extra = 0) {
  const R = roadOf(world), [bx0, bx1, bz0, bz1] = R.box; if (x < bx0 || x > bx1 || z < bz0 || z > bz1) return null;
  let best = 1e9, bi = 0, bt = 0;
  for (let i = 0; i < R.P.length - 1; i++) {
    const [ax, az] = R.P[i], [cx, cz] = R.P[i + 1], vx = cx - ax, vz = cz - az, t = max(0, min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    const d = hypot(x - ax - vx * t, z - az - vz * t); if (d < best) { best = d; bi = i; bt = t; }
  }
  const w = CAUSEWAY.w + (bi >= COAST ? 0 : -1.5);
  if (best > w * 0.5 + 30 + extra) return null;
  const [ax, az] = R.P[bi], [cx, cz] = R.P[bi + 1], px = ax + (cx - ax) * bt, pz = az + (cz - az) * bt;
  return { d: best, i: bi, t: bt, x: px, z: pz, y: world.mapH(px, pz), w, drowned: bi + bt >= COAST - 0.02 };
}

// ------------------------------------------------------------------ the plan, in the keep's own frame
// [piece, x, z, turn (radians: the piece's +z turned to this bearing... see each), y (null: the site's level)]
function plan() {
  const out = [];
  // the curtain: each stretch's outside (its -z) toward the stretch's bearing (36 (k + 1) degrees); breached stretches
  // and whole ones taking turns round the ring
  WALLS.forEach(w => { const b = 36 * (w.k + 1); out.push([w.gate ? 'curtain_gate' : (w.k % 2 ? 'curtain' : 'curtain_b'), w.x, w.z, b * DEG + PI]); });
  // the towers: their tall window (+z) toward their great altar
  TOWERS.forEach(t => out.push([t.broken ? 'tower_broken' : 'tower', t.x, t.z, t.faces * DEG]));
  // the great hall's ten walls (the north one with the door), their outside (-z) toward 36 k degrees
  const ap = HALL.R * cos(18 * DEG) - 1.1;
  for (let k = 0; k < 10; k++) { const b = 36 * k; out.push([k === 0 ? 'halldoor' : [3, 6, 8].includes(k) ? 'hallwall_ruin' : 'hallwall', sin(b * DEG) * ap, cos(b * DEG) * ap, b * DEG + PI]); }
  // the keep tower south of the hall, its window (+z) looking north into it
  out.push(['keeptower', 0, -(HALL.R + 7.4), 0]);
  // the hall of hats and veils: five bays from the hall's door to the gate, along the north
  for (let i = 0; i < 5; i++) out.push(['statuehall', 0, STATUE_HALL.z0 + 6 + 12 * i, -PI / 2]);
  return out;
}
// the drowned causeway's lengths along the road, from the shore out (world frame; their top a hand under the water)
function causewayItems(S) {
  const P = ROAD.slice(COAST).map(([x, z]) => [S.x + x, S.z + z]), out = []; let carry = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], L = hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
    for (let s = 10 - carry; s < L; s += CAUSEWAY.every) out.push(['causeway', ax + dx * s, az + dz * s, atan2(-dz, dx), WL + CAUSEWAY.top]);
    carry = (L - (10 - carry)) % CAUSEWAY.every;
  }
  return out;
}

// ------------------------------------------------------------------ the region's kinds: every piece, near and far
const SIZE = { curtain: 14, curtain_b: 14, curtain_gate: 17, tower: 27, tower_broken: 20, hallwall: 18, hallwall_ruin: 13, halldoor: 18, keeptower: 36, statuehall: 10, causeway: 2 };
function bakedKind(name, D, dist, o = {}) {
  return { name, lods: [{ build: () => bakedGeometry(D, 0) }, { build: () => bakedGeometry(D, 1) }], dist, material: () => bakedMaterial(D), sink: 0, h: o.h ?? 2, cap: o.cap };
}
export function keepKinds(Q) {
  const near = Q.treeD[0] * 3.2, far = Math.max(1500, Q.treeD[2] * 3.5);
  return Object.keys(SIZE).filter(k => PIECES[k]).map(k => bakedKind('keep_' + k, PIECES[k].data, [k === 'causeway' ? near * 0.7 : near, k === 'causeway' ? far * 0.5 : far], { h: SIZE[k], cap: [40, 60] }));
}
export function keepScatter(world, K, R) {
  const S = site(world); KEEP.world = world; KEEP.site = S;
  const c0 = 0, at = (x, z) => [S.x + x, S.z + z], y0 = S.h - 0.05;
  KEEP.items = [];
  for (const [k, x, z, rot, y] of [...plan(), ...causewayItems(S).map(([k, x, z, r, y]) => [k, x - S.x, z - S.z, r, y])]) {
    const kind = K['keep_' + k]; if (!kind) continue;
    const [wx, wz] = at(x, z), wy = y ?? y0; kind.items.push([wx, wy, wz, rot, 1]); KEEP.items.push({ k, x: wx, y: wy, z: wz, rot });
  }
  // the greatest altar in the middle of the great hall
  const A = greatestAltar2(); A.grp.position.set(S.x, y0, S.z); world.scene.add(A.grp); KEEP.altar = A;
  // the statues of the First Coven in the niches of the hall of hats and veils (five bays, two niches each), facing in
  for (let i = 0; i < 5; i++) for (const side of [-1, 1]) {
    const st = new Statue((i + (side > 0 ? 1 : 0)) % 2 ? 'veiled' : 'hooded'); const bz = STATUE_HALL.z0 + 6 + 12 * i;
    // the bay's frame is turned -90 degrees: its z (across the hall) is world -x; the niche back is 0.85 m behind the wall
    const lx = 0, lz = side * (5.5 + 0.25), wx = S.x - lz, wz = S.z + bz + lx;
    st.root.position.set(wx, y0 + 0.5, wz); st.root.rotation.y = side < 0 ? -PI / 2 : PI / 2; st.root.scale.setScalar(1.3 + 0.05 * ((i * 7 + side) % 3));
    world.scene.add(st.root); KEEP.statues.push(st);
  }
  // a brazier on every tower: on the roof of the whole ones, on the highest stone toward the keep on the broken ones
  const broken = PIECES.tower_broken.data, bg = bakedGeometry(broken, 0), bp = bg.attributes.position;
  for (const t of TOWERS) {
    const b = new Brazier(); b.root.scale.setScalar(1.8);
    const rot = t.faces * DEG, toC = atan2(-t.x, -t.z);   // the bearing from the tower to the middle
    let lx = 0, ly = 22.2, lz = 0;
    if (t.broken) { // in the tower's own frame: the bearing to the middle, less the tower's turn
      const a = toC - rot; let best = -1, by = 16, bx = 0, bzz = 0;
      for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), r = hypot(x, z); if (r < 4.8 || r > 6.4) continue; const va = atan2(x, z), d = abs(((va - a + 3 * PI) % (2 * PI)) - PI); if (d < 0.32 && y > best) { best = y; by = y; bx = x * 0.86; bzz = z * 0.86; } }
      lx = bx; ly = by - 0.15; lz = bzz;
    }
    const wx = S.x + t.x + lx * cos(rot) + lz * sin(rot), wz = S.z + t.z - lx * sin(rot) + lz * cos(rot);
    b.root.position.set(wx, y0 + ly, wz); b.root.rotation.y = 0; world.scene.add(b.root);
    // unlit, its mirror looks out toward its great altar (0 throws the beam along +x: east)
    const out = t.faces * DEG; b.groups.mirror.rotation.y = atan2(-cos(out), sin(out));
    KEEP.braziers.push({ b, t, at: [wx, y0 + ly, wz] });
  }
  // the Rite of Ten Roots: light each tower and turn its mirror to the star; when all ten meet, the altar lights
  const star = [S.x, y0 + ALTAR_FLOOR.y + 0.1, S.z], lit = new Array(10).fill(false), inn = new Array(10).fill(false);
  KEEP.rite = {
    star, lit, inn, onSolved: null,
    light(k, on = true) { lit[k] = on; KEEP.braziers[k].b.light(on); this.check(); },
    aimIn(k) { inn[k] = true; KEEP.braziers[k].b.aimAt(star); this.check(); },
    solved() { return lit.every(Boolean) && inn.every(Boolean); },
    check() { if (this.solved() && !this.done) { this.done = true; KEEP.altar.light(6); if (this.onSolved) this.onSolved(); } },
    all() { for (let k = 0; k < 10; k++) { lit[k] = true; KEEP.braziers[k].b.set(true); inn[k] = true; KEEP.braziers[k].b.aimAt(star, 0.01); } this.check(); },
  };
  // the extra things' triangles, for the budget (the region counts its kinds itself)
  KEEP.extraTris = A.tris + KEEP.statues.reduce((s, st) => s + (st.P ? st.P.tris : 7400), 0) + KEEP.braziers.reduce((s, b) => s + (b.b.P ? b.b.P.tris : 4400), 0);
}
// each frame: the altar, the braziers' fire, near and far by distance
export function keepUpdate(world, dt, t, cam) {
  if (!KEEP.altar) return;
  const S = KEEP.site, dA = hypot(cam.x - S.x, cam.z - S.z);
  KEEP.altar.setFar(dA > 110); KEEP.altar.update(dt, t);
  for (const st of KEEP.statues) st.root.visible = hypot(cam.x - st.root.position.x, cam.z - st.root.position.z) < 120;
  for (const { b } of KEEP.braziers) { const d = hypot(cam.x - b.root.position.x, cam.z - b.root.position.z); b.root.visible = d < 260 || b.lit > 0; b.update(dt); }
}

// ------------------------------------------------------------------ solid stone, and what a witch stands on
// boxes in the keep frame: [x, z, turn, half along, half across, top, bottom], tested in the piece's own frame
let BOX = null, DISC = null;
function solids(S) {
  if (BOX) return;
  BOX = []; DISC = [];
  const box = (x, z, rot, x0, x1, z0, z1, top, bot = -9) => BOX.push({ x, z, c: cos(rot), s: sin(rot), x0, x1, z0, z1, top, bot });
  for (const [k, x, z, rot] of plan()) {
    if (k === 'curtain' || k === 'curtain_b') {
      const runs = k === 'curtain' ? [[-28.5, -8.2, 10.2], [-8.2, -5, 8.9], [-5, -1.2, 6.6], [-1.2, 2.6, 5.6], [2.6, 5.4, 7.6], [5.4, 28.5, 10.2]] : [[-28.5, 28.5, 10.2]];
      for (const [a, b, top] of runs) box(x, z, rot, a, b, -1.9, 1.9, top);
    } else if (k === 'curtain_gate') {
      for (const [a, b, top] of [[-28.5, -7.6, 10.2], [7.6, 28.5, 10.2]]) box(x, z, rot, a, b, -1.9, 1.9, top);
      box(x, z, rot, -7.6, -3.0, -2.6, 2.6, 15.6); box(x, z, rot, 3.0, 7.6, -2.6, 2.6, 12.4);
    } else if (k === 'tower' || k === 'tower_broken') DISC.push({ x, z, r: 6.9, top: k === 'tower' ? 24.6 : 17 });
    else if (k === 'keeptower') DISC.push({ x, z, r: 7.4, top: 33 });
    else if (k === 'hallwall' || k === 'hallwall_ruin') { box(x, z, rot, -5.6, -1.5, -1.3, 1.3, 16); box(x, z, rot, 1.5, 5.6, -1.3, 1.3, 16); box(x, z, rot, -1.5, 1.5, -1.3, 1.3, 3.2); box(x, z, rot, 3.9, 5.6, -3.3, -1.2, 13); box(x, z, rot, -5.6, -3.9, -3.3, -1.2, 13); }
    else if (k === 'halldoor') { box(x, z, rot, -5.6, -2.5, -1.3, 1.3, 17); box(x, z, rot, 2.5, 5.6, -1.3, 1.3, 17); box(x, z, rot, -2.5, 2.5, -1.3, 1.3, 17, 6.0); box(x, z, rot, 3.9, 5.6, -3.3, -1.2, 13); box(x, z, rot, -5.6, -3.9, -3.3, -1.2, 13); }
    else if (k === 'statuehall') { box(x, z, rot, -6, 6, -6.3, -4.9, 9); box(x, z, rot, -6, 6, 4.9, 6.3, 9); }
  }
  // the canopy's piers round the altar
  for (let k = 0; k < 10; k++) DISC.push({ x: sin(36 * k * DEG) * 10.2, z: cos(36 * k * DEG) * 10.2, r: 0.95, top: 14.6 });
}
export function keepCollide(world, p, r) {
  const S = KEEP.site || site(world); if (!S) return; solids(S);
  const lx0 = p.x - S.x, lz0 = p.z - S.z; if (lx0 * lx0 + lz0 * lz0 > 130 * 130) return;
  const y = p.y - S.h;
  for (const B of BOX) {
    if (y > B.top - 0.25 || y < B.bot) continue;
    const dx = p.x - S.x - B.x, dz = p.z - S.z - B.z, ax = dx * B.c - dz * B.s, az = dx * B.s + dz * B.c;   // into the piece's frame
    const ex = min(ax - (B.x0 - r), B.x1 + r - ax), ez = min(az - (B.z0 - r), B.z1 + r - az); if (ex <= 0 || ez <= 0) continue;
    let bx = ax, bz = az;
    if (ez < ex) bz = az - (B.z0 + B.z1) / 2 < 0 ? B.z0 - r : B.z1 + r; else bx = ax - (B.x0 + B.x1) / 2 < 0 ? B.x0 - r : B.x1 + r;
    p.x = S.x + B.x + bx * B.c + bz * B.s; p.z = S.z + B.z - bx * B.s + bz * B.c;
  }
  for (const D of DISC) {
    if (y > D.top - 0.25) continue;
    const dx = p.x - S.x - D.x, dz = p.z - S.z - D.z, d = hypot(dx, dz), rr = D.r + r; if (d >= rr || d < 1e-6) continue;
    p.x += dx / d * (rr - d); p.z += dz / d * (rr - d);
  }
}
// what a witch at (x, y, z) can stand on (null: only the land): the dais and its steps, the wall walk and the tower
// roofs (when she comes down onto them from above), the causeway's paving
export function keepFloor(world, x, y, z) {
  const S = KEEP.site; if (!S) return null; solids(S);
  const lx = x - S.x, lz = z - S.z, rr = hypot(lx, lz), h = S.h; let f = null;
  if (rr < 9.1) { const top = rr < 1.75 ? 2.68 : rr < 7.3 ? ALTAR_FLOOR.y : rr < 8.16 ? 0.92 : 0.46; f = h + top; }
  if (y - h > 6) {
    for (const B of BOX) { const dx = lx - B.x, dz = lz - B.z, ax = dx * B.c - dz * B.s, az = dx * B.s + dz * B.c; if (ax > B.x0 && ax < B.x1 && az > B.z0 + 0.2 && az < B.z1 - 0.2 && y > h + B.top - 1.2) f = max(f ?? -1e9, h + B.top); }
    for (const D of DISC) if (hypot(lx - D.x, lz - D.z) < D.r - 0.6 && y > h + D.top - 1.5) f = max(f ?? -1e9, h + D.top - (D.top > 24 ? 2.4 : 0));
  }
  const rd = roadAt(world, x, z); if (rd && rd.drowned && rd.d < CAUSEWAY.w * 0.5 - 0.3 && y > WL - 1.6) f = max(f ?? -1e9, WL + CAUSEWAY.top);
  return f;
}

// ------------------------------------------------------------------ where you are, and the benchmark's stops
export function keepWhere(world, p) {
  const S = site(world); if (!S) return null;
  const x = p.x - S.x, z = p.z - S.z, r = hypot(x, z);
  if (r < HALL.R - 1) return r < 10 ? 'At the greatest altar' : 'In the great hall';
  if (abs(x) < STATUE_HALL.w / 2 && z > STATUE_HALL.z0 - 2 && z < STATUE_HALL.z1 + 2) return 'In the hall of hats and veils';
  if (r < RING.R - 4) return 'Inside the ring wall';
  if (r < RING.R + 8) return p.y > S.h + RING.walkY - 1 ? 'On the ring wall' : 'At the ring wall';
  const rd = roadAt(world, p.x, p.z); if (rd && rd.d < rd.w) return rd.drowned ? 'On the drowned causeway' : 'On the old road';
  return null;
}
export function keepBench(world, stops) {
  const S = site(world); if (!S) return stops;
  const at = (x, z) => [S.x + x, S.z + z], byName = n => stops.find(s => s.name.startsWith(n));
  const out = stops.filter(s => !s.name.startsWith('The open grass') && !s.name.startsWith('High ground'));
  // in the great hall, at the altar, looking up at the arches; on the ring wall's walk, looking in over the keep
  out.splice(2, 0, { name: 'In the great hall, at the altar', x: S.x + 3, z: S.z - 14, y: S.h + 0.5, look: at(0, 2), pitch: 0.35 });
  const w = WALLS[3], k = (RING.R * cos(18 * DEG) - 0.2) / RING.R / cos(18 * DEG);
  out.splice(3, 0, { name: 'On the ring wall, looking in', x: S.x + w.x * k, z: S.z + w.z * k, y: S.h + RING.walkY + 0.05, look: at(0, 0), pitch: 0.18 });
  const c = ROAD[ROAD.length - 2]; out.splice(4, 0, { name: 'On the drowned causeway, looking back', x: S.x + c[0], z: S.z + c[1], y: WL + CAUSEWAY.top, look: at(0, 0), pitch: 0.16 });
  const air = byName('In the air'); if (air) { air.x = S.x + 150; air.z = S.z + 280; air.air = 140; air.look = at(0, 0); }
  // an island has no lake in its middle, so the kit's own two stops for it land on the spawn: swim out from the spawn's
  // beach instead (40 m out into the sea, looking back at it), and stand on the island's far shore (looking back)
  const sp = world.SPAWN, mid = world.middle, ux = sp.x - mid.x, uz = sp.z - mid.z, L = Math.hypot(ux, uz) || 1;
  const swim = byName('Swimming'), across = byName('Across');
  if (swim) for (let t = 0; t < 1400; t += 4) { const x = sp.x + ux / L * t, z = sp.z + uz / L * t; if (world.shoreAt(x, z) < -40) { Object.assign(swim, { x, z, look: [sp.x, sp.z], pitch: 0.12 }); break; } }
  if (across) { let best = null; for (let t = 0; t < 2400; t += 4) { const x = mid.x - ux / L * t, z = mid.z - uz / L * t; if (world.shoreAt(x, z) > 18) best = { x, z }; else if (best) break; }
    if (best) Object.assign(across, { x: best.x, z: best.z, look: [sp.x, sp.z], pitch: 0.2 }); }
  return out;
}
export { site as keepSite, smooth };
// the whole keep as plain meshes on flat ground (for the viewer): [piece, x, y, z, turn] in the keep's frame
export function keepPlan(o = {}) {
  const S = { x: 0, z: 0, h: 0 }, out = plan().map(([k, x, z, r]) => [k, x, 0, z, r]);
  if (o.causeway) for (const [k, x, z, r] of causewayItems(S)) out.push([k, x, -0.25, z, r]);
  return out;
}
