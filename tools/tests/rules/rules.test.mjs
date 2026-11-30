// The growth rules' tests. Each test sets up a fresh game, does something a player would do, and checks the result.
import * as R from '../../../game/src/rules/index.js';

export const tests = [], numbers = [];
const test = (name, fn) => tests.push([name, fn]);
const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const low = () => 0, high = () => 0.999999;           // the lowest and highest dice rolls
const fresh = () => R.newGame();
const levelUp = (st, pieces) => { st.xp = Math.max(st.xp, R.xpFor(st.level + 1)); const r = R.buildAltar(st, pieces); ok(r.ok, (r.problems || []).join(' ')); return r; };

// ------------------------------------------------------------------ the tables
test('the data tables all point at things that exist', () => {
  eq(R.checkData(), [], 'problems in the tables');
  ok(Object.keys(R.D.gear).length >= 8, 'at least 8 gear pieces');
  ok(Object.keys(R.D.abilities).length >= 12, 'at least 12 abilities');
  ok(Object.keys(R.D.recipes).length >= 3, 'at least 3 weaving recipes');
  ok(R.WHO.every(w => Object.values(R.D.abilities).some(a => a.learn?.[w])), 'both witches have abilities to learn');
});

test('a new hat added to the tables works with no code change', () => {
  R.addData('abilities', { foxTrot: { name: 'Fox Trot', kind: 'passive', cost: 2, effect: { reach: 1.2 }, learn: { kore: 20 } } });
  R.addData('gear', { foxHood: { name: 'Fox Hood', slot: 'hat', stats: { ward: 1, resolve: 1 }, abilities: ['foxTrot'] } });
  eq(R.checkData(), [], 'problems after adding the hat');
  const st = fresh(); R.addGear(st, 'foxHood');
  ok(R.equip(st, 'kore', 'foxHood').ok, 'Kore can wear it');
  ok(R.canUse(st, 'kore', 'foxTrot'), 'its ability works at once');
  eq(R.stats(st, 'kore').resolve, 6, 'its Resolve counts');
  delete R.D.gear.foxHood; delete R.D.abilities.foxTrot;
});

// ------------------------------------------------------------------ gear teaches abilities
test('gear gives its abilities at once, only to the witch who can learn them', () => {
  const st = fresh(); R.addGear(st, 'owlHat'); R.addGear(st, 'moonsilverKnife');
  const io = R.equip(st, 'io', 'owlHat');
  eq(io.gained.sort(), ['eagerHands', 'moonTithe'], 'Io gains both of the hat\'s abilities');
  const k = R.equip(st, 'kore', 'moonsilverKnife');
  eq(k.gained, ['wakenBlade'], 'Kore gains Waken the Blade but not Io\'s Tidewhisper');
  ok(!R.canUse(st, 'kore', 'tidewhisper'), 'Kore cannot use Tidewhisper');
  eq(st.bag, { wideBrim: 1, sickle: 1 }, 'the swapped-out pieces went back to the bag');
});

test('learned abilities stay after taking gear off; unlearned ones go', () => {
  const st = fresh();
  for (let i = 0; i < 3; i++) R.award(st, 'calmBeast', 'io');
  ok(!R.isLearned(st, 'io', 'emberleaf'), 'Emberleaf not learned at 30 of 40');
  const r = R.award(st, 'calmBeast', 'io');
  eq(r.learned.io.sort(), ['emberleaf', 'greenHands'], 'Emberleaf and Green Hands learned at 40');
  R.addGear(st, 'owlHat'); R.equip(st, 'io', 'owlHat');          // wide-brim hat off, owl hat on
  ok(R.canUse(st, 'io', 'greenHands'), 'Green Hands stays after the wide-brim hat comes off');
  ok(R.canUse(st, 'io', 'eagerHands'), 'Eager Hands usable while the owl hat is worn');
  const off = R.unequip(st, 'io', 'hat');
  eq(off.lost.sort(), ['eagerHands', 'moonTithe'], 'only the unlearned abilities are lost');
  R.unequip(st, 'io', 'blade');
  ok(R.canUse(st, 'io', 'emberleaf'), 'Emberleaf stays with no blade worn');
});

