// A chapter's benchmark: the valley's (game/src/bench.js) run over the place's own stops. It parks the witch at each
// stop, measures the frame rate and the triangles drawn, and shows the same table; "Run all three settings" carries on
// through Phone, Laptop and 10M View after reloads, as in the valley. The text the Copy button gives is in
// window.__benchText, and each run's numbers in window.__benchRows.
import { countLoaded } from '../bench.js';

const SETTLE = 1.6, MEASURE = 4, KEY = 'eleven-altars.bench';
const LABEL = { phone: 'Phone', laptop: 'Laptop', ultra: '10M View' };
const M = n => n >= 1e9 ? (n / 1e9).toFixed(2) + ' billion' : n >= 1e6 ? (n / 1e6).toFixed(2) + ' million' : n >= 1e3 ? Math.round(n / 1e3) + ' thousand' : String(n);
const gpuName = r => { try { const gl = r.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (_) { return 'unknown'; } };
const wait = s => new Promise(r => setTimeout(r, s * 1000));
const frames = s => new Promise(res => { const out = []; let t0 = performance.now(), last = t0; const f = () => { const now = performance.now(); out.push(now - last); last = now; if (now - t0 < s * 1000) requestAnimationFrame(f); else res(out); }; requestAnimationFrame(f); });

// G: { S, player, ally, world, renderer, scene, preset }; stops: [{ name, x, z, look: [x, z], pitch, air }]; place: its name
export async function runBenchAt(G, stops, place) {
  const { S, player, world, renderer, scene } = G, rows = [];
  S.bench = true; const was = { yaw: S.camYaw, pitch: S.camPitch, pos: player.pos.clone() };
  const overlay = show(`<h2>Benchmark</h2><p class="hint">Flying a fixed route through ${place} on <b>${LABEL[G.preset]}</b>. Hands off for about ${Math.round(stops.length * (SETTLE + MEASURE + 0.5))} seconds.</p><p id="benchNow"></p>`);
  for (const s of stops) {
    overlay.querySelector('#benchNow').textContent = s.name + '…';
    const wl = world.wlAt ? world.wlAt(s.x, s.z) : (world.WL ?? 3);   // the water at this stop (the fen's channels lie at several levels)
    const y0 = s.air ? world.h(s.x, s.z) + s.air : Math.max(world.h(s.x, s.z), wl - 0.9);
    const park = () => { player.pos.set(s.x, y0 + 0.05, s.z); player.vy = 0; player.ground = !s.air; if (s.air) { player.soar = false; player.leapUsed = true; } if (G.ally) { G.ally.pos.set(s.x - 2, y0, s.z - 2); }
      S.camYaw = Math.atan2(s.look[0] - s.x, s.look[1] - s.z); S.camPitch = s.pitch; };
    const hold = setInterval(park, 16); park();
    await wait(SETTLE);
    const tris = [], draws = []; let sampling = true;
    const sample = () => { if (!sampling) return; tris.push(renderer.info.render.triangles); draws.push(renderer.info.render.calls); requestAnimationFrame(sample); };
    requestAnimationFrame(sample);
    const ft = await frames(MEASURE); sampling = false; clearInterval(hold);
    ft.sort((a, b) => a - b);
    const avg = ft.reduce((a, b) => a + b, 0) / ft.length, slow = ft[Math.floor(ft.length * 0.95)] || avg;
    const mean = a => Math.round(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length));
    rows.push({ name: s.name, fps: Math.round(1000 / avg), low: Math.round(1000 / slow), drawn: mean(tris), most: Math.max(...tris, 0), draws: mean(draws) });
  }
  const result = { preset: G.preset, rows, loaded: countLoaded(scene), whole: Math.round(world.stats.world), gpu: gpuName(renderer),
    screen: `${innerWidth}×${innerHeight} at ${devicePixelRatio}× (${Math.round(renderer.getPixelRatio() * 100) / 100}× drawn)`, when: new Date().toLocaleString() };
  player.pos.copy(was.pos); player.ground = true; S.camYaw = was.yaw; S.camPitch = was.pitch; S.bench = false;
  window.__benchRows = (window.__benchRows || []).concat([result]);
  let all = null; try { all = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { }
  if (all && all.queue) {
    all.results.push(result); const next = all.queue.shift();
    localStorage.setItem(KEY, JSON.stringify(all));
    if (next) { overlay.innerHTML = '<h2>Benchmark</h2><p class="hint">Next: ' + LABEL[next] + '. Reloading…</p>'; await wait(1); location.hash = '#bench-' + next; location.reload(); return; }
    localStorage.removeItem(KEY); return results(all.results, overlay, stops, place);
  }
  results([result], overlay, stops, place);
}
function show(html) {
  let el = document.getElementById('bench');
  if (!el) { el = document.createElement('section'); el.id = 'bench'; document.body.appendChild(el); }
  el.className = ''; el.innerHTML = '<div class="panel wide">' + html + '</div>';
  return el.firstChild;
}
function results(list, panel, stops, place) {
  const head = '<tr><th>Spot</th>' + list.map(r => `<th colspan="2">${LABEL[r.preset]}</th>`).join('') + '</tr><tr><th></th>' + list.map(() => '<th>frames / s</th><th>drawn</th>').join('') + '</tr>';
  const body = stops.map((s, i) => '<tr><td>' + s.name + '</td>' + list.map(r => { const w = r.rows[i]; return `<td><b>${w.fps}</b> <small>(low ${w.low})</small></td><td>${M(w.drawn)}</td>`; }).join('') + '</tr>').join('');
  const foot = list.map(r => `<p class="hint"><b>${LABEL[r.preset]}:</b> ${M(r.loaded)} triangles loaded · ${M(r.whole)} in the whole place at full detail · ${r.screen}</p>`).join('');
  const text = `Io & Kore: Eleven Altars benchmark (${place}), ` + list[0].when + '\nGraphics: ' + list[0].gpu + '\n' +
    list.map(r => LABEL[r.preset] + ' (' + r.screen + '):\n' + r.rows.map(w => `  ${w.name}: ${w.fps} frames/s (low ${w.low}), ${M(w.drawn)} drawn, ${w.draws} draws`).join('\n') + `\n  loaded ${M(r.loaded)}, whole place ${M(r.whole)}`).join('\n');
  panel.innerHTML = `<h2>Benchmark results</h2><p class="hint">${place} · Graphics: ${list[0].gpu}</p><div class="btable"><table>${head}${body}</table></div>${foot}
    <div class="prow"><button id="benchCopy">Copy results</button><button id="benchAll">Run all three settings</button><button id="benchClose">Close</button></div>`;
  panel.querySelector('#benchCopy').onclick = async () => { try { await navigator.clipboard.writeText(text); panel.querySelector('#benchCopy').textContent = 'Copied'; } catch (_) { prompt('Copy these results:', text); } };
  panel.querySelector('#benchAll').onclick = () => { localStorage.setItem(KEY, JSON.stringify({ queue: ['laptop', 'ultra'], results: [] })); location.hash = '#bench-phone'; location.reload(); };
  panel.querySelector('#benchClose').onclick = () => { panel.parentNode.className = 'gone'; };
  window.__benchText = text; window.__benchAll = list;
}
