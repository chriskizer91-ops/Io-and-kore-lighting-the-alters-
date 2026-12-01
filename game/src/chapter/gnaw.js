// A chapter's Gnaw: the small ones (snarls round their stolen things, mirrorlings) and the place's great one, brought
// into the game the way the valley brings its Blight Wraiths (game/src/entity.js), with the creatures session's models.
// The same calls as the valley's Wraiths, so main.js's spells, blades and great rituals reach them unchanged:
//   list (each: entity, name, pos, radius, hp, max, state, alive(), point()), hit(t, power, big, how), guarding(),
//   update(dt, t, ctx)
// A small Gnaw hunts the witches ('hunt'); one cut or one small spell or two undoes it. Cut loose, its threads fall back
// into the cold, its stolen thing drops, ordinary again, and a pale moth rises. A great Gnaw (the place's own module)
// joins the list with add() and answers the same calls; its state is 'fight' while it fights (the boss bar shows it).
// Small ones never use 'fight' or 'rising', so the boss bar stays for the great one.
import * as THREE from 'three';
import { make } from '../creatures2/index.js';
import { COL } from '../magic.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SMALL = {
  snarls_mere: { name: 'Snarls', hp: 26, sight: 24, run: 6.5, walk: 1.6, reach: 1.8, dmg: 9, radius: 1.0, top: 0.6 },
  mirrorling_heron: { name: 'Mirrorling', hp: 46, sight: 34, run: 6, walk: 2, reach: 2.4, dmg: 12, radius: 0.8, top: 1.1, fits: true },
  mirrorling_otter: { name: 'Mirrorling', hp: 30, sight: 28, run: 7, walk: 2, reach: 1.8, dmg: 9, radius: 0.6, top: 0.3, fits: true },
};

