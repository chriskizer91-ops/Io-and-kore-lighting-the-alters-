// Builds the Heartisle's viewer page: play/heartisle-viewer.html (one file, offline): every piece of Hearthstone Keep
// on its own with its numbers, the keep put together, and the greatest altar dark and lit. From game/:
//   node src/heartisle/build.mjs
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), GAME = path.resolve(HERE, '..', '..'), ROOT = path.resolve(GAME, '..');
const esbuild = createRequire(path.join(GAME, 'package.json'))('esbuild');
const sizes = {}; for (const f of fs.readdirSync(path.join(HERE, 'bake'))) if (f.endsWith('.baked.js')) sizes[f.replace('.baked.js', '')] = fs.statSync(path.join(HERE, 'bake', f)).size;
fs.writeFileSync(path.join(HERE, 'sizes.js'), '// Written by build.mjs: the bytes of each baked piece.\nexport default ' + JSON.stringify(sizes) + ';\n');
const v = await esbuild.build({ entryPoints: [path.join(HERE, 'viewer.js')], nodePaths: [path.join(GAME, 'node_modules')], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
const page = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Io &amp; Kore: Hearthstone Keep</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#0d0816;color:#efe6f7;font:15px/1.4 Georgia,serif}
#label{position:fixed;left:12px;top:10px;right:12px;text-shadow:0 1px 4px #000;pointer-events:none}#label b{color:#f0c97a}
#menu{position:fixed;left:8px;bottom:8px;right:8px;display:flex;flex-wrap:wrap;gap:6px}#menu button{background:#2a2140cc;color:#efe6f7;border:1px solid #5a4a80;border-radius:14px;padding:6px 11px;font:13px Georgia,serif}
#menu button.on{background:#6a4a20;border-color:#f0c97a}#pick{display:none}
@media (max-width:640px){#label{pointer-events:auto;max-height:2.9em;overflow:hidden;font-size:14px}#label.open{max-height:none;background:#0d0816cc}#menu{display:none;max-height:60vh;overflow:auto;background:#0d0816ee;padding:8px;border-radius:12px;bottom:56px}#menu.open{display:flex}#pick{display:block;position:fixed;left:8px;bottom:8px;background:#2a2140;color:#efe6f7;border:1px solid #5a4a80;border-radius:16px;padding:9px 16px;font:15px Georgia,serif}}</style></head>
<body><div id="label"></div><div id="menu"></div><button id="pick">Pieces ▾</button><script>${v.outputFiles[0].text.replace(/<\/script/g, '<\\/script')}</script></body></html>`;
fs.writeFileSync(path.join(ROOT, 'play', 'heartisle-viewer.html'), page);
console.log('built play/heartisle-viewer.html', (page.length / 1048576).toFixed(1), 'MB', sizes);
