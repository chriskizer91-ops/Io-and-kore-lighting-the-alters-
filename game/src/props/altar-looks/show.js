// The altar looks laid out for the viewer: each region's looks in a row on a dark slab, lit as the Workshop lights its
// pieces (a moonlit sky and the candles' own glow).
import * as THREE from 'three';
import { pieceGeometry, pieceInstance, kitMaterials } from '../../altars.js';
import { LOOK_PIECES } from './looks.js';

export class AltarLooks {
  constructor() {
    this.root = new THREE.Group(); this.tris = 0; this.lit = { value: 1 }; const M = kitMaterials(this.lit), rows = ['mirrormere', 'bogmire', 'heartwood'];
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 1.5), new THREE.MeshStandardMaterial({ color: '#2a2630', roughness: 0.9 })); slab.position.y = 0.03; this.root.add(slab);
    rows.forEach((reg, j) => { const list = LOOK_PIECES.filter(p => p.region === reg);
      list.forEach((p, i) => { const G = pieceGeometry(p.build, 7 + i, {}, null, { xz: true, y: 'min' }), inst = pieceInstance(G, M); inst.grp.position.set((i - (list.length - 1) / 2) * 0.42, 0.06, (1 - j) * 0.45); this.root.add(inst.grp); this.tris += G.tris; }); });
    this.count = LOOK_PIECES.length; this.ready = Promise.resolve(); this.P = { ready: this.ready };
  }
  update() {}
  static lights(scene) { scene.add(new THREE.HemisphereLight('#8a7ad0', '#203a20', 0.75)); const d = new THREE.DirectionalLight('#c4c8ff', 1.1); d.position.set(3, 6, 4); scene.add(d); }
}
