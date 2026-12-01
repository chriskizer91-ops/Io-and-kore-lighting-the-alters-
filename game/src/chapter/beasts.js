// A chapter's beasts: the creatures session's models (game/src/creatures2) brought into the game with the valley's
// ways (game/src/creatures.js): cursed ones see, chase and lunge at the witches; small spells and light blade taps wear
// the curse down; calmed, the beast plays its whole change (the snarl is pulled out of it), makes its thank-you and goes
// back to its wild life. Never killed. The same calls as the valley's Creatures, so main.js needs no change:
//   list, hit(c, power, from), update(dt, t, ctx), setFree(c), freedCount, activeCount, spawn(...)
// Models are made the first time a beast comes near (a few a frame), so a page never builds what nobody sees.
// The chapter adds what its land does: pull(x, z, k, dt) drags cursed beasts toward a point (the False Moon's Pull),
// onWater(c) is called when a cursed land beast is dragged to the water's edge.
// A place may bring its own kinds (o.kinds, the same shape as KINDS; Bogmire's in chapter/bogmire/kinds.js) and its
// water may lie at several levels (world.wlAt, the regionkit's fen); with one level (Mirrormere) nothing changes.
// (chapter4) A land with water at several levels may also hand in wlAt(x, z) itself; a place that walls part of itself
// off hands in fence(c, x, z) (true: the beast may not step to x, z).
import * as THREE from 'three';
import { preload, makeNow, CLOCK } from '../creatures2/index.js';
import { COL } from '../magic.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// how each beast moves and fights (like SPECIES in creatures.js). ground: 'land' stays out of the water, 'shore' wades
// into the shallows, 'swim' goes anywhere in the water, 'water' only in the lake, 'fly' hovers.
export const KINDS = {
  heron: { name: 'grey heron', R: 0.3, L: 0.5, top: 1.05, walk: 1.3, run: 6.2, sight: 30, fov: 2.4, reach: 2.6, windup: 0.45, dash: 12, dashT: 0.32, dmg: 11, curse: 55, ground: 'shore' },
  otter: { name: 'otter', R: 0.22, L: 0.6, top: 0.3, walk: 1.6, run: 7.5, sight: 26, fov: 2.6, reach: 2.2, windup: 0.35, dash: 12, dashT: 0.32, dmg: 9, curse: 40, ground: 'swim' },
  elkcow: { name: 'lake elk', R: 0.55, L: 1.1, top: 1.9, walk: 1.8, run: 8.5, sight: 36, fov: 2.2, reach: 3.2, windup: 0.55, dash: 14, dashT: 0.5, dmg: 17, curse: 80, ground: 'land' },
  elkbull: { name: 'lake elk bull', R: 0.65, L: 1.3, top: 3.4, walk: 1.7, run: 8.8, sight: 38, fov: 2.2, reach: 3.6, windup: 0.65, dash: 15, dashT: 0.55, dmg: 24, curse: 120, ground: 'land' },
  pike: { name: 'pike', R: 0.25, L: 0.9, top: 0.2, walk: 1.5, run: 7, sight: 18, fov: 3.2, reach: 4.5, windup: 0.5, dash: 11, dashT: 0.4, dmg: 10, curse: 35, ground: 'water' },
  dragonfly: { name: 'dragonfly', R: 0.12, L: 0.2, top: 0.1, walk: 3, run: 8, sight: 26, fov: 3.6, reach: 5, windup: 0.4, dash: 13, dashT: 0.45, dmg: 6, curse: 22, ground: 'fly' },
  heronqueen: { name: 'Stillwater, the Heron Queen', great: true, R: 1.6, L: 3.0, top: 8.2, walk: 1.6, run: 4.5, sight: 46, fov: 3.0, reach: 7.5, windup: 0.85, dash: 7, dashT: 0.45, dmg: 22, curse: 700, ground: 'shore', leash: 34,
    freedLine: 'Stillwater, the Heron Queen, is herself again. She bows, the pearl in her crest alight.' },
};

