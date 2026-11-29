// Builds the creatures viewer into one file: play/creatures-viewer.html (and a copy in game/dist/).
//   node src/creatures2/viewer/build.mjs        (run from game/)
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), game = path.resolve(here, '../../..');
const r = await esbuild.build({ entryPoints: [path.join(here, 'main.js')], bundle: true, minify: !process.argv.includes('--dev'), format: 'iife', write: false, target: 'es2020', legalComments: 'none', nodePaths: [path.join(game, 'node_modules')] });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = fs.readFileSync(path.join(here, 'index.html'), 'utf8').split('/*BUNDLE*/').join(js);
const out = path.resolve(game, '../play/creatures-viewer.html');
fs.writeFileSync(out, html);
console.log('built', out, (html.length / 1024 / 1024).toFixed(2), 'MB');
