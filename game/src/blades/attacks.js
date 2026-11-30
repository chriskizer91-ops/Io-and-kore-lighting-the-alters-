// Blade attacks, real time. One Blade button (phone) or the C key (laptop):
//   tap   quick strikes in a short combo (three, then it starts again)
//   hold  a heavy swing (it starts by itself once the button has been held a moment)
// Io is quick and precise: short arcs, a lunging thrust, and a heavy "moon cut" that throws a crescent of moonlight.
// Kore is wide and sweeping: long arcs, a reaping spin, and a heavy "harvest arc" that sends a violet ring all round her.
// Hits go to the game through ctx.hit(target, amount, witch, kind): kind 'entity' (a Gnaw: the full amount),
// 'beast' (already reduced: blades are gentle with beasts) or 'mote' (a hostile void mote, cut out of the air).
// The damage numbers are stand-ins (STANDIN below) until the rules slip's tables arrive.
import * as THREE from 'three';
import { WitchBlades } from './fit.js';
import { Threads } from './threads.js';
import { setBladeGlow } from './make.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const wrapA = a => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;

// ---- stand-in numbers (the rules slip replaces these). Light hits per combo step, heavy, and the heavy's wave.
export const STANDIN = {
  io: { light: [16, 16, 24], heavy: 52, wave: 34 },
  kore: { light: [22, 22, 34], heavy: 84, wave: 50 },   // Kore's power is extremely strong (Chris)
  beast: 0.3,                       // blades are gentle with beasts: this share of the number unwinds their curse
  hour: { io: 1.5, kore: 1.8 },     // the Witching Hour's boost
  segment: 0.05,                    // each sickle haft segment adds 5% (each blade's own strength: `power` in catalog.js)
};
export const TIMING = { hold: 0.3, combo: 0.5, sheathe: 2.8 };
// A Blight Wraith keeps its distance (entity.js), so against the Gnaw a strike begins with a rush: the witch darts in
// (up to RUSH.range metres, at RUSH.speed) and the swing lands when she arrives.
export const RUSH = { range: 12, speed: 24 };

// Arm poses. sh: right shoulder (x lifts forward, y turns the lifted arm round her, z lifts it out to the side),
// el: elbow, wr: wrist (our blade socket), tw: torso twist (+ = toward her left), hip: crouch.
const P = (shx, shy, shz, el, wrx, wry, tw, o = {}) => ({ shx, shy, shz, el, wrx, wry, wrz: o.wrz || 0, tw, hip: o.hip || 0, lean: o.lean || 0 });
// Strikes: wind -> hit window [h0, h1] -> recover. arc: the sweep across her front, in radians (+ = her left),
// reach: metres beyond the blade's own length, lunge: metres stepped forward, spin: whole turns of the body.
const IO = [
  { dur: 0.3, h0: 0.07, h1: 0.16, arc: [-1.25, 0.95], reach: 0.9, lunge: 0.55, keys: [P(-1.25, 0.15, -1.2, -0.7, 1.0, 0, -0.5), P(-1.1, 1.55, -1.35, -0.2, 1.3, 0, 0), P(-0.75, 2.4, -1.05, -0.55, 1.0, 0, 0.45)], name: 'crescent slash' },
  { dur: 0.3, h0: 0.07, h1: 0.16, arc: [0.95, -1.15], reach: 0.9, lunge: 0.45, keys: [P(-1.2, 2.45, -1.15, -0.6, 1.0, 3.14, 0.45), P(-1.05, 1.5, -1.35, -0.15, 1.3, 3.14, 0), P(-0.8, 0.25, -1.15, -0.5, 1.0, 3.14, -0.45)], name: 'backhand' },
  { dur: 0.36, h0: 0.1, h1: 0.19, arc: [-0.38, 0.38], reach: 1.55, lunge: 1.35, keys: [P(-0.45, 1.0, -0.55, -1.7, 0.4, 0, -0.35, { hip: 0.06 }), P(-1.55, 1.57, -1.5, -0.02, 1.55, 0, 0.12, { lean: 0.18 }), P(-1.45, 1.57, -1.45, -0.1, 1.5, 0, 0.08, { lean: 0.12 })], name: 'thrust' },
];
const IO_HEAVY = { charge: 0.38, dur: 0.46, h0: 0.06, h1: 0.2, arc: [-1.0, 1.1], reach: 1.2, lunge: 0.9, wave: 'crescent',
  hold: P(-2.75, 1.0, -0.5, -0.95, 0.5, 0, -0.25, { hip: 0.05 }), keys: [P(-2.75, 1.0, -0.5, -0.95, 0.5, 0, -0.25, { hip: 0.05 }), P(-1.2, 1.7, -0.9, -0.1, 1.4, 0, 0.1, { lean: 0.25, hip: 0.12 }), P(-0.4, 2.3, 0.05, -0.4, 1.0, 0, 0.35, { hip: 0.08 })], name: 'moon cut' };
