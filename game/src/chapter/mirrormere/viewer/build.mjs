// Builds the standing stones' viewer page: node src/chapter/mirrormere/viewer/build.mjs (from game/)
// -> game/src/chapter/mirrormere/viewer/stones-viewer.html (one file)
import * as esbuild from 'esbuild';
import fs from 'fs';
const D = 'src/chapter/mirrormere/viewer/';
const r = await esbuild.build({ entryPoints: [D + 'viewer.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
const html = fs.readFileSync(D + 'index.html', 'utf8').split('/*BUNDLE*/').join(r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'));
fs.writeFileSync(D + 'stones-viewer.html', html); console.log('built', D + 'stones-viewer.html', Math.round(html.length / 1024), 'KB');
