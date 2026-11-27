// The Blight Wraiths: the corruption itself, given a body. One rises to guard each Spire.
// Small spells barely touch them (those are for unbinding animals); the witches' great
// ritual spells are what banish them. While a Wraith stands, its Spire is shielded.
import * as THREE from 'three';
import { U } from './world.js';
import { COL } from './magic.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tubeT = (pts, r0, r1, tub = 40, rad = 12) => {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, tub, 1, rad, false), p = g.attributes.position, v = V3();
  for (let i = 0; i <= tub; i++) { const cp = c.getPointAt(i / tub), r = r0 + (r1 - r0) * (i / tub); for (let j = 0; j <= rad; j++) { const id = i * (rad + 1) + j; v.fromBufferAttribute(p, id).sub(cp).multiplyScalar(r).add(cp); p.setXYZ(id, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
};

function corruptMat(extra = '') {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uHit: { value: 0 }, uFade: { value: 0 }, uRise: { value: 1 } },
    vertexShader: `uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec2 vUv;
      void main(){ vec3 p=position; vUv=uv; p+=normal*0.05*sin(uTime*2.+position.y*3.+position.x*5.); vP=p;
        vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(p,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime,uHit,uFade; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec2 vUv;
      float h(vec3 p){ p=fract(p*0.3183+.1)*17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);
        float n=n3(vP*2.2+vec3(0.,-uTime*0.6,0.))*0.6+n3(vP*6.+uTime*0.3)*0.4;
        float vein=smoothstep(0.045,0.,abs(n-0.5))*(0.6+0.4*sin(uTime*3.+vP.y*4.));
        vec3 c=vec3(0.01,0.003,0.02)+vec3(0.06,0.015,0.1)*n;
        c+=vec3(1.,0.12,0.8)*vein*1.1+fr*vec3(0.45,0.12,0.8)*0.7+uHit*vec3(1.,0.9,1.)*1.5;
        if(uFade>0.){ float d=n3(vP*4.); if(d<uFade) discard; c+=vec3(1.,0.85,0.5)*smoothstep(uFade+0.08,uFade,d)*4.; }
        ${extra}
        gl_FragColor=vec4(c,1.); }`,
  });
}

