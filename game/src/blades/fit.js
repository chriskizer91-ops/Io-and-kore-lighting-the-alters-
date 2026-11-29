// Fitting the blades to the witches (chars.js models). Any blade in catalog.js:
//   Io:   her knives, in her right hand or in the sheath at the front of her belt.
//   Kore: her sickles (they grow a haft segment a level, up to six) or her scythes, in her right hand
//         or hung on the brass hook on her back.
// Her left hand stays free for casting (chars.js puts the spell glow there).
import * as THREE from 'three';
import { makeBlade, bladeKit } from './make.js';
import { SEGMENT } from './models.js';
import { BLADES } from './catalog.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(...x), V3(...y), V3(...z)));

// How many haft segments Kore's Moon Sickle has at a level (1..11): one more each level from level 2, up to six.
export const sickleSegments = level => Math.max(0, Math.min(6, (level | 0) - 1));

// A sickle with n haft segments, as one object: grip at the origin, segments, head (scaled up as it grows).
// name: a sickle in catalog.js ('sickle' = the Moon Sickle, 'briar' = the Briar Sickle)
export function buildSickle(n, owner = 'kore', name = 'sickle') {
  const C = BLADES[name] || BLADES.sickle, root = new THREE.Group(); root.name = name + '-' + n;
  const grip = makeBlade(C.grip, owner); root.add(grip.root);
  let y = 0.086, tris = grip.tris; const segs = [];
  for (let i = 0; i < n; i++) { const s = makeBlade('segment', owner); s.root.position.y = y; root.add(s.root); segs.push(s); y += SEGMENT; tris += s.tris; }
  const head = makeBlade(C.head, owner), sc = 1 + 0.06 * n; head.root.scale.setScalar(sc); head.root.position.y = y + 0.026 * sc; root.add(head.root); tris += head.tris;
  const mark = k => head.mark(k);
  return { root, tris, parts: [C.grip, ...segs.map(() => 'segment'), C.head], head, grip, segs, mark, n, len: y + 0.3 * sc, reach: y * 0.9 + 0.25 * sc };
}

// The held pose of each blade in the hand bone's frame (fingers hang along -y, the thumb is on +z).
// Model frame: handle along +Y toward the blade, cutting edge toward +X (see models.js).
const HOLD = {
  // knife: handle through the fist pointing forward, edge down
  herbknife: { p: V3(0.012, -0.086, 0.004), q: basis([0, -1, 0], [0, 0, 1], [-1, 0, 0]) },
  // sickle: handle forward through the fist, the hook opening downward
  sickle: { p: V3(0.012, -0.086, 0.0), q: basis([0, -1, 0], [0, 0, 1], [-1, 0, 0]) },
  // scythe: the grip peg in the fist, the snath upright beside her, the blade forward over her head
  scythe: { p: V3(0.012, -0.086, -0.05), q: basis([0, 0, 1], [0, 1, 0], [-1, 0, 0]) },
};
// Where the blades rest on the body (torso frame: +z is her front, -x her right side).
const REST = {
  // Io's sheath hangs from the front of her belt, the knife in it handle up
  // (her cloak covers her sides and her pouch and book hang on her right, so the sheath sits at the front-left of
  // the belt, inside the cloak's opening: a cross-draw for her right hand)
  sheath: { p: V3(0.062, 0.142, 0.128), r: new THREE.Euler(-0.12, 0.35, Math.PI + 0.38, 'YXZ') },
  knifeInSheath: { p: V3(0, -0.016, 0), q: new THREE.Quaternion() },
  // Kore's back hook between her shoulder blades, over her capes
  hook: { p: V3(0, 0.36, -0.335), r: new THREE.Euler(-0.18, Math.PI, 0) },
};

