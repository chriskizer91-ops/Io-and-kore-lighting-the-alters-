// The airship: Noi, the Grey Hat, his ship, the landing spot, and travelling between the eleven places.
//
// A page makes one Airship and calls airship.update(dt) every frame. While a scene is playing (boarding and lifting
// away, or flying in and landing), update() returns true: the airship draws that frame itself and the page skips its
// own play for the frame. Everything else (the ship coming down, Noi waiting, talking to him) happens during play.
//
//   const air = new Airship({ scene, camera, place: 'home', witches: { io, kore }, lead: () => player,
//     ground: (x, z) => world.h(x, z), animate: animateWitch, draw: () => composer.render(), beforeDraw, paused, toast });
//   air.arrive()          Noi flies in and lands at this place's landing spot (the story's first landing, or a call)
//   air.call(x, z)        the edge's "Call the airship?": he comes to the landing spot (one per place)
//   air.fromTicket(got)   on a page reached by airship: the witches arrive aboard, and step off
//   Airship.takeTicket()  before the page reads its saves: puts the travelling saves back (travel.js)
import * as THREE from 'three';
import { makeShip, ABOARD, HOVER } from './ship.js';
import { makeNoi } from './noi.js';
import { makeLanding } from './landing.js';
import { PLACES, placeById, choosable, LINES } from './places.js';
import { packTicket, takeTicket, readTravel, writeTravel } from './travel.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const CSS = `
#air-say{position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(520px,92vw);z-index:15;
  background:rgba(18,10,28,.88);border:1px solid rgba(240,201,122,.45);border-radius:18px;padding:12px 16px 12px;color:#f4e6d6;text-align:center;
  font:17px/1.4 var(--serif,'Cormorant Garamond',Georgia,serif);box-shadow:0 10px 34px rgba(0,0,0,.45);transition:opacity .3s}