test('XP fills each witch\'s learning on her own, at her own pace', () => {
  const st = fresh(); R.addGear(st, 'boneBangle', 2);
  R.equip(st, 'io', 'boneBangle'); R.equip(st, 'kore', 'boneBangle');
  R.award(st, 40, 'io');
  ok(R.isLearned(st, 'io', 'rootsnare'), 'Io learns Rootsnare at 40');
  eq(st.witches.kore.progress, {}, 'XP given to Io alone teaches Kore nothing');
  eq(st.xp, 40, 'but it counts toward the shared level');
  R.award(st, 40, 'kore');
  ok(!R.isLearned(st, 'kore', 'rootsnare'), 'Kore needs 60 for Rootsnare, so not yet at 40');
  eq(R.learning(st, 'kore').find(a => a.id === 'rootsnare').have, 40, 'Kore is 40 of 60 along');
});

test('the doubling passive (Eager Hands) doubles learning, not level XP', () => {
  const st = fresh(); R.addGear(st, 'owlHat', 2); R.equip(st, 'io', 'owlHat'); R.equip(st, 'kore', 'owlHat');
  ok(R.setPassive(st, 'io', 'eagerHands').ok, 'Io switches Eager Hands on');
  R.award(st, 10);
  eq(st.witches.io.progress.moonTithe, 20, 'Io: 10 XP counts as 20 toward Moon\'s Tithe');
  eq(st.witches.kore.progress.moonTithe, 10, 'Kore (passive off): 10 counts as 10');
  eq(st.xp, 10, 'level XP is not doubled');
});

// ------------------------------------------------------------------ passives and candles
test('the candle budget refuses going over', () => {
  const st = fresh(); R.addGear(st, 'owlHat'); R.addGear(st, 'mothRobe'); R.equip(st, 'io', 'owlHat'); R.equip(st, 'io', 'mothRobe');
  eq(R.candles(st, 'io'), { have: 4, used: 0, free: 4 }, 'Io starts with 4 flames');
  ok(R.setPassive(st, 'io', 'eagerHands').ok, 'Eager Hands (3) fits');
  const no = R.setPassive(st, 'io', 'moonTithe');
  ok(!no.ok && /needs 4 flames; only 1/.test(no.problems[0]), 'Moon\'s Tithe (4) refused with 1 free');
  ok(!R.setPassive(st, 'io', 'evergreen').ok, 'Evergreen (11) refused');
  levelUp(st, [{ kind: 'candle' }, { kind: 'candle' }]);
  eq(R.candles(st, 'io').have, 8, 'two candles on the new altar: 8 flames');
  eq(R.candles(st, 'kore').have, 8, 'the altar is both witches\': Kore has 8 too');
  ok(R.setPassive(st, 'io', 'moonTithe').ok, 'now Moon\'s Tithe fits (3 + 4 = 7 of 8)');
  ok(R.candles(st, 'io').used <= R.candles(st, 'io').have, 'never over budget');
});

test('a passive from gear switches off (and frees its candles) when the gear comes off unlearned', () => {
  const st = fresh(); R.addGear(st, 'owlHat'); R.equip(st, 'io', 'owlHat'); R.setPassive(st, 'io', 'eagerHands');
  R.unequip(st, 'io', 'hat');
  eq(R.candles(st, 'io').used, 0, 'candles freed');
  eq(R.activePassives(st, 'io'), [], 'no passive left on');
});

test('a sleeping effect stays asleep until its passive is on', () => {
  const st = fresh(); R.addGear(st, 'briarSickle'); R.equip(st, 'kore', 'briarSickle');
  for (let i = 0; i < 20; i++) ok(!R.bladeHit(st, 'kore', 'stag', { rng: low }).status, 'no drowsy sap without the passive, even on the luckiest roll');
  ok(R.setPassive(st, 'kore', 'wakenBlade').ok, 'Kore switches Waken the Blade on');
  eq(R.bladeHit(st, 'kore', 'stag', { rng: low }).status?.id, 'drowsy', 'now the sap can strike');
  ok(!R.bladeHit(st, 'kore', 'stag', { rng: high }).status, 'and still only by chance (30%)');
  R.setPassive(st, 'kore', 'wakenBlade', false);
  eq(R.bladeHit(st, 'kore', 'stag', { move: 'thornWaltz', rng: low }).status?.id, 'drowsy', 'Thorn Waltz wakes it by itself');
});

