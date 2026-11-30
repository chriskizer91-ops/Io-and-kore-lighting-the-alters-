// Builds a region's walkable test page: play/region-<id>.html, one file, works offline (apart from the fonts).
//   node tools/regionkit/build.mjs mirrormere
// Uses the game's own packages (cd game && npm install first).
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const GAME = path.join(ROOT, 'game');
const esbuild = createRequire(path.join(GAME, 'package.json'))('esbuild');
const id = process.argv[2] || 'mirrormere';
const r = await esbuild.build({
  // a region with a place file (game/src/regions/places/<id>.js: its wall from the edges' kit, its far land, its kits)
  stdin: { contents: fs.existsSync(path.join(GAME, 'src', 'regions', 'places', id + '.js'))
    ? `import R from './regions/${id}.js'; import P from './regions/places/${id}.js'; import { boot } from './regions/play.js'; boot(R, P);`
    : `import R from './regions/${id}.js'; import { boot } from './regions/play.js'; boot(R);`, resolveDir: path.join(GAME, 'src'), loader: 'js' },
  nodePaths: [path.join(GAME, 'node_modules')], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none',
});
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = fs.readFileSync(path.join(GAME, 'src', 'regions', 'index.html'), 'utf8').split('/*BUNDLE*/').join(js);
const out = path.join(ROOT, 'play', `region-${id}.html`);
fs.writeFileSync(out, html);
console.log('built', path.relative(ROOT, out), (html.length / 1024).toFixed(0), 'KB');
