// Builds the Heartisle's creatures viewer into one file: play/creatures-heartisle.html (slip heartisle; a copy of the
// creatures5 session's viewer build, common/viewer5/build.mjs).   node src/creatures2/heartisle/viewer/build.mjs  (from game/)
// Only the Heartisle's models go in (and Harvest Downs' brown hare, which the Heartisle reuses); every other place's
// baked data is left out.
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), game = path.resolve(here, '../../../..');
const KEEP = /[\\/]heartisle[\\/][^\\/]+\.data\.js$|[\\/]harvest[\\/]hare\.data\.js$/;
const others = { name: 'only-heartisle', setup(b) { b.onLoad({ filter: /\.data\.js$/ }, a => KEEP.test(a.path) ? undefined : { contents: 'export default null;', loader: 'js' }); } };
const r = await esbuild.build({ entryPoints: [path.join(here, 'main.js')], bundle: true, minify: !process.argv.includes('--dev'), format: 'iife', write: false, target: 'es2020', legalComments: 'none', nodePaths: [path.join(game, 'node_modules')], plugins: [others] });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = fs.readFileSync(path.join(here, 'index.html'), 'utf8').split('/*BUNDLE*/').join(js);
const out = path.resolve(game, '../play/creatures-heartisle.html');
fs.writeFileSync(out, html);
console.log('built', out, (html.length / 1024 / 1024).toFixed(2), 'MB');