// ------------------------------------------------------------------ damage and elements
test('element boost and absorb both work', () => {
  const st = fresh();
  const plain = R.spellHit(st, 'io', 'emberleaf', 'stag', { rng: low });
  eq(plain.damage, 36, 'Emberleaf on a Rot-Stag (weak to Ember): (9-3) x 4 x 1.5');
  R.addGear(st, 'emberBangle'); R.equip(st, 'io', 'emberBangle');
  eq(R.spellHit(st, 'io', 'emberleaf', 'stag', { rng: low }).damage, 54, 'with the Ember Bangle\'s boost: x1.5 again');
  R.addGear(st, 'boneBangle'); R.equip(st, 'io', 'boneBangle');
  eq(R.spellHit(st, 'io', 'rootsnare', 'cap', { rng: low }).damage, -16, 'Rootsnare on a Glowcap (absorbs Root) heals it: -16');
  R.addGear(st, 'ashCloak'); R.equip(st, 'io', 'ashCloak'); st.witches.io.light = 50;
  eq(R.hurt(st, 'io', 20, { element: 'Ember' }).healed, 20, 'Io in the Ash Cloak drinks a 20 Ember hit');
  eq(R.hurt(st, 'io', 20, { element: 'Tide' }).taken, 24, 'and takes Tide harder (20 x 1.5, softened by guard 6)');
});

test('the Hearthheart passive boosts Ember without the bangle', () => {
  const st = fresh(); st.witches.io.learned.push('hearthheart'); st.altars.push({ level: 2, pieces: [{ kind: 'candle' }] });
  ok(R.setPassive(st, 'io', 'hearthheart').ok, 'Hearthheart on');
  eq(R.spellHit(st, 'io', 'emberleaf', 'stag', { rng: low }).damage, 54, 'boosted like the bangle');
});

test('home valley: a corrupted beast calms in 3 to 6 small spells', () => {
  const st = fresh();
  for (const [id, foe] of Object.entries(R.D.foes)) {
    if (foe.kind !== 'beast') continue;
    for (const [who, spell] of [['io', 'starbolt'], ['kore', 'jestSparks']]) {
      const most = R.spellHit(st, who, spell, id, { rng: high }).damage, least = R.spellHit(st, who, spell, id, { rng: low }).damage;
      const fewest = Math.ceil(foe.curse / most), mostCasts = Math.ceil(foe.curse / least);
      ok(fewest >= 3 && mostCasts <= 6, `${foe.name} by ${spell}: ${fewest} to ${mostCasts} casts`);
      numbers.push(`${foe.name} (curse ${foe.curse}) by ${R.D.abilities[spell].name}: ${least}${least !== most ? '-' + most : ''} a cast, calms in ${fewest === mostCasts ? fewest : fewest + '-' + mostCasts}`);
    }
  }
  for (const id of Object.keys(R.D.foes)) if (R.D.foes[id].kind === 'beast') for (const w of R.WHO) {
    eq(R.vsGnaw(w, id, 'spells'), 1, `${w}'s Gnaw bonus never touches a beast (${id})`); eq(R.vsGnaw(w, id, 'blades'), 1, `nor her blade (${id})`);
  }
});

