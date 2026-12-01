// A region's edge, made from the edges slip's kit (game/src/edges/): the wall on foot from its wall kit (pieces placed
// along the region's own border, near and far models switched by distance), the push of its weather or water on foot,
// the wind in the air (pushes harder the further out; holds her up out past the wall so she never lands outside), the
// wind seen (streaming mist, seeds...), the far land past the frame (the real Aethermoor at low detail) and the airship
// call. The region builder's own wind on foot (region.js windAt) stays: it is what keeps a witch from getting stuck.
//
//   const edge = new RegionEdge({ scene, world, U, quality, place });  await edge.build(progress);
//   edge.step(w, dt, want)              in stepWitch, after the move (on foot: forces; in the air: the wind)
//   edge.update(dt, player, camPos)     each frame, after the camera moved
//
// The place (game/src/regions/places/<id>.js) carries its wall recipe from game/src/edges/places.js, the baked pieces
// it uses (so a region only carries its own), and its far-land data (made by game/src/edges/make_farland.py).
import * as THREE from 'three';
import { makeRegion } from '../edges/region.js';
import { WindFX, pushAt } from '../edges/wind.js';
import { FarLand } from '../edges/farland.js';
import { AirshipPrompt } from '../edges/prompt.js';
import { footPush } from '../edges/wallkit.js';
import { bakedGeometry, bakedMaterial } from '../edges/bake/baked.js';
import { rng } from '../noise.js';

const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// the far land, lifted with the region (cut.py lifts the whole cut so its main water sits at the game's water level),
// starting at the frame's edge (the region's own detailed land fills the frame), with no rock band at the seam
class RegionFarLand extends FarLand {
  mapH(x, z) { return super.mapH(x, z) + this.o.yOff; }
  ground(x, z) { return Math.max(this.o.yOff, this.heightAt(x, z)); }
  makeMesh() {
    super.makeMesh();
    const m = this.mesh.material;
    m.fragmentShader = m.fragmentShader.replace('c = mix(rockc, c, smoothstep(1.03, 1.2, vD));', '');
    m.needsUpdate = true;
  }
}

export class RegionEdge {
  // o: { scene, world (RegionWorld), U, quality: 'phone' | 'laptop' | 'ultra', place }
  constructor(o) { this.o = o; this.t = 0; this.state = { d: 0, out: 0, want: 0 }; this.pushT = 0; this.cool = 0; this.choices = []; this.onAirship = null; }

  async build(progress) {
    const { world, place, scene, U } = this.o, q = this.o.quality || 'laptop';
    if (progress) await progress('Raising the wind at the edge', 0.9);
    // the wind's measure: along each ray from the region's middle, how far out as a share of the border's distance
    const mid = world.middle;
    this.reg = makeRegion({ id: place.id, name: place.name, border: world.D.border, center: [mid.x, mid.z], style: place.style, wind: place.wind, walls: place.walls, foot: place.foot });
    // the far land starts at the frame's edge (a square measure, 1 at the frame less 24 m)
    const H = world.HALF - 24;
    this.farReg = makeRegion({ id: place.id + '-frame', dist: (x, z) => Math.max(Math.abs(x), Math.abs(z)) / H, center: [0, 0] });
    if (place.farland) {
      this.far = new RegionFarLand({ scene, region: this.farReg, data: place.farland, U, innerH: (x, z) => world.h(x, z), seam: 1.0, quality: q, yOff: world.D.yOffset });
      await this.far.build();
    }
    // the crest: what the wind holds her up to out past the wall (the ground just inside the border on each ray)
    const A = 360, cr = this.reg.contour(0.985, A);
    this.crestT = Array.from(cr, (r, i) => { const a = i / A * Math.PI * 2; return world.h(mid.x + Math.cos(a) * r, mid.z + Math.sin(a) * r); });
    this.fx = new WindFX({ scene, region: this.reg, U, groundAt: (x, z) => this.groundAt(x, z), count: { phone: 700, laptop: 1500, ultra: 2400 }[q] || 1500 });
    this.prompt = new AirshipPrompt();
    this.prompt.onChoice = yes => {
      this.choices.push({ yes, t: Math.round(this.t * 10) / 10 }); this.cool = yes ? 60 : 25; this.pushT = 0;
      if (this.onAirship) this.onAirship(yes);
      window.dispatchEvent(new CustomEvent('edges:airship', { detail: { yes } }));
    };
    if (progress) await progress('Building the wall', 0.93);
    this.buildWall();
    this.fog0 = U.uFogDensity.value; this.sfog0 = scene.fog ? scene.fog.density : 0;
    this.tris = (this.far ? this.far.tris : 0) + this.fx.tris;
  }

