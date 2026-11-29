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
};
