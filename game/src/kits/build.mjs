// Builds the region kits' viewer page: game/src/kits/kit-viewer.html (one file, offline). From game/:
//   node src/kits/build.mjs
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), GAME = path.resolve(HERE, '..', '..');
const esbuild = createRequire(path.join(GAME, 'package.json'))('esbuild');
// how big each baked piece is (what a region carries for it), for the viewer's numbers
const sizes = {}; for (const f of fs.readdirSync(path.join(HERE, 'bake'))) if (f.endsWith('.baked.js')) sizes[f.replace('.baked.js', '')] = fs.statSync(path.join(HERE, 'bake', f)).size;
fs.writeFileSync(path.join(HERE, 'sizes.js'), '// Written by build.mjs: the bytes of each baked kit piece.\nexport default ' + JSON.stringify(sizes) + ';\n');
const v = await esbuild.build({ entryPoints: [path.join(HERE, 'viewer.js')], nodePaths: [path.join(GAME, 'node_modules')], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
const page = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Io &amp; Kore: the region kits</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#0d0816;color:#efe6f7;font:15px/1.4 Georgia,serif}
#label{position:fixed;left:12px;top:10px;right:12px;text-shadow:0 1px 4px #000;pointer-events:none}#label b{color:#f0c97a}</style></head>
<body><div id="label"></div><script>${v.outputFiles[0].text.replace(/<\/script/g, '<\\/script')}</script></body></html>`;
fs.writeFileSync(path.join(HERE, 'kit-viewer.html'), page);
console.log('built game/src/kits/kit-viewer.html', (page.length / 1024).toFixed(0), 'KB', sizes);
