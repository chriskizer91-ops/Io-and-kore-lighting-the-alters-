// Every creature source model the bake knows (bake time only; the game never imports this file).
import * as heron from './mirrormere/heron.src.js';
import * as thread from './common/thread.src.js';
import * as otter from './mirrormere/otter.src.js';
import * as vole from './bogmire/vole.src.js';
import * as badger from './heartwood/badger.src.js';
import * as boar from './heartwood/boar.src.js';
import * as antlers from './heartwood/antlers.src.js';
import * as toad from './bogmire/toad.src.js';
import * as pike from './mirrormere/pike.src.js';
import * as eel from './bogmire/eel.src.js';
import * as dfly from './mirrormere/dragonfly.src.js';
import * as owl from './heartwood/owl.src.js';
import * as props from './common/props.src.js';
import * as deer from './common/deer.src.js';

export const DEFS = {
  threadtile: { region: 'common', make: () => thread.make() },
  heron: { region: 'mirrormere', make: () => heron.make('heron') },
  heronqueen: { region: 'mirrormere', make: () => heron.make('queen') },
  bittern: { region: 'bogmire', make: () => heron.make('bittern') },
  otter: { region: 'mirrormere', make: () => otter.make() },
  vole: { region: 'bogmire', make: () => vole.make() },
  badger: { region: 'heartwood', make: () => badger.make(false) },
  oldbadger: { region: 'heartwood', make: () => badger.make(true) },
  boar: { region: 'heartwood', make: () => boar.make() },
  toad: { region: 'bogmire', make: () => toad.make(false) },
  oldgulp: { region: 'bogmire', make: () => toad.make(true) },
  pike: { region: 'mirrormere', make: () => pike.make() },
  eel: { region: 'bogmire', make: () => eel.make() },
  dragonfly: { region: 'mirrormere', make: () => dfly.make(false) },
  marshlantern: { region: 'bogmire', make: () => dfly.make(true) },
  owl: { region: 'heartwood', make: () => owl.make() },
  float: { region: 'mirrormere', make: () => props.make('float') },
  lure: { region: 'mirrormere', make: () => props.make('lure') },
  lamp: { region: 'bogmire', make: () => props.make('lamp') },
  hook: { region: 'bogmire', make: () => props.make('hook') },
  pole: { region: 'bogmire', make: () => props.make('pole') },
  handbell: { region: 'heartwood', make: () => props.make('handbell') },
  candlestick: { region: 'heartwood', make: () => props.make('candlestick') },
  bell: { region: 'heartwood', make: () => props.make('bell') },
  timbers: { region: 'heartwood', make: () => props.make('timbers') },
  antlers_red: { region: 'heartwood', make: () => antlers.make('red') },
  antlers_elk: { region: 'mirrormere', make: () => antlers.make('elk') },
  antlers_grove: { region: 'heartwood', make: () => antlers.make('grove') },
  // the deer body (slip deer): one model under the red deer, the lake elk and the Elder Hart, painted three ways.
  // tools/deerpack.py packs the three into common/deer.data.js; morph: the maned neck, blended per animal in the game.
  deer_red: { region: 'common', make: () => deer.make('red'), morph: () => deer.make('red', { mane: 1 }) },
  deer_elk: { region: 'common', make: () => deer.make('elk'), morph: () => deer.make('elk', { mane: 1 }) },
  deer_hart: { region: 'common', make: () => deer.make('hart'), morph: () => deer.make('hart', { mane: 1 }) },
};

// ================================================================== slip creatures5 (November 29, 2026): one block.
// 5. Northwood, 6. Harvest Downs, 7. the Stormwall. Its sources live in northwood/, harvest/, stormwall/ and the new
// kits in common/ (hoof5.src.js, bird5.src.js, props5.src.js).
import * as lynx5 from './northwood/lynx.src.js';
import * as raven5 from './northwood/raven.src.js';
import * as nightwing5 from './northwood/nightwing.src.js';
import * as sea5 from './stormwall/seabirds.src.js';
import * as seal5 from './stormwall/seal.src.js';
import * as props5 from './common/props5.src.js';
// a light copy of a creature (for flocks and swarms): a coarser game model, half the fixed grids, no whiskers or claws
const light5 = (m, name, edge, atlas) => ({ ...m, name, edge, atlas, hiTris: 1.0e6, parts: m.parts.filter(p => !/^(wh|claw|lid|ring|tuft)/.test(p.name)).map(p => (p.lo ? Object.assign(p, { lo: [Math.max(5, Math.round(p.lo[0] / 2)), Math.max(3, Math.round(p.lo[1] / 2))] }) : p)) });
import * as goat5 from './harvest/goat.src.js';
import * as horse5 from './harvest/horse.src.js';
import * as hare5 from './harvest/hare.src.js';
Object.assign(DEFS, {
  lynx: { region: 'northwood', make: () => lynx5.make() },
  raven: { region: 'northwood', make: () => raven5.make('raven') },
  nightwing: { region: 'northwood', make: () => nightwing5.make() },
  crow: { region: 'harvest', make: () => raven5.make('crow') },
  rook: { region: 'harvest', make: () => raven5.make('rook') },
  goat: { region: 'harvest', make: () => goat5.make('goat') },
  hare: { region: 'harvest', make: () => hare5.make('hare') },
  harvestmouse: { region: 'harvest', make: () => hare5.make('mouse') },
  horse: { region: 'harvest', make: () => horse5.make('horse') },
  chalkmare: { region: 'harvest', make: () => horse5.make('mare') },
  gull: { region: 'stormwall', make: () => sea5.make('gull') },
  seal: { region: 'stormwall', make: () => seal5.make('seal') },
  crab: { region: 'stormwall', make: () => seal5.make('crab') },
  puffin: { region: 'stormwall', make: () => sea5.make('puffin') },
  seaeagle: { region: 'stormwall', make: () => sea5.make('eagle') },
  cliffgoat: { region: 'stormwall', make: () => goat5.make('cliffgoat') },
  horncliff: { region: 'stormwall', make: () => goat5.make('horncliff') },
  // light copies for flocks and swarms (the Wrecklight's seabirds, the harvest mice's swarm): the same model, fewer triangles
  gull_flock: { region: 'stormwall', make: () => light5(sea5.make('gull'), 'Gull (a light copy for the Wrecklight\'s flock)', 0.03, [512, 512]) },
  harvestmouse_swarm: { region: 'harvest', make: () => light5(hare5.make('mouse'), 'Harvest mouse (a light copy for the swarm)', 0.0032, [256, 256]) },
  // the stolen things the Gnaw wear
  antler: { region: 'northwood', make: () => props5.make('antler') },
  bone: { region: 'northwood', make: () => props5.make('bone') },
  crown: { region: 'northwood', make: () => props5.make('crown') },
  sickle: { region: 'harvest', make: () => props5.make('sickle') },
  vane: { region: 'harvest', make: () => props5.make('vane') },
  scarecrow: { region: 'harvest', make: () => props5.make('scarecrow') },
  sails: { region: 'harvest', make: () => props5.make('sails') },
  millstone: { region: 'harvest', make: () => props5.make('millstone') },
  net: { region: 'stormwall', make: () => props5.make('net') },
  cork: { region: 'stormwall', make: () => props5.make('cork') },
  anchor: { region: 'stormwall', make: () => props5.make('anchor') },
  chain: { region: 'stormwall', make: () => props5.make('chain') },
  lens: { region: 'stormwall', make: () => props5.make('lens') },
});