// ------------------------------------------------------------------ the Gnaw: Chris's word (Nov 29)
// "Both do far more damage to the entities that are fought, and Kore's power is seriously, extremely strong."
// The game's own numbers on a Blight Wraith (main.js, ults.js, blades/attacks.js), which the rules must at least match:
const GAME = { starbolt: 20, spark: 8, ioEvery: 0.32, koreEvery: 0.42, lunara: 450, sealedFate: 270, io: { quick: 16, heavy: 52 }, kore: { quick: 22, heavy: 84 } };
const mid = () => 0.5;
test('the Gnaw: both witches hit a Blight Wraith at least as hard as the game does, and harder than before', () => {
  const st = fresh();
  const bolt = R.spellHit(st, 'io', 'starbolt', 'wraith', { rng: low }), sparks = R.spellHit(st, 'kore', 'jestSparks', 'wraith', { rng: low });
  ok(bolt.damage >= GAME.starbolt, `Io's Starbolt ${bolt.damage} (the game: ${GAME.starbolt})`);
  ok(sparks.hits.every(h => h >= GAME.spark), `each of Kore's Jest Sparks ${sparks.hits.join(', ')} (the game: ${GAME.spark})`);
  ok(bolt.damage >= GAME.starbolt * 1.4 && sparks.damage >= GAME.spark * 3 * 2.4, 'far harder: Starbolt half again the game\'s, Jest Sparks well over twice');
  const lun = R.spellHit(st, 'io', 'lunara', 'wraith', { rng: low }).damage, seal = R.spellHit(st, 'kore', 'sealedFate', 'wraith', { rng: low }).damage;
  ok(lun >= GAME.lunara, `Lunara's Answer ${lun} (the game: about ${GAME.lunara})`);
  ok(seal >= GAME.sealedFate * 2, `Sealed Fate ${seal} (the game: about ${GAME.sealedFate})`);
  for (const w of R.WHO) for (const move of ['quick', 'heavy']) {
    const d = R.bladeHit(st, w, 'wraith', { move, rng: mid }).damage;
    ok(d >= GAME[w][move], `${w}'s ${move} blade ${d} (the game: ${GAME[w][move]})`);
  }
  // the helpers main.js uses: never below the game's own number, and the same as the rules
  eq(R.boltPower(st, 'io', 'starbolt', 'wraith', GAME.starbolt), bolt.damage, 'boltPower gives the rules\' Starbolt');
  ok(R.greatScale(st, 'kore', 'wraith', GAME.sealedFate) > 2, 'greatScale lifts Sealed Fate\'s 58 a second');
  ok(R.bladeScale(st, 'io', 'stag', 999) === 1, 'the helpers never go below the game\'s number');
});

test('the Gnaw: Kore is clearly the stronger, by the cast, by the second, in her great ritual and with her blade', () => {
  const st = fresh();
  const io = R.spellHit(st, 'io', 'starbolt', 'wraith', { rng: low }).damage, kore = R.spellHit(st, 'kore', 'jestSparks', 'wraith', { rng: low }).damage;
  ok(kore >= io * 1.8, `a cast: Kore ${kore}, Io ${io}`);
  const ioS = io / GAME.ioEvery, koreS = kore / GAME.koreEvery;
  ok(koreS >= ioS * 1.4, `a second of casting: Kore ${Math.round(koreS)}, Io ${Math.round(ioS)}`);
  const lun = R.spellHit(st, 'io', 'lunara', 'wraith', { rng: low }).damage, seal = R.spellHit(st, 'kore', 'sealedFate', 'wraith', { rng: low }).damage;
  ok(seal >= lun * 1.3, `great rituals: Sealed Fate ${seal}, Lunara ${lun}`);
  for (const move of ['quick', 'heavy']) {
    const i = R.bladeHit(st, 'io', 'wraith', { move, rng: mid }).damage, k = R.bladeHit(st, 'kore', 'wraith', { move, rng: mid }).damage;
    ok(k >= i * 2, `${move} blade: Kore ${k}, Io ${i}`);
  }
  st.witches.io.witching.gauge = st.witches.kore.witching.gauge = 100; R.startWitching(st, 'io'); R.startWitching(st, 'kore');
  const fp = R.spellHit(st, 'io', 'lunara', 'wraith', { rng: low }).damage, cc = R.spellHit(st, 'kore', 'sealedFate', 'wraith', { rng: low }).damage;
  ok(cc >= R.D.foes.wraith.curse, `Curtain Call (${cc}) cuts a Blight Wraith (${R.D.foes.wraith.curse}) loose in one`);
  ok(fp > lun && cc > fp, `in the Witching Hour: full prayer ${fp}, Curtain Call ${cc}`);
  const t = s => Math.ceil(R.D.foes.wraith.curse / s * 10) / 10;
  numbers.push(`Blight Wraith (${R.D.foes.wraith.curse}), small spells alone: Io ${io} a cast, ${t(ioS)} s of casting; Kore ${kore} a cast, ${t(koreS)} s (the game before: ${t(GAME.starbolt / GAME.ioEvery)} s and ${t(GAME.spark * 3 / GAME.koreEvery)} s)`);
  numbers.push(`Great rituals on it: Lunara ${lun}, Sealed Fate ${seal}; in the Witching Hour full prayer ${fp}, Curtain Call ${cc}`);
});

