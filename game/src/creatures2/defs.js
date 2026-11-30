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

// ---------------------------------------------------------------- slip creatures8 (November 29, 2026): Frostcrown Peaks,
// the Red Mesas and the Glass Desert. One block, added at the end; its imports sit here too (imports are hoisted).
import * as hare8 from './frostcrown/hare.src.js';
import * as lynx8 from './frostcrown/lynx.src.js';
import * as goat8 from './frostcrown/goat.src.js';
import * as fennec8 from './desert/fennec.src.js';
import * as oryx8 from './desert/oryx.src.js';
import * as fowl8 from './frostcrown/fowl.src.js';
import * as snake8 from './mesas/snake.src.js';
import * as lizard8 from './mesas/lizard.src.js';
import * as tortoise8 from './mesas/tortoise.src.js';
import * as scorpion8 from './desert/scorpion.src.js';
import * as whale8 from './desert/whale.src.js';
import * as moth8 from './desert/moth.src.js';
import * as fprops8 from './frostcrown/props.src.js';
import * as mprops8 from './mesas/props.src.js';
import * as dprops8 from './desert/props.src.js';
Object.assign(DEFS, {
  snowhare: { region: 'frostcrown', make: () => hare8.make('snow') },
  jackrabbit: { region: 'mesas', make: () => hare8.make('jack') },
  snowlynx: { region: 'frostcrown', make: () => lynx8.make() },
  snowgoat: { region: 'frostcrown', make: () => goat8.make('mountain') },
  bighorn: { region: 'mesas', make: () => goat8.make('bighorn') },
  fennec: { region: 'desert', make: () => fennec8.make() },
  oryx: { region: 'desert', make: () => oryx8.make() },
  ptarmigan: { region: 'frostcrown', make: () => fowl8.make('ptarmigan') },
  vulture: { region: 'mesas', make: () => fowl8.make('vulture') },
  rattlesnake: { region: 'mesas', make: () => snake8.make('rattle') },
  viper: { region: 'desert', make: () => snake8.make('viper') },
  lizard: { region: 'mesas', make: () => lizard8.make() },
  shellback: { region: 'mesas', make: () => tortoise8.make() },
  scorpion: { region: 'desert', make: () => scorpion8.make() },
  sounding: { region: 'desert', make: () => whale8.make() },
  desertmoth: { region: 'desert', make: () => moth8.make() },
  // the stolen things the Gnaw wear
  icicle: { region: 'frostcrown', make: () => fprops8.make('icicle') },
  frozenbell: { region: 'frostcrown', make: () => fprops8.make('frozenbell') },
  orrery: { region: 'frostcrown', make: () => fprops8.make('orrery') },
  pot: { region: 'mesas', make: () => mprops8.make('pot') },
  jar: { region: 'mesas', make: () => mprops8.make('jar') },
  mirror: { region: 'mesas', make: () => mprops8.make('mirror') },
  sundisc: { region: 'mesas', make: () => mprops8.make('sundisc') },
  shard: { region: 'desert', make: () => dprops8.make('shard') },
  bottle: { region: 'desert', make: () => dprops8.make('bottle') },
  hglass: { region: 'desert', make: () => dprops8.make('hglass') },
  greatglass: { region: 'desert', make: () => dprops8.make('greatglass') },
});
