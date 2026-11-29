// The Witching Hour's look (the trance). The gauge itself (how it fills, how long it lasts) is the rules slip's;
// this only shows it.
//   Io:   she glows with moonlight: a cool silver rim on her whole figure, a soft moonlit light around her,
//         and pale moths fluttering round her (and her knife's edge shines).
//   Kore: she glows purple: a violet rim, a purple light, low purple mist curling round her feet and square
//         pixel motes rising round her in spirals, like Sealed Fate's dust (and her blade burns violet).
// Use: const hour = new WitchingHour(scene); hour.add(w) once per witch; hour.start(w) / hour.stop(w);
// hour.update(dt, camera, screenHeight) every frame; hour.active(w) while it runs.
import * as THREE from 'three';
import { U } from '../world.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const LOOK = {
  io: { rim: '#c4d4ff', lift: '#8ea4e8', light: '#c8d8ff', lightI: 4.4, rimK: 0.8, liftK: 0.03 },   // moonlight
  kore: { rim: '#b45cff', lift: '#7a2ab8', light: '#b048ff', lightI: 4.4, rimK: 0.75, liftK: 0.03 }, // violet
};

// Patch a witch's two materials (chars.js makeWitch: mats.o, mats.s) with a trance rim. Done once, at add(),
// so starting the trance never recompiles a shader.
function patchWitch(m) {
  const u = { value: new THREE.Vector4(0, 0, 0, 0) }, u2 = { value: new THREE.Vector4(0, 0, 0, 0) };
  for (const mat of Object.values(m.mats)) {
    const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.onBeforeCompile = (s, r) => {
      prev.call(mat, s, r);
      s.uniforms.uHour = u; s.uniforms.uHour2 = u2;
      s.fragmentShader = 'uniform vec4 uHour;\nuniform vec4 uHour2;\n' + s.fragmentShader.replace('#include <opaque_fragment>',
        `{ float hf = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 3.0);
           outgoingLight += uHour.rgb * uHour.a * hf * 1.6 + uHour2.rgb * uHour2.a; }
#include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => key + '+hour';
    mat.needsUpdate = true;
  }
  return { rim: u, lift: u2 };
}

// Io's moths: point sprites drawn as little moths with beating wings, each on its own looping flight round her.
function mothMotes(n) {
  const g = new THREE.BufferGeometry(), s = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) s[i] = Math.random();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 4));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.uTime, uA: { value: 0 }, uH: { value: 700 } },
    vertexShader: `attribute vec4 seed; uniform float uTime, uH; varying float vF; varying float vS;
      void main(){ float t = uTime * (0.35 + seed.y * 0.35) + seed.x * 6.2832, r = 0.55 + seed.z * 0.9;
        vec3 p = vec3(cos(t) * r, 0.35 + seed.w * 1.9 + sin(t * 2.3 + seed.z * 9.0) * 0.25, sin(t * 1.3) * r * 0.85);
        vF = seed.x * 40.0; vS = seed.y;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = clamp(uH * 0.11 / -mv.z, 4.0, 48.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime, uA; varying float vF; varying float vS;
      void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; q.y = -q.y;
        float flap = 0.35 + 0.65 * abs(sin(uTime * (11.0 + vS * 6.0) + vF));
        vec2 w = vec2(abs(q.x) / max(0.15, flap), q.y);
        float fore = smoothstep(1.0, 0.75, length((w - vec2(0.48, 0.18)) * vec2(1.05, 1.5)));
        float hind = smoothstep(1.0, 0.75, length((w - vec2(0.36, -0.36)) * vec2(1.4, 1.9)));
        float body = smoothstep(0.16, 0.08, abs(q.x)) * smoothstep(0.75, 0.55, abs(q.y + 0.05));
        float wing = max(fore, hind), eye = smoothstep(0.16, 0.1, length((w - vec2(0.52, 0.2)) * vec2(1.0, 1.2)));
        vec3 c = vec3(0.72, 0.8, 1.0) * wing * (0.55 + 0.45 * w.x) * (1.0 - eye * 0.6) + vec3(1.0, 0.95, 0.8) * body * 0.5;
        gl_FragColor = vec4(c * uA * 1.1, 1.0); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; return p;
}
// fine moon dust rising round her (Io) / square pixel motes spiralling up (Kore)
function dust(n, kore) {
  const g = new THREE.BufferGeometry(), s = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) s[i] = Math.random();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 4));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.uTime, uA: { value: 0 }, uH: { value: 700 }, uKore: { value: kore ? 1 : 0 } },
    vertexShader: `attribute vec4 seed; uniform float uTime, uH, uKore; varying vec3 vC; varying float vF;
      void main(){ float life = fract(seed.x + uTime * (0.16 + seed.y * 0.22)); float r = (0.35 + seed.z * 0.85) * (1.0 - 0.35 * life);
        float ang = seed.w * 6.2832 + life * (uKore > 0.5 ? 7.0 : 2.0) + uTime * 0.4;
        vec3 p = vec3(cos(ang) * r, life * 2.4, sin(ang) * r);
        if (uKore > 0.5) { vC = mix(vec3(0.72, 0.25, 1.0), vec3(1.0, 0.45, 0.9), seed.z); if (seed.y > 0.84) vC = vec3(1.0, 0.85, 1.0); }
        else vC = mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 1.0, 0.95), seed.z);
        vF = smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.7, life);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = clamp(uH * (uKore > 0.5 ? 0.028 : 0.018) * (0.6 + seed.x) / -mv.z, 1.5, 14.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uA, uKore; varying vec3 vC; varying float vF;
      void main(){ vec2 q = gl_PointCoord - 0.5; float a = uKore > 0.5 ? step(max(abs(q.x), abs(q.y)), 0.42) : smoothstep(0.5, 0.0, length(q));
        gl_FragColor = vec4(vC * a * vF * uA * 2.2, 1.0); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; return p;
}
// Kore's mist: big soft violet puffs low round her feet, curling slowly
function mist(n) {
  const g = new THREE.BufferGeometry(), s = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) s[i] = Math.random();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 4));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.uTime, uA: { value: 0 }, uH: { value: 700 } },
    vertexShader: `attribute vec4 seed; uniform float uTime, uH; varying float vF; varying float vS;
      void main(){ float t = uTime * (0.12 + seed.y * 0.1) + seed.x * 6.2832, r = 0.5 + seed.z * 1.4;
        vec3 p = vec3(cos(t) * r, 0.08 + seed.w * 0.55, sin(t) * r);
        vF = 0.55 + 0.45 * sin(uTime * 0.7 + seed.x * 20.0); vS = seed.y;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = clamp(uH * (0.55 + seed.w * 0.5) / -mv.z, 6.0, 260.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uA; varying float vF; varying float vS;
      void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.2);
        gl_FragColor = vec4(mix(vec3(0.42, 0.12, 0.7), vec3(0.75, 0.3, 0.95), vS) * a * vF * uA * 0.22, 1.0); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 4; return p;
}

export class WitchingHour {
  constructor(scene) { this.scene = scene; this.W = new Map(); }
  add(w) {
    const L = LOOK[w.kind], u = patchWitch(w.m), g = new THREE.Group(); this.scene.add(g);
    // no new light (every light costs every surface in the valley): the witch's own lamp (main.js w.lamp) is tinted
    // and brightened instead, and given back when the Hour ends
    const lamp = w.lamp || null, lamp0 = lamp ? { c: lamp.color.clone(), i: lamp.intensity, d: lamp.distance, p: lamp.position.clone() } : null;
    const fx = w.kind === 'io' ? [mothMotes(18), dust(140, false)] : [mist(22), dust(260, true)];
    for (const o of fx) g.add(o);
    const s = { w, L, u, g, lamp, lamp0, lc: new THREE.Color(L.light), fx, on: false, k: 0, t: 0, rim: new THREE.Color(L.rim), lift: new THREE.Color(L.lift) };
    this.W.set(w, s); return s;
  }
  start(w) { const s = this.W.get(w); if (s && !s.on) { s.on = true; s.t = 0; } }
  stop(w) { const s = this.W.get(w); if (s) s.on = false; }
  active(w) { const s = this.W.get(w); return !!(s && s.on); }
  k(w) { const s = this.W.get(w); return s ? s.k : 0; }
  update(dt, camera, screenH = 700) {
    for (const s of this.W.values()) {
      s.k += ((s.on ? 1 : 0) - s.k) * Math.min(1, dt * (s.on ? 2.2 : 1.6)); s.t += dt;
      const k = s.k < 0.002 ? 0 : s.k, w = s.w;
      s.g.visible = k > 0;
      if (!k) { s.u.rim.value.w = 0; s.u.lift.value.w = 0; if (s.lamp && s.lampOn) { s.lampOn = false; s.lamp.color.copy(s.lamp0.c); s.lamp.intensity = s.lamp0.i; s.lamp.distance = s.lamp0.d; s.lamp.position.copy(s.lamp0.p); } continue; }
      s.g.position.copy(w.pos); s.g.visible = w.m.root.visible;
      const pulse = 0.85 + 0.15 * Math.sin(s.t * 2.4) + (s.t < 0.6 ? (0.6 - s.t) * 1.5 : 0);
      s.u.rim.value.set(s.rim.r, s.rim.g, s.rim.b, s.L.rimK * k * pulse); s.u.lift.value.set(s.lift.r, s.lift.g, s.lift.b, s.L.liftK * k);
      if (s.lamp) { s.lampOn = true; s.lamp.color.copy(s.lamp0.c).lerp(s.lc, k); s.lamp.intensity = s.lamp0.i + (s.L.lightI - s.lamp0.i) * k * pulse; s.lamp.distance = s.lamp0.d + 1 * k; }
      for (const o of s.fx) { o.material.uniforms.uA.value = k; o.material.uniforms.uH.value = screenH; }
    }
  }
}
