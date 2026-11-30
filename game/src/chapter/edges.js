// A chapter's edge: the edges slip's wind, far land and airship call (game/src/edges), fitted to a region cut by the
// regionkit (game/src/regions). The same calls as the valley's Edges, so main.js uses it the same way:
//   edges.step(w, dt, want)   in stepWitch: on foot the region's own wall (the regionkit's wind off the rim and its
//                             hold, docs/slips/regionkit.md hook 3); in the air the edges slip's diffused wind
//   edges.update(dt, player, camPos)   every frame: the wind seen, the haze, "Call the airship?"
// The far land is the place's own cut of the map (make_farland.py at its spot), lifted with the region (yOffset). Past
// the seam the region's own ground is lowered under it and its trees and grass let go, as Edges.adaptValley does at home.
import * as THREE from 'three';
import { makeRegion } from '../edges/region.js';
import { WindFX, pushAt } from '../edges/wind.js';
import { FarLand } from '../edges/farland.js';
import { AirshipPrompt } from '../edges/prompt.js';
import { PLACES } from '../edges/places.js';
import { WIND } from '../regions/region.js';

const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// the map's land, lifted by the region's offset (the region puts its lake at the game's water level)
class RegionFarLand extends FarLand {
  mapH(x, z) { return super.mapH(x, z) + this.o.off; }
  ground(x, z) { return Math.max(this.o.off, this.heightAt(x, z)); }
}

