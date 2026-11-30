// The strange light in the ruins' windows (docs/regions.md: towns are ruins with strange light): in every opening of
// a ruined house (kits/ruins/layout.mjs), a sheet of light in the wall's middle, brightest at its heart and fading to
// the frame, slowly breathing, amber in some houses and violet in others, and a soft spill of it on the sill. Seen
// from either side. One InstancedMesh for every window in a region (two triangles each), drawn after the land, added
// light (so on a laptop the bloom makes it glow); a little dimmer up close so it never blinds.
//   windowGlow(houses) -> { mesh, tris }   houses: [{ x, y, z, rot (radians), s (scale), hue: 0 amber .. 1 violet }]
import * as THREE from 'three';
import { U } from '../../world.js';
import { WINDOWS } from './layout.mjs';

export function windowGlow(houses, windows = WINDOWS) {   // windows: another building's openings (Harvest Downs' barn)
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const n = houses.length * windows.length, M = new Float32Array(n * 16), C = new Float32Array(n * 4), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let k = 0;
  for (const h of houses) for (const w of windows) {
    // the window's frame in the house, turned with the house: the sheet faces along the wall's normal
    const ca = Math.cos(h.rot), sa = Math.sin(h.rot), lx = w.c[0] * h.s, lz = w.c[2] * h.s;
    p.set(h.x + lx * ca + lz * sa, h.y + w.c[1] * h.s, h.z - lx * sa + lz * ca);
    const face = Math.atan2(w.n[0], w.n[2]) + h.rot;
    q.setFromAxisAngle(up, face); s.set(w.w * h.s * 0.98, w.h * h.s * 0.98, 1); m4.compose(p, q, s); m4.toArray(M, k * 16);
    C.set([h.hue, (k * 0.618) % 1, w.door ? 1 : 0, h.lit ?? 1], k * 4); k++;
  }
  g.setAttribute('iM0', new THREE.InstancedBufferAttribute(M.filter((_, i) => i % 16 < 4), 4));
  g.setAttribute('iM1', new THREE.InstancedBufferAttribute(M.filter((_, i) => i % 16 >= 4 && i % 16 < 8), 4));
  g.setAttribute('iM2', new THREE.InstancedBufferAttribute(M.filter((_, i) => i % 16 >= 8 && i % 16 < 12), 4));
  g.setAttribute('iM3', new THREE.InstancedBufferAttribute(M.filter((_, i) => i % 16 >= 12), 4));
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 4));
  g.instanceCount = k;
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uCam: U.uCam, uFogColor: U.uFogColor, uFogDensity: U.uFogDensity },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 iM0, iM1, iM2, iM3, aC; uniform float uTime; varying vec2 vP; varying vec4 vC; varying vec3 vW; varying float vB;
      void main(){ mat4 m=mat4(iM0,iM1,iM2,iM3); vec4 w=m*vec4(position,1.); vW=w.xyz; vP=position.xy; vC=aC;
        vB=0.78+0.22*sin(uTime*(0.45+0.3*aC.y)+aC.y*30.)+0.08*sin(uTime*2.3+aC.y*11.);    // slow breathing, a faint flicker
        gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uCam, uFogColor; uniform float uFogDensity; varying vec2 vP; varying vec4 vC; varying vec3 vW; varying float vB;
      void main(){
        vec2 e=0.5-abs(vP); float edge=smoothstep(0.,0.18,min(e.x,e.y));                // fading to the frame
        float heart=exp(-dot(vP*vec2(1.6,1.2),vP*vec2(1.6,1.2))*3.);                     // brightest at the middle
        float low=vC.z>0.5?smoothstep(0.5,-0.3,vP.y)*0.5+0.5:1.;                        // a doorway glows most low down
        vec3 amber=vec3(1.,0.55,0.18), violet=vec3(0.62,0.32,1.);
        vec3 col=mix(amber,violet,vC.x)*(0.35+1.4*heart)*edge*vB*low*vC.w;
        float d=distance(vW,uCam); col*=0.55+0.45*smoothstep(3.,14.,d);                   // never blinding up close
        float f=1.-exp(-pow(d*uFogDensity*0.7,1.6)); col*=1.-f;                           // the night haze takes it far off
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4;
  return { mesh, tris: k * 2, count: k };
}
