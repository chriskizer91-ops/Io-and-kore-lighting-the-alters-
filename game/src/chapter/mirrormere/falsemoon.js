// The False Moon: Mirrormere's great Gnaw (docs/lore/3-places.md 2, docs/slips/creatures.md). It wears the lake's own
// reflection of Auros: a second moon lying on the water that is not in the sky. While it lies there, every so often it
// Pulls: every cursed beast on the shore is dragged toward the lake. When the witches come near the drowned altar it
// rises out of the lake as a disc of threads and water, and the fight is on the water (Moonstep, or wading on the
// drowned island):
//   1. its rim threads: cut them with the blades (spells only scratch them)
//   2. its spokes: unweave them with spells (blades help a little)
//   3. its heart: only the great rituals reach it (R, or the gold button)
// It flings shards of false moonlight, slams the water when a witch comes close, and Pulls the witches toward it.
// Cut loose, it falls back into the lake and the reflection is only a reflection again.
// It answers the same calls as every Gnaw (game/src/chapter/gnaw.js): entity, name, pos, radius, hp, max, state, alive(),
// point(), hit(power, big, how), update(dt, t, ctx).
import * as THREE from 'three';
import { make } from '../../creatures2/index.js';
import { COL } from '../../magic.js';
import { chime } from '../../rites.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PHASES = [
  { id: 'rim', hp: 380, name: 'The False Moon · its rim threads', line: 'Its rim is threaded tight. Cut the threads with your blades.' },
  { id: 'spokes', hp: 360, name: 'The False Moon · its spokes', line: 'The rim falls slack. Now unweave its spokes with your spells.' },
  { id: 'heart', hp: 300, name: 'The False Moon · its heart', line: 'Its heart is bare. Only a great ritual reaches it now (R, or the gold button).' },
];
const SCALE = 1.8, RISE = 7.4;   // the disc's size, and how high its middle stands over the water once risen