#air-say b{display:block;font:700 15px var(--title,Georgia,serif);color:#f0c97a;letter-spacing:.06em;margin-bottom:2px}
#air-say p{margin:0;font-style:italic}
#air-say .row{display:flex;gap:10px;justify-content:center;margin-top:10px}
#air-say button,#air-talk{font:600 16px var(--serif,Georgia,serif);color:#f4e6d6;background:rgba(42,18,54,.9);border:1px solid rgba(240,201,122,.5);border-radius:14px;padding:9px 16px;cursor:pointer;min-height:44px}
#air-say button.go{background:rgba(240,201,122,.28);border-color:#f0c97a}
#air-talk{position:fixed;left:50%;bottom:max(96px,calc(env(safe-area-inset-bottom) + 96px));transform:translateX(-50%);z-index:12;pointer-events:auto}
#air-talk small{opacity:.65;font-size:13px;margin-left:6px}
.air-gone{display:none!important}
#air-veil{position:fixed;inset:0;background:#07040c;opacity:0;pointer-events:none;transition:opacity .9s;z-index:16}
#air-veil.on{opacity:1}
#air-bars{position:fixed;inset:0;pointer-events:none;z-index:9}
#air-bars::before,#air-bars::after{content:"";position:absolute;left:0;right:0;height:0;background:#000;transition:height .7s}
#air-bars::before{top:0}#air-bars::after{bottom:0}
#air-bars.on::before,#air-bars.on::after{height:7vh}
`;

export class Airship {
  static takeTicket(o) { return takeTicket(o); }
  // a great altar has been lit here: the next place opens (when the game asks for that) and the sunstone takes a charge
  litAltar(id = this.place.id) {
    const tv = this.travel = readTravel(); tv.lit = [...new Set([...(tv.lit || []), id])]; writeTravel(tv);
    this.ship.charge(tv.lit.length); this.charged = true;
  }
  constructor(c) {
    this.c = c; this.place = placeById(c.place) || PLACES[0];
    this.spot = c.spot || this.place.spot || { x: 0, z: 0, yaw: 0 };
    this.travel = readTravel();
    this.state = 'away'; this.t = 0; this.st = {};
    const g = c.ground(this.spot.x, this.spot.z);
    // the landing spot: the post stands to the left of where the plank comes down
    this.landing = makeLanding(); c.scene.add(this.landing.root);
    this.ship = makeShip(); this.ship.root.visible = false; c.scene.add(this.ship.root);
    this.ship.charge((this.travel.lit || []).length);
    this.noi = makeNoi(); this.noi.root.visible = false; c.scene.add(this.noi.root);
    this.hoverY = g + HOVER + 1.3;                                       // her deck when she hovers (her keel is 1.3 m below it)
    this.placeShip(this.spot.x, this.hoverY, this.spot.z, this.spot.yaw);
    this.ship.setPlankDrop(g); this.ship.plank(1);
    const foot = this.ship.plankFoot(V3());
    this.foot = foot; this.side = V3(foot.x - this.spot.x, 0, foot.z - this.spot.z).normalize();
    this.ship.plank(0);
    const fwd = V3(Math.sin(this.spot.yaw), 0, Math.cos(this.spot.yaw));
    this.noiSpot = foot.clone().addScaledVector(this.side, 1.3).addScaledVector(fwd, 0.9); this.noiSpot.y = c.ground(this.noiSpot.x, this.noiSpot.z);
    const lp = foot.clone().addScaledVector(this.side, 0.6).addScaledVector(fwd, 3.2);
    this.landing.root.position.set(lp.x, c.ground(lp.x, lp.z), lp.z); this.landing.root.rotation.y = Math.atan2(-this.side.x, -this.side.z);
    this.ui();
  }
  get busy() { return this.state === 'boarding' || this.state === 'flyin'; }
  get tris() { return this.ship.tris + this.noi.tris + this.landing.tris; }
  placeShip(x, y, z, yaw) { const r = this.ship.root; r.position.set(x, y, z); r.rotation.y = yaw; r.updateMatrixWorld(true); }
  noiOnDeck(spot, faceYaw) { const p = this.ship.spot(spot[0], spot[1], spot[2], V3()); this.noi.root.position.copy(p); this.noi.root.rotation.y = faceYaw; }

  // ------------------------------------------------------------ what the player sees: a prompt, and Noi's words
  ui() {
    if (!document.getElementById('air-css')) { const s = document.createElement('style'); s.id = 'air-css'; s.textContent = CSS; document.head.appendChild(s); }
    const el = (h) => { const d = document.createElement('div'); d.innerHTML = h; const n = d.firstElementChild; document.body.appendChild(n); return n; };
    this.el = {
      talk: el('<button id="air-talk" class="air-gone" type="button">Talk to Noi<small>C</small></button>'),
      say: el('<section id="air-say" class="air-gone" aria-live="polite"><b>Noi</b><p></p><div class="row"></div></section>'),
      veil: el('<div id="air-veil"></div>'), bars: el('<div id="air-bars"></div>'),
    };
    if (matchMedia('(pointer: coarse)').matches) this.el.talk.querySelector('small').remove();
    this.el.talk.addEventListener('click', () => this.talk());
    addEventListener('keydown', (e) => { if (e.code === 'KeyC' && !this.el.talk.classList.contains('air-gone')) this.talk(); });
  }
  say(lines, choices, ms) {
    const s = this.el.say; s.querySelector('p').innerHTML = lines.map((l) => l.replace(/&/g, '&amp;').replace(/</g, '&lt;')).join('<br>');
    const row = s.querySelector('.row'); row.innerHTML = '';
    for (const ch of choices || []) { const b = document.createElement('button'); b.type = 'button'; b.textContent = ch.label; if (ch.go) b.className = 'go'; b.onclick = ch.fn; row.appendChild(b); }
    s.classList.remove('air-gone'); clearTimeout(this.sayT); if (ms) this.sayT = setTimeout(() => this.hush(), ms);
  }
  hush() { this.el.say.classList.add('air-gone'); }

  // ------------------------------------------------------------ the ship comes down at this place's landing spot
  arrive(o = {}) {
    if (this.state !== 'away') return false;
    // she comes in from the sea side, high, and lets herself down over the last stretch
    const fwd = V3(Math.sin(this.spot.yaw), 0, Math.cos(this.spot.yaw)), dist = o.far || 420;
    const from = V3(this.spot.x, 0, this.spot.z).addScaledVector(fwd, -dist);
    let top = 0; for (let k = 0; k <= 20; k++) { const p = V3(this.spot.x, 0, this.spot.z).lerp(from, k / 20); top = Math.max(top, this.c.ground(p.x, p.z)); }
    this.st = { from, fly: o.time || 18, high: Math.max(top + 45, this.hoverY + 90), lead: o.lead };
    this.state = 'arriving'; this.t = 0; this.ship.root.visible = true; this.noi.root.visible = true; this.ship.plank(0);
    if (o.say !== false && this.c.toast) this.c.toast('A light in the sky over the sea, coming lower.', 3600);
    return true;
  }
  call(x, z) {
    if (this.state === 'away') return this.arrive({ far: 300, time: 13 });
    if (this.c.toast) this.c.toast(`Noi is waiting ${this.place.land}.`, 3000); return false;
  }
  // where along her approach she is at time t (0..1): a long glide in, then down onto the spot
  approach(k, out) {
    const S = this.st, e = ease(k), p = out.copy(S.from).lerp(V3(this.spot.x, 0, this.spot.z), 1 - Math.pow(1 - e, 1.6));
    const down = ease((k - 0.55) / 0.45); p.y = S.high + (this.hoverY - S.high) * down;
    return p;
  }

  // ------------------------------------------------------------ talking to Noi on the landing ground
  talk() {
    if (this.state !== 'landed') return;
    this.el.talk.classList.add('air-gone'); this.state = 'talking';
    const lead = this.c.lead(); this.noi.face(lead.pos.x, lead.pos.z); this.noi.play('greet_bow');
    const tv = this.travel, first = !tv.metNoi;
    const lines = first ? LINES.first : this.charged ? [LINES.litAltar[(tv.lit || []).length % 2]] : [LINES.again[(tv.visits?.[this.place.id] || 0) % LINES.again.length]]; this.charged = false;
    this.say(lines, [{ label: 'Climb aboard', go: true, fn: () => this.board() }, { label: 'Not yet', fn: () => { this.say([LINES.wait[0]], null, 2600); this.state = 'landed'; this.noi.play('nod'); } }]);
  }

  // ------------------------------------------------------------ the scenes
  board() {
    if (this.busy) return; this.hush();
    const tv = this.travel; const first = !tv.metNoi; tv.metNoi = true; writeTravel(tv);
    this.state = 'boarding'; this.t = 0; this.c.hold(true); this.el.bars.classList.add('on');
    const W = this.c.witches, side = this.side, fwd = V3(Math.sin(this.spot.yaw), 0, Math.cos(this.spot.yaw));
    const foot = this.foot.clone(), apron = foot.clone().addScaledVector(side, 1.6);
    this.st = { first, walkers: [
      this.walker(W.io, [apron.clone().addScaledVector(fwd, 0.3), 'bottom', 'up', ABOARD.io], 0.0),
      this.walker(W.kore, [apron.clone().addScaledVector(fwd, -0.6), 'bottom', 'up', ABOARD.kore], 1.3),
      this.walker(null, ['bottom', 'up', ABOARD.noiDeck, ABOARD.wheel], 3.0),
    ], cam: { p: this.c.camera.position.clone(), l: this.c.lead().pos.clone().add(V3(0, 1.4, 0)) } };
    this.noi.face(W.io.pos.x, W.io.pos.z); this.noi.play('beckon');
    if (first) this.say(LINES.aboard, null, 3800);
  }
  async fromTicket(got) {
    // called on a page reached by airship (after takeTicket): the witches arrive aboard and step off
    const tv = this.travel = readTravel(), id = this.place.id;
    tv.at = id; tv.reached = [...new Set([...(tv.reached || []), id])]; tv.visits = tv.visits || {}; tv.visits[id] = (tv.visits[id] || 0) + 1; tv.metNoi = true; writeTravel(tv);
    this.ship.charge((tv.lit || []).length);
    this.state = 'flyin'; this.t = 0; this.c.hold(true); this.el.bars.classList.add('on'); this.el.veil.classList.add('on');
    setTimeout(() => this.el.veil.classList.remove('on'), 150);
    const fwd = V3(Math.sin(this.spot.yaw), 0, Math.cos(this.spot.yaw)), from = V3(this.spot.x, 0, this.spot.z).addScaledVector(fwd, -320);
    let top = 0; for (let k = 0; k <= 20; k++) { const p = V3(this.spot.x, 0, this.spot.z).lerp(from, k / 20); top = Math.max(top, this.c.ground(p.x, p.z)); }
    this.st = { from, fly: 11, high: Math.max(top + 40, this.hoverY + 70), journey: got && got.journey, clouds: this.clouds(from) };
    this.ship.root.visible = true; this.noi.root.visible = true; this.ship.plank(0);
  }
  clouds(from) {
    // a few soft banks of moonlit cloud the ship flies out of on her way in
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    for (let i = 0; i < 26; i++) { const x = 20 + Math.random() * 88, y = 34 + Math.random() * 60, r = 14 + Math.random() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    const tex = new THREE.CanvasTexture(c), grp = new THREE.Group();
    for (let i = 0; i < 22; i++) {
      const k = Math.random() * 0.5, p = from.clone().lerp(V3(this.spot.x, 0, this.spot.z), k);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0x9a92c8, transparent: true, depthWrite: false, opacity: 0.55, fog: false }));
      s.position.set(p.x + (Math.random() - 0.5) * 90, this.st?.high ?? 200, p.z + (Math.random() - 0.5) * 90); s.userData.k = k; s.scale.setScalar(40 + Math.random() * 50); grp.add(s);
    }
    this.c.scene.add(grp); return grp;
  }
  // someone walking a path. Points: a spot on the ground (a Vector3), 'bottom' or 'top' (the plank's two ends), 'up' or
  // 'down' (along the plank), or a place aboard ([x, y, z] in her own measure, so the ship's sway carries them)
  walker(w, path, delay) { return { w, path, delay, i: 0, f: 0, done: false, yaw: w ? w.yaw : this.noi.root.rotation.y }; }
  pointOf(p) {
    if (p === 'top' || p === 'up') return this.ship.plankPoint(0, V3());
    if (p === 'bottom' || p === 'down') return this.ship.plankPoint(1, V3());
    if (Array.isArray(p)) return this.ship.spot(p[0], p[1], p[2], V3());
    return V3(p.x, this.c.ground(p.x, p.z), p.z);
  }
  stepWalker(a, dt) {
    if (a.done) return; if (a.delay > 0) { a.delay -= dt; return; }
    const cur = a.w ? a.w.pos : this.noi.root.position;
    if (a.i >= a.path.length) { a.done = true; a.moving = false; return; }
    if (a.i === 0 && a.f === 0 && !a.start) a.start = cur.clone();
    const p = a.path[a.i], prev = a.i === 0 ? a.start : a.path[a.i - 1], SPEED = a.w ? 1.9 : 1.5;
    let pos, L;
    if (p === 'up' || p === 'down') { L = 3.9; pos = this.ship.plankPoint(p === 'up' ? 1 - a.f : a.f, V3()); }
    else if (Array.isArray(p) && Array.isArray(prev)) { L = Math.hypot(p[0] - prev[0], p[2] - prev[2]) || 0.01; pos = this.ship.spot(...[0, 1, 2].map((k) => prev[k] + (p[k] - prev[k]) * a.f), V3()); }
    else { const A = prev === a.start ? a.start : this.pointOf(prev), B = this.pointOf(p); L = A.distanceTo(B) || 0.01; pos = A.lerp(B, a.f); if (p.isVector3 && (prev.isVector3)) pos.y = this.c.ground(pos.x, pos.z); }
    a.f = Math.min(1, a.f + SPEED * dt / L); if (a.f >= 1) { a.i++; a.f = 0; }
    const dx = pos.x - cur.x, dz = pos.z - cur.z;
    if (Math.hypot(dx, dz) > 0.002) { const want = Math.atan2(dx, dz); let d = want - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); a.yaw += d * Math.min(1, dt * 8); }
    cur.copy(pos); a.moving = true;
  }
  poseWitch(w, speed, dt) { w.m.root.position.copy(w.pos); w.m.root.rotation.set(0, w.yaw, 0); this.c.animate(w.m, dt, speed, false, this.t); }

  // ------------------------------------------------------------ every frame
  update(dt) {
    if (this.freeze) { if (this.busy) { this.draw(); return true; } return false; }   // test hook: hold still for a screenshot
    if (this.c.paused && this.c.paused() && !this.busy) return false;
    this.t += dt; const S = this.st, lead = this.c.lead();
    this.landing.update(dt); this.ship.update(dt, this.t);
    if (this.state === 'arriving') {
      const k = this.t / S.fly, p = this.approach(Math.min(1, k), V3()), q = this.approach(Math.min(1, k + 0.01), V3());
      const yaw = k < 0.8 ? Math.atan2(q.x - p.x, q.z - p.z) : this.spot.yaw; this.ship.root.rotation.y += (Math.atan2(Math.sin(yaw - this.ship.root.rotation.y), Math.cos(yaw - this.ship.root.rotation.y))) * Math.min(1, dt * 1.5);
      this.placeShip(p.x, p.y, p.z, this.ship.root.rotation.y); this.noiOnDeck(ABOARD.wheel, this.ship.root.rotation.y);
      if (k >= 1) { this.placeShip(this.spot.x, this.hoverY, this.spot.z, this.spot.yaw); this.state = 'docking'; this.t = 0; this.st = { walk: this.walker(null, ['top', 'down', this.noiSpot], 1.6) }; this.noiOnDeck(ABOARD.wheel, this.spot.yaw); }
    } else if (this.state === 'docking') {
      this.ship.plank(ease(this.t / 1.5));
      this.stepWalker(S.walk, dt); this.noi.walk(!!S.walk.moving && !S.walk.done); this.noi.root.rotation.y = S.walk.yaw;
      if (S.walk.done) { this.state = 'landed'; this.noi.walk(false); this.noi.face(lead.pos.x, lead.pos.z); if (this.c.toast) this.c.toast(`The airship has landed ${this.place.land}.`, 3200); }
    } else if (this.state === 'landed' || this.state === 'talking') {
      const d = Math.hypot(lead.pos.x - this.noiSpot.x, lead.pos.z - this.noiSpot.z);
      if (d < 16 && !this.noi.busy && this.state === 'landed') this.noi.face(lead.pos.x, lead.pos.z);
      this.el.talk.classList.toggle('air-gone', !(this.state === 'landed' && d < 4.5));
      if (this.state === 'talking' && d > 7) { this.state = 'landed'; this.hush(); }
    } else if (this.state === 'boarding') {
      for (const a of S.walkers) this.stepWalker(a, dt);
      const [io, kore, noiW] = S.walkers;
      for (const [a, at] of [[io, ABOARD.io], [kore, ABOARD.kore]]) { if (a.done) this.ship.spot(at[0], at[1], at[2], a.w.pos); else a.w.yaw = a.yaw; this.poseWitch(a.w, a.done || a.delay > 0 ? 0 : 1.9, dt); }
      this.noi.walk(noiW.delay <= 0 && !noiW.done); if (noiW.delay <= 0) this.noi.root.rotation.y = noiW.yaw;
      const aboard = io.done && kore.done && noiW.done;
      if (aboard && !S.upT) S.upT = this.t;
      if (S.upT) {
        const u = this.t - S.upT;
        this.ship.plank(1 - ease(u / 1.2)); this.noi.root.rotation.y = this.spot.yaw;
        const r = ease((u - 1.4) / 7), y = this.hoverY + r * 70 + Math.max(0, u - 6) * 6;
        this.placeShip(this.spot.x + Math.sin(this.spot.yaw) * r * 30, y, this.spot.z + Math.cos(this.spot.yaw) * r * 30, this.spot.yaw + r * 0.6);
        for (const [a, at] of [[io, ABOARD.io], [kore, ABOARD.kore]]) { a.w.pos.copy(this.ship.spot(at[0], at[1], at[2], V3())); a.w.yaw = this.ship.root.rotation.y + Math.PI / 2 * ABOARD.plankSide * -1 * 0 + 0.4; this.poseWitch(a.w, 0, dt); }
        this.noiOnDeck(ABOARD.wheel, this.ship.root.rotation.y);
        if (u > 6.5 && !S.veiled) { S.veiled = true; this.el.veil.classList.add('on'); }
        if (u > 7.6 && !S.left) { S.left = true; this.leave(); }
      }
      this.shot(dt, aboard && S.upT ? 'lift' : 'board');
      this.draw(); return true;
    } else if (this.state === 'flyin') {
      const k = this.t / S.fly;
      if (k < 1) {
        const p = this.approach(Math.min(1, k), V3()), q = this.approach(Math.min(1, k + 0.01), V3());
        const yaw = k < 0.85 ? Math.atan2(q.x - p.x, q.z - p.z) : this.spot.yaw; this.ship.root.rotation.y += Math.atan2(Math.sin(yaw - this.ship.root.rotation.y), Math.cos(yaw - this.ship.root.rotation.y)) * Math.min(1, dt * (k < 0.1 ? 30 : 1.5));
        this.placeShip(p.x, p.y, p.z, this.ship.root.rotation.y);
        for (const s of S.clouds.children) s.material.opacity = 0.55 * (1 - ease((k - 0.25) / 0.3));
      } else if (!S.down) {
        S.down = this.t; this.placeShip(this.spot.x, this.hoverY, this.spot.z, this.spot.yaw);
        const W = this.c.witches, apron = this.foot.clone().addScaledVector(this.side, 1.8), fwd = V3(Math.sin(this.spot.yaw), 0, Math.cos(this.spot.yaw));
        S.walkers = [this.walker(W.io, ['top', 'down', apron.clone().addScaledVector(fwd, 0.6)], 1.6), this.walker(W.kore, ['top', 'down', apron.clone().addScaledVector(fwd, -0.8)], 2.8), this.walker(null, ['top', 'down', this.noiSpot], 4.4)];
      }
      const W = this.c.witches;
      if (!S.down) { for (const [w, at] of [[W.io, ABOARD.io], [W.kore, ABOARD.kore]]) { w.pos.copy(this.ship.spot(at[0], at[1], at[2], V3())); w.yaw = this.ship.root.rotation.y + 0.4; this.poseWitch(w, 0, dt); } this.noiOnDeck(ABOARD.wheel, this.ship.root.rotation.y); }
      else {
        const u = this.t - S.down; this.ship.plank(ease(u / 1.5));
        for (const a of S.walkers) this.stepWalker(a, dt);
        const [io, kore, noiW] = S.walkers;
        for (const a of [io, kore]) { if (a.delay <= 0) a.w.yaw = a.yaw; this.poseWitch(a.w, a.delay <= 0 && !a.done ? 1.9 : 0, dt); }
        if (a3(noiW)) this.noi.root.rotation.y = noiW.yaw; else this.noiOnDeck(ABOARD.wheel, this.spot.yaw);
        this.noi.walk(a3(noiW) && !noiW.done);
        if (noiW.done && !S.end) {
          S.end = true; this.state = 'landed'; this.noi.walk(false); this.noi.face(W.io.pos.x, W.io.pos.z); this.noi.play('nod');
          S.clouds.removeFromParent(); this.el.bars.classList.remove('on'); this.c.hold(false);
          const line = LINES.arrive[this.place.id]; if (line) this.say(line, null, 5200);
          if (this.c.onArrived) this.c.onArrived(this.place, S.journey);
          return false;
        }
      }
      this.noi.update(dt); this.shot(dt, S.down ? 'land' : 'fly');
      this.draw(); return true;
    }
    this.noi.update(dt);
    return false;
    function a3(w) { return w.delay <= 0; }
  }

  // the camera for each scene: a framing that follows what matters, eased so it never jumps
  shot(dt, kind) {
    const C = this.c.camera, cam = this.st.cam || (this.st.cam = { p: C.position.clone(), l: this.ship.root.position.clone() });
    const sp = this.ship.root.position, yaw = this.ship.root.rotation.y, fwd = V3(Math.sin(yaw), 0, Math.cos(yaw)), side = this.side;
    let p, l;
    if (kind === 'board') { p = this.foot.clone().addScaledVector(side, 7).addScaledVector(fwd, 6); p.y = Math.max(this.c.ground(p.x, p.z), this.foot.y) + 4.2; l = this.foot.clone().lerp(sp, 0.5).add(V3(0, 1.2, 0)); }
    else if (kind === 'lift') { const u = this.t - this.st.upT; p = sp.clone().addScaledVector(side, 13 + u * 1.2).addScaledVector(fwd, 6); p.y = sp.y + 2.5 - Math.min(u, 4) * 0.4; l = sp.clone().add(V3(0, 2.0, 0)); }
    else if (kind === 'fly') { const sd = V3(-fwd.z, 0, fwd.x); p = sp.clone().addScaledVector(fwd, -11).addScaledVector(sd, 8).add(V3(0, 4.5, 0)); l = sp.clone().addScaledVector(fwd, 4).add(V3(0, 1.2, 0)); }
    else { p = this.foot.clone().addScaledVector(side, 8.5).addScaledVector(fwd, -7); p.y = Math.max(this.c.ground(p.x, p.z), this.foot.y) + 3; l = this.foot.clone().lerp(sp, 0.4).add(V3(0, 1.1, 0)); }
    p.y = Math.max(p.y, this.c.ground(p.x, p.z) + 1.2);
    const k = kind === 'fly' ? Math.min(1, dt * 6) : kind === 'lift' ? Math.min(1, dt * 3.5) : Math.min(1, dt * 1.6);
    if (!this.st.camSet) { this.st.camSet = true; if (kind === 'fly') { cam.p.copy(p); cam.l.copy(l); } }
    cam.p.lerp(p, k); cam.l.lerp(l, k); C.position.copy(cam.p); C.lookAt(cam.l); C.updateMatrixWorld();
  }
  draw() { if (this.c.beforeDraw) this.c.beforeDraw(this.c.camera); this.c.draw(); }

  // ------------------------------------------------------------ off to the map, to choose where to go
  async leave() {
    const tv = readTravel(); tv.at = this.place.id; tv.reached = [...new Set([...(tv.reached || []), this.place.id])]; writeTravel(tv);
    const open = choosable(tv, this.c.travelRules || {});
    const t = await packTicket({ from: this.place.id, open, at: Date.now() });
    this.lastTicket = t;
    const pages = Object.assign({}, this.c.pages || {});
    const back = location.href.split('#')[0].split('?')[0];
    const q = new URLSearchParams({ travel: '1', at: this.place.id, open: open.join(','), reached: (tv.reached || []).join(','), back });
    if (Object.keys(pages).length) q.set('pages', Object.entries(pages).map(([k, v]) => k + ':' + v).join(','));
    if (this.c.mapQuery) for (const [k, v] of Object.entries(this.c.mapQuery)) q.set(k, v);
    const url = new URL(this.c.mapURL || '../map/aethermoor-map.html', location.href).href + '?' + q.toString() + '#ticket=' + t.code;
    this.leftFor = url;
    if (this.c.onLeave) this.c.onLeave(url, t); else location.href = url;
  }
}
