// The Heartwood's edge: the regionkit's RegionEdge (game/src/regions/edge.js: the wall on foot of ancient trunks, briar
// and the old town walls, the wind in the air, the far land, "Call the airship?"), with the calls main.js makes on the
// valley's Edges: step(w, dt, want) in stepWitch, update(dt, player, camPos) each frame, onAirship. The wall's near and
// far models are switched here as the camera moves (the region test page does it in its own loop), and so are the
// chapter's own instanced pieces (the ring of the oldest trees), through onView.
import * as THREE from 'three';
import { RegionEdge } from '../../regions/edge.js';

export class HeartEdge {
  // o: { scene, world, U, quality, place, camera }
  constructor(o) { this.o = o; this.inner = new RegionEdge(o); this.onAirship = null; this.onView = []; this.tris = 0; this.frustum = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.last = new THREE.Vector3(1e9, 0, 0); this.lastYaw = 99; this.n = 0; }
  async build(prog) {
    await this.inner.build(prog);
    this.inner.onAirship = yes => { if (this.onAirship) this.onAirship(yes); };
    this.tris = this.inner.tris + this.inner.wallTris; this.wallTris = this.inner.wallTris;
    // on a phone the wall's briar (twenty thousand pieces round the border) goes to its far model sooner and out of sight
    // sooner; the ancient trunks behind it still close the view (the lands report: the wall is the heavy part here)
    if (this.o.quality === 'phone') for (const K of this.inner.wallKinds) { if (K.kind === 'briar') { K.near = Math.min(K.near, 45); K.far = Math.min(K.far, 250); } else K.far = Math.min(K.far, 380); }
  }
  // the wall's near and far models by distance, as RegionEdge.updateWall does, leaving out what the ring of the oldest
  // trees hides: from inside the ring (under its branches) all of the wall, from outside it what stands behind it
  updateWall(cam, frustum) {
    const E = this.inner, sph = this._s || (this._s = new THREE.Sphere()), occ = this.occluder; let drawn = 0;
    const inside = occ && occ.inside(cam);
    for (const K of E.wallKinds) {
      const a0 = K.meshes[0].instanceMatrix.array, a1 = K.meshes[1].instanceMatrix.array; let n0 = 0, n1 = 0;
      const N2 = K.near * K.near, F2 = K.far * K.far;
      if (!inside) for (let i = 0; i < K.list.length; i++) {
        const it = K.list[i], dx = it[0] - cam.x, dz = it[2] - cam.z, d2 = dx * dx + dz * dz;
        if (d2 > F2) continue;
        sph.center.set(it[0], it[1] + K.r * 0.3, it[2]); sph.radius = K.r * it[4];
        if (!frustum.intersectsSphere(sph)) continue;
        if (occ && occ.hides(cam, it[0], it[1] + K.r * 0.6 * it[4], it[2], Math.sqrt(d2))) continue;
        if (d2 < N2) { a0.set(K.mats.subarray(i * 16, i * 16 + 16), n0 * 16); n0++; } else { a1.set(K.mats.subarray(i * 16, i * 16 + 16), n1 * 16); n1++; }
      }
      K.meshes[0].count = n0; K.meshes[1].count = n1; K.meshes[0].instanceMatrix.needsUpdate = true; K.meshes[1].instanceMatrix.needsUpdate = true;
      drawn += n0 * K.tris[0] + n1 * K.tris[1]; K.view = [n0, n1];
    }
    E.wallDrawn = drawn;
  }
  get prompt() { return this.inner.prompt; }
  get choices() { return this.inner.choices; }
  get footForce() { return this.inner.footForce || 0; }
  step(w, dt, want) { this.inner.step(w, dt, want); }
  groundAt(x, z) { return this.inner.groundAt(x, z); }
  update(dt, player, cam) {
    const fx = this.inner.update(dt, player, cam), C = this.o.camera;
    const yaw = Math.atan2(C.matrixWorld.elements[8], C.matrixWorld.elements[10]);
    if (cam.distanceTo(this.last) > 1.2 || Math.abs(yaw - this.lastYaw) > 0.03 || (this.n++ % 20) === 0) {
      C.updateMatrixWorld(); this.pm.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.pm);
      this.updateWall(cam, this.frustum); for (const f of this.onView) f(cam, this.frustum);
      this.last.copy(cam); this.lastYaw = yaw;
    }
    return fx;
  }
}
