// The benchmark: parks the witch at six fixed spots in the valley, measures the real frame rate and how many
// triangles the graphics card draws at each, and shows a small table. "All three settings" runs Phone, Laptop and
// 10M View one after another (the page reloads between them) and shows them side by side.
import { SPAWN, LAKE } from './world.js';
import { FALLS, ELDERHOLLOW, MOONSTAIR } from './layout.js';

const STOPS = [
  { name: 'Spawn meadow', x: SPAWN.x, z: SPAWN.z, look: [0, 0], pitch: 0.22 },
  { name: 'Valley middle', x: 0, z: -200, look: [0, 300], pitch: 0.18 },
  { name: 'Old forest', x: ELDERHOLLOW.x + 40, z: ELDERHOLLOW.z - 40, look: [ELDERHOLLOW.x, ELDERHOLLOW.z], pitch: 0.2 },
  { name: 'Lake shore', x: LAKE.x + LAKE.r + 25, z: LAKE.z, look: [LAKE.x, LAKE.z], pitch: 0.2 },
  { name: 'Waterfall', x: FALLS.x + FALLS.dx * 70, z: FALLS.z + FALLS.dz * 70, look: [FALLS.x, FALLS.z], pitch: 0.24 },
  { name: 'Moonstair top', x: MOONSTAIR.x, z: MOONSTAIR.z, top: true, look: [0, 0], pitch: 0.42 },
  { name: 'Rim, looking in', x: -600, z: 600, look: [0, 0], pitch: 0.3 },
];
const SETTLE = 1.6, MEASURE = 4; // seconds at each stop
const KEY = 'eleven-altars.bench';
const LABEL = { phone: 'Phone', laptop: 'Laptop', ultra: '10M View' };

export function countLoaded(scene) {
  let t = 0;
  scene.traverse(o => {
    if (!o.geometry || !o.visible) return;
    const G = o.geometry, n = (G.index ? G.index.count : (G.attributes.position ? G.attributes.position.count : 0)) / 3;
    t += n * (o.isInstancedMesh ? o.count : 1);
  });
  return Math.round(t);
}
const M = n => n >= 1e9 ? (n / 1e9).toFixed(2) + ' billion' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' million' : n >= 1e3 ? Math.round(n / 1e3) + ' thousand' : String(n);
const gpuName = renderer => { try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (_) { return 'unknown'; } };
const wait = s => new Promise(r => setTimeout(r, s * 1000));
const frames = s => new Promise(res => { const out = []; let t0 = performance.now(), last = t0; const f = () => { const now = performance.now(); out.push(now - last); last = now; if (now - t0 < s * 1000) requestAnimationFrame(f); else res(out); }; requestAnimationFrame(f); });

