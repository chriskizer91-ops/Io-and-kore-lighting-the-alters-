// The Knell: the Heartwood's great Gnaw (docs/lore/3-places.md 4, docs/slips/creatures.md). It wears the ruined town's
// great bell and the timbers of its fallen belfry, rooted to the spot by six roots of thread. It rings by itself, and
// every stroke sends a ring of corruption out through the trees (the chapter turns the beasts the ring passes, and the
// Elder Hart charges at every toll). While the Elder Hart is cursed it will not let anyone near the bell; once the Hart
// is calmed, coming close wakes the Knell, and it is fought in three parts (Chris's word, the way of the False Moon):
//   1. its roots of thread, which hold it to the ground: cut them with the blades (spells only scratch them)
//   2. the wrap of thread round the bell: unweave it with spells (blades help a little)
//   3. its heart: only the great rituals reach it
// In the fight it tolls faster (a ring along the ground that hurts whoever stands in it: jump it), swings its timbers
// at anyone close, and flings notes of false sound. Cut loose, the bell drops and rings once, warm.
// The same calls as every Gnaw (game/src/chapter/gnaw.js): entity, name, pos, radius, hp, max, state, alive(), point(),
// hit(power, big, how), update(dt, t, ctx).
import * as THREE from 'three';
import { make } from '../../creatures2/index.js';
import { COL } from '../../magic.js';
import { chime } from '../../rites.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const PHASES = [
  { id: 'roots', hp: 420, name: 'The Knell · its roots of thread', line: 'Six roots of thread hold the bell to the ground. Cut them with your blades.' },
  { id: 'wrap', hp: 380, name: 'The Knell · the wrap round the bell', line: 'The roots are cut. Now unweave the wrap round the bell with your spells.' },
  { id: 'heart', hp: 320, name: 'The Knell · its heart', line: "The bell's heart is bare. Only a great ritual reaches it now (R, or the gold button)." },
];
const SCALE = 1.35;                    // the bell and its timbers at the size of the belfry that held them
// a ring of corruption, seen: a low band of violet light standing on the ground, running outward (a few, reused)
const RING_N = 192;
const ringMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 1 }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uK; uniform float uTime; varying vec2 vUv;
    void main(){ float v = vUv.y, band = pow(1. - v, 1.6) * smoothstep(0., 0.08, v); float flick = 0.75 + 0.25 * sin(vUv.x * 900. + uTime * 7.) * sin(vUv.x * 310. - uTime * 3.);
      vec3 c = mix(vec3(0.75, 0.12, 0.95), vec3(1.0, 0.45, 0.95), v * 0.6); gl_FragColor = vec4(c * band * flick * uK * 2.6, 1.); }` });
function ringMesh() {
  const g = new THREE.BufferGeometry(), pos = new Float32Array((RING_N + 1) * 2 * 3), uv = new Float32Array((RING_N + 1) * 2 * 2), idx = [];
  for (let k = 0; k <= RING_N; k++) { uv.set([k / RING_N, 0, k / RING_N, 1], k * 4); if (k < RING_N) { const a = k * 2, b = a + 2; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, ringMat()); m.frustumCulled = false; m.visible = false; return m;
}
const TOLL_QUIET = 26, TOLL_FIGHT = 13;

export class Knell {
  // o: { scene, parts, bolts, world, camera, at: { x, z, yaw }, lines, wakeOk() (the Hart is calmed), hidden(cam, x, y, z, d) }
  constructor(o) {
    Object.assign(this, o);
    this.entity = true; this.great = true; this.name = 'The Knell';
    const y = o.world.h(o.at.x, o.at.z);
    this.pos = V3(o.at.x, y, o.at.z); this.radius = 3.6;
    this.max = PHASES.reduce((s, p) => s + p.hp, 0); this.hp = this.max; this.phase = 0; this.phaseHp = PHASES[0].hp;
    this.state = 'toll'; this.t = 0; this.tollT = 9; this.atkT = 5; this.noteT = 7; this.hintT = -99; this.nearSaid = false;
    this.rings = [];                   // rings of corruption on their way out: { r, speed, max, hurt, done }
    this.root = new THREE.Group(); this.root.position.copy(this.pos); this.root.rotation.y = o.at.yaw || 0; o.scene.add(this.root);
    this.bands = [0, 1, 2].map(() => { const m = ringMesh(); o.scene.add(m); return m; });
    this.glow = new THREE.PointLight('#c050ff', 10, 70, 1.6); this.glow.position.y = 5; this.root.add(this.glow);
  }
  async load() {
    this.model = await make('knell'); this.model.root.scale.setScalar(SCALE); this.root.add(this.model.root);
    this.model.setLook(true);
    // its parts, for the three-part fight: the six roots of thread (body's thread legs) and the wrap round the bell
    const body = this.model.body, frame = body.children[0];
    this.legs = body.children.filter(c => c !== frame && !c.isLight && c.children.length && c.children[0].isMesh);
    this.wrapU = this.model.U && this.model.U[1];
  }
  get tris() { return this.model ? Math.round(this.model.info.tris || 0) : 0; }
  alive() { return this.state === 'fight'; }
  point() { return V3(this.pos.x, this.pos.y + 3.4, this.pos.z); }
  get phaseName() { return PHASES[this.phase] ? PHASES[this.phase].name : this.name; }
  hit(power, big, how) {
    if (this.state !== 'fight') return null;
    const ph = PHASES[this.phase].id;
    const k = ph === 'roots' ? (how === 'blade' ? 1 : how === 'great' ? 0.4 : 0.15) : ph === 'wrap' ? (how === 'blade' ? 0.4 : how === 'great' ? 0.5 : 1) : (how === 'great' ? 1 : 0.03);
    if (ph === 'heart' && how !== 'great' && this.t - this.hintT > 7) { this.hintT = this.t; this.lines.say(PHASES[2].line, 3400); }
    if (ph === 'roots' && !how && this.t - this.hintT > 9) { this.hintT = this.t; this.lines.say('Spells only scratch the roots of thread. Cut them: C, or the Blade button.', 3400); }
    const dmg = power * k; this.phaseHp -= dmg; this.hp = Math.max(0, this.hp - dmg); this.hitT = 0.25;
    if (this.model && this.model.move !== 'attack' && this.model.move !== 'toll') this.model.play('flinch');
    if (how === 'blade') this.parts.burst(this.point().add(V3((Math.random() - 0.5) * 5, -2.5 + Math.random() * 2, (Math.random() - 0.5) * 5)), COL.curseB, 18, 4, 0.35, 0.6);
    this.showParts();
    if (this.phaseHp <= 0) {
      this.phase++;
      if (this.phase >= PHASES.length) return this.cutLoose();
      this.phaseHp = PHASES[this.phase].hp; this.hp = PHASES.slice(this.phase).reduce((s, p) => s + p.hp, 0);
      this.lines.now(PHASES[this.phase].line, 4200); chime(392, 1.8, 0.07); chime(587, 2.2, 0.05);
      this.parts.ring(this.point(), COL.free, 120, 1, 10, 0.6, 1.2);
      this.showParts();
    }
    return null;
  }
  // the parts as the fight goes: a root of thread snaps for every sixth of the first part; the wrap goes slack
  showParts() {
    if (!this.legs) return;
    const done0 = this.phase > 0 ? 1 : 1 - this.phaseHp / PHASES[0].hp, cut = Math.min(6, Math.floor(done0 * 6 + 0.001));
    this.legs.forEach((l, i) => { const was = l.visible; l.visible = i >= cut; if (was && !l.visible) { const p = l.getWorldPosition(V3()); this.parts.burst(p.add(V3(0, 0.5, 0)), COL.free, 30, 4, 0.4, 0.7); chime(660 + i * 40, 0.7, 0.04, 'triangle'); } });
    if (this.wrapU && this.wrapU.uCut) this.wrapU.uCut.value = this.phase === 0 ? 0 : this.phase === 1 ? 0.6 * (1 - this.phaseHp / PHASES[1].hp) : 0.9;
  }
  cutLoose() {
    this.state = 'cut'; this.t = 0; this.model.play('cutloose'); this.rings = [];
    this.parts.burst(this.point(), COL.free, 300, 14, 0.8, 2.4, 2);
    // the bell drops and rings once, warm
    setTimeout(() => { chime(196, 4.2, 0.1); chime(294, 4.0, 0.06); chime(392, 3.6, 0.04); }, 1300);
    if (this.onCut) this.onCut();
    return 'banished';
  }
  wake() { if (this.state !== 'toll') return; this.state = 'fight'; this.t = 0; this.tollT = 4; this.atkT = 3; this.glow.intensity = 30; this.lines.now(PHASES[0].line, 4600); chime(98, 4, 0.08, 'triangle'); this.showParts(); }
  // a stroke of the bell: a ring of corruption goes out along the ground
  toll(fight) {
    this.model.play('toll'); this.tolls = (this.tolls || 0) + 1;
    setTimeout(() => { chime(110, 3.2, 0.09, 'triangle'); chime(165, 2.6, 0.05); }, 380);
    const ring = fight ? { r: 4, speed: 22, max: 70, hurt: true, hit: new Set() } : { r: 4, speed: 70, max: 900, hurt: false, hit: new Set() };
    setTimeout(() => { this.rings.push(ring); if (this.onToll) this.onToll(ring, fight); }, 420);
  }
  update(dt, time, ctx) {
    if (!this.model) return;
    this.t += dt; this.hitT = (this.hitT || 0) - dt;
    const pp = ctx.player.pos, d = Math.hypot(pp.x - this.pos.x, pp.z - this.pos.z), P = this.parts, W = this.world;
    // seen only when near enough, and not while the ring of the oldest trees stands between it and the camera
    if (this.state !== 'gone') { const c = (this.camera || ctx.camera).position, dc = Math.hypot(c.x - this.pos.x, c.z - this.pos.z); this.root.visible = dc < 700 && !(this.hidden && this.hidden(c, this.pos.x, this.pos.y + 4, this.pos.z, dc)); }
    // the rings on their way out: drawn as violet light along the ground; in the fight they hurt whoever is standing in
    // them (jump over the ring as it comes)
    for (const R of this.rings) {
      R.r += R.speed * dt; if (R.r > R.max) { R.done = true; continue; }
      if (R.r < 260 || Math.random() < 0.4) { const n = Math.min(90, Math.round(R.r * (R.hurt ? 1.6 : 0.5) * dt * 30));
        for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, x = this.pos.x + Math.cos(a) * R.r, z = this.pos.z + Math.sin(a) * R.r; if (Math.hypot(x - pp.x, z - pp.z) > 160) continue;
          P.emit(x, W.h(x, z) + 0.15 + Math.random() * 0.5, z, Math.cos(a) * 2, 0.6 + Math.random(), Math.sin(a) * 2, Math.random() < 0.6 ? COL.curse : COL.curseB, 0.55, 1.0, 0.4); } }
      if (R.hurt) for (const t of ctx.targets()) { if (R.hit.has(t)) continue; const dd = Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z); if (Math.abs(dd - R.r) < 1.6 && t.pos.y < W.h(t.pos.x, t.pos.z) + 0.9) { R.hit.add(t); ctx.taint(t, 14, { x: this.pos.x, z: this.pos.z }); } }
    }
    this.rings = this.rings.filter(R => !R.done);
    // the rings, drawn: a band of violet light standing on the ground (it fades as it runs out)
    this.bands.forEach((m, i) => { const R = this.rings[i]; m.visible = !!R; if (!R) return;
      const A = m.geometry.attributes.position.array, H = R.hurt ? 1.6 : 4.5;
      for (let k = 0; k <= RING_N; k++) { const a = k / RING_N * Math.PI * 2, x = this.pos.x + Math.cos(a) * R.r, z = this.pos.z + Math.sin(a) * R.r, y = W.h(x, z) - 0.2; A.set([x, y, z, x, y + H, z], k * 6); }
      m.geometry.attributes.position.needsUpdate = true; m.material.uniforms.uK.value = (1 - R.r / R.max) * Math.min(1, R.r / 10); m.material.uniforms.uTime.value = time; });
    if (this.state === 'cut') { this.model.update(dt); this.glow.intensity = Math.max(3, this.glow.intensity - dt * 10); this.glow.color.set('#ffc070'); if (this.t > 3.6) { this.state = 'gone'; this.t = 0; } return; }
    if (this.state === 'gone') { this.model.update(dt); return; }
    if (this.state === 'toll') {
      // quiet, it still tolls: every stroke a ring of corruption out through the trees
      this.tollT -= dt; if (this.tollT <= 0 && d < 1300) { this.tollT = TOLL_QUIET + Math.random() * 6; this.toll(false); }
      this.glow.intensity = 10 + (this.model.move === 'toll' ? 30 : 0);
      if (d < 30) { if (this.wakeOk && this.wakeOk()) this.wake(); else if (!this.nearSaid) { this.nearSaid = true; this.lines.say('The Elder Hart will not let you near the bell. Calm it first.', 3600); } }
      this.model.update(dt); return;
    }
    // the fight
    this.glow.intensity = 24 + (this.hitT > 0 ? 20 : 0) + (this.model.move === 'toll' ? 30 : 0);
    if (d > 110) { this.model.update(dt); return; }                      // too far away: it waits
    const targets = ctx.targets();
    this.tollT -= dt; this.atkT -= dt; this.noteT -= dt;
    if (this.tollT <= 0) { this.tollT = TOLL_FIGHT + Math.random() * 3; this.toll(true); if (this.tolls < 4 || Math.random() < 0.3) this.lines.say('The bell tolls. Jump the ring as it comes!', 2400); }
    if (this.atkT <= 0) {
      // it swings its timbers round at anyone close
      this.atkT = 5.5 + Math.random() * 2; this.model.play('attack');
      setTimeout(() => { for (const t of targets) if (Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z) < 8.5) ctx.taint(t, 18, { x: this.pos.x, z: this.pos.z }); P.ring(V3(this.pos.x, this.pos.y + 0.4, this.pos.z), [0.95, 0.75, 0.45], 100, 0.5, 9, 0.5, 0.9); }, 600);
    }
    if (this.noteT <= 0) {
      // notes of false sound, flung at a witch
      this.noteT = 7 + Math.random() * 3;
      const from = this.point(), tg = targets[Math.floor(Math.random() * targets.length)];
      if (tg) { const dir = tg.pos.clone().add(V3(0, 1, 0)).sub(from).normalize();
        for (let k = -1; k <= 1; k++) this.bolts.fire({ pos: from.clone(), dir: dir.clone().applyAxisAngle(V3(0, 1, 0), k * 0.25).add(V3(0, 0.1, 0)).normalize(), speed: 12, turn: 1.2, power: 11, life: 6, void: true, color: [1.0, 0.72, 0.4], color2: COL.curseB, radius: 0.7, hostile: true, target: tg }); }
    }
    this.model.update(dt);
  }
}
