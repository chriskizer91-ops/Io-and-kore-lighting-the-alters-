// Builds the helper pages used while making models: helper/viewer.html (witch studio viewer), helper/bake.html (witch detail bake)
// and helper/skullview.html (clay viewer for the altar skull). Pass names to build only some: node buildtools.mjs skullview
import * as esbuild from 'esbuild';
import fs from 'fs';
for (const name of ['viewer', 'bake', 'skullview', 'altarview']) {
  if (!fs.existsSync(`src/${name}.js`) || (process.argv.length > 2 && !process.argv.includes(name))) continue;
  const r = await esbuild.build({ entryPoints: [`src/${name}.js`], bundle: true, minify: false, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  fs.mkdirSync('helper', { recursive: true });
  fs.writeFileSync(`helper/${name}.html`, `<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;overflow:hidden;background:#222}</style></head><body><script>${js}</script></body></html>`);
  console.log('built', name);
}
