// The statues of the First Coven: hooded, or veiled, never a face. They do not move; place them, turn them (some
// stand turned away), scale them a little for variety (0.9 to 1.15). Larger than life: 2.1 m to the hood's crown.
//   const s = new Statue('hooded' | 'veiled');  scene.add(s.root);  s.root.rotation.y = a;
import HOODED from './baked/statue_hooded.baked.js';
import VEILED from './baked/statue_veiled.baked.js';
import { PropRig } from './rig.js';

export class Statue extends PropRig {
  constructor(kind = 'hooded', o = {}) { super(kind === 'veiled' ? VEILED : HOODED, o); this.kind = kind; }
}