test('Kindred: when one witch faints, the other\'s Witching Hour fills by half', () => {
  const st = fresh(); R.addGear(st, 'antlerBangle'); ok(R.equip(st, 'kore', 'antlerBangle').ok, 'Kore wears the Antler Bangle');
  levelUp(st, [{ kind: 'candle' }, { kind: 'candle' }, { kind: 'jar' }, { kind: 'bone' }]);
  ok(R.setPassive(st, 'kore', 'kindred', true).ok, 'she lights Kindred (6 flames)');
  st.witches.kore.witching.gauge = 20;
  const r = R.hurt(st, 'io', 999);
  ok(r.fainted, 'Io faints');
  eq(r.kindred, { kore: 50 }, 'Kindred answers');
  eq(st.witches.kore.witching.gauge, 70, 'Kore\'s Hour goes from 20% to 70%');
  R.revive(st, 'io'); const ioBefore = st.witches.io.witching.gauge, k = R.hurt(st, 'kore', 999);
  ok(k.fainted && !k.kindred && st.witches.io.witching.gauge === ioBefore, 'Io has not lit Kindred, so Kore fainting does nothing for her');
  const st2 = fresh(); st2.witches.kore.witching.gauge = 20; R.hurt(st2, 'io', 999);
  eq(st2.witches.kore.witching.gauge, 20, 'without Kindred, nothing');
});

test('blades: the same math with strength; heavy swings hit harder; Io can miss, Kore never does', () => {
  const st = fresh();
  const q = R.bladeHit(st, 'kore', 'stag', { rng: () => 0.5 }), h = R.bladeHit(st, 'kore', 'stag', { move: 'heavy', rng: () => 0.5 });
  eq(q.damage, 24, 'Kore quick strike: (8-2) x 4');
  eq(h.damage, 52, 'heavy swing: x2.2');
  eq(R.bladeHit(st, 'io', 'stag', { rng: low }).hit, false, 'Io misses on the unluckiest roll');
  eq(R.bladeHit(st, 'kore', 'stag', { rng: low }).hit, true, 'Kore never misses');
  eq(R.foesPrefer(st), 'kore', 'foes go for Kore');
  R.hurt(st, 'kore', 999);
  eq(R.foesPrefer(st), 'io', 'until she faints');
  numbers.push(`Blades at level 1 on a Rot-Stag: Io quick ${R.bladeHit(st, 'io', 'stag', { rng: () => 0.5 }).damage}, Kore quick ${q.damage}, Kore heavy ${h.damage}`);
});

// ------------------------------------------------------------------ the two witches together
test('the two-witch combo appears and disappears as Io is silenced or faints', () => {
  const st = fresh();
  eq(R.comboOptions(st).map(o => o.element).sort(), ['Ember', 'Moon'], 'Kore\'s blade can carry Io\'s Moon (Starbolt) and Ember (Emberleaf, from her knife)');
  const edge = R.comboStrike(st, 'emberleaf', 'stag', { rng: low });
  ok(edge.ok && edge.element === 'Ember' && edge.damage > R.bladeHit(st, 'kore', 'stag', { rng: low }).damage, 'an Ember edge hits a Rot-Stag harder than a plain strike');
  R.addStatus(st, 'io', 'silenced');
  eq(R.comboOptions(st), [], 'Io silenced: gone');
  ok(!R.comboStrike(st, 'emberleaf', 'stag').ok, 'and cannot be used');
  R.tick(st, 9);
  eq(R.comboOptions(st).length, 2, 'silence wears off (8 s): back');
  R.hurt(st, 'io', 999);
  eq(R.comboOptions(st), [], 'Io faints: gone');
  R.revive(st, 'io');
  eq(R.comboOptions(st).length, 2, 'Io back on her feet: back');
});

// ------------------------------------------------------------------ laying gear on an altar
test('weaving warns about unlearned abilities before using anything up', () => {
  const st = fresh(); R.addGear(st, 'crescentKnife'); R.addGear(st, 'emberBangle');
  const w = R.weave(st, 'cinder');
  ok(!w.ok && w.needsConfirm, 'stops to ask');
  eq(w.warnings.map(x => x.name).sort(), ['Io: Emberleaf', 'Io: Hearthheart', 'Kore: Hearthheart'], 'the warning list');
  eq(st.bag, { crescentKnife: 1, emberBangle: 1 }, 'nothing used up yet');
  const y = R.weave(st, 'cinder', { confirm: true });
  ok(y.ok && y.made === 'cinderCrescent', 'with a yes, it weaves the Cinder Crescent');
  eq(st.bag, { cinderCrescent: 1 }, 'the two pieces became one');
  eq(R.weave(st, 'cinder').ok, false, 'cannot weave again without the pieces');
});

