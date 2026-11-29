// Builds the altars test page into one file: ../play/altars-test.html (run from game/: node src/altars2/build.mjs)
import * as esbuild from 'esbuild';
import fs from 'fs';
const r = await esbuild.build({ entryPoints: ['src/altars2/test/test.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = fs.readFileSync('src/altars2/test/test.html', 'utf8').split('/*BUNDLE*/').join(js);
fs.writeFileSync('../play/altars-test.html', html);
console.log('built play/altars-test.html', (html.length / 1048576).toFixed(2), 'MB');