const KORE = [
  { dur: 0.42, h0: 0.11, h1: 0.27, arc: [-1.95, 1.9], reach: 0.8, lunge: 0.3, keys: [P(-1.0, -0.35, -1.45, -0.2, 1.35, 0, -0.75), P(-1.15, 1.55, -1.5, -0.1, 1.45, 0, 0), P(-0.9, 3.15, -1.35, -0.25, 1.3, 0, 0.75)], name: 'wide sweep' },
  { dur: 0.42, h0: 0.11, h1: 0.27, arc: [1.9, -1.95], reach: 0.8, lunge: 0.3, keys: [P(-0.95, 3.2, -1.35, -0.25, 1.3, 3.14, 0.75), P(-1.15, 1.55, -1.5, -0.1, 1.45, 3.14, 0), P(-1.0, -0.3, -1.45, -0.2, 1.35, 3.14, -0.75)], name: 'return sweep' },
  { dur: 0.62, h0: 0.1, h1: 0.47, arc: [-Math.PI, Math.PI], spin: 1, reach: 1.0, lunge: 0.2, keys: [P(-1.2, 0.5, -1.5, -0.1, 1.45, 0, -0.4), P(-1.25, 0.9, -1.52, 0, 1.5, 0, 0), P(-1.1, 1.3, -1.45, -0.2, 1.4, 0, 0.3)], name: 'reaping spin' },
];
const KORE_HEAVY = { charge: 0.42, dur: 0.6, h0: 0.08, h1: 0.42, arc: [-Math.PI, Math.PI], spin: 1, reach: 1.4, lunge: 0.4, wave: 'ring',
  hold: P(-2.6, 0.7, -1.0, -1.2, 0.8, 0, -0.7, { hip: 0.14 }), keys: [P(-2.6, 0.7, -1.0, -1.2, 0.8, 0, -0.7, { hip: 0.14 }), P(-1.25, 1.2, -1.55, 0, 1.5, 0, 0, { hip: 0.1 }), P(-1.1, 1.6, -1.45, -0.2, 1.4, 0, 0.4, { hip: 0.05 })], name: 'harvest arc' };