test('a fully learned piece laid on an altar gives a small lasting bonus', () => {
  const st = fresh(); R.addGear(st, 'rabbitTooth');
  ok(!R.offer(st, 'kore', 'rabbitTooth').ok, 'refused while Long Reach is unlearned');
  st.witches.io.learned.push('longReach'); st.witches.kore.learned.push('longReach');
  ok(R.fullyLearned(st, 'rabbitTooth'), 'both witches learned it');
  const s0 = R.stats(st, 'kore').strength, r = R.offer(st, 'kore', 'rabbitTooth');
  ok(r.ok, 'laid on Kore\'s altar');
  eq(R.stats(st, 'kore').strength, s0 + 1, 'Kore keeps +1 strength for good');
  ok(!st.bag.rabbitTooth, 'the piece is used up');
});

// ------------------------------------------------------------------ Witching Hour and Resolve
test('the Witching Hour fills at the target pace and changes each witch', () => {
  // an ordinary fight: three beasts calmed, three hits that cost her about a third of her light
  const ordinary = (st, who) => {
    const max = R.stats(st, who).light;
    for (let i = 0; i < 3; i++) R.hurt(st, who, Math.round(max / 9));
    for (let i = 0; i < 3; i++) R.witchingFrom(st, 'calm', who);
    st.witches[who].light = max;
  };
  for (const who of R.WHO) {
    const st = fresh(); let fights = 0;
    while (st.witches[who].witching.gauge < 100 && fights < 10) { ordinary(st, who); fights++; }
    const one = fresh(); ordinary(one, who); const pct = one.witches[who].witching.gauge;
    ok(pct >= 28 && pct <= 50, `${who}: one ordinary fight fills ${Math.round(pct)}% (want 28 to 50)`);
    ok(fights >= 2 && fights <= 4, `${who}: full after ${fights} ordinary fights (want 2 or 3, finishing in the next)`);
    numbers.push(`Witching Hour, ${R.D.witches[who].name}: one ordinary fight fills ${Math.round(pct)}%, so it is full during fight ${fights}`);
    // one very rough fight: she loses one and a half times her light (with mending), a Wraith's 4 threads, 2 beasts
    const st3 = fresh(), max = R.stats(st3, who).light; let lost = 0;
    while (lost < max * 1.5) { lost += R.hurt(st3, who, 15).taken; if (st3.witches[who].light < 30) st3.witches[who].light = max; }
    for (let i = 0; i < 4; i++) R.witchingFrom(st3, 'thread', who); R.witchingFrom(st3, 'calm', who); R.witchingFrom(st3, 'calm', who);
    ok(st3.witches[who].witching.gauge >= 100, `${who}: one very rough fight fills it (${Math.round(st3.witches[who].witching.gauge)}%)`);
  }
  const st = fresh();
  ok(!R.startWitching(st, 'io').ok, 'cannot start it before it is full');
  st.witches.io.witching.gauge = 100; st.witches.kore.witching.gauge = 100;
  const before = R.spellHit(st, 'io', 'starbolt', 'stag', { rng: low }).damage;
  ok(R.startWitching(st, 'io').ok && R.startWitching(st, 'kore').ok, 'the player starts it when full');
  eq(R.spellHit(st, 'io', 'starbolt', 'stag', { rng: low }).damage, Math.floor(before * 1.3), 'spells are stronger (x1.3)');
  eq(R.castAs(st, 'io', 'lunara'), 'lunaraFullPrayer', 'Io: Lunara becomes a full prayer');
  eq(R.castAs(st, 'kore', 'sealedFate'), 'curtainCall', 'Kore: Sealed Fate becomes Curtain Call');
  ok(R.heal(st, 'io', 'moonwell', { rng: low }).calms > 0, 'Io\'s heals also calm');
  eq(R.witchingNow(st, 'kore').healsCalm, false, 'Kore\'s change is her own');
  ok(R.spellHit(st, 'kore', 'sealedFate', 'wraith', { rng: low }).ability === 'curtainCall', 'casting Sealed Fate throws Curtain Call');
  let t = 0; while (st.witches.io.witching.active) { R.tick(st, 0.5); t += 0.5; }
  eq(t, 20, 'it runs 20 seconds at the starting Resolve');
  numbers.push(`Witching Hour: runs ${t} s at the starting Resolve`);
});

