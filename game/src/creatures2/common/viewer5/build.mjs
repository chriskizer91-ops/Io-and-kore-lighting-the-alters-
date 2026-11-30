// Builds the creatures5 viewer into one file: play/creatures-creatures5.html (slip creatures5).
//   node src/creatures2/common/viewer5/build.mjs        (run from game/)
// Only Northwood's, Harvest Downs' and the Stormwall's models go in: every other place's baked data is left out
// (the creatures viewer already shows those), except the Heartwood's wild boar, which Northwood and Harvest Downs reuse.
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), game = path.resolve(here, '../../../..');
const KEEP = /[\\/](northwood|harvest|stormwall)[\\/][^\\/]+\.data\.js$|[\\/]heartwood[\\/]boar\.data\.js$/;
const others = { name: 'only-creatures5', setup(b) { b.onLoad({ filter: /\.data\.js$/ }, a => KEEP.test(a.path) ? undefined : { contents: 'export default null;', loader: 'js' }); } };
const r = await esbuild.build({ entryPoints: [path.join(here, 'main.js')], bundle: true, minify: !process.argv.includes('--dev'), format: 'iife', write: false, target: 'es2020', legalComments: 'none', nodePaths: [path.join(game, 'node_modules')], plugins: [others] });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = fs.readFileSync(path.join(here, 'index.html'), 'utf8').split('/*BUNDLE*/').join(js);
const out = path.resolve(game, '../play/creatures-creatures5.html');
fs.writeFileSync(out, html);
console.log('built', out, (html.length / 1024 / 1024).toFixed(2), 'MB');
