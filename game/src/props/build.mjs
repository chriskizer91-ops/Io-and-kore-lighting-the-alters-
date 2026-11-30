// Builds play/props-viewer.html (every prop, one file, works offline). Run from game/:  node src/props/build.mjs
import * as esbuild from 'esbuild';
import fs from 'fs';
const r = await esbuild.build({ entryPoints: ['src/props/viewer.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const page = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>Io &amp; Kore: the props</title><style>
html,body{margin:0;height:100%;overflow:hidden;background:#0d0816;color:#efe6f7;font:15px/1.4 Georgia,serif;touch-action:none}
#label{position:fixed;left:12px;top:10px;right:12px;text-shadow:0 1px 4px #000;cursor:pointer;user-select:none}#label b{color:#f0c97a;font-size:18px}.sub{color:#c9bcd9;font-size:13px}
#list{display:none;position:fixed;left:10px;top:70px;background:#1d1530ee;border:1px solid #5a4a78;border-radius:8px;padding:6px 0;max-height:70vh;overflow:auto;z-index:3}
#list a{display:block;color:#efe6f7;text-decoration:none;padding:7px 14px}#list a:hover{background:#3a2c58}
#bar{position:fixed;left:0;right:0;bottom:10px;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:0 8px}
#bar button{background:#2a2040e6;color:#efe6f7;border:1px solid #6a5a8a;border-radius:16px;padding:7px 12px;font:14px Georgia,serif}
@media (max-aspect-ratio: 9/10){#label{font-size:13px}#label b{font-size:16px}.sub{font-size:12px}#bar button{padding:6px 10px;font-size:13px}}
</style></head><body><div id="label"></div><div id="list"></div><div id="bar"></div><script>${js}</script></body></html>`;
fs.writeFileSync('../play/props-viewer.html', page);
console.log('built play/props-viewer.html', (page.length / 1048576).toFixed(2), 'MB');
