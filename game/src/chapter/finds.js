// Things to find in a chapter (docs/lore/4-things-to-find.md): gear, Coven leaves, books and memory crystals, each
// waiting at its place as a small knot of drifting light. Walk into it to take it: a line, the gear into the witches'
// bag (the rules' addGear; gear the rules do not have yet waits in the chapter's save until they do), the words into
// the Grimoire. Some wait for something first (a beast freed, a rite answered) or lie under the water (Reedbreath).
import * as THREE from 'three';
import { COL } from '../magic.js';

const KIND = { gear: [1.0, 0.85, 0.5], leaf: [0.85, 0.95, 1.0], book: [0.95, 0.8, 1.0], crystal: [1.0, 0.75, 0.4] };
export class Finds {
  // o: { scene, parts, world, WL, wlAt?(x, z), save (ChapterSave), R, rules() (the rules' state), lines, deed, list: [{ id, kind, name, x, z, y?, under?, when?(), gear?, say, text }] }
  constructor(o) {
    Object.assign(this, o); this.items = o.list.map(f => ({ ...f, taken: this.save.found('find:' + f.id) }));
    const g = new THREE.SphereGeometry(0.22, 12, 8);
    for (const f of this.items) { f.orb = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(...KIND[f.kind]).multiplyScalar(2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); f.orb.visible = false; this.scene.add(f.orb); }
    this.giveWaiting();
  }
  // gear found before the rules knew it: give it now if they do
  giveWaiting() {
    const RS = this.rules(), s = this.save.s; if (!RS) return;
    s.gear = (s.gear || []).filter(id => { if (this.R.D.gear && this.R.D.gear[id]) { try { this.R.addGear(RS, id); return false; } catch (_) { } } return true; });
    this.save.save();
  }
  y(f) { const wl = this.wlAt ? this.wlAt(f.x, f.z) : this.world.wlAt ? this.world.wlAt(f.x, f.z) : this.WL; return f.y ?? (f.under ? this.world.h(f.x, f.z) + 0.9 : Math.max(this.world.h(f.x, f.z), wl) + 1.2); }
  update(dt, t, player, diving) {
    for (const f of this.items) {
      const ready = !f.taken && (!f.when || f.when()), d = Math.hypot(player.pos.x - f.x, player.pos.z - f.z);
      f.orb.visible = ready && d < 120;
      if (!f.orb.visible) continue;
      const y = this.y(f) + Math.sin(t * 2 + f.x) * 0.15; f.orb.position.set(f.x, y, f.z); f.orb.scale.setScalar(0.8 + 0.25 * Math.sin(t * 3 + f.z));
      if (Math.random() < dt * 14) this.parts.emit(f.x + (Math.random() - 0.5) * 0.6, y + (Math.random() - 0.5) * 0.4, f.z + (Math.random() - 0.5) * 0.6, 0, 0.6, 0, KIND[f.kind], 0.35, 1.2, 0.5);
      const near = d < 2.6 && Math.abs(player.pos.y + 1 - y) < 2.4 && (!f.under || diving);
      if (near) this.take(f);
      else if (f.under && d < 6 && !diving && (!f.hintT || t - f.hintT > 12)) { f.hintT = t; this.lines.say('Something glints far down under the water. You would need to breathe down there.', 3600); }
    }
  }
  take(f) {
    f.taken = true; f.orb.visible = false; this.save.find('find:' + f.id);
    this.parts.burst(f.orb.position.clone(), COL.free, 40, 4, 0.4, 0.9);
    if (f.gear) { const RS = this.rules(); let ok = false; try { if (this.R.D.gear && this.R.D.gear[f.gear]) { this.R.addGear(RS, f.gear); ok = true; } } catch (_) { } if (!ok) { this.save.s.gear = [...new Set([...(this.save.s.gear || []), f.gear])]; this.save.save(); } }
    this.lines.now(f.say, 4800); this.deed('findPlace');
    if (this.onTake) this.onTake(f);
  }
  grimoire() { return this.items.map(f => ({ name: f.name, key: 'find:' + f.id, seal: 'found', text: f.text, note: f.note || 'Not yet found.' })); }
  marks() { return this.items.filter(f => f.taken).map(f => ({ x: f.x, z: f.z, kind: 'place', lit: true, name: f.name })); }
}
