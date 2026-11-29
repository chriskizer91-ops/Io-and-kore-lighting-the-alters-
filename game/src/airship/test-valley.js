// test-valley.js: the home valley with the airship in it (play/airship-test.html). The real game (main.js), unchanged,
// plus the lines the hub would add to main.js, done from outside through the game's test handle (window.__G).
//   ?auto=phone|laptop|ultra   start at once on that setting
//   ?noi=1                     Noi flies in a few seconds after the start (in the game: the night the valley is lit)
//   ?arrive=home               arriving by airship (the map sends this, with the ticket after the #)
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import '../main.js';
import { animateWitch } from '../chars.js';
import { Airship } from './index.js';

const q = new URLSearchParams(location.search);
const PAGES = { home: 'airship-test.html?auto=' + (q.get('auto') || 'laptop'), mirrormere: 'airship-standin.html' };
(async () => {
  const got = await Airship.takeTicket();                 // before the game reads its saves
  window.__TICKET = got ? { came: got.came, journey: got.journey, keys: Object.keys(got.ticket.saves) } : null;
  if (q.get('auto')) document.querySelector(`[data-q="${q.get('auto')}"]`).click();
  while (!(window.__G && window.__G().S.started)) await new Promise((r) => setTimeout(r, 100));
  const g = window.__G(), { renderer, scene, camera, world, U, S } = g;
  const byKind = (k) => [g.player, g.ally].find((w) => w.kind === k);
  // the airship draws its scenes with the game's own look: the same bloom the game uses
  const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
  let glow = 42; try { const v = localStorage.getItem('eleven-altars.glow'); if (v !== null) glow = +v; } catch (_) { }
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), glow / 100, 0.35, 1.05); bloom.enabled = glow > 0.5; composer.addPass(bloom); composer.addPass(new OutputPass());
  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4();
  const air = window.__AIR = new Airship({
    scene, camera, place: 'home', pages: PAGES, witches: { io: byKind('io'), kore: byKind('kore') }, lead: () => g.player,
    ground: (x, z) => world.h(x, z), animate: animateWitch, paused: () => S.paused,
    toast: (m, ms) => { const t = document.querySelector('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t.__h); t.__h = setTimeout(() => t.classList.remove('on'), ms || 2600); },
    hold: (on) => { S.building = on; document.body.classList.toggle('air-scene', on); },
    beforeDraw: (cam) => {      // what the game's loop does for its camera before drawing
      S.t += 1 / 60; U.uTime.value = S.t; world.sky.position.copy(cam.position); U.uCam.value.copy(cam.position);
      U.uPlayer.value.copy(g.player.pos); U.uAlly.value.copy(g.ally.pos);
      pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
      world.updateTiles(cam, frustum); if (S.frame++ % 10 === 0) world.updateKinds(cam, frustum); renderer.info.reset();
    },
    draw: () => composer.render(),
    onLeave: q.get('stay') ? (url) => { window.__LEFT = url; } : null,
  });
  const st = document.createElement('style'); st.textContent = 'body.air-scene #hud,body.air-scene #touch,body.air-scene #toast{display:none!important}'; document.head.appendChild(st);
  let last = performance.now();
  (function tick() { requestAnimationFrame(tick); const now = performance.now(), dt = Math.min(S.dtMax || 0.05, (now - last) / 1000); last = now; air.update(dt); })();
  if (q.get('arrive') === 'home' && got) air.fromTicket(got);
  else if (q.get('noi')) setTimeout(() => air.arrive(), 2500);
  window.__airReady = true;
})();
