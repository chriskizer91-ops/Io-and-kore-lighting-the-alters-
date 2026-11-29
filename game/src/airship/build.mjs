// build.mjs: builds the airship's pages from game/ (run: node src/airship/build.mjs [viewer|standin|test ...]).
//   play/airship-viewer.html   the models on their own (Noi, the airship, the landing post)
//   play/airship-standin.html  the stand-in region page the airship flies to (Mirrormere's landing, for the test)
//   play/airship-test.html     the home valley with the airship in it (the real game, plus src/airship/test-valley.js)
import * as esbuild from 'esbuild';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), GAME = path.resolve(HERE, '../..'), PLAY = path.resolve(GAME, '../play');
process.chdir(GAME);
const PAGES = {
  viewer: { entry: 'src/airship/viewer.js', page: 'src/airship/viewer.html', out: 'airship-viewer.html' },
  standin: { entry: 'src/airship/standin.js', page: 'src/airship/standin.html', out: 'airship-standin.html' },
  test: { entry: 'src/airship/test-valley.js', page: 'src/index.html', out: 'airship-test.html' },
};
for (const name of (process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PAGES))) {
  const P = PAGES[name];
  const r = await esbuild.build({ entryPoints: [P.entry], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const html = fs.readFileSync(P.page, 'utf8').split('/*BUNDLE*/').join(js);
  fs.writeFileSync(path.join(PLAY, P.out), html); console.log('built', P.out, (html.length / 1048576).toFixed(2), 'MB');
}
