// Field rites: the six spells the altar puzzles teach, and the travelling rites the chapters teach (Reedbreath from
// Mirrormere, Featherfoot from Bogmire Fen), which work in every place once learned. Each has its own look in the world
// and a short cooldown.
import * as THREE from 'three';
import { COL } from './magic.js';
import { SPELLS, chime } from './rites.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SILVER = [0.85, 0.92, 1.0], MOON = [0.7, 0.85, 1.0], LEAF = [0.55, 1.0, 0.45], WIND = [0.8, 1.0, 0.95], STAR = [0.85, 0.75, 1.0], FEATHERC = [1.0, 0.95, 0.82];
const CD = { lantern: 6, windcall: 14, moonstep: 30, threadbridge: 16, starfold: 3, vinecall: 9, reedbreath: 55, featherfoot: 50 };
const BREATH = 40, FEATHER = 40;
// The travelling rites' state, shared with the chapter that is playing (it is made before the field rites):
//   breath  seconds of Reedbreath left; sink: how far below swimming depth the witches are (they walk the bottom)
//   feather seconds of Featherfoot left (a chapter's soft ground asks it: Bogmire's mire, later snow crust and sand)
//   veil    false when a chapter draws its own under-water look (Mirrormere and Bogmire do, by the camera)
export const TRAVEL = { breath: 0, sink: 0, feather: 0, veil: true, tint: null };
// the still water's level at (x, z): one level (the valley, Mirrormere) or the region's own (the fen's channels)
const wlAt = (W, WL, x, z) => (W.wlAt ? W.wlAt(x, z) : WL);

export class FieldRites {
  constructor({ scene, world, solids, landmarks, parts, altars, WL }) {
    Object.assign(this, { scene, world, solids, landmarks, parts, altars, WL });
    this.cd = {}; this.trail = null; this.winds = []; this.bridges = []; this.moon = 0; this.foldsLeft = 2; this.vineUsed = false;
    this.bridgeMat = new THREE.MeshBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    this.threadMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
  }
  ready(id) { return !(this.cd[id] > 0); }
  // returns a line to show, or null
  cast(id, w, fwd) {
    if (!this.ready(id)) return `${SPELLS[id].name} is gathering again (${Math.ceil(this.cd[id])} s).`;
    const r = this[id](w, fwd); if (r === false) return null; if (typeof r === 'string' && r.startsWith('!')) return r.slice(1);
    this.cd[id] = CD[id]; return r || null;
  }