// G: { S, player, world, renderer, scene, solids, toast, preset }
export async function runBench(G) {
  const { S, player, world, renderer, scene } = G, rows = [];
  S.bench = true; const was = { yaw: S.camYaw, pitch: S.camPitch, pos: player.pos.clone() };
  const overlay = showOverlay(`<h2>Benchmark</h2><p class="hint">Flying a fixed route through the valley on <b>${LABEL[G.preset]}</b>. Hands off for about ${Math.round(STOPS.length * (SETTLE + MEASURE + 0.5))} seconds.</p><p id="benchNow"></p>`, false);
  for (const s of STOPS) {
    overlay.querySelector('#benchNow').textContent = s.name + '…';
    let park = () => {};
    const y0 = s.top ? (G.solids.floor(s.x, 400, s.z, 0, 600) ?? world.h(s.x, s.z)) : world.h(s.x, s.z);
    park = () => { player.pos.set(s.x, y0 + 0.05, s.z); player.vy = 0; player.ground = true; S.camYaw = Math.atan2(s.look[0] - s.x, s.look[1] - s.z) + Math.PI; S.camPitch = s.pitch; };
    const hold = setInterval(park, 16); park();
    await wait(SETTLE);
    const tris = [], draws = []; let sampling = true;
    const sample = () => { if (!sampling) return; tris.push(renderer.info.render.triangles); draws.push(renderer.info.render.calls); requestAnimationFrame(sample); };
    requestAnimationFrame(sample);
    const ft = await frames(MEASURE); sampling = false; clearInterval(hold);
    ft.sort((a, b) => a - b);
    const avg = ft.reduce((a, b) => a + b, 0) / ft.length, slow = ft[Math.floor(ft.length * 0.95)] || avg;
    const mean = a => Math.round(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length));
    rows.push({ name: s.name, fps: Math.round(1000 / avg), low: Math.round(1000 / slow), drawn: mean(tris), draws: mean(draws) });
  }
  const result = { preset: G.preset, rows, loaded: countLoaded(scene), whole: Math.round(world.stats.world), gpu: gpuName(renderer),
    screen: `${innerWidth}×${innerHeight} at ${devicePixelRatio}× (${Math.round(renderer.getPixelRatio() * 100) / 100}× drawn)`, when: new Date().toLocaleString() };
  player.pos.copy(was.pos); S.camYaw = was.yaw; S.camPitch = was.pitch; S.bench = false;
  // a run of all three settings carries on after a reload
  let all = null; try { all = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { }
  if (all && all.queue) {
    all.results.push(result); const next = all.queue.shift();
    localStorage.setItem(KEY, JSON.stringify(all));
    if (next) { overlay.innerHTML = '<h2>Benchmark</h2><p class="hint">Next: ' + LABEL[next] + '. Reloading…</p>'; await wait(1); location.hash = '#bench-' + next; location.reload(); return; }
    localStorage.removeItem(KEY); return showResults(all.results, overlay);
  }
  showResults([result], overlay);
}
export function startAllSettings() {
  localStorage.setItem(KEY, JSON.stringify({ queue: ['laptop', 'ultra'], results: [] }));
  location.hash = '#bench-phone'; location.reload();
}

function showOverlay(html, closable) {
  let el = document.getElementById('bench');
  if (!el) { el = document.createElement('section'); el.id = 'bench'; document.body.appendChild(el); }
  el.className = ''; el.innerHTML = '<div class="panel wide">' + html + '</div>';
  return el.firstChild;
}
function showResults(list, panel) {
  const head = '<tr><th>Spot</th>' + list.map(r => `<th colspan="2">${LABEL[r.preset]}</th>`).join('') + '</tr>' +
    '<tr><th></th>' + list.map(() => '<th>frames / s</th><th>drawn</th>').join('') + '</tr>';
  const body = STOPS.map((s, i) => '<tr><td>' + s.name + '</td>' + list.map(r => { const w = r.rows[i]; return `<td><b>${w.fps}</b> <small>(low ${w.low})</small></td><td>${M(w.drawn)}</td>`; }).join('') + '</tr>').join('');
  const foot = list.map(r => `<p class="hint"><b>${LABEL[r.preset]}:</b> ${M(r.loaded)} triangles loaded · ${M(r.whole)} in the whole valley at full detail · ${r.screen}</p>`).join('');
  const text = 'Io & Kore: Eleven Altars benchmark, ' + list[0].when + '\nGraphics: ' + list[0].gpu + '\n' +
    list.map(r => LABEL[r.preset] + ' (' + r.screen + '):\n' + r.rows.map(w => `  ${w.name}: ${w.fps} frames/s (low ${w.low}), ${M(w.drawn)} drawn, ${w.draws} draws`).join('\n') + `\n  loaded ${M(r.loaded)}, whole valley ${M(r.whole)}`).join('\n');
  panel.innerHTML = `<h2>Benchmark results</h2><p class="hint">Graphics: ${list[0].gpu}</p><div class="btable"><table>${head}${body}</table></div>${foot}
    <div class="prow"><button id="benchCopy">Copy results</button><button id="benchAll">Run all three settings</button><button id="benchClose">Close</button></div>`;
  panel.querySelector('#benchCopy').onclick = async () => { try { await navigator.clipboard.writeText(text); panel.querySelector('#benchCopy').textContent = 'Copied'; } catch (_) { prompt('Copy these results:', text); } };
  panel.querySelector('#benchAll').onclick = startAllSettings;
  panel.querySelector('#benchClose').onclick = () => { panel.parentNode.className = 'gone'; };
  window.__benchText = text;
}
