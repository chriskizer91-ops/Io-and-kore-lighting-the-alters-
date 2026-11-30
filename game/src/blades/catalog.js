// Every blade the witches can carry (docs/lore/4-things-to-find.md): who carries it, how it is held and put away,
// the colours of its swing, and a stand-in strength (the `rules` slip's tables replace `power`).
//   kind: 'knife' (Io: in her hand, sheathed at the front of her belt), 'sickle' (Kore: a head on her grip, growing a haft
//   segment a level, hung on her back hook by the hook of its blade), 'scythe' (Kore: held by its grip peg, slung on her back)
//   trail / spark: the swing trail's two colours and the colour of its sparks; fx: what its hits throw off
// The woven blades (tide, antler, noon: woven.js) are the lore's proposed weavings; each sits after the blade it is woven from.
export const BLADES = {
  // ---- Io's knives
  herbknife: { label: 'Crescent Herb Knife', who: 'io', kind: 'knife', model: 'herbknife', region: 1, power: 1.0, trail: ['#9fb4ff', '#fff4d8'], spark: [0.85, 0.9, 1], where: 'she starts with it' },
  moonsilver: { label: 'Moonsilver Knife', who: 'io', kind: 'knife', model: 'moonsilver', region: 1, power: 1.12, trail: ['#8aa0ff', '#ffffff'], spark: [0.8, 0.88, 1], fx: 'stars', where: 'the Starfall Observatory, when the Star breaks' },
  cinder: { label: 'Cinder Crescent', who: 'io', kind: 'knife', model: 'cinder', region: 1, power: 1.18, trail: ['#ff5a1a', '#ffd070'], spark: [1, 0.55, 0.2], fx: 'embers', where: 'woven: the herb knife and the Ember Bangle' },
  heronbill: { label: 'Heron-Bill Knife', who: 'io', kind: 'knife', model: 'heronbill', region: 2, power: 1.3, trail: ['#7aa8c8', '#f0f8ff'], spark: [0.8, 0.92, 1], fx: 'spray', where: 'Mirrormere: the Heron Queen’s nest' },
  tide: { label: 'Tide Crescent', who: 'io', kind: 'knife', model: 'tide', region: 2, power: 1.36, trail: ['#2a6ab0', '#e8f8ff'], spark: [0.7, 0.9, 1], fx: 'tide', where: 'woven: the Heron-Bill Knife and the Pearl-Shell Bangle' },
  bogoak: { label: 'Bog Oak Knife', who: 'io', kind: 'knife', model: 'bogoak', region: 3, power: 1.42, trail: ['#6a8a5a', '#d8e0a8'], spark: [0.75, 0.85, 0.55], where: 'Bogmire: the peat cutters’ huts' },
  acorn: { label: 'Acorn Knife', who: 'io', kind: 'knife', model: 'acorn', region: 4, power: 1.55, trail: ['#7aa04a', '#f0e8a8'], spark: [0.7, 0.9, 0.45], fx: 'leaves', where: 'Heartwood: inside the hollow giant' },
  seaglass: { label: 'Sea-Glass Knife', who: 'io', kind: 'knife', model: 'seaglass', region: 7, power: 1.95, trail: ['#3ab89a', '#e0fff4'], spark: [0.55, 1, 0.85], fx: 'spray', where: 'the Stormwall: the wreck on the rocks' },
  sunbronze: { label: 'Sun-Bronze Knife', who: 'io', kind: 'knife', model: 'sunbronze', region: 9, power: 2.25, trail: ['#e08a2a', '#fff0b0'], spark: [1, 0.8, 0.4], fx: 'embers', where: 'Red Mesas: the sun temple' },
  glass: { label: 'Glass Knife', who: 'io', kind: 'knife', model: 'glass', region: 10, power: 2.4, trail: ['#a8b8d8', '#ffffff'], spark: [0.9, 0.95, 1], fx: 'shards', where: 'Glass Desert: the Old Burn' },
  noon: { label: 'Noon Crescent', who: 'io', kind: 'knife', model: 'noon', region: 10, power: 2.55, trail: ['#f0a830', '#ffffff'], spark: [1, 0.92, 0.7], fx: 'noon', where: 'woven: the Sun-Bronze Knife and the Glass Knife' },
  firstcrescent: { label: 'First Crescent', who: 'io', kind: 'knife', model: 'firstcrescent', region: 11, power: 2.8, trail: ['#ff9a2a', '#fffae8'], spark: [1, 0.85, 0.5], fx: 'stars', where: 'the Heartisle: the hall of hats and veils' },
  // ---- Kore's sickles and scythes
  sickle: { label: 'Moon Sickle', who: 'kore', kind: 'sickle', head: 'sickle', grip: 'grip', region: 1, power: 1.0, trail: ['#7a20d0', '#ff7ae8'], spark: [1, 0.45, 0.95], where: 'she starts with it' },
  briar: { label: 'Briar Sickle', who: 'kore', kind: 'sickle', head: 'briar', grip: 'briargrip', region: 1, power: 1.12, trail: ['#3a7a2a', '#ff6a8a'], spark: [0.9, 0.4, 0.5], fx: 'thorns', where: 'under the Thornroot Altar’s arch' },
  scythe: { label: 'Ossuary Scythe', who: 'kore', kind: 'scythe', model: 'scythe', region: 1, power: 1.35, trail: ['#7a20d0', '#ff7ae8'], spark: [1, 0.45, 0.95], where: 'woven: the Moon Sickle and the Bone Bangle (her first scythe)' },
  wolftooth: { label: 'Wolf’s-Tooth Scythe', who: 'kore', kind: 'scythe', model: 'wolftooth', region: 5, power: 1.7, trail: ['#4a3a6a', '#e0d8ff'], spark: [0.8, 0.75, 1], where: 'Northwood: the charcoal clearing' },
  antler: { label: 'Antler Scythe', who: 'kore', kind: 'scythe', model: 'antler', region: 5, power: 1.78, trail: ['#5a4a3a', '#f0e6d0'], spark: [1, 0.78, 0.45], fx: 'pine', where: 'woven: the Wolf’s-Tooth Scythe and the Antler Bangle' },
  reaper: { label: 'Reaper’s Scythe', who: 'kore', kind: 'scythe', model: 'reaper', region: 6, power: 1.85, trail: ['#c89a2a', '#ff5a3a'], spark: [1, 0.75, 0.35], fx: 'wheat', where: 'Harvest Downs: the uncut field' },
  frost: { label: 'Frost Scythe', who: 'kore', kind: 'scythe', model: 'frost', region: 8, power: 2.1, trail: ['#5a9ae0', '#f0faff'], spark: [0.75, 0.9, 1], fx: 'frost', where: 'Frostcrown: Frostmere’s frozen shore' },
  hollow: { label: 'Hollow Scythe', who: 'kore', kind: 'scythe', model: 'hollow', region: 11, power: 2.9, trail: ['#20083a', '#d070ff'], spark: [0.85, 0.5, 1], fx: 'void', where: 'the Heartisle: the root under the keep' },
};
export const KNIVES = Object.keys(BLADES).filter(k => BLADES[k].who === 'io');
export const KORE_BLADES = Object.keys(BLADES).filter(k => BLADES[k].who === 'kore');

// The rules' gear (game/src/rules/data/gear.json) -> the blade model that shows when a witch wears it. When her blade
// changes in the rules (equip or weave): blades.setBlade(w, GEAR_BLADE[gearId]). Gear the rules don't list yet keeps
// its catalogue name (bogoak, acorn, reaper, seaglass, frost, firstcrescent, hollow).
export const GEAR_BLADE = {
  crescentKnife: 'herbknife', moonsilverKnife: 'moonsilver', cinderCrescent: 'cinder', heronBillKnife: 'heronbill', tideCrescent: 'tide',
  sunBronzeKnife: 'sunbronze', glassKnife: 'glass', noonCrescent: 'noon',
  sickle: 'sickle', briarSickle: 'briar', ossuaryScythe: 'scythe', wolfToothScythe: 'wolftooth', antlerScythe: 'antler',
};
export const bladeForGear = id => GEAR_BLADE[id] || (BLADES[id] ? id : null);