export class Gnaw {
  // o: { scene, world, parts, bolts, WL, small or kinds (a place's own small Gnaw, the same shape as SMALL: Bogmire's snarls
  //      and pole-walkers, the Heartwood's Rotwardens; spellK, bladeK scale spells and blades, armour hides), wlAt?(x, z)
  //      (water at several levels; else world.wlAt), keepOut?(x, z) and fence?(g, x, z) (true: it may not step there) }
  constructor(o) { Object.assign(this, o); this.SM = (o.small || o.kinds) ? { ...SMALL, ...(o.small || {}), ...(o.kinds || {}) } : SMALL; this.list = []; this.cut = 0; this.onCut = null; this.pending = 0; }
  wl(x, z) { return this.wlAt ? this.wlAt(x, z) : this.world.wlAt ? this.world.wlAt(x, z) : this.WL; }
  guarding() { return false; }
  inFight() { return this.list.some(g => g.state === 'fight' || (g.state === 'hunt' && g.tgt)); }
  // a small Gnaw at (x, z); its model loads in the background (the place has preloaded its things)
  async spawn(key, x, z, o = {}) {
    const S = this.SM[key], W = this.world;
    const g = { entity: true, small: true, key, S, name: S.name, pos: V3(x, W.h(x, z), z), yaw: Math.random() * 6.28, hp: S.hp, max: S.hp, radius: S.radius, state: o.rise ? 'emerge' : 'idle',
      home: { x, z }, t: o.rise ? 0 : Math.random() * 3, tgt: null, cd: 1, wt: null, model: null, root: new THREE.Group(), speed: 0, move: null, hitT: 0 };
    g.alive = () => g.state === 'hunt' || g.state === 'idle';
    g.point = () => V3(g.pos.x, g.pos.y + S.top, g.pos.z);
    this.list.push(g); this.scene.add(g.root); g.root.visible = false;
    this.pending++;
    try { g.model = await make(key); g.root.add(g.model.root); g.root.traverse(m => { if (m.isMesh) m.frustumCulled = false; }); if (o.rise) { g.model.play('rise'); g.move = 'rise'; } else this.play(g, 'idle'); }
    catch (e) { console.warn('gnaw', key, e); }
    this.pending--;
    return g;
  }
  add(great) { this.list.push(great); return great; }
  play(g, m) { if (!g.model || g.move === m) return; g.move = m; g.model.play(m); }
  // spells (big false), blades (big true, how 'blade') and great rituals (big true, how 'great')
  hit(g, power, big, how) {
    if (g.great) return g.hit(power, big, how);
    if (!g.alive()) return null;
    const S = g.S, k = how === 'blade' ? (S.bladeK ?? 1.6) : how === 'great' ? 1 : (S.spellK ?? 1);
    g.hp -= power * k * (g.hideT > 0 ? 0.35 : 1); g.hitT = 0.3;
    // armour (a Rotwarden): hurt badly, it hides behind its bark for a moment (Bark Hide); spells only scratch it
    if (S.armour && g.hp > 0 && g.hp < g.max * 0.5 && !g.hidUsed) { g.hidUsed = true; g.hideT = 2.6; g.move = null; this.play(g, 'hide'); if (this.onHint) this.onHint(g, 'hide'); return null; }
    if (S.armour && !how && (!g.hintT || g.t - g.hintT > 10) && this.onHint) { g.hintT = g.t; this.onHint(g, 'spell'); }
    if (g.state === 'idle') { g.state = 'hunt'; }
    this.parts.burst(g.point(), COL.curseB, 14, 3, 0.3, 0.5);
    if (g.hp > 0) { if (g.move !== 'attack') { g.move = null; this.play(g, 'flinch'); g.flinchT = 0.7; } return null; }
    g.state = 'cut'; g.t = 0; g.move = null; if (g.model) { g.model.play('cutloose'); g.move = 'cutloose'; }
    this.parts.burst(g.point(), COL.free, 50, 5, 0.5, 1.2, 2); this.cut++;
    if (this.onCut) this.onCut(g);
    return 'banished';
  }
  update(dt, time, ctx) {
    const W = this.world, pp = ctx.player.pos, targets = ctx.targets(), P = this.parts;
    for (const g of this.list) {
      if (g.great) { g.update(dt, time, ctx); continue; }
      if (g.state === 'gone') continue;
      const d = Math.hypot(g.pos.x - pp.x, g.pos.z - pp.z), on = d < 160;
      g.root.visible = on && !!g.model; if (!on || !g.model) continue;
      const S = g.S; g.t += dt; g.hitT -= dt; g.cd -= dt; g.flinchT = (g.flinchT || 0) - dt; g.hideT = (g.hideT || 0) - dt;
      let want = 0, face = null;
      if (g.state === 'emerge') { if (g.t > 2.6) { g.state = 'hunt'; g.t = 0; } }
      else if (g.state === 'cut') { if (g.t > 3.4) { g.state = 'gone'; setTimeout(() => { this.scene.remove(g.root); }, 4000); } }
      else {
        // see the nearest witch
        let best = null, bd = 1e9; for (const t of targets) { const dd = Math.hypot(t.pos.x - g.pos.x, t.pos.z - g.pos.z); if (dd < S.sight && dd < bd) { bd = dd; best = t; } }
        if (best) { g.tgt = best; if (g.state === 'idle') g.state = 'hunt'; } else if (g.state === 'hunt' && Math.hypot(g.pos.x - g.home.x, g.pos.z - g.home.z) > 40) { g.tgt = null; g.wt = { ...g.home }; }
        if (g.tgt && g.state === 'hunt') {
          const dx = g.tgt.pos.x - g.pos.x, dz = g.tgt.pos.z - g.pos.z, dd = Math.hypot(dx, dz); face = Math.atan2(dx, dz);
          if (g.atk) { g.atk -= dt; want = S.run * 1.6; if (!g.hitDone && dd < S.reach + 0.6) { g.hitDone = true; ctx.taint(g.tgt, S.dmg, { x: g.pos.x, z: g.pos.z }); } if (g.atk <= 0) { g.atk = 0; g.cd = 1.6 + Math.random(); } }
          else if (dd < S.reach + 1.2 && g.cd <= 0) { g.atk = 0.9; g.hitDone = false; g.move = null; this.play(g, 'attack'); }
          else if (S.armour && dd > 7 && dd < 18 && g.cd <= 0 && !g.roots) { g.cd = 4 + Math.random() * 2; g.move = null; this.play(g, 'roots'); g.roots = { x: g.tgt.pos.x, z: g.tgt.pos.z, t: 0.9, tg: g.tgt }; }
          else want = dd > S.reach ? S.run : 0;
          // a mirrorling moves wrongly, in fits: it stops dead, then lurches
          if (S.fits) want *= (Math.sin(time * 3.1 + g.home.x) > 0.2 ? 1.5 : 0.05);
        } else if (g.wt) { const dx = g.wt.x - g.pos.x, dz = g.wt.z - g.pos.z; if (Math.hypot(dx, dz) > 1.5) { face = Math.atan2(dx, dz); want = S.walk; } else g.wt = null; }
        else if (Math.random() < dt * 0.25) { const a = Math.random() * 6.28, r = Math.random() * 10; g.wt = { x: g.home.x + Math.cos(a) * r, z: g.home.z + Math.sin(a) * r }; }
        if (g.roots) { const r = g.roots; r.t -= dt; if (Math.random() < dt * 40) P.emit(r.x + (Math.random() - 0.5) * 2, W.h(r.x, r.z) + 0.1, r.z + (Math.random() - 0.5) * 2, 0, 2.5, 0, COL.curse, 0.4, 0.7, 0.4);
          if (r.t <= 0) { g.roots = null; P.burst(V3(r.x, W.h(r.x, r.z) + 0.6, r.z), COL.curseB, 40, 4, 0.4, 0.6); if (r.tg && r.tg.pos && Math.hypot(r.tg.pos.x - r.x, r.tg.pos.z - r.z) < 2.4 && r.tg.pos.y < W.h(r.x, r.z) + 1.5) ctx.taint(r.tg, S.dmg * 0.8, { x: r.x + 0.01, z: r.z }); } }
        if (g.hideT > 0) want = 0;
        if (g.hitT > 0) want *= 0.2;
        if (face !== null) { const dd = ((face - g.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; g.yaw += Math.max(-dt * 5, Math.min(dt * 5, dd)); }
        g.speed += (want - g.speed) * Math.min(1, dt * 6);
        const nx = g.pos.x + Math.sin(g.yaw) * g.speed * dt, nz = g.pos.z + Math.cos(g.yaw) * g.speed * dt;
        if (W.wallDist(nx, nz) > 60 && (!this.keepOut || !this.keepOut(nx, nz)) && !(this.fence && this.fence(g, nx, nz))) { g.pos.x = nx; g.pos.z = nz; }
        if (Math.random() < dt * 10) P.emit(g.pos.x + (Math.random() - 0.5), g.pos.y + S.top, g.pos.z + (Math.random() - 0.5), 0, 0.8, 0, Math.random() < 0.5 ? COL.curse : COL.curseB, 0.3, 1.1, 0.5);
        if (!g.atk && g.flinchT <= 0 && !(g.hideT > 0) && !(g.roots && g.move === 'roots')) this.play(g, g.speed > S.run * 0.5 ? 'run' : g.speed > 0.3 ? 'walk' : 'idle');
      }
      g.pos.y = Math.max(W.h(g.pos.x, g.pos.z), this.wl(g.pos.x, g.pos.z) - (S.wade || 0.05));
      g.root.position.copy(g.pos); g.root.rotation.y = g.yaw;
      g.model.update(dt);
    }
  }
}