test('Resolve sets how long effects last and how fast the Witching Hour moves', () => {
  const st = fresh(); R.addGear(st, 'boneBangle'); R.addGear(st, 'moonLocket');
  const silence0 = R.statusSeconds(st, 'silenced', { onWho: 'io' }), snare0 = R.statusSeconds(st, 'snared', { byWho: 'io' });
  R.equip(st, 'io', 'boneBangle'); R.equip(st, 'io', 'moonLocket');       // Resolve 5 -> 8
  eq(R.stats(st, 'io').resolve, 8, 'Resolve 8');
  ok(R.statusSeconds(st, 'silenced', { onWho: 'io' }) < silence0, 'silence on her wears off sooner');
  ok(R.statusSeconds(st, 'snared', { byWho: 'io' }) > snare0, 'her snare on a foe lasts longer');
  const a = fresh(); R.witchingFrom(a, 'calm', 'io'); R.witchingFrom(st, 'calm', 'io');
  ok(st.witches.io.witching.gauge > a.witches.io.witching.gauge, 'the Witching Hour fills faster');
  numbers.push(`Resolve 5 -> 8: silence on Io ${silence0.toFixed(1)} s -> ${R.statusSeconds(st, 'silenced', { onWho: 'io' }).toFixed(1)} s; her snare ${snare0.toFixed(1)} s -> ${R.statusSeconds(st, 'snared', { byWho: 'io' }).toFixed(1)} s`);
  st.witches.io.learned.push('hushWard'); st.altars.push({ level: 2, pieces: [{ kind: 'candle' }] });
  R.setPassive(st, 'io', 'hushWard');
  ok(R.addStatus(st, 'io', 'silenced').immune, 'Unquiet Tongue: nothing can silence her');
});

// ------------------------------------------------------------------ levelling up by building an altar
test('the witches build one altar together; its pieces give the expected growth, wherever they sit', () => {
  const st = fresh(), s0 = { io: R.stats(st, 'io'), kore: R.stats(st, 'kore') };
  ok(!R.buildAltar(st, [{ kind: 'candle' }]).ok, 'no altar before 60 XP');
  R.award(st, 60);
  ok(R.levelReady(st), 'level 2 is ready at 60 XP');
  eq(R.nextLevel(st).altar, { pieces: 4, candles: 2, fine: false }, 'the level-2 altar holds 4 pieces, 2 of them candles');
  ok(!R.checkAltar(st, [1, 2, 3, 4, 5].map(() => ({ kind: 'jar' }))).ok, '5 pieces refused');
  ok(!R.checkAltar(st, [{ kind: 'skull' }]).ok, 'a finer piece (skull) refused before level 4');
  ok(!R.checkAltar(st, [{ kind: 'candle' }, { kind: 'candle' }, { kind: 'candle' }]).ok, '3 candles refused');
  const twin = R.newGame(); R.award(twin, 60);
  const r = R.buildAltar(st, [{ kind: 'candle', x: 0, y: 0 }, { kind: 'jar', x: 1, y: 0 }, { kind: 'crystal', x: 0, y: 1 }, { kind: 'bone', x: 1, y: 1 }]);
  R.buildAltar(twin, [{ kind: 'bone', x: 9, y: 4 }, { kind: 'crystal', x: 2, y: 7 }, { kind: 'jar', x: 5, y: 5 }, { kind: 'candle', x: 3, y: 3 }]);
  ok(r.ok && r.level === 2, 'both witches are level 2');
  eq(st.altars.length, 1, 'one altar, not two');
  for (const w of R.WHO) {
    const s1 = R.stats(st, w);
    eq([s1.flames - s0[w].flames, s1.light - s0[w].light, s1.magic - s0[w].magic, s1.resolve - s0[w].resolve], [2, 6, 1, 1], `${w}: candle +2 flames, jar +6 light, crystal +1 magic, bone +1 Resolve`);
    eq(R.stats(twin, w), s1, `${w}: the same kinds in other spots give the same growth`);
    eq(st.witches[w].light, s1.light, `${w}: building the altar is a rest, light full`);
  }
  for (let L = 3; L <= 3; L++) levelUp(st, [{ kind: 'herb' }]);
  st.xp = 99999;
  ok(R.checkAltar(st, [{ kind: 'skull' }]).ok, 'finer pieces allowed for the level-4 altar');
});