function buildWraith() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const M = corruptMat(), crystal = new THREE.MeshStandardMaterial({ color: '#100818', roughness: 0.15, metalness: 0.6, emissive: '#7010b0', emissiveIntensity: 0.7, flatShading: true });
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff60e0').multiplyScalar(3) });
  const add = (g, m = M, parent = body) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; parent.add(o); return o; };
  // spine/torso: a tall twisted column that thickens into a chest
  const spine = [V3(0, 0.2, 0), V3(0.2, 1.4, -0.1), V3(-0.1, 2.6, 0.05), V3(0, 3.6, 0.1), V3(0, 4.4, 0)];
  const torso = tubeT(spine, 0.35, 0.9, 80, 32);
  { const p = torso.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const t = v.y / 4.4; const k = 1 + 0.25 * Math.sin(t * 9) * t + 0.08 * Math.sin(Math.atan2(v.x, v.z) * 7 + v.y * 3); v.x *= k; v.z *= k * 0.8; p.setXYZ(i, v.x, v.y, v.z); } torso.computeVertexNormals(); }
  add(torso);
  // ribs
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) {
    const y = 2.2 + k * 0.3, w = 0.75 + Math.sin(k / 6 * Math.PI) * 0.35;
    add(tubeT([V3(0, y, -0.45), V3(s * w, y - 0.1, -0.2), V3(s * w * 1.05, y - 0.25, 0.35), V3(s * 0.25, y - 0.4, 0.7)], 0.07, 0.025, 24, 6), crystal);
  }
  // head: a long skull-like mask with a crown of shards and many eyes
  const head = new THREE.Group(); head.position.set(0, 4.75, 0.15); body.add(head);
  const skull = new THREE.SphereGeometry(0.55, 40, 30);
  { const p = skull.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.z *= 1.35; if (v.z > 0) v.y *= 1 - v.z * 0.6; if (v.y < 0) { v.x *= 0.75; v.z += -v.y * 0.6; } p.setXYZ(i, v.x, v.y, v.z); } skull.computeVertexNormals(); }
  add(skull, M, head);
  const eyes = [];
  [[0, 0.12, 0.62, 0.11], [-0.2, 0.02, 0.55, 0.07], [0.2, 0.02, 0.55, 0.07], [-0.32, 0.2, 0.38, 0.05], [0.32, 0.2, 0.38, 0.05], [-0.12, -0.15, 0.58, 0.045], [0.14, -0.14, 0.58, 0.045]].forEach(([x, y, z, r]) => eyes.push(add(new THREE.SphereGeometry(r, 16, 12), eyeM, head).position.set(x, y, z) && head.children[head.children.length - 1]));
  for (let k = 0; k < 11; k++) {
    const a = -1.2 + k / 10 * 2.4, L = 0.8 + Math.sin(k / 10 * Math.PI) * 1.3;
    const sh = add(new THREE.OctahedronGeometry(0.14, 0), crystal, head); sh.scale.set(1, L * 3, 1);
    sh.position.set(Math.sin(a) * 0.45, 0.35 + Math.cos(a) * 0.4 + L * 0.3, -0.15); sh.rotation.z = -a * 0.8; sh.rotation.x = -0.3;
  }
  // broken halo behind the head
  const halo = new THREE.Group(); halo.position.set(0, 4.9, -0.6); body.add(halo);
  for (let k = 0; k < 18; k++) { if (k % 6 === 5) continue; const a = k / 18 * Math.PI * 2, s = add(new THREE.BoxGeometry(0.12, 0.42, 0.06), crystal, halo); s.position.set(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0); s.rotation.z = a; }
  // arms with crystal claws
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.95, 4.0, 0.05); body.add(sh);
    add(tubeT([V3(0, 0, 0), V3(s * 0.5, -0.6, 0.2), V3(s * 0.7, -1.4, 0.3)], 0.22, 0.13, 30, 14), M, sh);
    const el = new THREE.Group(); el.position.set(s * 0.7, -1.4, 0.3); sh.add(el);
    add(tubeT([V3(0, 0, 0), V3(s * 0.1, -0.7, 0.4), V3(0, -1.3, 0.8)], 0.13, 0.08, 30, 12), M, el);
    const hand = new THREE.Group(); hand.position.set(0, -1.3, 0.8); el.add(hand);
    for (let f = 0; f < 5; f++) { const c = add(new THREE.ConeGeometry(0.05, 0.9, 6), crystal, hand); c.position.set((f - 2) * 0.08 * s, -0.35, 0.1); c.rotation.set(0.5 + f * 0.05, 0, (f - 2) * 0.18); }
    arms.push({ sh, el, hand, s });
  }
  // trailing tendrils that root it into the ground
  const tMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uFade: { value: 0 } },
    vertexShader: `uniform float uTime; attribute float seed; varying float vU;
      void main(){ vec3 p=position; vU=uv.x; p.x+=sin(uTime*1.4+uv.x*6.+seed*5.)*0.5*uv.x; p.z+=cos(uTime*1.1+uv.x*5.+seed*3.)*0.5*uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float uTime,uFade; varying float vU; void main(){ if(vU>1.-uFade) discard; float b=pow(0.5+0.5*sin(vU*30.-uTime*5.),5.); gl_FragColor=vec4(vec3(0.04,0.,0.07)+vec3(1.,0.2,0.9)*b*1.6,1.); }`,
  });
  for (let k = 0; k < 10; k++) {
    const a = k / 10 * Math.PI * 2, r = 2.5 + (k % 3);
    const g = tubeT([V3(0, 0.6, 0), V3(Math.cos(a) * r * 0.4, 0.2, Math.sin(a) * r * 0.4), V3(Math.cos(a) * r, -0.6, Math.sin(a) * r)], 0.25, 0.04, 40, 8);
    g.setAttribute('seed', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(k * 0.7), 1));
    add(g, tMat);
  }
  // orbiting stones
  const stones = [];
  for (let k = 0; k < 8; k++) { const st = add(new THREE.DodecahedronGeometry(0.25 + (k % 3) * 0.1, 0), crystal, root); stones.push(st); }
  const light = new THREE.PointLight('#c040ff', 30, 30, 1.6); light.position.y = 4; root.add(light);
  root.scale.setScalar(1.2);
  return { root, body, head, arms, halo, stones, light, M, tMat, eyes };
}

