// Builds this slip's own viewer into one file: play/creatures-creatures8.html (Frostcrown, the Red Mesas, the Glass Desert).
//   node src/creatures2/common/tools8/viewer8/build8.mjs        (run from game/)
// Only this slip's creatures go in: the other places' baked data, the deer body, Chris's M7 file and the Coven copies
// are left out (none of the creatures here use them), so the page stays small.
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), game = path.resolve(here, '../../../../..');
const LEAVE_OUT = /[\\/](mirrormere|bogmire|heartwood|northwood|harvest|stormwall)[\\/][^\\/]+\.data\.js$|[\\/]m7data\.js$|[\\/]deer\.data\.js$/;
const stub = { name: 'leave-out', setup(b) { b.onLoad({ filter: /\.data\.js$|m7data\.js$/ }, a => LEAVE_OUT.test(a.path) ? { contents: 'export default {};', loader: 'js' } : undefined); } };
const r = await esbuild.build({ entryPoints: [path.join(here, 'main8.js')], bundle: true, minify: !process.argv.includes('--dev'), format: 'iife', write: false, target: 'es2020', legalComments: 'none', nodePaths: [path.join(game, 'node_modules')], plugins: [stub] });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = fs.readFileSync(path.join(here, 'index8.html'), 'utf8').split('/*BUNDLE*/').join(js);
const out = path.resolve(game, '../play/creatures-creatures8.html');
fs.writeFileSync(out, html);
console.log('built', out, (html.length / 1024 / 1024).toFixed(2), 'MB');
