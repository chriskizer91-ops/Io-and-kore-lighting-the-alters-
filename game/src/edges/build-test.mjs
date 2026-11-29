// Builds play/edges-test.html: the home valley with the edge in it, from this branch.
// main.js is not changed on disk: the hook lines (HOOKS below, the same ones the hub adds) are put in while bundling.
// Run from game/:  node src/edges/build-test.mjs
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';

export const HOOKS = [
  ["import { World, U, SPIRES, SPAWN, WL, edgeD } from './world.js';",
    "import { World, U, SPIRES, SPAWN, WL, edgeD } from './world.js';\nimport { Edges } from './edges/index.js';"],
  ['const solids = new Solids(); let landmarks = null;',
    'const solids = new Solids(); let landmarks = null; let edges = null;'],
  ['landmarks = new Landmarks(scene, world, solids); await landmarks.build(prog); solids.build(); world.stats.world += landmarks.tris;',
    "landmarks = new Landmarks(scene, world, solids); await landmarks.build(prog); solids.build(); world.stats.world += landmarks.tris;\n  edges = new Edges({ scene, world, U, quality: preset }); await edges.build(prog); world.stats.world += edges.tris;\n  edges.onAirship = yes => toast(yes ? 'You signal the airship.' : 'Not now.', 2400);"],
  ['  { const ed = edgeD(w.pos.x, w.pos.z); if (ed > 0.985) { const k = 0.985 / ed; w.pos.x *= k; w.pos.z *= k; } } // the rim\'s crest is the edge of the world',
    '  if (edges) edges.step(w, dt, w === player ? want : null); // the edge: on foot the rim, in the air the wind (game/src/edges)\n  else { const ed = edgeD(w.pos.x, w.pos.z); if (ed > 0.985) { const k = 0.985 / ed; w.pos.x *= k; w.pos.z *= k; } }'],
  ['  world.sky.position.copy(camera.position);',
    '  world.sky.position.copy(camera.position);\n  if (edges) edges.update(dt, player, camera.position);'],
];
export function patchMain(src) {
  for (const [a, b] of HOOKS) { const n = src.split(a).length - 1; if (n !== 1) throw new Error('hook line not found once in main.js: ' + a.slice(0, 70)); src = src.replace(a, () => b); }
  return src;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const hook = { name: 'edges-hooks', setup(b) { b.onLoad({ filter: /src[\\/]main\.js$/ }, a => ({ contents: patchMain(fs.readFileSync(a.path, 'utf8')), loader: 'js', resolveDir: path.dirname(a.path) })); } };
  const r = await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none', plugins: [hook] });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  let html = fs.readFileSync('src/index.html', 'utf8').split('/*BUNDLE*/').join(js);
  html = html.replace('<title>Io &amp; Kore: Eleven Altars</title>', '<title>Io &amp; Kore: Eleven Altars (edges test)</title>');
  fs.writeFileSync('../play/edges-test.html', html);
  console.log('built play/edges-test.html', (html.length / 1024).toFixed(0), 'KB');
  // the wall kit's viewer
  const v = await esbuild.build({ entryPoints: ['src/edges/viewer.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
  const page = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Io &amp; Kore: the wall kit</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#0d0816;color:#efe6f7;font:15px/1.4 Georgia,serif}
#label{position:fixed;left:12px;top:10px;right:12px;text-shadow:0 1px 4px #000;pointer-events:none}#label b{color:#f0c97a;font-size:18px}</style></head>
<body><div id="label"></div><script>${v.outputFiles[0].text.replace(/<\/script/g, '<\\/script')}</script></body></html>`;
  fs.writeFileSync('src/edges/kit-viewer.html', page);
  console.log('built game/src/edges/kit-viewer.html', (page.length / 1024).toFixed(0), 'KB');
}
