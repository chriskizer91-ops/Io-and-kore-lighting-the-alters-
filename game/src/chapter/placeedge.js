// A chapter's edge for a region that has a place file (game/src/regions/places/<id>.js: Bogmire Fen, the Heartwood):
// the region builder's own RegionEdge (game/src/regions/edge.js, the lands slip) with its wall on foot from the edges'
// wall kit (Bogmire: deep black water, drowned thickets and stumps, the current), the wind in the air, the far land and
// the airship call, plus what a chapter page asks of its edge beyond the region's test page:
//   fogMul       thicker fog under water (Reedbreath), turning a place's own deep colour (Bogmire: peat-brown)
//   the wall's near and far models are switched by distance here (main.js does not know the wall kit), every few frames
// The same calls as the chapter's RegionEdges, so main.js uses it the same way: step(w, dt, want), update(dt, player,
// camPos), onAirship, tris.
import * as THREE from 'three';
import { RegionEdge } from '../regions/edge.js';

export class PlaceEdges extends RegionEdge {
  // o: { scene, world (RegionWorld with its place), U, quality, place (the place file), camera, deep (colour under water) }
  constructor(o) { super(o); this.fogMul = 1; this.frustum = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.lastCam = new THREE.Vector3(1e9, 0, 0); this.frame = 0; }
  async build(progress) {
    await super.build(progress);
    const { U, scene } = this.o;
    this.fogC0 = U.uFogColor.value.clone(); this.sfogC0 = scene.fog ? scene.fog.color.clone() : null;
    this.deepC = new THREE.Color(this.o.deep || '#0e3540'); this.underK = 0;
    this.tris += this.wallTris;            // the wall on foot counts against the budget, as on the region's own page
  }
  update(dt, player, cam) {
    const fx = super.update(dt, player, cam), { U, scene } = this.o;
    if (this.fogMul !== 1) { U.uFogDensity.value *= this.fogMul; if (scene.fog) scene.fog.density *= this.fogMul; }
    const uk = this.fogMul > 1 ? 1 : 0;
    if (uk !== this.underK) {
      this.underK += Math.sign(uk - this.underK) * Math.min(Math.abs(uk - this.underK), dt * 2.5);
      U.uFogColor.value.copy(this.fogC0).lerp(this.deepC, this.underK);
      if (this.sfogC0) scene.fog.color.copy(this.sfogC0).lerp(this.deepC, this.underK);
    }
    // the wall's pieces near and far, out of view left out (when the camera has moved, or every 20 frames)
    const C = this.o.camera; this.frame++;
    if (C && (C.position.distanceTo(this.lastCam) > 1.2 || this.frame % 20 === 0)) {
      C.updateMatrixWorld(); this.pm.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.pm);
      this.updateWall(C.position, this.frustum); this.lastCam.copy(C.position);
    }
    return fx;
  }
}
