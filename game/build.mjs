// Builds the game: one page per place, each with only its own data (one game, many places).
//   node build.mjs              the home valley -> dist/index.html, and every chapter page -> dist/chapter-<place>.html
//   node build.mjs home         only the home valley
//   node build.mjs mirrormere   only that chapter's page
//   add --play to also copy them into ../play/ (eleven-altars.html, chapter-<place>.html)
// A chapter page is main.js with game/src/chapter/current.js swapped for that chapter's module, and with what it never
// uses left out (the valley's M7 creatures and far land, other places' creatures), so it stays as small as it can.
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';

const SRC = path.resolve('src');
// the chapters that have a page, and which places' creature data each one carries
const CHAPTERS = {
  mirrormere: { creatures: ['mirrormere'], m7: false },
  bogmire: { creatures: ['bogmire'], m7: ['glowcap'], deer: false },   // the bogcaps are Chris's Glowcap (M7), recoloured; no deer here
  heartwood: { creatures: ['heartwood'], m7: ['wickstoat'] },   // m7 as a list: only those of Chris's M7 creatures (its pine marten is his Wickstoat, recoloured)
};
const args = process.argv.slice(2), play = args.includes('--play'), only = args.filter(a => !a.startsWith('--'));
const want = only.length ? only : ['home', ...Object.keys(CHAPTERS)];

function placePlugin(id) {
  const C = CHAPTERS[id], stub = (contents) => ({ contents, loader: 'js', resolveDir: SRC });
  return {
    name: 'place',
    setup(b) {
      b.onLoad({ filter: /[\\/]chapter[\\/]current\.js$/ }, () => stub(`export { CHAPTER } from './chapter/${id}/index.js';`));
      if (!C.m7) b.onLoad({ filter: /[\\/]src[\\/]m7data\.js$/ }, () => stub('export default {};'));
      // only the M7 creatures this page uses (a list), the rest of Chris's M7 data left out
      if (Array.isArray(C.m7)) b.onLoad({ filter: /[\\/]src[\\/]m7data\.js$/ }, a => { const t = fs.readFileSync(a.path, 'utf8'), all = JSON.parse(t.slice(t.indexOf('export default') + 14).trim().replace(/;\s*$/, ''));
        return stub('export default ' + JSON.stringify(Object.fromEntries(C.m7.map(k => [k, all[k]]))) + ';'); });
      if (C.deer === false) b.onLoad({ filter: /[\\/]creatures2[\\/]common[\\/]deer\.data\.js$/ }, () => stub('export default null;'));
      b.onLoad({ filter: /[\\/]src[\\/]edges[\\/]farland_data\.js$/ }, () => stub('export const FARLAND = null;'));
      b.onLoad({ filter: /[\\/]creatures2[\\/](mirrormere|bogmire|heartwood|northwood|harvest|stormwall|frostcrown|mesas|glass|desert|heartisle)[\\/][^\\/]+\.data\.js$/ }, a => {
        const region = a.path.split(/[\\/]/).slice(-2)[0];
        return C.creatures.includes(region) ? undefined : stub('export default null;');
      });
    },
  };
}

async function build(id) {
  const r = await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none',
    plugins: id === 'home' ? [] : [placePlugin(id)] });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  let html = fs.readFileSync('src/index.html', 'utf8');
  if (id !== 'home') html = (await import(`./src/chapter/${id}/page.mjs`)).page(html);
  html = html.split('/*BUNDLE*/').join(js);
  fs.mkdirSync('dist', { recursive: true });
  const name = id === 'home' ? 'index.html' : `chapter-${id}.html`;
  fs.writeFileSync('dist/' + name, html);
  if (play) fs.copyFileSync('dist/' + name, '../play/' + (id === 'home' ? 'eleven-altars.html' : name));
  console.log('built', name, (html.length / 1024).toFixed(0), 'KB');
}
for (const id of want) await build(id);