  // ------------------------------------------------------------------ the wall on foot
  // Each piece of the recipe (places.js: from, to in d; every metres apart) is laid along the region's own border,
  // offset inward to its band (d -> metres in from the wall: (1 - d) x world.deep), every piece turned to face in.
  // Walking the border itself (not rays from the middle) keeps the rows even round any shape, bays and points alike.
  scatterBand(L, seed) {
    const { world } = this.o, R = rng(seed), P = world.D.border, n = P.length, out = [], deep = world.deep;
    const w0 = (1 - L.to) * deep, w1 = (1 - L.from) * deep, rows = Math.max(1, Math.round((w1 - w0) / (L.every * 1.4)));
    const cell = L.every * 0.6, taken = new Set(), key = (x, z) => Math.round(x / cell) + ',' + Math.round(z / cell);
    let per = 0; for (let i = 0; i < n; i++) per += Math.hypot(P[(i + 1) % n][0] - P[i][0], P[(i + 1) % n][1] - P[i][1]);
    for (let k = 0; k < rows; k++) {
      const off = rows === 1 ? (w0 + w1) / 2 : w0 + (w1 - w0) * k / (rows - 1);
      // the border is walked a little longer or shorter as the row sits further in (so the spacing stays `every`)
      let s = R() * L.every;
      while (s < per) {
        let acc = 0, i = 0; while (i < n) { const l = Math.hypot(P[(i + 1) % n][0] - P[i][0], P[(i + 1) % n][1] - P[i][1]); if (acc + l >= s) break; acc += l; i++; }
        const a = P[i % n], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = (s - acc) / l;
        let x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;                 // inward (the border runs anticlockwise)
        const jr = (R() - 0.5) * L.every * 0.8, jt = (R() - 0.5) * L.every * 0.6, o = off + jr;
        x += nx * o + (b[0] - a[0]) / l * jt; z += nz * o + (b[1] - a[1]) / l * jt;
        // settle onto the wanted distance from the wall (a bay's far side can be nearer than the walk thinks)
        for (let it = 0; it < 3; it++) { const e = 2, wd = world.wallDist(x, z), gx = (world.wallDist(x + e, z) - world.wallDist(x - e, z)) / (2 * e), gz = (world.wallDist(x, z + e) - world.wallDist(x, z - e)) / (2 * e), g2 = gx * gx + gz * gz || 1; const err = o - wd; x += gx * err / g2; z += gz * err / g2; }
        const kk = key(x, z);
        // a piece for one side only (`side`: the Stormwall's sea stacks on the sea side, rock faces on the land side)
        const skip = L.side && this.o.place.side && this.o.place.side(world, x, z, L.side) < 0.5;
        if (!skip && Math.abs(world.wallDist(x, z) - o) < L.every && !taken.has(kk)) { taken.add(kk); out.push([x, 0, z, Math.atan2(nx, nz) + (R() - 0.5) * 0.5, 0.8 + R() * 0.45]); }
        s += L.every * (1 + o / Math.max(200, deep));
      }
    }
    return out;
  }
  buildWall() {
    const { world, place, scene, quality } = this.o, group = this.wall = new THREE.Group(); scene.add(group);
    const stand = (x, z) => Math.max(world.h(x, z), world.wlAt(x, z) - 0.8);   // in deep water they stand on the bottom's top, just under the surface
    this.wallKinds = []; this.wallItems = []; let all = 0;
    const NEAR = { phone: 70, laptop: 120, ultra: 180 }[quality] || 120, FAR = { phone: 420, laptop: 700, ultra: 950 }[quality] || 700;
    place.walls.forEach((L, li) => {
      const P = L.piece && place.pieces && place.pieces[L.piece]; if (!P) return;
      const D = P.bakes ? P.bakes[L.kind] : P.baked; if (!D) return;
      const list = this.scatterBand(L, 101 + li * 13), ks = L.scale || 1;
      for (const it of list) {
        it[1] = stand(it[0], it[2]);
        if (P.low) { const r = P.low * it[4] * ks, y0 = it[1], dp = (P.sink || 3) * it[4] * ks; for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r], [0.7 * r, 0.7 * r], [-0.7 * r, 0.7 * r], [0.7 * r, -0.7 * r], [-0.7 * r, -0.7 * r]]) it[1] = Math.min(it[1], stand(it[0] + dx, it[2] + dz)); if (y0 - it[1] > dp) it[1] = y0; }
      }
      const mat = bakedMaterial(D, { kind: L.kind }), geos = [bakedGeometry(D, 0), bakedGeometry(D, 1)];
      const meshes = geos.map(g => { const m = new THREE.InstancedMesh(g, mat, Math.max(1, list.length)); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); return m; });
      const mats = new Float32Array(list.length * 16), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3();
      list.forEach(([x, y, z, r, k], i) => { q.setFromAxisAngle(up, r); s.setScalar(k * ks); m4.compose(p.set(x, y, z), q, s); m4.toArray(mats, i * 16); });
      // near and far by the piece's size: a 10 m thicket goes to its far model sooner, and out of sight sooner, than a
      // 46 m trunk (at night a small piece is half lost in the haze by then anyway)
      const r = (P.wide || P.tall || 8) * ks;
      const kind = { piece: L.piece, kind: L.kind || '', list, mats, meshes, tris: geos.map(g => g.userData.tris), r, near: Math.min(NEAR, r * 12), far: Math.min(FAR, r * 45), solid: (P.solid || 0) * ks };
      this.wallKinds.push(kind); all += list.length * kind.tris[0];
      this.wallItems.push({ piece: L.piece, kind: L.kind || '', n: list.length, near: kind.tris[0], far: kind.tris[1] });
    });
    this.wallTris = all;   // the whole wall at near detail
    this.wallDrawn = 0;
  }
  // near and far models by distance, out of view and past FAR left out (every few frames, when the camera has moved)
  updateWall(cam, frustum) {
    const sph = this._s || (this._s = new THREE.Sphere()); let drawn = 0;
    for (const K of this.wallKinds) {
      const a0 = K.meshes[0].instanceMatrix.array, a1 = K.meshes[1].instanceMatrix.array; let n0 = 0, n1 = 0;
      const N2 = K.near * K.near, F2 = K.far * K.far;
      for (let i = 0; i < K.list.length; i++) {
        const it = K.list[i], dx = it[0] - cam.x, dz = it[2] - cam.z, d2 = dx * dx + dz * dz;
        if (d2 > F2) continue;
        sph.center.set(it[0], it[1] + K.r * 0.3, it[2]); sph.radius = K.r * it[4];
        if (!frustum.intersectsSphere(sph)) continue;
        if (d2 < N2) { a0.set(K.mats.subarray(i * 16, i * 16 + 16), n0 * 16); n0++; } else { a1.set(K.mats.subarray(i * 16, i * 16 + 16), n1 * 16); n1++; }
      }
      K.meshes[0].count = n0; K.meshes[1].count = n1; K.meshes[0].instanceMatrix.needsUpdate = true; K.meshes[1].instanceMatrix.needsUpdate = true;
      drawn += n0 * K.tris[0] + n1 * K.tris[1]; K.view = [n0, n1];
    }
    this.wallDrawn = drawn;
  }

  // ------------------------------------------------------------------ movement
  crestH(x, z) { const T = this.crestT, n = T.length, [cx, cz] = this.reg.center; let f = ((Math.atan2(z - cz, x - cx) / (Math.PI * 2)) % 1 + 1) % 1 * n; const i = f | 0, t = f - i; return T[i] * (1 - t) + T[(i + 1) % n] * t; }
  groundAt(x, z) { const w = this.o.world; if (this.far && this.farReg.dist(x, z) > 1.0) return this.far.ground(x, z); return Math.max(w.h(x, z), w.wlAt(x, z) - 0.9); }
  // after the move: on foot the wall's weather or water walks her back (the current in the fen's black water); in the
  // air the wind pushes her back, harder the further out, and holds her up out past the wall
  step(w, dt, want) {
    const reg = this.reg, world = this.o.world, P = w.pos;
    let d = reg.dist(P.x, P.z);
    if (w.ground) {
      const inWater = world.h(P.x, P.z) < world.wlAt(P.x, P.z) - 0.9;
      const fp = footPush(reg, world.edgeD(P.x, P.z), inWater);                  // the forces are placed by the region's own d
      if (fp > 0) { const e = 2, gx = world.wallDist(P.x + e, P.z) - world.wallDist(P.x - e, P.z), gz = world.wallDist(P.x, P.z + e) - world.wallDist(P.x, P.z - e), l = Math.hypot(gx, gz) || 1; P.x += gx / l * fp * dt; P.z += gz / l * fp * dt; }
      this.footForce = fp;
      world.holdInside(P);
      if (want) this.track(reg.dist(P.x, P.z), want, w); return;
    }
    const wind = reg.wind, push = pushAt(d, wind, this.t);
    if (push > 0) { const g = reg.grad(P.x, P.z); P.x -= g.x * push * dt; P.z -= g.z * push * dt; d = reg.dist(P.x, P.z); }
    if (d > wind.hard) { for (let k = 0; k < 3 && d > wind.hard; k++) { const g = reg.grad(P.x, P.z), s = (d - wind.hard) / g.per; P.x -= g.x * s; P.z -= g.z * s; d = reg.dist(P.x, P.z); } }
    if (d > reg.foot) {   // out over the wall: held up at the crest's height, so she never lands outside
      const floor = Math.max(this.groundAt(P.x, P.z), this.crestH(P.x, P.z)) + 3;
      if (P.y < floor + 3) w.vy = Math.max(w.vy, (floor + 3 - P.y) * 2.5);
      if (P.y < floor) P.y = floor;
    }
    this.airPush = push;
    if (want) this.track(d, want, w);
  }
  track(d, want, w) {
    const s = this.state, g = this.reg.grad(w.pos.x, w.pos.z), wl = Math.hypot(want.x, want.z);
    s.d = d; s.air = !w.ground; s.out = wl > 1e-3 ? (want.x * g.x + want.z * g.z) / wl : 0; s.want = wl;
  }
  // every frame after the camera moved: the wind's look, the haze, the airship call
  update(dt, player, cam) {
    this.t += dt; this.cool -= dt;
    const fx = this.fx.update(dt, cam, this.t), { U, scene } = this.o;
    // the haze thins when you are up over the wall or high in the air, so you can see out
    const k = 1 - 0.55 * Math.max(sm(0.9, 1.05, fx.d), sm(120, 380, cam.y - this.o.world.wlAt(cam.x, cam.z)));
    U.uFogDensity.value = this.fog0 * k; if (scene.fog) scene.fog.density = this.sfog0 * k;
    if (this.o.place.storm) this.storm(cam);   // (lands8) a whiteout or a sandstorm thickens and pales the haze near the wall
    const s = this.state, hard = !player.ground && s.d > 1.1 && s.out > 0.55 && s.want > 2;
    this.pushT = hard ? this.pushT + dt : Math.max(0, this.pushT - dt * 0.5);
    if (!this.prompt.open && this.pushT > 1.0 && this.cool <= 0) { this.prompt.show(); this.asked = (this.asked || 0) + 1; }
    if (this.prompt.open) { if (s.d < 1.0 || player.ground) this.awayT = (this.awayT || 0) + dt; else this.awayT = 0; if (this.awayT > 2) { this.prompt.hide(); this.awayT = 0; } }
    return fx;
  }
  // (lands8) the storm at the wall (place.storm = { from, to (edgeD), thick (the haze grows by 1 + thick), col, mix }):
  // walking or flying into it, the haze closes in and takes the storm's colour (white snow, blowing sand), so the land
  // past the wall is lost in it; it clears again as you come back in
  storm(cam) {
    const S = this.o.place.storm, { U, scene, world } = this.o;
    if (!this.fogC0) { this.fogC0 = U.uFogColor.value.clone(); this.stormC = new THREE.Color(...S.col); this.sfogC0 = scene.fog ? scene.fog.color.clone() : null; }
    const e = Math.min(world.edgeD(cam.x, cam.z), this.reg.dist(cam.x, cam.z)), t = sm(S.from, S.to, e);
    this.stormT = t;
    U.uFogDensity.value *= 1 + S.thick * t; if (scene.fog) scene.fog.density *= 1 + S.thick * t;
    U.uFogColor.value.copy(this.fogC0).lerp(this.stormC, t * S.mix); if (this.sfogC0) scene.fog.color.copy(this.sfogC0).lerp(this.stormC, t * S.mix);
  }
  numbers() {
    const w = this.reg.wind, at = d => Math.round(pushAt(d, { ...w, gust: 0 }) * 10) / 10;
    return { start: w.start, hard: w.hard, atWall: at(1.0), out10: at(1.1), out25: at(1.25), out50: at(1.5), farTris: this.far ? this.far.tris : 0, windTris: this.fx.tris, wall: this.wallItems, wallTris: this.wallTris };
  }
}
