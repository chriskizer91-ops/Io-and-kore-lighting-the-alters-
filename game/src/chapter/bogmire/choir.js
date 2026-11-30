// The Lantern Choir: Bogmire Fen's great Gnaw (docs/lore/3-places.md 3, docs/slips/creatures.md). Every lamp of the
// drowned stilt town gathered into one hanging mass of threads over the black water of the dark heart, like a
// chandelier the size of a house, humming. Each lamp in it is a light it stole. It wakes when Old Gulp is freed (his lure
// glows gold and every stolen lamp turns to look), and is fought like the False Moon, in three parts (Chris, Nov 30):
//   1. its outer threads, the lamp-strings: cut them with the blades (spells only scratch them)
//   2. its spokes: unweave them with spells (blades help a little)
//   3. its heart: only the great rituals reach it (R, or the gold button)
// As it is worn down its lamps come free one by one, warm and gold again. It hums (a ring of sound across the water that
// knocks the witches back), flings its lamps at them, and drifts slowly round the island. Cut loose, its threads fall
// back into the cold, the lamps drop into the water still burning, and the web over the dark heart falls.
// It answers the same calls as every Gnaw (game/src/chapter/gnaw.js): entity, name, pos, radius, hp, max, state, alive(),
// point(), hit(power, big, how), update(dt, t, ctx).
import * as THREE from 'three';
import { make } from '../../creatures2/index.js';
import { COL } from '../../magic.js';
import { chime } from '../../rites.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PHASES = [
  { id: 'rim', hp: 460, name: 'The Lantern Choir · its lamp-strings', line: 'Its lamps hang on strings of thread. Cut the strings with your blades.' },
  { id: 'spokes', hp: 420, name: 'The Lantern Choir · its spokes', line: 'The strings are cut. Now unweave its spokes with your spells.' },
  { id: 'heart', hp: 360, name: 'The Lantern Choir · its heart', line: 'Its heart hangs bare in the middle of the lamps. Only a great ritual reaches it now (R, or the gold button).' },
];
const SCALE = 1.25, LAMPS = 30;