// ---- the swing trail: a ribbon swept by the blade (base -> tip), fading with age
const TN = 18;
class Trail {
  constructor(scene, c1, c2) {
    this.n = 0; this.base = []; this.tip = []; this.age = []; for (let i = 0; i < TN; i++) { this.base.push(V3()); this.tip.push(V3()); this.age.push(9); }
    const g = new THREE.BufferGeometry(), p = new Float32Array(TN * 2 * 3), a = new Float32Array(TN * 2 * 2), idx = [];
    for (let i = 0; i < TN - 1; i++) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    this.pa = new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage); this.aa = new THREE.BufferAttribute(a, 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pa); g.setAttribute('ta', this.aa); g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) }, uK: { value: 1 } },
      vertexShader: `attribute vec2 ta; varying vec2 vA; void main(){ vA = ta; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uC1, uC2; uniform float uK; varying vec2 vA; void main(){ float a = vA.x * vA.x; vec3 c = mix(uC1, uC2, vA.y) * (0.35 + 1.4 * pow(vA.y, 3.0)); gl_FragColor = vec4(c * a * uK * 1.6, 1.0); }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false; scene.add(this.mesh);
  }
  fill(b, t) { for (let i = 0; i < TN; i++) { this.base[i].copy(b); this.tip[i].copy(t); this.age[i] = 9; } }
  push(b, t) { this.base.unshift(this.base.pop().copy(b)); this.tip.unshift(this.tip.pop().copy(t)); this.age.unshift(0); this.age.pop(); }
  update(dt, on, k, life) {
    for (let i = 0; i < TN; i++) this.age[i] += dt;
    const P = this.pa.array, A = this.aa.array; let any = false;
    for (let i = 0; i < TN; i++) {
      const f = clamp(1 - this.age[i] / life) * (1 - i / (TN - 1)); if (f > 0.01) any = true;
      P.set([this.base[i].x, this.base[i].y, this.base[i].z], i * 6); P.set([this.tip[i].x, this.tip[i].y, this.tip[i].z], i * 6 + 3);
      A[i * 4] = f; A[i * 4 + 1] = 0; A[i * 4 + 2] = f; A[i * 4 + 3] = 1;
    }
    this.mat.uniforms.uK.value = k; this.pa.needsUpdate = this.aa.needsUpdate = true; this.mesh.visible = any;
  }
}

// ---- the slash arc: a bright sector swept across her front with each strike, so a swing reads from far away
function slashArc(c1, c2) {
  const g = new THREE.RingGeometry(0.3, 1.0, 64, 1, 0, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uP: { value: 0 }, uA: { value: 0 }, uL: { value: 1 }, uDir: { value: 1 }, uIn: { value: 0.3 }, uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uP, uA, uL, uDir, uIn; uniform vec3 uC1, uC2; varying vec3 vP;
      void main(){ float a = atan(-vP.z, vP.x); if (a < 0.0) a += 6.28318; float f = clamp(a / uL, 0.0, 1.0), lead = uDir > 0.0 ? f : 1.0 - f;
        float tail = smoothstep(uP - 0.55, uP, lead) * step(lead, uP + 0.002);
        float r = clamp((length(vP.xz) - uIn) / (1.0 - uIn), 0.0, 1.0), band = pow(r, 2.2) * smoothstep(1.0, 0.93, r);
        float hot = smoothstep(uP - 0.08, uP, lead);
        gl_FragColor = vec4(mix(uC1, uC2, hot * 0.7 + r * 0.3) * tail * band * uA * (1.0 + hot * 1.5) * 1.4, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}

// ---- heavy-swing waves: Io's flying crescent of moonlight, Kore's violet reaping ring
function crescentWave(c1, c2) {
  const g = new THREE.RingGeometry(0.75, 1.0, 48, 1, -Math.PI * 0.42, Math.PI * 0.84);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uA: { value: 0 }, uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) } },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uA; uniform vec3 uC1, uC2; varying vec2 vP; void main(){ float r = length(vP), a = atan(vP.y, vP.x); float band = smoothstep(0.75, 0.93, r) * smoothstep(1.0, 0.95, r); float tips = smoothstep(1.32, 0.6, abs(a));
      gl_FragColor = vec4(mix(uC1, uC2, smoothstep(0.8, 0.98, r)) * band * tips * uA * 2.2, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}
function ringWave(c1, c2) {
  const g = new THREE.RingGeometry(0.8, 1.0, 96, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uA: { value: 0 }, uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) }, uT: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uA, uT; uniform vec3 uC1, uC2; varying vec3 vP; void main(){ float r = length(vP.xz), a = atan(vP.z, vP.x); float band = smoothstep(0.8, 0.96, r) * smoothstep(1.0, 0.97, r);
      float sw = 0.6 + 0.4 * sin(a * 10.0 - uT * 14.0); gl_FragColor = vec4(mix(uC1, uC2, sw) * band * uA * 2.0, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}

export class Blades {
  constructor(scene, parts) {
    this.scene = scene; this.parts = parts; this.threads = new Threads(scene, parts); this.W = new Map(); this.waves = [];
    this.stats = { strikes: 0, hits: 0, heavies: 0, log: [] };
  }
  // w: a game witch ({ kind, m, pos, yaw, ... }); o: { level, blade } (her level, and which blade from catalog.js she carries)
  add(w, o = {}) {
    const io = w.kind === 'io';
    const s = { w, b: new WitchBlades(w.m, w.kind, o), step: 0, cur: null, t: 0, comboT: 0, idle: 9, down: false, downT: 0, queued: 0, hitSet: new Set(),
      trail: new Trail(this.scene, io ? '#9fb4ff' : '#7a20d0', io ? '#fff4d8' : '#ff7ae8'), arc: slashArc(io ? '#a8b8ff' : '#8a20e0', io ? '#ffffff' : '#ff9af4'), glow: 0, yaw0: 0, spinYaw: 0, lungeLeft: 0, hitstop: 0 };
    s.arc.visible = false; this.scene.add(s.arc); s.arcGeo = null;
    this.W.set(w, s); this.colours(s); return s;
  }
  // change the blade a witch carries (any name in catalog.js that is hers); the swing takes its colours
  setBlade(w, name) { const s = this.W.get(w); if (!s) return; s.b.setBlade(name); this.colours(s); }
  setLevel(w, level) { const s = this.W.get(w); if (s) s.b.setLevel(level); }
  colours(s) {
    const [c1, c2] = s.b.info.trail; s.trail.mat.uniforms.uC1.value.set(c1); s.trail.mat.uniforms.uC2.value.set(c2);
    s.arc.material.uniforms.uC1.value.set(c1); s.arc.material.uniforms.uC2.value.set(c2).lerp(new THREE.Color('#ffffff'), 0.4);
  }
  get(w) { return this.W.get(w); }
  // input: the Blade button / key went down or up (for the player's witch)
  press(w) { const s = this.W.get(w); if (!s || s.down) return; s.down = true; s.downT = 0; this.tap(s); }
  release(w) { const s = this.W.get(w); if (s) s.down = false; }
  busy(w) { const s = this.W.get(w); return !!(s && s.cur); }
  // a light strike now, or queued to follow the one already swinging
  tap(s) {
    if (s.w.faint > 0) return;
    if (!s.cur) this.start(s, false);
    else if (!s.cur.heavy) s.queued = 1; // mashing is fine: a tap during a strike queues the next one
  }
  start(s, heavy, ctx) {
    const io = s.w.kind === 'io';
    let def;
    if (heavy) def = io ? IO_HEAVY : KORE_HEAVY;
    else { if (s.comboT <= 0) s.step = 0; def = (io ? IO : KORE)[s.step % 3]; s.step = (s.step + 1) % 3; }
    s.cur = { def, heavy, charging: heavy, charge: 0 }; s.t = 0; s.arcOn = false; s.arc.visible = false; s.hitSet.clear(); s.queued = 0; s.idle = 0; s.spinYaw = 0; s.waveDone = false;
    s.b.draw(); s.drawFlash = 0.15;
    // face the nearest foe in front, and step in toward it
    s.aim = this.aim(s);
    s.yaw0 = s.aim ? Math.atan2(s.aim.p.x - s.w.pos.x, s.aim.p.z - s.w.pos.z) : s.w.yaw;
    const stop = s.aim ? Math.max(0, s.aim.d - (s.b.reach + def.reach) * 0.7) : def.lunge;
    s.lungeLeft = Math.min(def.lunge, stop);
    s.rush = s.aim && s.aim.t.entity && stop > def.lunge ? stop - def.lunge : 0;
    this.stats.strikes++; if (heavy) this.stats.heavies++;
  }
  aim(s) {
    if (!this.ctx) return null;
    const w = s.w, f = V3(Math.sin(w.yaw), 0, Math.cos(w.yaw)); let best = null, bs = 1e9;
    for (const t of this.ctx.targets()) {
      if (!t.alive()) continue; const p = t.point(), dx = p.x - w.pos.x, dz = p.z - w.pos.z, d = Math.hypot(dx, dz) - (t.radius || 0.5);
      if (d > (t.entity ? RUSH.range : 6)) continue; const dot = (dx * f.x + dz * f.z) / (Math.hypot(dx, dz) || 1); if (dot < -0.1 && d > 1.2 && !t.entity) continue; // a Gnaw can be rushed from any side
      const sc = d * (1.6 - dot); if (sc < bs) { bs = sc; best = { t, p, d }; }
    }
    return best;
  }
  power(s, base) {
    const w = s.w, io = w.kind === 'io', tr = this.ctx && this.ctx.trance && this.ctx.trance(w);
    let k = s.b.info.power; if (s.b.type === 'sickle') k *= 1 + STANDIN.segment * (s.b.blade.n || 0);
    if (tr) k *= STANDIN.hour[w.kind];
    return base * k;
  }
  hitTarget(s, t, base, dir) {
    const kind = t.mote ? 'mote' : t.entity ? 'entity' : t.witch ? null : 'beast'; if (!kind) return;
    const amount = kind === 'beast' ? this.power(s, base) * STANDIN.beast : this.power(s, base);
    const p = t.point(), w = s.w;
    // where the blade meets it: on the near side of its body, at blade height (a Wraith hovers high: hit its lower body)
    const at = kind === 'entity' ? V3(t.pos.x, 0, t.pos.z) : p.clone();
    if (kind === 'entity') { const toW = V3(w.pos.x - at.x, 0, w.pos.z - at.z).normalize(); at.addScaledVector(toW, Math.min(1.6, (t.radius || 2) * 0.6)); at.y = w.pos.y + 1.2 + Math.random() * 0.8; }
    const tr = this.ctx.trance && this.ctx.trance(w);
    if (kind === 'entity') this.threads.snap(at, dir, 'gnaw', s.cur.heavy ? 6 : 4, s.cur.heavy ? 1.35 : 1);
    else if (kind === 'beast') this.threads.snap(at, dir, 'snarl', 1, 0.8);
    this.parts.burst(at, s.b.info.spark, s.cur.heavy ? 34 : 16, s.cur.heavy ? 7 : 4, tr ? 0.4 : 0.3, 0.5);
    this.bladeFx(s.b.info.fx, at, s.cur.heavy);
    if (s.cur.heavy) s.hitstop = 0.06;
    this.ctx.hit(t, amount, w, kind);
    this.stats.hits++; this.stats.log.push([w.kind, s.cur.def.name, kind, Math.round(amount)]); if (this.stats.log.length > 40) this.stats.log.shift();
  }
  // sweep test: targets the blade's arc has passed over this frame
  sweep(s, aPrev, aNow, reach, base) {
    const w = s.w, lo = Math.min(aPrev, aNow), hi = Math.max(aPrev, aNow), full = hi - lo >= Math.PI * 2 - 1e-3;
    const fw = s.yaw0 + (s.cur.def.spin ? 0 : 0);
    for (const t of this.ctx.targets()) {
      if (s.hitSet.has(t) || !t.alive()) continue;
      const p = t.point(), ent = !!t.entity, cx = ent ? t.pos.x : p.x, cz = ent ? t.pos.z : p.z;
      const dx = cx - w.pos.x, dz = cz - w.pos.z, d = Math.hypot(dx, dz), r = t.radius || 0.5;
      if (d - r > reach) continue;
      if (!ent && (p.y < w.pos.y - 1.2 || p.y > w.pos.y + 3)) continue;
      const a = wrapA(Math.atan2(dx, dz) - fw), half = d < 0.9 ? Math.PI : Math.atan2(r, Math.max(d, 0.01));
      if (!full && !(a + half >= lo && a - half <= hi)) continue;
      s.hitSet.add(t);
      const sg = Math.sign(aNow - aPrev) || 1, dir = V3(Math.sin(fw + a + sg * Math.PI / 2), 0, Math.cos(fw + a + sg * Math.PI / 2));
      this.hitTarget(s, t, base, dir);
    }
  }
  // ctx: { targets(): [...], hit(t, amount, witch, kind), trance(w) -> bool, camera, ground(x, z) }
  update(dt, ctx) {
    this.ctx = ctx;
    for (const s of this.W.values()) this.step(s, dt, ctx);
    for (let i = this.waves.length - 1; i >= 0; i--) { const v = this.waves[i]; if (this.waveStep(v, dt, ctx)) { this.scene.remove(v.mesh); v.mesh.geometry.dispose(); v.mesh.material.dispose(); this.waves.splice(i, 1); } }
    this.threads.update(dt, ctx.camera);
  }
  step(s, dt, ctx) {
    const w = s.w, m = w.m, io = w.kind === 'io', tr = ctx.trance && ctx.trance(w);
    if (s.down) { s.downT += dt; if (s.downT >= TIMING.hold && !(s.cur && s.cur.heavy) && (!s.cur || s.t > s.cur.def.h1)) { this.start(s, true); } }
    s.comboT -= dt; s.idle += dt;
    if (m.ritual > 0.05 || w.faint > 0) { if (s.cur) s.cur = null; s.b.sheathe(); }
    else if (!s.cur && s.idle > TIMING.sheathe && s.b.drawn) { s.b.sheathe(); this.glint(s); }
    let k = 0, pose = null;
    if (s.cur) {
      const c = s.cur, d = c.def;
      if (s.hitstop > 0) { s.hitstop -= dt; dt *= 0.08; }
      if (c.charging) { // holding the heavy swing back: the blade rises, light gathers on it
        c.charge += dt; pose = d.hold; k = ease(c.charge / 0.18);
        if (Math.random() < dt * 40) { const [a, b] = s.b.edgeLine(V3(), V3()); const p = a.lerp(b, Math.random()); this.parts.emit(p.x, p.y, p.z, 0, 0.6, 0, io ? [0.85, 0.9, 1] : [0.8, 0.3, 1], 0.25, 0.5); }
        if (c.charge >= d.charge) { c.charging = false; s.t = 0; }
        s.glow = Math.max(s.glow, ease(c.charge / d.charge) * 1.2);
      } else if (s.rush > 0) { // darting in at a Gnaw: the swing waits until she arrives
        if (s.aim && s.aim.t.alive()) { const q = s.aim.t.entity ? s.aim.t.pos : s.aim.t.point(); s.yaw0 = Math.atan2(q.x - w.pos.x, q.z - w.pos.z); const gap = Math.hypot(q.x - w.pos.x, q.z - w.pos.z) - (s.aim.t.radius || 0.5) - (s.b.reach + d.reach) * 0.7; s.rush = Math.min(s.rush, Math.max(0, gap)); }
        const st = Math.min(s.rush, RUSH.speed * dt); s.rush -= st; w.pos.x += Math.sin(s.yaw0) * st; w.pos.z += Math.cos(s.yaw0) * st; pose = d.keys[0]; k = 0.6;
        if (Math.random() < 0.9) this.parts.emit(w.pos.x, w.pos.y + 1, w.pos.z, 0, 0.5, 0, io ? [0.85, 0.9, 1] : [0.75, 0.3, 1], 0.45, 0.35);
      } else {
        const tPrev = s.t; s.t += dt; const t = s.t;
        // pose: wind -> through the hit -> follow, then ease back to the walk
        const a1 = d.h0, a2 = d.h1, rec = d.dur;
        let f; if (t < a1) f = 0.5 * ease(t / a1) * 0; else if (t < a2) f = (t - a1) / (a2 - a1); else f = 1;
        const kk = d.keys; pose = t < a1 ? kk[0] : f < 0.5 ? mix(kk[0], kk[1], ease(f * 2)) : mix(kk[1], kk[2], ease(f * 2 - 1));
        k = t < a1 ? ease(t / a1) : t < rec ? 1 : 1 - ease((t - rec) / 0.16);
        // the body: face the foe, step in, spin for the reaping strikes
        if (d.spin) { const sp = ease((t - a1 * 0.8) / (a2 - a1 * 0.8)); s.spinYaw = sp * Math.PI * 2 * d.spin; }
        if (s.lungeLeft > 0 && t > a1 * 0.6 && t < a2) { const st = Math.min(s.lungeLeft, (s.lungeLeft / Math.max(0.02, a2 - t)) * dt * 1.0); s.lungeLeft -= st; w.pos.x += Math.sin(s.yaw0) * st; w.pos.z += Math.cos(s.yaw0) * st; }
        // hits: the arc swept between last frame and this one
        if (t > a1 && tPrev < a2) {
          const fa = x => lerp(d.arc[0], d.arc[1], clamp((x - a1) / (a2 - a1)));
          const base = c.heavy ? STANDIN[w.kind].heavy : STANDIN[w.kind].light[(s.step + 2) % 3];
          this.sweep(s, fa(Math.max(tPrev, a1)), fa(Math.min(t, a2)), s.b.reach + d.reach, base);
        }
        if (c.heavy && !s.waveDone && t >= (d.h0 + d.h1) * 0.5) { s.waveDone = true; this.wave(s, d.wave, ctx); }
        // the slash arc follows the sweep from its start to the hit window's end, then fades
        this.arcStep(s, d, t, tr);
        s.glow = Math.max(s.glow, t < a2 ? 1 : 0);
        if (t > rec + 0.16) { s.arc.visible = false; s.cur = null; s.comboT = TIMING.combo; if (s.queued) { s.queued = 0; this.start(s, false); } }
      }
      w.yaw = s.yaw0 + s.spinYaw; m.root.rotation.y = w.yaw;
    }
    // apply the pose over the walk animation (animateWitch ran before this)
    if (pose && k > 0) {
      const A = m.arms[0], L = (o, key, v) => { o.rotation[key] += (v - o.rotation[key]) * k; };
      L(A.sh, 'x', pose.shx); L(A.sh, 'y', pose.shy); L(A.sh, 'z', pose.shz); L(A.el, 'x', pose.el);
      L(m.torso, 'y', pose.tw); L(m.torso, 'x', m.torso.rotation.x + pose.lean);
      m.hips.position.y -= pose.hip * k;
      s.b.hand.rotation.set(pose.wrx * k, pose.wry * k, pose.wrz * k);
    } else s.b.hand.rotation.set(0, 0, 0);
    // trail and glow
    const [b0, b1] = s.b.edgeLine(V3(), V3());
    const swinging = s.cur && !s.cur.charging && s.t > s.cur.def.h0 * 0.6 && s.t < s.cur.def.h1 + 0.05;
    if (s.b.drawn) { m.root.updateMatrixWorld(true); s.b.edgeLine(b0, b1); if (swinging) { const ext = b1.clone().sub(b0).multiplyScalar(0.25); b1.add(ext); if (!s.wasSwinging) s.trail.fill(b0, b1); s.trail.push(b0, b1); } }
    s.wasSwinging = swinging;
    s.trail.update(dt, swinging, (tr ? 1.6 : 1) * (s.cur && s.cur.heavy ? 1.4 : 1), 0.12 + (tr ? 0.05 : 0));
    s.glow = Math.max(0, s.glow - dt * 3);
    const hour = tr ? 0.6 + 0.25 * Math.sin(performance.now() * 0.006) : 0;
    setBladeGlow(w.kind, io ? '#b8c8ff' : '#c040ff', Math.max(hour, s.glow * 0.9));
    if (s.drawFlash > 0) { s.drawFlash -= dt; if (s.drawFlash <= 0) this.glint(s); }
  }
  arcStep(s, d, t, tr) {
    const A = s.arc, u = A.material.uniforms, lo = Math.min(d.arc[0], d.arc[1]), hi = Math.max(d.arc[0], d.arc[1]), L = Math.max(0.3, hi - lo);
    if (!s.arcOn) { s.arcOn = true; A.geometry.dispose(); A.geometry = new THREE.RingGeometry(0.3, 1.0, Math.max(24, Math.round(L * 20)), 1, 0, L); A.geometry.rotateX(-Math.PI / 2); }
    const R = (s.b.reach + d.reach) * 0.98, spin = d.spin ? 1 : 0;
    A.scale.setScalar(R); u.uIn.value = 0.3 / R * 1.2; u.uL.value = L; u.uDir.value = d.arc[1] >= d.arc[0] ? 1 : -1;
    A.position.set(s.w.pos.x, s.w.pos.y + (d.spin ? 0.95 : s.cur.heavy ? 1.05 : 1.15 - 0.12 * ((s.step + 2) % 3)), s.w.pos.z);
    A.rotation.set(0, s.yaw0 + lo - Math.PI / 2, 0);
    const p = clamp((t - d.h0 * 0.7) / (d.h1 - d.h0 * 0.7)); u.uP.value = p * 1.02;
    u.uA.value = (t < d.h0 * 0.7 ? 0 : 1) * (1 - ease((t - d.h1) / 0.18)) * (tr ? 1.5 : 1) * (s.cur.heavy ? 1.3 : 1);
    A.visible = u.uA.value > 0.01;
  }
  // what each blade's hits throw off, besides sparks (catalog.js fx)
  bladeFx(fx, at, heavy) {
    if (!fx) return; const P = this.parts, n = heavy ? 18 : 9, r = () => Math.random() - 0.5;
    for (let i = 0; i < n; i++) {
      if (fx === 'embers') P.emit(at.x, at.y, at.z, r() * 3, 1.5 + Math.random() * 2.5, r() * 3, Math.random() < 0.5 ? [1, 0.45, 0.1] : [1, 0.8, 0.3], 0.16, 0.9, 1, -1.5);
      else if (fx === 'stars') P.emit(at.x, at.y, at.z, r() * 4, r() * 4 + 0.5, r() * 4, [1, 1, 1], 0.2, 0.6, 3, 0);
      else if (fx === 'frost') P.emit(at.x, at.y, at.z, r() * 4, r() * 2, r() * 4, Math.random() < 0.5 ? [0.7, 0.88, 1] : [1, 1, 1], 0.2, 0.7, 3, 2);
      else if (fx === 'void') P.emit(at.x, at.y, at.z, r() * 2, r() * 2, r() * 2, [0.45, 0.15, 0.8], 0.3, 0.9, 0.5, 0);
      else if (fx === 'leaves' || fx === 'thorns') P.emit(at.x, at.y, at.z, r() * 3, Math.random() * 2, r() * 3, fx === 'leaves' ? [0.5, 0.8, 0.3] : [0.9, 0.3, 0.4], 0.2, 1.0, 2, 1.5);
      else if (fx === 'wheat') P.emit(at.x, at.y, at.z, r() * 3, Math.random() * 2.5, r() * 3, [1, 0.82, 0.4], 0.18, 1.1, 2, 1.2);
      else if (fx === 'spray') P.emit(at.x, at.y, at.z, r() * 3, 1 + Math.random() * 2, r() * 3, [0.75, 0.9, 1], 0.14, 0.6, 0.8, 6);
      else if (fx === 'shards') P.emit(at.x, at.y, at.z, r() * 5, Math.random() * 3, r() * 5, [0.95, 0.97, 1], 0.15, 0.5, 0.8, 5);
      // the woven blades: spray drawn into the cut (an undertow) with a pearl glint; amber resin sparks and bone flecks;
      // noon motes and glass shards
      else if (fx === 'tide') { const a = Math.random() * 6.283, d = 0.35 + Math.random() * 0.25; P.emit(at.x + Math.cos(a) * d, at.y + r() * 0.3, at.z + Math.sin(a) * d, -Math.cos(a) * d * 2.6, 0.4 + Math.random(), -Math.sin(a) * d * 2.6, Math.random() < 0.25 ? [1, 0.95, 1] : [0.55, 0.82, 1], 0.14, 0.45, 0.4, 2); }
      else if (fx === 'pine') { if (i % 2) P.emit(at.x, at.y, at.z, r() * 2, 0.5 + Math.random() * 1.5, r() * 2, [1, 0.62, 0.18], 0.16, 1.1, 1.2, -0.8); else P.emit(at.x, at.y, at.z, r() * 3.5, Math.random() * 2.5, r() * 3.5, [0.92, 0.86, 0.74], 0.13, 0.8, 1, 4); }
      else if (fx === 'noon') { if (i % 2) P.emit(at.x, at.y, at.z, r() * 3, 1 + Math.random() * 2.5, r() * 3, [1, 0.9, 0.55], 0.2, 0.8, 1.2, -1); else P.emit(at.x, at.y, at.z, r() * 5, Math.random() * 3, r() * 5, [0.95, 0.98, 1], 0.15, 0.5, 0.8, 5); }
    }
  }
  glint(s) { const p = V3(); (s.b.drawn ? s.b.blade.mark('mid') : s.b.blade.mark('base')).getWorldPosition(p); this.parts.burst(p, s.b.info.spark, 10, 1.5, 0.22, 0.35); }
  wave(s, type, ctx) {
    const w = s.w, io = w.kind === 'io', tr = ctx.trance && ctx.trance(w), f = V3(Math.sin(s.yaw0), 0, Math.cos(s.yaw0));
    if (type === 'crescent') {
      const mesh = crescentWave(s.b.info.trail[0], s.b.info.trail[1]); this.scene.add(mesh);
      const v = { mesh, type, s, t: 0, life: 0.45, from: w.pos.clone().add(V3(0, 1.15, 0)).addScaledVector(f, 0.8), f, dist: tr ? 11 : 8, hit: new Set(), base: STANDIN.io.wave, size: tr ? 1.6 : 1.2 };
      mesh.position.copy(v.from); mesh.lookAt(v.from.clone().add(f)); mesh.rotateZ(-0.9); this.waves.push(v);
    } else {
      const mesh = ringWave(s.b.info.trail[0], s.b.info.trail[1]); this.scene.add(mesh);
      const v = { mesh, type, s, t: 0, life: 0.5, from: w.pos.clone().add(V3(0, 0.9, 0)), r: (s.b.reach + 1.4) * (tr ? 2.4 : 1.9), hit: new Set(), base: STANDIN.kore.wave };
      mesh.position.copy(v.from); this.waves.push(v);
      this.parts.ring(v.from.clone(), s.b.info.spark, 60, 0.8, 9, 0.35, 0.6);
    }
  }
  waveStep(v, dt, ctx) {
    v.t += dt; const k = clamp(v.t / v.life), s = v.s;
    const hitIn = (pred, dir) => { for (const t of ctx.targets()) { if (v.hit.has(t) || !t.alive()) continue; if (pred(t)) { v.hit.add(t); const cur = s.cur; s.cur = s.cur || { heavy: true, def: { name: 'wave' } }; this.hitTarget(s, t, v.base, dir(t)); s.cur = cur; } } };
    if (v.type === 'crescent') {
      const d = v.dist * ease(k * 1.1), p = v.from.clone().addScaledVector(v.f, d); v.mesh.position.copy(p); v.mesh.scale.setScalar(v.size * (0.7 + k * 0.5)); v.mesh.material.uniforms.uA.value = (1 - k) * (1 - k) + 0.2 * (1 - k);
      if (Math.random() < 0.8) this.parts.emit(p.x, p.y, p.z, 0, 0.4, 0, [0.85, 0.9, 1], 0.3, 0.4);
      hitIn(t => { const q = t.entity ? V3(t.pos.x, p.y, t.pos.z) : t.point(); const rel = q.clone().sub(v.from), along = rel.dot(v.f); if (along < 0 || along > d + 0.5) return false; const side = rel.addScaledVector(v.f, -along); side.y *= t.entity ? 0 : 1; return side.length() < v.size * 1.1 + (t.radius || 0.5); }, () => v.f.clone());
    } else {
      const r = v.r * ease(k); v.mesh.scale.setScalar(Math.max(0.01, r)); v.mesh.material.uniforms.uA.value = (1 - k); v.mesh.material.uniforms.uT.value = v.t;
      hitIn(t => { const q = t.entity ? t.pos : t.point(), d = Math.hypot(q.x - v.from.x, q.z - v.from.z); return d - (t.radius || 0.5) < r && (t.entity || Math.abs(q.y - v.from.y) < 2.5); }, t => { const q = t.entity ? t.pos : t.point(); return V3(-(q.z - v.from.z), 0, q.x - v.from.x).normalize(); });
    }
    return v.t >= v.life;
  }
}
function mix(a, b, t) { const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; return o; }