export class Beasts {
  // o: { scene, world, parts, WL, preset, keys (the place's creatures2 keys), small (half-size textures on a phone), kinds }
  constructor(o) {
    Object.assign(this, o); this.K = o.kinds ? { ...KINDS, ...o.kinds } : KINDS; this.wlAt = o.wlAt || null; this.fence = o.fence || null; this.kinds = o.kinds || null; this.list = []; this.freedCount = 0; this.activeCount = 0; this.tmp = V3(); this.onWater = null; this.pullAt = null;
    this.maxBuild = 2; this.made = 0;
  }
  async load(keys) { await preload(keys, { small: this.preset === 'phone' }); }
  // a beast at (x, z); not built until it first comes near
  spawn(sp, x, z, cursed = true, home) {
    const S = this.K[sp]; if (!S) return null;                // the valley's Gloam Moth and others don't live here
    const W = this.world, c = {
      sp, S, x, z, y: W.h(x, z), yaw: Math.random() * 6.28, speed: 0, state: cursed ? 'wander' : 'peace', curse: cursed ? S.curse : 0, cursed, great: !!S.great,
      home: home || { x, z }, tgt: null, t: Math.random() * 3, gait: Math.random() * 6, wt: null, hitT: 0, barT: 0, flyH: 1.2 + Math.random() * 1.8, model: null, move: null, root: null,
      radius: S.R + (S.ground === 'fly' ? 0.6 : 0.5), active: false, calmT: -1,
    };
    c.alive = () => c.cursed && c.active;
    c.point = () => this.tmp.set(c.x, c.y + Math.max(0.3, S.top * 0.6), c.z).clone();
    this.list.push(c);
    return c;
  }
  build(c) {
    const m = makeNow(c.sp, { bright: 1.6 }); c.model = m; c.root = new THREE.Group(); c.root.add(m.root); this.scene.add(c.root);
    c.root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    m.setLook(c.cursed); c.move = null; this.play(c, c.cursed ? 'idle' : 'wild');
    // the curse's bar, as in the valley
    const bar = new THREE.Group(); bar.visible = false;
    bar.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 0.08), new THREE.MeshBasicMaterial({ color: '#120818', transparent: true, opacity: 0.7, depthWrite: false })));
    c.fill = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.06).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ color: '#ff50e0', depthWrite: false })); c.fill.position.set(-0.5, 0, 0.001); bar.add(c.fill);
    bar.position.y = c.S.top + 0.4; bar.scale.setScalar(c.great ? 3 : 1); c.bar = bar; c.root.add(bar);
    this.made++;
  }
  play(c, move) { if (c.move === move || !c.model) return; c.move = move; c.model.play(move); }
  setFree(c, silent) {
    c.cursed = false; c.state = 'peace'; c.curse = 0; c.tgt = null;
    if (c.model) { if (silent) { c.model.setLook(false); this.play(c, 'wild'); } else { c.calmT = 0; c.move = 'calmed'; c.model.play('calmed'); } }
    if (c.bar) c.bar.visible = false;
  }
  hit(c, power, from) {
    if (!c.cursed) return false;
    c.curse -= power; c.hitT = 0.25; c.barT = 3;
    if (c.state === 'wander' || c.state === 'search') { c.state = 'alert'; c.t = 0.4; c.tgt = from; }
    if (c.model && c.state !== 'attack' && c.state !== 'windup' && !c.great) { c.move = null; this.play(c, 'flinch'); c.flinchT = 0.7; }
    if (c.curse <= 0) {
      this.setFree(c, false); this.freedCount++;
      const p = c.point(), P = this.parts, k = c.great ? 3 : 1;
      P.burst(p, COL.free, 60 * k, 7 * k, 0.5, 1.4, 2); P.burst(p, COL.curseB, 40 * k, 5 * k, 0.45, 1.0, 3);
      for (let i = 0; i < 30 * k; i++) P.emit(p.x, p.y, p.z, (Math.random() - 0.5) * 2, 3 + Math.random() * 4, (Math.random() - 0.5) * 2, COL.curse, 0.6, 1.8, 0.5);
      return true;
    }
    return false;
  }
  los(a, b) { const W = this.world; for (let k = 1; k < 10; k++) { const t = k / 10; if (W.h(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) > a.y + (b.y - a.y) * t) return false; } return true; }
  // the still water's level here (one level in Mirrormere; the fen's channels and the Heartwood's lakes at several)
  wl(x, z) { return this.wlAt ? this.wlAt(x, z) : this.world.wlAt ? this.world.wlAt(x, z) : this.WL; }
  // where a beast of this kind may stand
  ok(S, x, z) {
    if (this.world.wallDist(x, z) < 70) return false;
    if (this.keepOut && this.keepOut(x, z, S)) return false;      // a place's own no-go ground (Bogmire: the thickets round the dark heart)
    const h = this.world.h(x, z), WL = this.wl(x, z), g = S.ground;
    if (g === 'land') return h > WL - 0.25;
    if (g === 'shore') return h > WL - 1.1;
    if (g === 'water') return h < WL - 0.7 && this.world.shoreAt(x, z) > -40;
    return true;
  }
  update(dt, time, ctx) {
    const W = this.world, P = this.parts, cam = ctx.camera, pp = ctx.player.pos;
    for (const c of this.list) c.d = Math.hypot(c.x - pp.x, c.z - pp.z);
    const near = this.list.filter(c => c.d < (c.great ? 240 : 170)).sort((a, b) => a.d - b.d).slice(0, ctx.maxCreatures);
    for (const c of this.list) c.active = false;
    let built = 0; for (const c of near) { if (!c.model) { if (built >= this.maxBuild) continue; this.build(c); built++; } c.active = true; }
    for (const c of this.list) if (c.root) c.root.visible = c.active;
    this.activeCount = near.length;
    const targets = ctx.targets();
    for (const c of this.list) {
      if (!c.active) continue;
      const S = c.S; c.t -= dt; c.hitT -= dt; c.barT -= dt; c.flinchT = (c.flinchT || 0) - dt;
      let want = 0, face = null;
      if (c.cursed) {
        const eye = V3(c.x, c.y + Math.max(0.4, S.top), c.z); let best = null, bd = 1e9;
        for (const t of targets) {
          const dx = t.pos.x - c.x, dz = t.pos.z - c.z, d = Math.hypot(dx, dz), sight = S.sight * (t.decoy ? 1.4 : 1);
          if (d > sight) continue;
          const ang = Math.abs(((Math.atan2(dx, dz) - c.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (!(d < 7 || ang < S.fov / 2 || c.state === 'chase' || c.state === 'attack')) continue;
          if (S.ground !== 'fly' && !this.los(eye, V3(t.pos.x, t.pos.y + 1.2, t.pos.z))) continue;
          const sc = d * (t.decoy ? 0.4 : 1); if (sc < bd) { bd = sc; best = t; }
        }
        if (best) { c.lastSeen = { x: best.pos.x, z: best.pos.z }; c.lostT = 0; if (c.state === 'wander' || c.state === 'search') { c.state = 'alert'; c.t = 0.6; P.burst(V3(c.x, c.y + S.top + 0.4, c.z), COL.curseB, 12, 2, 0.4, 0.6, 1); } c.tgt = best; }
        else if (c.state === 'chase') { c.lostT = (c.lostT || 0) + dt; if (c.lostT > 3) { c.state = 'search'; c.t = 6; } }
        if (c.great && Math.hypot(c.x - c.home.x, c.z - c.home.z) > S.leash && (c.state === 'chase' || c.state === 'search')) { c.state = 'wander'; c.wt = { ...c.home }; c.tgt = null; }
        if (Math.random() < dt * (c.great ? 30 : 6)) P.emit(c.x + (Math.random() - 0.5) * S.R * 2, c.y + S.top * (0.5 + Math.random() * 0.5), c.z + (Math.random() - 0.5) * S.L, 0, 0.8 + Math.random(), 0, Math.random() < 0.5 ? COL.curse : COL.curseB, 0.35, 1.3, 0.6);
      }
      const tg = c.tgt && c.tgt.pos;
      switch (c.state) {
        case 'wander': case 'peace': {
          if (c.t <= 0) { c.t = 3 + Math.random() * 6; if (Math.random() < 0.4) c.wt = null; else { const a = Math.random() * 6.28, r = Math.random() * (c.great ? 18 : 30); c.wt = { x: c.home.x + Math.cos(a) * r, z: c.home.z + Math.sin(a) * r }; } }
          if (c.wt) { const dx = c.wt.x - c.x, dz = c.wt.z - c.z; if (Math.hypot(dx, dz) > 1.5) { face = Math.atan2(dx, dz); want = S.walk; } else c.wt = null; }
          if (c.state === 'peace' && Math.random() < dt * 0.8) P.emit(c.x, c.y + S.top + 0.2, c.z, 0, 1, 0, COL.free, 0.25, 1.4, 1);
          break;
        }
        case 'alert': if (tg) face = Math.atan2(tg.x - c.x, tg.z - c.z); if (c.t <= 0) c.state = 'chase'; break;
        case 'chase': {
          if (!tg) { c.state = 'wander'; break; }
          const dx = tg.x - c.x, dz = tg.z - c.z, d = Math.hypot(dx, dz);
          face = Math.atan2(dx, dz); want = S.run;
          if (d < S.reach + (S.ground === 'fly' ? 2 : 0) && (c.cd || 0) <= 0) { c.state = 'windup'; c.t = S.windup; }
          if (d < S.reach * 0.5) want = 0;
          break;
        }
        case 'windup': if (tg) face = Math.atan2(tg.x - c.x, tg.z - c.z); want = -0.6; if (c.t <= 0) { c.state = 'attack'; c.t = S.dashT; c.hitDone = false; } break;
        case 'attack': {
          want = S.dash; face = null;
          const reachK = c.great ? S.reach * 0.8 : 0;
          for (const t of targets) if (!c.hitDone && !t.decoy && Math.hypot(t.pos.x - c.x, t.pos.z - c.z) < c.radius + 0.8 + reachK && Math.abs(t.pos.y + 1 - (c.y + Math.min(S.top, 1.2))) < 2.4 + (c.great ? 4 : 0)) { c.hitDone = true; ctx.taint(t, S.dmg, c); }
          if (c.t <= 0) { c.state = 'chase'; c.cd = (c.great ? 2.4 : 1.4) + Math.random(); }
          break;
        }
        case 'search': {
          if (c.lastSeen) { const dx = c.lastSeen.x - c.x, dz = c.lastSeen.z - c.z; if (Math.hypot(dx, dz) > 2) { face = Math.atan2(dx, dz); want = S.walk * 1.6; } }
          if (c.t <= 0) { c.state = 'wander'; c.t = 0; }
          break;
        }
      }
      c.cd = (c.cd || 0) - dt;
      if (c.hitT > 0) want *= c.great ? 0.6 : 0.2;
      if (c.calmT >= 0) want = 0;
      // the False Moon's Pull: cursed beasts are dragged toward the lake
      let pullV = null;
      if (this.pullAt && c.cursed && !c.great && S.ground !== 'water') { const p = this.pullAt, dx = p.x - c.x, dz = p.z - c.z, l = Math.hypot(dx, dz); if (l > 1 && l < p.r) pullV = { x: dx / l * p.k, z: dz / l * p.k }; }
      if (face !== null) { const d = ((face - c.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; c.yaw += Math.max(-dt * (c.great ? 2.2 : 4.5), Math.min(dt * (c.great ? 2.2 : 4.5), d)); }
      c.speed += (want - c.speed) * Math.min(1, dt * (c.state === 'attack' ? 10 : 4));
      let nx = c.x + Math.sin(c.yaw) * c.speed * dt, nz = c.z + Math.cos(c.yaw) * c.speed * dt;
      if (pullV) { nx += pullV.x * dt; nz += pullV.z * dt; }
      if (this.ok(S, nx, nz) && !(this.fence && this.fence(c, nx, nz))) { c.x = nx; c.z = nz; }
      else { if (pullV && S.ground === 'land' && this.onWater && !c.atWaterT) { c.atWaterT = 6; this.onWater(c); } c.yaw += 4.5 * dt; c.t = Math.min(c.t, 0.2); c.wt = null; }
      if (c.atWaterT) c.atWaterT = Math.max(0, c.atWaterT - dt);
      if (S.ground !== 'fly' && S.ground !== 'water') { const p = { x: c.x, z: c.z }; W.collide(p, S.R * 0.6); c.x = p.x; c.z = p.z; }
      const gh = W.h(c.x, c.z), WL = this.wl(c.x, c.z);
      if (S.ground === 'fly') {
        let fh = c.flyH + Math.sin(time * 1.3 + c.gait) * 0.4;
        if (c.state === 'attack' && tg) fh = Math.max(0.8, (tg.y - Math.max(gh, WL)) + 1.2);
        c.y += (Math.max(gh, WL) + fh - c.y) * Math.min(1, dt * (c.state === 'attack' ? 6 : 2));
      } else if (S.ground === 'water') c.y = WL - (c.state === 'attack' || c.state === 'windup' ? 0.05 : 0.35);
      else if (S.ground === 'swim' && gh < WL - 0.3) c.y = WL - 0.12;
      else c.y = gh;
      // moves: what the beast is doing, as the creatures session named them
      if (c.model) {
        if (c.calmT >= 0) { c.calmT += dt; if (c.calmT > 3.5 && c.move === 'calmed') { c.move = null; this.play(c, 'thanks'); } if (c.calmT > 6.6) { c.calmT = -1; c.move = null; this.play(c, 'wild'); } }
        else if (c.state === 'windup' || c.state === 'attack') this.play(c, 'attack');
        else if (c.flinchT > 0) { /* the flinch plays out */ }
        else if (c.speed > S.run * 0.55) this.play(c, 'run');
        else if (c.speed > 0.3) this.play(c, 'walk');
        else this.play(c, c.cursed ? 'idle' : 'wild');
        c.root.position.set(c.x, c.y, c.z); c.root.rotation.y = c.yaw;
        c.model.update(dt);
        c.bar.visible = c.cursed && c.barT > 0;
        if (c.bar.visible) { c.bar.quaternion.copy(cam.quaternion).premultiply(c.root.quaternion.clone().invert()); c.fill.scale.x = Math.max(0.001, c.curse / S.curse); }
      }
    }
  }
}
export { CLOCK };