export class LanternChoir {
  // o: { scene, parts, bolts, wl (the water's level here), at: { x, z }, near: { x, z } (the island's middle), lines }
  constructor(o) {
    Object.assign(this, o);
    this.entity = true; this.great = true; this.name = 'The Lantern Choir';
    this.pos = V3(o.at.x, o.wl, o.at.z); this.radius = 8;
    this.max = PHASES.reduce((s, p) => s + p.hp, 0); this.hp = this.max; this.phase = 0; this.phaseHp = PHASES[0].hp;
    this.state = 'hang'; this.t = 0; this.atkT = 4; this.humT = 9; this.hintT = -99; this.freed = 0; this.rings = [];
    this.root = new THREE.Group(); this.root.position.copy(this.pos); this.scene.add(this.root);
    this.glow = new THREE.PointLight('#c050ff', 0, 50, 1.6); this.glow.position.y = 4; this.root.add(this.glow);
  }
  async load() { this.model = await make('choir'); this.model.root.scale.setScalar(SCALE); this.root.add(this.model.root); this.root.traverse(m => { if (m.isMesh) m.frustumCulled = false; }); this.model.setLook(true); this.model.play('idle'); }
  get tris() { return this.model ? Math.round(this.model.info.tris || 0) : 0; }
  alive() { return this.state === 'fight'; }
  // the middle of the lamps (what spells and blades aim at): its hub hangs 6.5 m up, the lamps 2.4 to 5 m below that
  point() { return V3(this.pos.x, this.pos.y + 4.2 * SCALE, this.pos.z); }
  get phaseName() { return PHASES[this.phase] ? PHASES[this.phase].name : this.name; }
  // hits: spells (big false), blades (how 'blade'), great rituals (how 'great')
  hit(power, big, how) {
    if (this.state !== 'fight') return null;
    const ph = PHASES[this.phase].id;
    const k = ph === 'rim' ? (how === 'blade' ? 1 : how === 'great' ? 0.5 : 0.18) : ph === 'spokes' ? (how === 'blade' ? 0.45 : how === 'great' ? 0.5 : 1) : (how === 'great' ? 1 : 0.03);
    if (ph === 'heart' && how !== 'great' && this.t - this.hintT > 7) { this.hintT = this.t; this.lines.say(PHASES[2].line, 3400); }
    if (ph === 'rim' && !how && this.t - this.hintT > 9) { this.hintT = this.t; this.lines.say('Spells only scratch the lamp-strings. Cut them: C, or the Blade button.', 3400); }
    const dmg = power * k; this.phaseHp -= dmg; this.hp = Math.max(0, this.hp - dmg); this.hitT = 0.25;
    if (this.model && this.model.move !== 'attack' && this.model.move !== 'hum' && this.model.move !== 'free') this.model.play('flinch');
    if (how === 'blade') this.parts.burst(this.point().add(V3((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 7)), COL.curseB, 18, 4, 0.35, 0.6);
    // the lamps come free as it is worn down: six at a time, five times over the fight
    const want = Math.min(4, Math.floor((1 - this.hp / this.max) * 5));
    if (want > this.freed) { this.freed = want; this.freeLamps(); }
    if (this.phaseHp <= 0) {
      this.phase++;
      if (this.phase >= PHASES.length) return this.cutLoose();
      this.phaseHp = PHASES[this.phase].hp; this.hp = PHASES.slice(this.phase).reduce((s, p) => s + p.hp, 0);
      this.lines.now(PHASES[this.phase].line, 4200); chime(392, 1.8, 0.07); chime(587, 2.2, 0.05);
      this.parts.ring(this.point(), COL.free, 120, 1, 14, 0.6, 1.2);
    }
    return null;
  }
  freeLamps() {
    if (!this.model) return; this.model.play('free'); chime(523 + this.freed * 60, 1.6, 0.05); chime(784, 2, 0.03);
    const p = this.point(); for (let k = 0; k < 6; k++) { const a = Math.random() * 6.28; this.parts.emit(p.x + Math.cos(a) * 3, p.y - 2, p.z + Math.sin(a) * 3, Math.cos(a) * 0.6, 1.4, Math.sin(a) * 0.6, [1.0, 0.8, 0.45], 0.7, 2.2, 0.5); }
    if (this.onFree) this.onFree(this.freed * 6);
  }
  cutLoose() {
    this.state = 'cut'; this.t = 0; this.model.play('cutloose');
    this.parts.burst(this.point(), COL.free, 300, 16, 0.8, 2.4, 2); chime(262, 3, 0.08); chime(392, 3, 0.06); chime(523, 3.4, 0.05);
    if (this.onCut) this.onCut();
    return 'banished';
  }
  // Old Gulp's lure glows gold, and every stolen lamp turns to look
  wake() { if (this.state !== 'hang') return; this.state = 'waking'; this.t = 0; this.model.play('hum'); this.glow.intensity = 30; chime(98, 4, 0.08, 'triangle'); chime(147, 4, 0.05, 'triangle'); }
  update(dt, time, ctx) {
    if (!this.model) return;
    this.t += dt; this.hitT = (this.hitT || 0) - dt;
    const pp = ctx.player.pos, d = Math.hypot(pp.x - this.pos.x, pp.z - this.pos.z), P = this.parts;
    if (this.state !== 'gone') this.root.visible = d < 1400;
    // its hum: rings of sound out across the water
    for (const r of this.rings) { r.t += dt; r.R = r.t * 16;
      for (const tg of ctx.targets()) { if (r.hit.has(tg)) continue; const dd = Math.hypot(tg.pos.x - this.pos.x, tg.pos.z - this.pos.z); if (Math.abs(dd - r.R) < 1.6 && tg.pos.y < this.wl + 2.5) { r.hit.add(tg); ctx.taint(tg, 15, { x: this.pos.x, z: this.pos.z }); } } }
    this.rings = this.rings.filter(r => r.t < 2.2);
    if (this.state === 'hang') {
      // asleep over the black water, humming low; its lamps burn violet
      this.glow.intensity = 5 + 3 * Math.sin(time * 0.7);
      if (Math.random() < dt * 3) { const a = Math.random() * 6.28; P.emit(this.pos.x + Math.cos(a) * 3, this.pos.y + 3 + Math.random() * 3, this.pos.z + Math.sin(a) * 3, 0, 0.4, 0, COL.curseB, 0.3, 1.6, 0.6); }
      if (this.model.move !== 'idle') this.model.play('idle');
      this.model.update(dt); return;
    }
    if (this.state === 'waking') { this.model.update(dt); if (this.t > 3.0) { this.state = 'fight'; this.t = 0; this.lines.now(PHASES[0].line, 4600); } return; }
    if (this.state === 'cut') { this.model.update(dt); this.glow.intensity = Math.max(0, this.glow.intensity - dt * 10); if (this.t > 3.6) { this.state = 'gone'; this.glow.intensity = 0; this.t = 0; } return; }
    if (this.state === 'gone') { this.model.update(dt); return; }
    // the fight: it drifts slowly round the island over the moat, turning its lamps toward the witches
    const a = this.a0 + Math.sin(time * 0.05) * 0.9, R = this.ringR, cx = this.near.x + Math.sin(a) * R, cz = this.near.z + Math.cos(a) * R;
    this.pos.x += (cx - this.pos.x) * Math.min(1, dt * 0.3); this.pos.z += (cz - this.pos.z) * Math.min(1, dt * 0.3);
    this.root.position.set(this.pos.x, this.pos.y, this.pos.z); this.root.rotation.y = Math.atan2(pp.x - this.pos.x, pp.z - this.pos.z);
    this.glow.intensity = 26 + (this.hitT > 0 ? 20 : 0);
    if (d > 150) { this.model.update(dt); return; }
    const targets = ctx.targets();
    this.atkT -= dt; this.humT -= dt;
    if (this.atkT <= 0) {
      // it flings its lamps: three burning lamps thrown in a fan at one witch
      this.atkT = 6 + Math.random() * 2.5; this.model.play('attack');
      const from = this.point().add(V3(0, -1.5, 0)), tg = targets[Math.floor(Math.random() * targets.length)] || ctx.player.asTarget;
      if (tg) { const to = tg.pos.clone().add(V3(0, 1, 0)), dir = to.sub(from).normalize();
        for (let k = -1; k <= 1; k++) this.bolts.fire({ pos: from.clone(), dir: dir.clone().applyAxisAngle(V3(0, 1, 0), k * 0.26).add(V3(0, 0.12, 0)).normalize(), speed: 12, turn: 1.3, power: 13, life: 6, void: true, color: [1.0, 0.7, 0.35], color2: COL.curseB, radius: 0.8, hostile: true, target: tg }); }
    }
    if (this.humT <= 0) {
      // it hums: a ring of sound runs out across the water; jump it, or be knocked back
      this.humT = 11 + Math.random() * 4; this.model.play('hum'); this.rings.push({ t: 0, R: 0, hit: new Set() });
      P.ring(V3(this.pos.x, this.wl + 0.15, this.pos.z), [0.85, 0.5, 1.0], 160, 0.6, 30, 0.6, 2.0);
      chime(110, 2.4, 0.06, 'triangle'); if (!this.humSaid) { this.humSaid = true; this.lines.say('The Choir hums, and the sound runs out across the water. Jump it.', 3200); }
    }
    if (this.model.move === 'idle' || !this.model.move) this.model.play('walk');
    this.model.update(dt);
  }
}
export { LAMPS };
