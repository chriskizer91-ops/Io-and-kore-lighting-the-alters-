// make_ship_data.mjs: copies Coven of the Moon Faire's baked skiff (game/flight/moored/skiff.js) and her painted pieces
// (game/flight/assets/ships/) into this game as one module: game/src/airship/skiff-data.js. Coven is only read.
//   node make_ship_data.mjs /path/to/coven-of-the-moon-faire [skiff|skiff2|cutter|cutter2]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), COVEN = path.resolve(process.argv[2]), ID = process.argv[3] || 'skiff';
const G = { }; new Function('window', fs.readFileSync(path.join(COVEN, 'game/flight/moored', ID + '.js'), 'utf8'))(G);
const ship = G.COVEN_SHIPS[ID], pics = {};
for (const k of ['planks', 'deck', 'band', 'parts', 'plates']) pics[k] = 'data:image/webp;base64,' + fs.readFileSync(path.join(COVEN, 'game/flight/assets/ships', k + '.webp')).toString('base64');
ship.pics = pics;
const head = `// skiff-data.js: BUILT by tools/make_ship_data.mjs from Coven of the Moon Faire's baked ${ID} (game/flight/moored/${ID}.js) and\n` +
  `// her painted pieces (game/flight/assets/ships/). Do not edit by hand. ${ship.triangles} triangles; her own measure: x to port, y up, z to\n// the bow, metres, 0 at her deck amidships. ship.js draws her.\n`;
const s = JSON.stringify(ship); fs.writeFileSync(path.join(HERE, '..', 'skiff-data.js'), head + 'export default ' + s + ';\n');
console.log(ID, ship.triangles, 'triangles', Math.round(s.length / 1024), 'KB');
