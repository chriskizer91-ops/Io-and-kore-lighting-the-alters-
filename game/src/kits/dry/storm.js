// The storm at a dry place's wall, seen (lands8): a curtain of blowing snow or sand standing along the border, from the
// ground to high above it, rolling and streaming in the wind, thin where you look along it and thick where you look
// through it; past it the land fades out. Frostcrown's whiteout and the Glass Desert's wall of sandstorm. A ring of
// tall strips just outside the border, a few thousand triangles, drawn after the land (it is see-through).
//   stormCurtain(world, { col, alpha, height, out, speed })  -> { mesh, tris }
import * as THREE from 'three';
import { U, GLSL } from '../../world.js';
export function stormCurtain(world, o = {}) {
  const P = world.D.border, n = P.length, H = o.height ?? 160, out = o.out ?? 8, rows = 6, pos = [], uv = [], idx = [];
  // walk the border at about 12 m a step, just outside it
  let per = 0; const L = []; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); L.push(l); per += l; }
  const steps = Math.ceil(per / 12); let k = 0, acc = 0;
  for (let s = 0; s <= steps; s++) {
    const want = per * s / steps; while (k < n - 1 && acc + L[k] < want) { acc += L[k]; k++; }
    const a = P[k], b = P[(k + 1) % n], t = (want - acc) / (L[k] || 1), x0 = a[0] + (b[0] - a[0]) * t, z0 = a[1] + (b[1] - a[1]) * t;
    const nx = (b[1] - a[1]) / (L[k] || 1), nz = -(b[0] - a[0]) / (L[k] || 1);           // outward (the border runs anticlockwise)
    const x = x0 + nx * out, z = z0 + nz * out, g = Math.max(world.h(x, z), world.h(x0, z0)) - 4;
    for (let r = 0; r <= rows; r++) { const f = r / rows; pos.push(x + nx * f * f * 30, g + H * f, z + nz * f * f * 30); uv.push(want, f); }
  }
  for (let s = 0; s < steps; s++) for (let r = 0; r < rows; r++) { const a = s * (rows + 1) + r, b = a + rows + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uCol: { value: new THREE.Color(...(o.col || [0.5, 0.54, 0.64])) }, uA: { value: o.alpha ?? 0.7 }, uSpeed: { value: o.speed ?? 9 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: GLSL + `uniform vec3 uCol; uniform float uA, uSpeed; varying vec2 vUv; varying vec3 vW;
      void main(){ float s=vUv.x, h=vUv.y, t=uTime;
        // billows rolling along the wall and streaming upward, at two sizes; the curtain thickest low down
        float b=vnoise(vec2(s*0.012-t*uSpeed*0.01, h*2.2-t*0.07))*0.65+vnoise(vec2(s*0.045+t*uSpeed*0.03, h*6.-t*0.35))*0.35;
        float streak=vnoise(vec2(s*0.2+t*uSpeed*0.15, h*40.));
        float a=uA*smoothstep(0.25,0.75,b+0.25*streak)*(1.-smoothstep(0.55,1.,h))*smoothstep(0.,0.06,h);
        float near=smoothstep(8.,60.,distance(uCam,vW));                    // fades as you walk into it (the haze takes over)
        vec3 c=uCol*(0.75+0.5*b)*(hemi(vec3(0.,1.,0.))*2.6+MOON*0.5);
        gl_FragColor=vec4(fogIt(c,vW),a*near); }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 3; mesh.frustumCulled = false; world.scene.add(mesh);
  return { mesh, tris: idx.length / 3 };
}
