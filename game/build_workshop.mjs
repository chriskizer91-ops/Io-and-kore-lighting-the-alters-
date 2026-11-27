// Builds the Altar Workshop into one file: dist/workshop.html
import * as esbuild from 'esbuild';
import fs from 'fs';
const r = await esbuild.build({ entryPoints: ['src/workshop/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = fs.readFileSync('src/workshop/index.html', 'utf8').split('/*BUNDLE*/').join(js);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/workshop.html', html);
console.log('built workshop', (html.length / 1024).toFixed(0), 'KB');