export const HANG = { sickle: 0.12, sickleGrow: 0.55, tilt: 0.42, scythe: -0.62, scytheTilt: 0.3, scytheTurn: Math.PI };
export class WitchBlades {
  // m: a witch model from makeWitch(); kind 'io' | 'kore'; o.level (Kore's sickle growth), o.blade (a name from catalog.js)
  constructor(m, kind, o = {}) {
    this.m = m; this.kind = kind; this.drawn = false;
    this.hand = new THREE.Group(); this.hand.name = 'blade-hand'; m.arms[0].hand.add(this.hand);
    this.rest = new THREE.Group(); this.rest.name = 'blade-rest'; m.torso.add(this.rest);
    if (kind === 'io') {
      this.sheath = makeBlade('sheath', 'io'); this.rest.add(this.sheath.root);
      this.sheath.root.position.copy(REST.sheath.p); this.sheath.root.rotation.copy(REST.sheath.r);
      this.setBlade(o.blade || 'herbknife');
    } else {
      this.hook = makeBlade('hook', 'kore'); this.rest.add(this.hook.root);
      this.hook.root.position.copy(REST.hook.p); this.hook.root.rotation.copy(REST.hook.r);
      this.level = o.level || 1; this.setBlade(o.blade || (o.scythe ? 'scythe' : 'sickle'));
    }
  }
  // which blade is carried: any name in catalog.js that belongs to this witch
  setBlade(name) {
    const C = BLADES[name]; if (!C || C.who !== this.kind) { console.warn('not a blade for', this.kind, name); return; }
    if (this.blade) this.blade.root.parent && this.blade.root.parent.remove(this.blade.root);
    this.name = name; this.info = C; this.type = C.kind;
    if (C.kind === 'sickle') this.blade = buildSickle(sickleSegments(this.level), 'kore', name);
    else this.blade = makeBlade(C.model, this.kind);
    this.reach = C.kind === 'scythe' ? 1.75 : C.kind === 'sickle' ? 0.55 + this.blade.len * 0.9 : 0.55;
    this.blade.root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    this.place();
  }
  setLevel(level) { this.level = level; if (this.type === 'sickle') this.setBlade(this.name); }
  draw() { if (!this.drawn) { this.drawn = true; this.place(); } }
  sheathe() { if (this.drawn) { this.drawn = false; this.place(); } }
  place() {
    const r = this.blade.root;
    if (this.drawn) {
      const h = HOLD[this.type === 'knife' ? 'herbknife' : this.type]; this.hand.add(r); r.position.copy(h.p); r.quaternion.copy(h.q);
      this.showBlade(true); return;
    }
    // in the sheath only the grip shows (the knives differ in shape; the sheath is cut for the crescent)
    if (this.kind === 'io') { this.sheath.root.add(r); r.position.copy(REST.knifeInSheath.p); r.quaternion.copy(REST.knifeInSheath.q); r.scale.setScalar(1); this.showBlade(this.name === 'herbknife'); return; }
    // Kore: hung on the hook. The sickle hangs by the middle of its hook; the scythe by its collar, slung diagonally
    const hk = this.hook.root; hk.add(r); r.scale.setScalar(1);
    // hang point p (in the blade's own frame) goes onto the hook's catch, then the blade swings by `ang`
    // her capes flare out below the hook, so the blade also tilts outward (tilt) to hang clear of them
    let p, ang, tilt, at = V3(0, 0.016, 0.03);
    if (this.type === 'sickle') {
      const sc = 1 + 0.06 * this.blade.n, hk2 = this.blade.mark('hookAt').position, y = this.blade.head.root.position.y, g = Math.min(1, this.blade.n / 4);
      p = V3(hk2.x * sc, y + hk2.y * sc, 0); ang = HANG.sickle + HANG.sickleGrow * g; tilt = HANG.tilt - 0.12 * g;
    } else { p = this.blade.mark('head').position.clone().add(V3(0, -0.06, 0)); ang = HANG.scythe; tilt = HANG.scytheTilt; }
    r.rotation.set(tilt, this.type === 'scythe' ? HANG.scytheTurn : 0, ang, 'ZXY'); p.applyEuler(r.rotation); r.position.copy(at).sub(p);
  }
  showBlade(v) { const g = this.blade.mark && this.blade.mark('bladeG'); if (g) g.visible = v; }
  // world positions along the held blade, for the swing trail and hits: base -> tip
  edgeLine(a = V3(), b = V3()) {
    const B = this.blade, base = B.mark('base'), tip = B.mark('tip');
    base.getWorldPosition(a); tip.getWorldPosition(b); return [a, b];
  }
  get tris() { return this.blade.tris + (this.sheath ? this.sheath.tris : 0) + (this.hook ? this.hook.tris : 0); }
}
export { bladeKit };