export class FalseMoon {
  // o: { scene, parts, bolts, WL, at: { x, z }, near: { x, z } (the drowned altar), lines (say), onCut() }
  constructor(o) {
    Object.assign(this, o);
    this.entity = true; this.great = true; this.name = 'The False Moon';
    this.pos = V3(o.at.x, o.WL, o.at.z); this.radius = 6.2;
    this.max = PHASES.reduce((s, p) => s + p.hp, 0); this.hp = this.max; this.phase = 0; this.phaseHp = PHASES[0].hp;
    this.state = 'reflect'; this.t = 0; this.atkT = 4; this.pullT = 14; this.pulling = 0; this.lakePullT = 20; this.hintT = 0;
    this.root = new THREE.Group(); this.root.position.copy(this.pos); this.scene.add(this.root);
    this.glow = new THREE.PointLight('#b8c8ff', 0, 60, 1.6); this.glow.position.y = 2; this.root.add(this.glow);
  }
  async load() { this.model = await make('falsemoon', { restFlat: true }); this.model.root.scale.setScalar(SCALE); this.root.add(this.model.root); this.root.traverse(m => { if (m.isMesh) m.frustumCulled = false; }); this.model.setLook(true); this.flat(); }
  flat() { // lying on the lake as the second moon: the disc face up, just over the water, softly lit (a reflection, not a lamp)
    const body = this.model.body, disc = body.children[0]; if (!disc) return;
    disc.rotation.set(-Math.PI / 2, 0, 0); disc.position.y = 0.05;
    this.face = disc.children.find(m => m.isMesh && m.material && m.material.uniforms && m.material.uniforms.uFade);
    this.lamp = disc.children.find(m => m.isPointLight);
    this.dim(0.5);
  }
  dim(k) { // flat on the water it is only the moon's face (its threads hidden); risen, all of it
    if (this.face) this.face.material.uniforms.uFade.value = k; if (this.lamp) this.lamp.intensity = k > 0 ? 3 : 30;
    const disc = this.model.body.children[0]; for (const m of disc.children) if (m.isMesh && m !== this.face) m.visible = k === 0;
  }
  get tris() { return this.model ? Math.round(this.model.info.tris || 0) : 0; }
  alive() { return this.state === 'fight'; }
  point() { return V3(this.pos.x, this.pos.y + (this.state === 'fight' || this.state === 'rising' ? RISE : 0.5), this.pos.z); }
  get phaseName() { return PHASES[this.phase] ? PHASES[this.phase].name : this.name; }
  // hits: spells (big false), blades (how 'blade'), great rituals (how 'great')
  hit(power, big, how) {
    if (this.state !== 'fight') return null;
    const ph = PHASES[this.phase].id;
    const k = ph === 'rim' ? (how === 'blade' ? 1 : how === 'great' ? 0.5 : 0.18) : ph === 'spokes' ? (how === 'blade' ? 0.45 : how === 'great' ? 0.5 : 1) : (how === 'great' ? 1 : 0.03);
    if (ph === 'heart' && how !== 'great' && this.t - this.hintT > 7) { this.hintT = this.t; this.lines.say(PHASES[2].line, 3400); }
    if (ph === 'rim' && !how && this.t - this.hintT > 9) { this.hintT = this.t; this.lines.say('Spells only scratch the rim threads. Cut them: C, or the Blade button.', 3400); }
    const dmg = power * k; this.phaseHp -= dmg; this.hp = Math.max(0, this.hp - dmg); this.hitT = 0.25;
    if (this.model && this.model.move !== 'attack' && this.model.move !== 'pull') this.model.play('flinch');
    if (how === 'blade') this.parts.burst(this.point().add(V3((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6, 0)), COL.curseB, 18, 4, 0.35, 0.6);
    if (this.phaseHp <= 0) {
      this.phase++;
      if (this.phase >= PHASES.length) return this.cutLoose();
      this.phaseHp = PHASES[this.phase].hp; this.hp = PHASES.slice(this.phase).reduce((s, p) => s + p.hp, 0);
      this.lines.now(PHASES[this.phase].line, 4200); chime(392, 1.8, 0.07); chime(587, 2.2, 0.05);
      this.parts.ring(this.point(), COL.free, 120, 1, 14, 0.6, 1.2);
    }
    return null;
  }
  cutLoose() {
    this.state = 'cut'; this.t = 0; this.model.play('cutloose');
    this.parts.burst(this.point(), COL.free, 300, 16, 0.8, 2.4, 2); chime(262, 3, 0.08); chime(392, 3, 0.06); chime(523, 3.4, 0.05);
    if (this.onCut) this.onCut();
    return 'banished';
  }
  rise() { if (this.state !== 'reflect') return; this.state = 'rising'; this.t = 0; this.dim(0); this.model.play('rise'); this.glow.intensity = 30; chime(110, 4, 0.08, 'triangle'); }
  update(dt, time, ctx) {
    if (!this.model) return;
    this.t += dt; this.hitT = (this.hitT || 0) - dt;
    const pp = ctx.player.pos, d = Math.hypot(pp.x - this.pos.x, pp.z - this.pos.z), P = this.parts;
    if (this.state !== 'gone') this.root.visible = d < 1400;
    if (this.state === 'reflect') {
      // the second moon on the water, with its own slow shimmer; now and then it Pulls at the shore
      this.lakePullT -= dt;
      if (this.lakePullT <= 0) { this.lakePullT = 38 + Math.random() * 14; this.pulling = 4.2; if (this.onPull) this.onPull(); }
      if (this.pulling > 0) { this.pulling -= dt; if (Math.random() < dt * 40) { const a = Math.random() * 6.28, r = 6 + Math.random() * 30; P.emit(this.pos.x + Math.cos(a) * r, this.WL + 0.2, this.pos.z + Math.sin(a) * r, -Math.cos(a) * 6, 0.3, -Math.sin(a) * 6, COL.curseB, 0.6, 1.4, 0.4); } }
      this.glow.intensity = 6 + (this.pulling > 0 ? 18 : 0);
      if (this.near && Math.hypot(pp.x - this.near.x, pp.z - this.near.z) < 46 && this.canRise && this.canRise()) this.rise();
      return;
    }
    if (this.state === 'rising') { this.model.update(dt); if (this.t > 3.0) { this.state = 'fight'; this.t = 0; this.lines.now(PHASES[0].line, 4600); } return; }
    if (this.state === 'cut') { this.model.update(dt); this.glow.intensity = Math.max(0, this.glow.intensity - dt * 10); if (this.t > 3.6) { this.state = 'gone'; this.glow.intensity = 0; } return; }
    if (this.state === 'gone') { this.model.update(dt); if (this.t > 9) this.root.visible = false; return; }
    // the fight: it drifts round the drowned altar, facing the witches
    const a = time * 0.06, cx = this.near.x + Math.cos(a) * 24, cz = this.near.z + Math.sin(a) * 24;
    this.pos.x += (cx - this.pos.x) * Math.min(1, dt * 0.25); this.pos.z += (cz - this.pos.z) * Math.min(1, dt * 0.25);
    this.root.position.set(this.pos.x, this.pos.y, this.pos.z); this.root.rotation.y = Math.atan2(pp.x - this.pos.x, pp.z - this.pos.z);
    this.glow.intensity = 26 + (this.pulling > 0 ? 30 : 0) + (this.hitT > 0 ? 20 : 0);
    if (d > 150) { this.model.update(dt); return; }                       // too far away: it waits
    const targets = ctx.targets();
    this.atkT -= dt; this.pullT -= dt;
    if (this.atkT <= 0) {
      // shards of false moonlight, flung in a fan at the witches
      this.atkT = 6.5 + Math.random() * 2.5; this.model.play('attack');
      const from = this.point(), tg = targets[Math.floor(Math.random() * targets.length)] || ctx.player.asTarget;
      if (tg) { const to = tg.pos.clone().add(V3(0, 1, 0)), dir = to.sub(from).normalize();
        for (let k = -2; k <= 2; k++) this.bolts.fire({ pos: from.clone(), dir: dir.clone().applyAxisAngle(V3(0, 1, 0), k * 0.2).add(V3(0, 0.08, 0)).normalize(), speed: 13, turn: 1.4, power: 12, life: 6, void: true, color: [0.75, 0.82, 1.0], color2: COL.curseB, radius: 0.8, hostile: true, target: tg }); }
      // and a slam on the water close by
      for (const t of targets) if (Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z) < 9.5) { ctx.taint(t, 16, { x: this.pos.x, z: this.pos.z }); }
      P.ring(V3(this.pos.x, this.WL + 0.1, this.pos.z), [0.75, 0.82, 1.0], 120, 0.5, 12, 0.5, 1.0);
    }
    if (this.pullT <= 0) { this.pullT = 13 + Math.random() * 4; this.pulling = 3.2; this.model.play('pull'); if (this.onPull) this.onPull(); this.lines.say('The False Moon pulls. Keep your footing.', 2600); }
    if (this.pulling > 0) {
      this.pulling -= dt;
      for (const w of (this.witches ? this.witches() : [])) { if (w.faint > 0) continue; const dx = this.pos.x - w.pos.x, dz = this.pos.z - w.pos.z, l = Math.hypot(dx, dz); if (l > 3 && l < 70) { w.pos.x += dx / l * 3.4 * dt; w.pos.z += dz / l * 3.4 * dt; } }
      if (Math.random() < dt * 60) { const an = Math.random() * 6.28, r = 4 + Math.random() * 22; P.emit(this.pos.x + Math.cos(an) * r, this.WL + 0.3, this.pos.z + Math.sin(an) * r, -Math.cos(an) * 8, 0.2, -Math.sin(an) * 8, COL.curseB, 0.6, 1.0, 0.5); }
    }
    if (this.model.move === 'idle' || !this.model.move) this.model.play(this.pulling > 0 ? 'pull' : 'walk');
    this.model.update(dt);
  }
}