function shieldDome() {
  return new THREE.Mesh(new THREE.SphereGeometry(8, 48, 24), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uA: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime,uA; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),3.); vec2 g=fract(vec2(atan(vP.z,vP.x)*6.,vP.y*1.2)+uTime*0.05); float hex=smoothstep(0.06,0.,min(min(g.x,1.-g.x),min(g.y,1.-g.y)));
        gl_FragColor=vec4(vec3(0.8,0.2,1.)*(fr*0.9+hex*0.25)*uA,1.); }`,
  }));
}

export class Wraiths {
  constructor(scene, world, parts, bolts, spires) {
    this.scene = scene; this.world = world; this.parts = parts; this.bolts = bolts;
    this.list = spires.list.map(sp => {
      const m = buildWraith(); m.root.visible = false; scene.add(m.root);
      const dome = shieldDome(); dome.position.set(sp.x, sp.y + 5, sp.z); dome.frustumCulled = false; scene.add(dome);
      const w = { ...m, spire: sp, dome, name: 'Blight Wraith of the ' + sp.name.replace(' Spire', ''), state: 'dormant', hp: 700, max: 700, t: 0,
        pos: V3(sp.x + 10, sp.y, sp.z + 10), atk: 3, hitT: 0, radius: 2.2, slam: null, banished: false, ang: Math.random() * 6 };
      w.entity = true;
      w.alive = () => w.state === 'fight';
      w.point = () => w.pos.clone().add(V3(0, 5.2 * 1.2 + (w.hover || 0), 0));
      return w;
    });
  }
  guarding(spire) { const w = this.list.find(w => w.spire === spire); return w && !w.banished; }
  active(pos) { return this.list.find(w => w.state === 'fight' || w.state === 'rising'); }
  hit(w, power, great) {
    if (w.state !== 'fight') return false;
    const dmg = great ? power : power * 0.12;
    w.hp -= dmg; w.hitT = 0.15;
    if (!great && !this.hinted) { this.hinted = true; this.onHint && this.onHint(); }
    if (w.hp <= 0) { w.state = 'banish'; w.t = 0; this.parts.burst(w.point(), COL.free, 260, 14, 0.8, 2.4, 2); return 'banished'; }
    return true;
  }
  update(dt, t, ctx) {
    const P = this.parts, pp = ctx.player.pos;
    for (const w of this.list) {
      w.dome.material.uniforms.uA.value += ((w.banished || w.spire.cleansed ? 0 : 1) - w.dome.material.uniforms.uA.value) * Math.min(1, dt * 2);
      w.dome.visible = w.dome.material.uniforms.uA.value > 0.01;
      const dSp = Math.hypot(pp.x - w.spire.x, pp.z - w.spire.z);
      if (w.state === 'dormant') {
        if (!w.banished && !w.spire.cleansed && dSp < 62) { w.state = 'rising'; w.t = 0; w.root.visible = true; { const dx = pp.x - w.spire.x, dz = pp.z - w.spire.z, l = Math.hypot(dx, dz) || 1, r = Math.min(l * 0.6, Math.max(13, l - 12)); w.pos.set(w.spire.x + dx / l * r, 0, w.spire.z + dz / l * r); } ctx.announce(w); }
        continue;
      }
      w.t += dt; w.hitT -= dt;
      const gy = this.world.h(w.pos.x, w.pos.z);
      if (w.state === 'rising') {
        const k = Math.min(1, w.t / 3.2);
        w.hover = -7 * (1 - k * k * (3 - 2 * k)) + 1.2;
        if (Math.random() < dt * 60) { const a = Math.random() * 6.28, r = Math.random() * 5; P.emit(w.pos.x + Math.cos(a) * r, gy + 0.2, w.pos.z + Math.sin(a) * r, 0, 3 + Math.random() * 5, 0, Math.random() < 0.5 ? COL.curse : COL.curseB, 0.6, 1.5, 0.4); }
        if (w.t > 3.2) { w.state = 'fight'; w.t = 0; P.burst(w.point(), COL.curseB, 120, 12, 0.7, 1.4); }
      } else if (w.state === 'fight') {
        // keep a distance and circle slowly; face the witch
        w.ang += dt * 0.25;
        const tx = pp.x + Math.cos(w.ang) * 14, tz = pp.z + Math.sin(w.ang) * 14;
        const lim = 70, dx = tx - w.spire.x, dz = tz - w.spire.z, l = Math.hypot(dx, dz), sc = l > lim ? lim / l : 1;
        w.pos.x += ((w.spire.x + dx * sc) - w.pos.x) * dt * 0.5; w.pos.z += ((w.spire.z + dz * sc) - w.pos.z) * dt * 0.5;
        w.hover = 1.2 + Math.sin(t * 1.1) * 0.4;
        w.atk -= dt;
        if (w.atk <= 0 && ctx.player.light > 0) {
          const rage = 1 - w.hp / w.max;
          if (Math.random() < 0.5) { // volley of void orbs
            w.atk = 3.2 - rage * 1.2; w.cast = 1;
            for (let k = 0; k < 4 + Math.round(rage * 3); k++) {
              const hand = w.arms[k % 2].hand.getWorldPosition(V3());
              const dir = V3(pp.x - hand.x, pp.y + 1 - hand.y, pp.z - hand.z).normalize().add(V3((Math.random() - 0.5) * 0.8, 0.4, (Math.random() - 0.5) * 0.8)).normalize();
              this.bolts.fire({ pos: hand, dir, speed: 9 + rage * 3, turn: 1.8, power: 14, life: 6, void: true, color: COL.void, color2: COL.curseB, radius: 0.9, hostile: true, target: ctx.player.asTarget });
            }
          } else { // slam: a ring of glyphs under the witch, then a shockwave
            w.atk = 3.6 - rage * 1.2; w.slamUp = 1;
            w.slam = { x: pp.x, z: pp.z, t: 1.3, r: 4 };
          }
        }
        if (w.slam) {
          const s = w.slam; s.t -= dt;
          if (Math.random() < dt * 50) { const a = Math.random() * 6.28; P.emit(s.x + Math.cos(a) * s.r, this.world.h(s.x, s.z) + 0.1, s.z + Math.sin(a) * s.r, 0, 0.6, 0, COL.curseB, 0.4, 0.4, 0); }
          if (s.t <= 0) {
            const g2 = this.world.h(s.x, s.z);
            P.ring(V3(s.x, g2 + 0.3, s.z), COL.curseB, 80, 0.5, 16, 0.6, 0.6); P.burst(V3(s.x, g2 + 0.5, s.z), COL.curse, 60, 8, 0.6, 0.8);
            for (const tg of ctx.targets()) if (tg.witch && Math.hypot(tg.pos.x - s.x, tg.pos.z - s.z) < s.r && tg.pos.y - this.world.h(tg.pos.x, tg.pos.z) < 0.6) ctx.taint(tg, 22, { x: s.x, z: s.z });
            w.slam = null;
          }
        }
        if (Math.random() < dt * 20) { const p = w.point(); P.emit(p.x + (Math.random() - 0.5) * 3, p.y - Math.random() * 5, p.z + (Math.random() - 0.5) * 3, 0, 1.5, 0, Math.random() < 0.6 ? COL.curse : COL.curseB, 0.6, 1.8, 0.4); }
      } else if (w.state === 'banish') {
        w.M.uniforms.uFade.value = Math.min(1, w.t / 3); w.tMat.uniforms.uFade.value = Math.min(1, w.t / 2.5);
        w.hover = (w.hover || 0) + dt * 1.5;
        if (Math.random() < dt * 60) { const p = w.point(); P.emit(p.x + (Math.random() - 0.5) * 4, p.y - Math.random() * 6, p.z + (Math.random() - 0.5) * 4, 0, 3, 0, COL.free, 0.6, 2, 0.3); }
        if (w.t > 3.4) { w.state = 'gone'; w.banished = true; w.root.visible = false; ctx.banished(w); }
      }
      // pose
      w.root.position.set(w.pos.x, gy + (w.hover || 0), w.pos.z);
      w.root.rotation.y = Math.atan2(pp.x - w.pos.x, pp.z - w.pos.z);
      w.M.uniforms.uHit.value = Math.max(0, w.hitT) * 5;
      w.cast = Math.max(0, (w.cast || 0) - dt * 1.5); w.slamUp = Math.max(0, (w.slamUp || 0) - dt * 0.9);
      for (const a of w.arms) {
        a.sh.rotation.x = -0.3 + Math.sin(t * 1.3 + a.s) * 0.15 - w.cast * 1.3 - w.slamUp * 2.4;
        a.sh.rotation.z = a.s * (0.25 + Math.sin(t * 0.9) * 0.1 + w.cast * 0.5);
        a.el.rotation.x = -0.4 - Math.sin(t * 1.7 + a.s) * 0.2 + w.slamUp * 0.8;
      }
      w.head.rotation.x = Math.sin(t * 0.7) * 0.08 - w.slamUp * 0.3;
      w.halo.rotation.z += dt * 0.3;
      w.body.rotation.z = Math.sin(t * 0.8) * 0.05;
      w.stones.forEach((s, k) => { const a = t * 0.6 + k / 8 * 6.28; s.position.set(Math.cos(a) * 3.2, 3 + Math.sin(a * 2 + k) * 1.2, Math.sin(a) * 3.2); s.rotation.set(t + k, t * 0.7, 0); });
      w.light.intensity = 30 + Math.sin(t * 3) * 6 + (w.hitT > 0 ? 60 : 0);
    }
  }
}