  // ------------------------------------------------ Lantern Sight: wisps drift toward the nearest unfinished place
  lantern(w) {
    const p = w.pos, cands = [];
    for (const a of this.altars.list) if (!a.kindled) cands.push({ x: a.x, z: a.z, name: `the ${a.name}` });
    for (const m of this.landmarks.marks) if (!this.landmarks.found.has(m.name)) cands.push({ x: m.x, z: m.z, name: 'somewhere you have not been' });
    let best = null, bd = 1e9; for (const c of cands) { const d = Math.hypot(c.x - p.x, c.z - p.z); if (d > 12 && d < bd) { bd = d; best = c; } }
    if (!best) return 'The lantern light rests. Every altar burns and every place is known.';
    this.trail = { t: 8, from: p.clone(), dir: V3(best.x - p.x, 0, best.z - p.z).normalize(), len: Math.min(60, bd - 4) };
    chime(660, 1.6, 0.06); chime(990, 2, 0.04);
    return `The lantern light leans toward ${best.name}, about ${Math.round(bd)} m away.`;
  }
  // ------------------------------------------------ Windcall: a column of wind at your feet
  windcall(w) {
    const p = w.pos, top = p.y + 30, col = { x: p.x, z: p.z, y0: p.y - 1, top, temp: 9 };
    this.landmarks.wells.push(col); this.winds.push(col);
    this.parts.ring(p.clone().add(V3(0, 0.2, 0)), WIND, 70, 0.8, 7, 0.5, 0.9); chime(392, 2.4, 0.06); chime(587, 2.4, 0.04);
    return null;
  }
  // ------------------------------------------------ Moonstep: water holds you for a while
  moonstep() { this.moon = 22; chime(523, 2.2, 0.05); chime(784, 2.6, 0.04); return 'Moonstep: the water will bear you for 22 seconds.'; }
  // ------------------------------------------------ Threadbridge: a level silver bridge out ahead
  threadbridge(w, fwd) {
    const len = 26, y = w.pos.y - 0.02, d = fwd.clone().setY(0).normalize(), c = w.pos.clone().addScaledVector(d, len / 2 + 0.5);
    const yaw = Math.atan2(d.x, d.z), g = new THREE.Group(); g.position.set(c.x, y, c.z); g.rotation.y = yaw;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, len), this.bridgeMat); deck.position.y = -0.03; g.add(deck);
    for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 5), this.threadMat); rail.rotation.x = Math.PI / 2; rail.position.set(s * 0.8, 0.9, 0); g.add(rail);
      for (let k = 0; k <= 8; k++) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 4), this.threadMat); post.position.set(s * 0.8, 0.45, -len / 2 + k * len / 8); g.add(post); } }
    g.scale.z = 0.01; this.scene.add(g);
    const b = { g, t: 14, grow: 0, x: c.x, z: c.z, y, yaw, len, w: 1.7 }; this.bridges.push(b); this.solids.temps.push(b);
    chime(880, 1.4, 0.05); chime(1320, 1.8, 0.03);
    return null;
  }
  // ------------------------------------------------ Starfold: a short blink forward, stopped by walls
  starfold(w, fwd) {
    if (!w.ground && this.foldsLeft <= 0) return '!You have folded twice already. Touch the ground to fold again.';
    const d = fwd.clone().setY(0).normalize(), from = w.pos.clone().add(V3(0, 1, 0)), to = from.clone().addScaledVector(d, 12);
    const k = this.solids.clear(from, to), dest = from.clone().lerp(to, k).add(V3(0, -1, 0));
    this.parts.burst(w.pos.clone().add(V3(0, 1, 0)), STAR, 50, 4, 0.4, 0.7);
    w.pos.copy(dest); if (!w.ground) { this.foldsLeft--; w.vy = Math.max(w.vy, 2); }
    this.parts.burst(w.pos.clone().add(V3(0, 1, 0)), STAR, 50, 4, 0.4, 0.7); chime(1046, 0.9, 0.05);
    return null;
  }
  // ------------------------------------------------ Vinecall: a vine flings you up
  vinecall(w) {
    if (!w.ground && this.vineUsed) return '!The vine needs ground to grow from again.';
    if (!w.ground) this.vineUsed = true;
    this.vine = { t: 1.4, x: w.pos.x, z: w.pos.z, y0: w.pos.y };
    w.vy = 21; w.ground = false; w.soar = true; w.leapUsed = false; w.flyV = V3(Math.sin(w.yaw), 0, Math.cos(w.yaw)).multiplyScalar(Math.max(3, w.speed || 0));
    chime(262, 1.6, 0.06); chime(392, 1.8, 0.04);
    return null;
  }

  // ------------------------------------------------ Reedbreath: breathe under water; over deep water they sink and walk the bottom
  reedbreath(w) {
    TRAVEL.breath = BREATH; chime(294, 2.2, 0.05); chime(440, 2.6, 0.04);
    this.parts.ring(w.pos.clone().add(V3(0, 0.3, 0)), [0.6, 0.95, 0.9], 50, 0.5, 4, 0.4, 1.0);
    return `Reedbreath: for ${BREATH} seconds the water lets you breathe. Swim out over deep water and you will sink; jump to rise.`;
  }
  // ------------------------------------------------ Featherfoot: mud, mire, snow crust and soft sand bear you
  featherfoot(w) {
    TRAVEL.feather = FEATHER; chime(587, 1.8, 0.05); chime(880, 2.2, 0.035);
    this.parts.ring(w.pos.clone().add(V3(0, 0.1, 0)), FEATHERC, 60, 0.6, 5, 0.4, 1.1);
    return `Featherfoot: for ${FEATHER} seconds mud and mire bear you like dry ground.`;
  }
  // the floor she swims at: a chapter or the valley hands in its own (swimming depth); Reedbreath lowers it
  swimFloor(w, def) { return def - TRAVEL.sink; }
  camFloor(def) { return TRAVEL.sink > 0.4 ? -1e9 : def; }
  diving() { return TRAVEL.sink > 1; }

  // the player's feet: the floor Moonstep gives (or -inf)
  waterFloor() { return this.moon > 0 ? this.WL + 0.02 : -1e9; }
  update(dt, w) {
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
    if (w.ground) { this.foldsLeft = 2; this.vineUsed = false; }
    const P = this.parts;
    // Reedbreath: over deep water she sinks and walks the bottom; holding jump she rises; when it ends she floats up
    if (TRAVEL.breath > 0) {
      TRAVEL.breath -= dt; const W = this.world, L = wlAt(W, this.WL, w.pos.x, w.pos.z), bed = W.h(w.pos.x, w.pos.z), room = Math.max(0, L - 0.9 - bed - 0.2);
      if (room > 0.5) TRAVEL.sink = Math.min(room, Math.max(0, TRAVEL.sink + (w.jumpLatch ? -3 : 2.2) * dt));
      else TRAVEL.sink = Math.max(0, Math.min(room, TRAVEL.sink - 3 * dt));
      if (TRAVEL.breath <= 0 && this.onSay) this.onSay('Reedbreath fades. Up you come.', 2200);
      if (TRAVEL.sink > 0.5 && Math.random() < dt * 10) P.emit(w.pos.x, w.pos.y + 1.6, w.pos.z, (Math.random() - 0.5) * 0.4, 2, (Math.random() - 0.5) * 0.4, [0.7, 0.95, 1.0], 0.18, 1.4, 0.2);
    } else TRAVEL.sink = Math.max(0, TRAVEL.sink - 4 * dt);
    // under the water, where no chapter draws its own look: a green-blue veil while her head is under
    if (TRAVEL.veil && (TRAVEL.sink > 0 || this.veilOn)) { const on = w.pos.y + 1.5 < wlAt(this.world, this.WL, w.pos.x, w.pos.z) - 0.1; if (on !== this.veilOn) { this.veilOn = on; veil(on, TRAVEL.tint); } }
    // Featherfoot: a faint light at her feet while it lasts
    if (TRAVEL.feather > 0) {
      TRAVEL.feather -= dt; if (TRAVEL.feather <= 0 && this.onSay) this.onSay('Featherfoot fades. The ground is only ground again.', 2400);
      if (w.ground && (w.speed || 0) > 0.5 && Math.random() < dt * 24) P.emit(w.pos.x + (Math.random() - 0.5) * 0.5, w.pos.y + 0.08, w.pos.z + (Math.random() - 0.5) * 0.5, 0, 0.5, 0, FEATHERC, 0.3, 0.9, 0.6);
    }
    // lantern wisps drifting along the trail
    if (this.trail) { const T = this.trail; T.t -= dt; if (T.t <= 0) this.trail = null;
      else { T.head = (T.head || 0) + dt * 22; // a bright head runs along the trail again and again, leaving lanterns behind it
        for (let k = 0; k < 5; k++) { const u = Math.random() * T.len, x = T.from.x + T.dir.x * u, z = T.from.z + T.dir.z * u, y = Math.max(this.world.h(x, z), this.WL) + 1.1 + Math.sin(u * 0.4 + T.t * 3) * 0.3;
          P.emit(x, y, z, T.dir.x * 1.5, 0.2, T.dir.z * 1.5, COL.free, 0.6, 1.4, 0.5); }
        const u = T.head % T.len, x = T.from.x + T.dir.x * u, z = T.from.z + T.dir.z * u, y = Math.max(this.world.h(x, z), this.WL) + 1.3;
        for (let k = 0; k < 4; k++) P.emit(x, y, z, (Math.random() - 0.5) * 1.5, (Math.random() - 0.2) * 1.5, (Math.random() - 0.5) * 1.5, COL.ioB, 0.9, 0.9, 1.2);
        const ex = T.from.x + T.dir.x * T.len, ez = T.from.z + T.dir.z * T.len, ey = Math.max(this.world.h(ex, ez), this.WL); // a beacon where the trail ends
        for (let k = 0; k < 3; k++) P.emit(ex + (Math.random() - 0.5) * 0.8, ey + Math.random() * 2, ez + (Math.random() - 0.5) * 0.8, 0, 5 + Math.random() * 4, 0, COL.free, 0.6, 1.6, 0.4); } }
    // wind columns
    for (const c of this.winds) { c.temp -= dt; for (let k = 0; k < 4; k++) { const a = Math.random() * 6.28, r = 0.4 + Math.random() * 1.4;
      P.emit(c.x + Math.cos(a) * r, c.y0 + Math.random() * (c.top - c.y0) * 0.6, c.z + Math.sin(a) * r, -Math.sin(a) * 2, 9 + Math.random() * 6, Math.cos(a) * 2, WIND, 0.35, 1.2, 0.3); } }
    for (const c of this.winds.filter(c => c.temp <= 0)) { const i = this.landmarks.wells.indexOf(c); if (i >= 0) this.landmarks.wells.splice(i, 1); }
    this.winds = this.winds.filter(c => c.temp > 0);
    // moonstep shimmer at the feet while on water
    if (this.moon > 0) { this.moon -= dt; if (Math.abs(w.pos.y - (this.WL + 0.02)) < 0.2 && Math.random() < dt * 30) P.ring(V3(w.pos.x, this.WL + 0.05, w.pos.z), MOON, 10, 0.3, 1.5, 0.3, 0.8);
      if (this.moon <= 0) chime(330, 1.2, 0.04); }
    // bridges spin out, hold, then fray away
    for (const b of this.bridges) { b.t -= dt; b.grow = Math.min(1, b.grow + dt * 3); b.g.scale.z = Math.max(0.01, b.grow);
      const fade = Math.min(1, b.t / 2); b.g.visible = b.t > 0; b.fade = fade;
      if (b.t < 2 && Math.random() < 0.5) { const u = (Math.random() - 0.5) * b.len; P.emit(b.x + Math.sin(b.yaw) * u, b.y, b.z + Math.cos(b.yaw) * u, 0, -0.5, 0, SILVER, 0.3, 0.8); } }
    for (const b of this.bridges.filter(b => b.t <= 0)) { this.scene.remove(b.g); b.g.traverse(m => m.geometry && m.geometry.dispose()); const i = this.solids.temps.indexOf(b); if (i >= 0) this.solids.temps.splice(i, 1); }
    this.bridges = this.bridges.filter(b => b.t > 0);
    // the vine: leaves spiral up from where it burst
    if (this.vine) { const v = this.vine; v.t -= dt; if (v.t <= 0) this.vine = null;
      else for (let k = 0; k < 6; k++) { const hgt = (1.4 - v.t) * 22 * Math.random(), a = hgt * 0.9; P.emit(v.x + Math.cos(a) * 0.5, v.y0 + hgt, v.z + Math.sin(a) * 0.5, 0, 0.5, 0, Math.random() < 0.3 ? COL.heal : LEAF, 0.4, 1.4, 1, -2); } }
  }
}

// the under-water veil (as Mirrormere's): deep green-blue, or a chapter's own tint (Bogmire's peat-brown water)
function veil(on, tint) {
  let el = document.getElementById('underwater');
  if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'underwater'; el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .5s'; document.body.appendChild(el); }
  if (on) el.style.background = tint || 'radial-gradient(120% 90% at 50% 10%,rgba(60,140,140,.28),rgba(8,40,52,.62))';
  el.style.opacity = on ? 1 : 0;
}