export class RegionEdges {
  // o: { scene, world (RegionWorld), U, quality, place: 'mirrormere', farland (its FARLAND data), seam }
  constructor(o) { this.o = o; this.t = 0; this.state = { d: 0, push: 0, out: 0 }; this.pushT = 0; this.cool = 0; this.choices = []; this.onAirship = null; this.tris = 0; }
  async build(progress) {
    const o = this.o, W = o.world, P = PLACES[o.place] || {}, q = o.quality || 'laptop';
    if (progress) await progress('Raising the wind at the edge', 0.9);
    this.SEAM = o.seam || 1.08;
    // d: 0 in the middle, 1 at the border, growing outward along rays from the region's deepest point
    const reg = this.region = makeRegion({ id: o.place, name: W.name, border: W.D.border, center: [W.middle.x, W.middle.z], style: P.style || 'needles', wind: P.wind, walls: [], foot: 0.985 });
    if (o.farland) {
      this.far = new RegionFarLand({ scene: o.scene, region: reg, data: o.farland, U: o.U, innerH: (x, z) => W.h(x, z), seam: this.SEAM, quality: q, off: W.D.yOffset || 0 });
      await this.far.build();
      this.adaptRegion();
    }
    // what the wind holds her up to, out past the wall: the crest's height on each side
    this.crestT = reg.contour(1.0, 360).map((r, i) => { const a = i / 360 * Math.PI * 2; return W.h(reg.center[0] + Math.cos(a) * r, reg.center[1] + Math.sin(a) * r); });
    this.fx = new WindFX({ scene: o.scene, region: reg, U: o.U, groundAt: (x, z) => this.groundAt(x, z), count: { phone: 700, laptop: 1500, ultra: 2400 }[q] || 1500 });
    this.prompt = new AirshipPrompt();
    this.prompt.onChoice = yes => {
      this.choices.push({ yes, t: Math.round(this.t * 10) / 10 }); this.cool = yes ? 60 : 25; this.pushT = 0;
      if (this.onAirship) this.onAirship(yes);
      window.dispatchEvent(new CustomEvent('edges:airship', { detail: { yes } }));
    };
    this.fog0 = o.U.uFogDensity.value; this.sfog0 = o.scene.fog ? o.scene.fog.density : 0;
    // under water (fogMul above 1) the fog turns a deep green-blue
    this.fogC0 = o.U.uFogColor.value.clone(); this.sfogC0 = o.scene.fog ? o.scene.fog.color.clone() : null; this.deepC = new THREE.Color('#0e3540'); this.underK = 0;
    this.tris = (this.far ? this.far.tris : 0) + this.fx.tris;
  }
  // past the seam the region's ground sinks under the far land, and what grows there is let go
  adaptRegion() {
    const W = this.o.world, reg = this.region, far = this.far, N = W.N, st = W.STEP, H0 = W.HALF, HM = W.HM, SEAM = this.SEAM;
    const hTex = this.o.U.uH.value, h16 = hTex && hTex.image.data instanceof Uint16Array ? hTex.image.data : null;
    let changed = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -H0 + i * st, z = -H0 + j * st, d = reg.dist(x, z); if (d <= SEAM) continue;
      const k = sm(SEAM, SEAM + 0.012, d), ix = j * N + i;
      HM[ix] = HM[ix] * (1 - k) + (far.heightAt(x, z) - 2.5) * k; changed++;
      if (h16) h16[ix] = THREE.DataUtils.toHalfFloat(HM[ix]);
      W.BM[ix * 4] = 0; W.BM[ix * 4 + 2] = 0;                                       // no grass or flowers out here
    }
    if (hTex) hTex.needsUpdate = true; if (this.o.U.uB.value) this.o.U.uB.value.needsUpdate = true;
    // the land's pieces that reach past the seam are made again from the changed heights
    for (const c of W.chunks) {
      const xs = [-H0 + c.i0 * st, -H0 + c.i1 * st], zs = [-H0 + c.j0 * st, -H0 + c.j1 * st];
      if (!xs.some(x => zs.some(z => reg.dist(x, z) > SEAM - 0.05))) continue;
      for (let l = 0; l < 4; l++) W.dropLod(c, l);
      let lo = 1e9, hi = -1e9; for (let j = c.j0; j <= c.j1; j += 2) for (let i = c.i0; i <= c.i1; i += 2) { const h = HM[j * N + i]; lo = Math.min(lo, h); hi = Math.max(hi, h); }
      c.lo = lo - 3; c.hi = hi + 1; c.box.min.y = c.lo; c.box.max.y = c.hi;
      W.buildLod(c, 2); W.buildLod(c, 3);
    }
    if (W.td) { const T = W.TILE, n = W.TN; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (reg.dist(-H0 + (i + 0.5) * T, -H0 + (j + 0.5) * T) > SEAM - 0.01) { W.td[j * n + i] = 0; W.tf[j * n + i] = 0; } }
    // trees, rocks and ferns past the seam would stand on nothing: they go
    let gone = 0;
    for (const kind of Object.values(W.kinds || {})) {
      kind.cells = kind.cells.map(a => { const keep = []; for (const idx of a) { if (reg.dist(kind.pos[idx * 4], kind.pos[idx * 4 + 2]) > SEAM - 0.004) gone++; else keep.push(idx); } return Int32Array.from(keep); });
    }
    this.adapted = { cells: changed, props: gone };
  }
  crestH(x, z) { const T = this.crestT, c = this.region.center; if (!T) return -1e9; const n = T.length; let f = ((Math.atan2(z - c[1], x - c[0]) / (Math.PI * 2)) % 1 + 1) % 1 * n; const i = f | 0, t = f - i; return T[i] * (1 - t) + T[(i + 1) % n] * t; }
  groundAt(x, z) { const h = this.o.world.h(x, z); return this.far && this.region.dist(x, z) > this.SEAM ? Math.max(h, this.far.ground(x, z)) : h; }
  step(w, dt, want) {
    const W = this.o.world, reg = this.region, wind = reg.wind, P = w.pos;
    let d = reg.dist(P.x, P.z);
    if (w.ground) {
      // on foot: the wind off the rim walks her back in (it outruns a dash), and she never passes the thick pines
      const a = W.windAt(P.x, P.z); if (a.s > 0) { P.x += a.x * WIND.speed * a.s * dt; P.z += a.z * WIND.speed * a.s * dt; }
      W.holdInside(P);
      if (want) this.track(reg.dist(P.x, P.z), a.s * WIND.speed, want, w); return;
    }
    const toward = target => { for (let k = 0; k < 3 && d > target; k++) { const g = reg.grad(P.x, P.z); const s = (d - target) / g.per; P.x -= g.x * s; P.z -= g.z * s; d = reg.dist(P.x, P.z); } };
    const push = pushAt(d, wind, this.t);
    if (push > 0) { const g = reg.grad(P.x, P.z); P.x -= g.x * push * dt; P.z -= g.z * push * dt; d = reg.dist(P.x, P.z); }
    if (d > wind.hard) toward(wind.hard);
    if (d > reg.foot) {                                      // out over the wall the wind holds her up: she never lands outside
      const floor = Math.max(this.groundAt(P.x, P.z), this.crestH(P.x, P.z)) + 3;
      if (P.y < floor + 3) w.vy = Math.max(w.vy, (floor + 3 - P.y) * 2.5);
      if (P.y < floor) P.y = floor;
    }
    if (want) this.track(d, push, want, w);
  }
  track(d, push, want, w) {
    this.state.d = d; this.state.push = push; this.state.air = !w.ground;
    const g = this.region.grad(w.pos.x, w.pos.z), wl = Math.hypot(want.x, want.z);
    this.state.out = wl > 1e-3 ? (want.x * g.x + want.z * g.z) / wl : 0; this.state.want = wl;
  }
  update(dt, player, cam) {
    this.t += dt; this.cool -= dt;
    const fx = this.fx.update(dt, cam, this.t);
    const k = (1 - 0.55 * Math.max(sm(0.84, 1.0, fx.d), sm(150, 420, cam.y - (this.o.world.WL || 0)))) * (this.fogMul || 1);   // fogMul: thicker under water
    this.o.U.uFogDensity.value = this.fog0 * k; if (this.o.scene.fog) this.o.scene.fog.density = this.sfog0 * k;
    const uk = (this.fogMul || 1) > 1 ? 1 : 0;
    if (uk !== this.underK) {
      this.underK += Math.sign(uk - this.underK) * Math.min(Math.abs(uk - this.underK), dt * 2.5);
      this.o.U.uFogColor.value.copy(this.fogC0).lerp(this.deepC, this.underK);
      if (this.sfogC0) this.o.scene.fog.color.copy(this.sfogC0).lerp(this.deepC, this.underK);
    }
    const s = this.state, hard = !player.ground && s.d > 1.12 && s.out > 0.55 && s.want > 2;
    this.pushT = hard ? this.pushT + dt : Math.max(0, this.pushT - dt * 0.5);
    if (!this.prompt.open && this.pushT > 1.0 && this.cool <= 0) { this.prompt.show(); this.asked = (this.asked || 0) + 1; }
    if (this.prompt.open) { if (s.d < 1.0 || player.ground) this.awayT = (this.awayT || 0) + dt; else this.awayT = 0; if (this.awayT > 2) { this.prompt.hide(); this.awayT = 0; } }
  }
}
