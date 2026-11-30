// The Pearl Spring's water: still, welling up gently from the middle, and shining like the inside of a shell (a thin
// film's colours that shift with the angle you look at it and with the slow rings on its face), the pale gravel of the
// basin seen through it. Lit by the valley's own moon and fogged like the rest (world.js GLSL).
import * as THREE from 'three';
import { U, GLSL } from '../../../world.js';

export function pearlWater(r, centre) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uC: { value: new THREE.Vector2(centre.x, centre.z) }, uR: { value: r } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: GLSL + `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: GLSL + `uniform vec2 uC; uniform float uR; varying vec3 vW;
      float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec2 q=vW.xz-uC; float r=length(q)/uR;
        vec3 V=normalize(uCam-vW); float ndv=clamp(V.y,0.,1.), fr=pow(1.-ndv,3.);
        // slow rings out from where the water wells up, and a little drift
        float rip=sin(r*24.-uTime*1.3)*exp(-r*1.6)*0.5+0.5, n=vn(q*2.2+uTime*0.07)*0.6+vn(q*7.-uTime*0.11)*0.4;
        vec3 N=normalize(vec3(cos(r*24.-uTime*1.3)*0.05*exp(-r*1.6)*normalize(q+1e-4).x+(n-0.5)*0.06,1.,cos(r*24.-uTime*1.3)*0.05*exp(-r*1.6)*normalize(q+1e-4).y+(n-0.5)*0.06));
        // the film: pale nacre whose hue turns with the angle and the rings
        float th=ndv*1.6+rip*0.45+n*0.5;
        vec3 film=0.55+0.45*cos(6.2831*(vec3(0.0,0.31,0.62)+th));
        vec3 nacre=mix(vec3(0.82,0.84,0.9),film,0.42);
        vec3 col=nacre*(0.07+0.16*fr+0.05*rip);
        // the gravel under it, darker toward the middle (deeper), seen where you look straight down
        col+=vec3(0.06,0.065,0.07)*(1.-fr)*(0.6+0.4*smoothstep(0.,0.8,r))*0.6;
        vec3 R=reflect(-V,N); float g=max(dot(R,uMoonDir),0.); col+=vec3(0.9,0.93,1.)*(pow(g,120.)*2.2+pow(g,10.)*0.08);
        float edge=smoothstep(1.0,0.93,r);
        gl_FragColor=vec4(fogIt(col,vW),(0.62+0.33*fr)*edge);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return m;
}
