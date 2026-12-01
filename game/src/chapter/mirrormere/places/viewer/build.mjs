// Builds the viewer page for Mirrormere's places: node src/chapter/mirrormere/places/viewer/build.mjs (from game/)
// -> game/src/chapter/mirrormere/places/viewer/places-viewer.html (one file, works offline)
import * as esbuild from 'esbuild';
import fs from 'fs';
const D = 'src/chapter/mirrormere/places/viewer/';
const r = await esbuild.build({ entryPoints: [D + 'viewer.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
const html = fs.readFileSync(D + 'index.html', 'utf8').split('/*BUNDLE*/').join(r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'));
fs.writeFileSync(D + 'places-viewer.html', html); console.log('built', D + 'places-viewer.html', Math.round(html.length / 1024), 'KB');
