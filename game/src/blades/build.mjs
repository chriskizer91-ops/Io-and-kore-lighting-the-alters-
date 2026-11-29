// Builds the blades pages. Run from game/:  node src/blades/build.mjs [test] [bake]
//   test  -> ../play/blades-test.html  (the test clearing and the model viewer, one file, works offline)
//   bake  -> $BAKE_OUT or /tmp/blades-helper/bake.html  (the bake page driven by bake.py)
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
const want = process.argv.slice(2), all = !want.length;
async function bundle(entry, minify) {
  const r = await esbuild.build({ entryPoints: [entry], bundle: true, minify, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
  return r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
}
if (all || want.includes('test')) {
  const js = await bundle('src/blades/test.js', true);
  const html = fs.readFileSync('src/blades/test.html', 'utf8').split('/*BUNDLE*/').join(js);
  fs.writeFileSync('../play/blades-test.html', html); console.log('built play/blades-test.html', (html.length / 1024 / 1024).toFixed(2), 'MB');
}
if (all || want.includes('bake')) {
  const out = process.env.BAKE_OUT || '/tmp/blades-helper/bake.html'; fs.mkdirSync(path.dirname(out), { recursive: true });
  const js = await bundle('src/blades/bake.js', false);
  fs.writeFileSync(out, `<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#222}</style></head><body><script>${js}</script></body></html>`);
  console.log('built', out);
}