test('worn gear leaves a small mark on growth', () => {
  const st = fresh(); R.addGear(st, 'owlHat'); R.equip(st, 'io', 'owlHat');
  const m0 = R.stats(st, 'io').magic;
  for (let i = 0; i < 7; i++) levelUp(st, []);
  R.unequip(st, 'io', 'hat');
  eq(R.stats(st, 'io').magic, m0 - 1, 'after 7 levels in the owl hat: not yet');
  R.equip(st, 'io', 'owlHat'); levelUp(st, []); R.unequip(st, 'io', 'hat');
  eq(R.stats(st, 'io').magic, m0, 'after 8: +1 magic kept for good (hat +1 x 1/8 per level)');
});

test('XP levels: 60, 180, 360, 600 ... and the deeds\' XP', () => {
  eq([2, 3, 4, 5, 10].map(R.xpFor), [60, 180, 360, 600, 2700], 'XP for levels 2, 3, 4, 5, 10');
  const st = fresh(); R.award(st, 'solveRite');
  eq(st.xp, 30, 'a rite gives 30 to the shared total');
  numbers.push(`Levels: 2 at ${R.xpFor(2)} XP, 3 at ${R.xpFor(3)}, 4 at ${R.xpFor(4)}, 5 at ${R.xpFor(5)}, 10 at ${R.xpFor(10)}`);
});

// ------------------------------------------------------------------ saving
test('save and load round-trip', () => {
  const st = fresh(); R.addGear(st, 'owlHat'); R.addGear(st, 'briarSickle'); R.addGear(st, 'mothRobe');
  R.equip(st, 'io', 'owlHat'); R.equip(st, 'kore', 'briarSickle');
  R.award(st, 'solveRite'); R.award(st, 'calmBeast'); R.setPassive(st, 'io', 'eagerHands'); R.award(st, 'findPlace');
  levelUp(st, [{ kind: 'candle', x: 1, y: 2 }, { kind: 'crystal' }]); R.hurt(st, 'kore', 30); R.addStatus(st, 'kore', 'cursed');
  R.witchingFrom(st, 'calm');
  const text = JSON.stringify(R.save(st));
  const { st: back, problems } = R.load(JSON.parse(text));
  eq(problems, [], 'no problems loading');
  eq(R.save(back), R.save(st), 'everything comes back the same');
  for (const w of R.WHO) eq(R.stats(back, w), R.stats(st, w), `${w}'s numbers match`);
  R.award(back, 10); R.award(st, 10);
  eq(R.save(back), R.save(st), 'and keeps growing the same way after loading');
  eq(R.load(null).st, R.newGame(), 'nothing stored: a new game');
  const odd = R.save(st); odd.bag.lostThing = 1; odd.witches.io.worn.charm = 'goneCharm';
  eq(R.load(odd).problems.length, 2, 'gear that no longer exists is dropped, with a note');
  numbers.push(`A saved game is ${text.length} characters`);
});

test('a save from the first version (one altar per witch) still loads', () => {
  const old = { v: 1, bag: { owlHat: 1 }, witches: {
    io: { xp: 200, level: 3, altars: [{ level: 2, pieces: [{ kind: 'candle' }] }, { level: 3, pieces: [{ kind: 'jar' }] }], learned: ['emberleaf'] },
    kore: { xp: 200, level: 2, altars: [{ level: 2, pieces: [{ kind: 'bone' }] }] } } };
  const { st } = R.load(old);
  eq([st.xp, st.level, st.altars.length], [200, 3, 2], 'the furthest-along witch\'s XP, level and altars become the shared ones');
  ok(R.isLearned(st, 'io', 'emberleaf'), 'learned abilities kept');
  eq(R.candles(st, 'kore').have, 6, 'the shared altar\'s candle counts for Kore too');
});
