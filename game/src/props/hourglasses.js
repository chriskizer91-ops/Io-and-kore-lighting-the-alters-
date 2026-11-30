// The seven-minute and the four-minute hourglass (the Glass Desert: the Rite of the Glass). Turn a glass over and its
// sand runs into the lower bulb; the seven runs out in seven minutes and the four in four (in the rite's fast time:
// o.secondsPerMinute, 2 by default). Measure nine with them.
//   const h = new Hourglasses();  scene.add(h.root);  h.turn('g7');  h.turn('g4');  h.left('g7') (minutes left above);  h.update(dt)
//   h.onEmpty = key => { ... } (a glass has just run out)
import * as THREE from 'three';
import DATA from './baked/hourglasses.baked.js';
import { PropRig, EASE } from './rig.js';

const SIZE = { g7: { H: 0.56, R: 0.13, min: 7 }, g4: { H: 0.4, R: 0.095, min: 4 } };
const bulbR = (G, t) => { const u = Math.abs(t - 0.5) * 2; return G.R * (0.08 + 0.92 * Math.pow(Math.sin(Math.min(1, u * 1.08) * Math.PI / 2), 0.7) * (1 - 0.35 * Math.pow(u, 6))) * 0.9; };
const SAND = new THREE.MeshBasicMaterial({ color: '#5e4a2c' }), STREAM = new THREE.MeshBasicMaterial({ color: '#7a6038', transparent: true, opacity: 0.85 });
export class Hourglasses extends PropRig {
  constructor(o = {}) {
    super(DATA, o); this.spm = o.secondsPerMinute ?? 2; this.onEmpty = null; this.g = {};
    for (const key of ['g7', 'g4']) {
      const G = SIZE[key], a = new THREE.Mesh(new THREE.BufferGeometry(), SAND), b = new THREE.Mesh(new THREE.BufferGeometry(), SAND), s = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 1, 6), STREAM);
      this.groups[key].add(a, b, s); this.g[key] = { G, A: 0, a, b, s, flip: 0, running: false }; this.shape(key);
    }
  }
  /** turn a glass over (a second); its sand then runs from the bulb now on top */
  turn(key) { const S = this.g[key]; S.flip++; S.running = false;
    const to = S.flip * Math.PI; this.move(this.groups[key + 'glass'].rotation, 'x', to, 1.0, EASE.inOut);
    return this.move(this.groups[key].rotation, 'x', to, 1.0, EASE.inOut).then(() => { S.running = true; }); }
  /** minutes of sand left in the bulb on top */
  left(key) { const S = this.g[key], top = S.flip % 2 === 0 ? S.A : 1 - S.A; return top * S.G.min; }
  set(key, topShare, flip = 0) { const S = this.g[key]; S.flip = flip; S.A = flip % 2 === 0 ? topShare : 1 - topShare; this.groups[key].rotation.x = this.groups[key + 'glass'].rotation.x = flip * Math.PI; S.running = topShare > 0; this.shape(key); }
  // the two heaps of sand, in the glass's own frame: chamber A is its +y bulb, B its -y bulb
  shape(key) {
    const S = this.g[key], G = S.G, h = G.H / 2 - 0.04, mk = (share, sign) => {
      const P = [], n = 14, top = Math.max(0.0005, share) * h * 0.92;
      if (sign > 0) { for (let i = 0; i <= n; i++) { const y = 0.01 + (top) * i / n, t = 0.5 + y / (2 * h + 0.06); P.push(new THREE.Vector2(bulbR(G, t), y)); } P.push(new THREE.Vector2(0.0001, top - top * 0.25)); P.unshift(new THREE.Vector2(0.0001, 0.008)); }
      else { const y0 = -h; for (let i = 0; i <= n; i++) { const y = y0 + top * 0.6 * i / n, t = 0.5 + y / (2 * h + 0.06); P.push(new THREE.Vector2(bulbR(G, t), y)); } P.push(new THREE.Vector2(0.0001, y0 + top)); P.unshift(new THREE.Vector2(0.0001, y0)); }
      return new THREE.LatheGeometry(P, 20); };
    S.a.geometry.dispose(); S.b.geometry.dispose(); S.a.geometry = mk(S.A, 1); S.b.geometry = mk(1 - S.A, -1); S.a.visible = S.A > 0.002; S.b.visible = S.A < 0.998;
  }
  update(dt) {
    super.update(dt);
    for (const [key, S] of Object.entries(this.g)) {
      const upA = S.flip % 2 === 0, topShare = upA ? S.A : 1 - S.A, flowing = S.running && topShare > 0;
      if (flowing) { const d = dt / (S.G.min * this.spm); S.A = Math.max(0, Math.min(1, S.A + (upA ? -d : d))); this.shape(key); if ((upA ? S.A : 1 - S.A) <= 0) { S.running = false; if (this.onEmpty) this.onEmpty(key); } }
      S.s.visible = flowing; const h = S.G.H / 2 - 0.04; S.s.scale.y = h * 0.9; S.s.position.y = (upA ? -1 : 1) * h * 0.45;
    }
  }
}
