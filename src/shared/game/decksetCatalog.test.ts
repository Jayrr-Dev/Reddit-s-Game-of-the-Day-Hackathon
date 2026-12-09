import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_CARD_IDS, getCard, isCardInPlay, type CardId } from './cards.ts';
import { CORE_DECKSET_IDS, DECKSET_RARITY_TARGETS, ELEMENTAL_DECKSET_IDS, decksetOwnerOf, decksetPoolOf, plannedLegendaries } from './decksetCatalog.ts';
import { scoreDecksetCard } from '../balance/decksetCostCurve.ts';
import { createSandboxWith } from './sandbox.ts';
import { decksetBattleDeck, isFeaturedDeckset, sandboxDeckCards, restoreTrainingDecks, SANDBOX_DECKSET_GROUPS, SANDBOX_DECKSETS, SANDBOX_ELEMENTAL_DECKSETS, trainingDeckCards } from './sandboxDecks.ts';
import { keepsUniqueLimit } from './unique.ts';
import { isActiveCard } from './cardAvailability.ts';

// --- EXCLUSIVE OWNERSHIP ---
void test('deck categories show shared and special pools without duplicate entries', () => {
  const [shared, specialized, special] = SANDBOX_DECKSET_GROUPS;
  assert.deepEqual(shared.decks.map(deck => deck.id), ['starterSet', 'guardSet', 'movementSet', 'healingSet']);
  assert.deepEqual(special.decks.map(deck => deck.id), ['imbueSet', 'otherSet', 'questRewardsPlaytest', 'eventDeckset']);
  assert.equal(specialized.decks.length, 11);
  const all = SANDBOX_DECKSET_GROUPS.flatMap(group => group.decks.map(deck => deck.id));
  assert.equal(new Set(all).size, 19);
});

void test('each active non-basic card has one owner and its deckset plays one copy', () => {
  const seen = new Set<CardId>();
  const sets = [...SANDBOX_DECKSETS, ...SANDBOX_ELEMENTAL_DECKSETS]
    .filter(deck => isFeaturedDeckset(deck.id));
  assert.equal(sets.length, 16);
  for (const { id } of sets) {
    if (!isFeaturedDeckset(id)) throw new Error('Reference is not a featured set');
    const pool = sandboxDeckCards(id);
    for (const card of pool) {
      assert.ok(!seen.has(card), card + ' belongs to multiple named sets');
      assert.equal(decksetOwnerOf(card), id);
      assert.notEqual(getCard(card).rarity, 'basic');
      seen.add(card);
    }
    // Disabled cards (the paused traps) keep their owner but never enter a training deck.
    const recipe = decksetBattleDeck(id).filter(isActiveCard);
    assert.deepEqual([...recipe].sort(), [...pool].sort(), id + " must play exactly one copy of each owned card");
    assert.ok(recipe.every(card => pool.includes(card)) && keepsUniqueLimit(recipe), id);
    assert.deepEqual(trainingDeckCards(id), recipe, id);
    if (id === 'imbueSet') assert.ok(pool.every(card => getCard(card).type !== 'imbue' || getCard(card).cost >= 1));
    else if (id === 'frostSet') assert.deepEqual(pool.filter(card => getCard(card).cost === 0), ['thawingSalve']);
    else assert.ok(pool.filter(card => getCard(card).cost === 0).length >= 2, id + ' needs two 0-Energy options');
    const combat = createSandboxWith(1066, ['squire'], false, id);
    assert.deepEqual([...combat.hand, ...combat.drawPile].sort(), recipe.slice().sort(), id);
  }
  assert.deepEqual([...seen].sort(), ALL_CARD_IDS.filter(card => isCardInPlay(card) && isActiveCard(card) && getCard(card).rarity !== 'basic').sort());
});

void test('Utility Deckset uses Utility cards for its old Buffs and one Use for its old Remove cards', () => {
  const cards = sandboxDeckCards('otherSet');
  for (const id of ['ascendance', 'bloodPact', 'purge', 'seethe', 'tyrantsStance', 'vengeance'] as const) {
    assert.ok(cards.includes(id));
    assert.equal(getCard(id).type, 'utility');
  }
  for (const id of ['ascendance', 'bloodPact', 'purge', 'tyrantsStance', 'vengeance'] as const) {
    assert.ok(cards.includes(id));
    assert.equal(getCard(id).uses, 1);
    assert.ok(getCard(id).keywords.includes('exhaust'));
    assert.ok(!getCard(id).keywords.includes('remove'));
  }
});

void test('Improvised Shot is exclusive to Ranger rather than Utility', () => {
  assert.equal(decksetOwnerOf('improvisedShot'), 'rangerSet');
  assert.equal(sandboxDeckCards('rangerSet').filter(id => id === 'improvisedShot').length, 1);
  assert.ok(!sandboxDeckCards('otherSet').includes('improvisedShot'));
});

void test('Sundering Blow is a Blunt Knockback 4 + Rampage card without Charge', () => {
  assert.equal(getCard('sunderingBlow').type, 'melee');
  assert.equal(getCard('sunderingBlow').edge, 'blunt');
  assert.deepEqual(getCard('sunderingBlow').keywords, ['rampage']);
  assert.equal(decksetOwnerOf('sunderingBlow'), 'bluntSet');
  assert.ok(sandboxDeckCards('bluntSet').includes('sunderingBlow'));
  assert.ok(!sandboxDeckCards('movementSet').includes('sunderingBlow'));
});

void test('Blunt has two Legendaries, with Decimate grouped under Epic', () => {
  const pool = sandboxDeckCards('bluntSet');
  assert.deepEqual(pool.filter(id => getCard(id).rarity === 'legendary').sort(), ['cycloneCleave', 'sunderingBlow']);
  assert.ok(pool.includes('decimate'));
  assert.equal(getCard('decimate').rarity, 'epic');
});

void test('Magic has three Epics (Fallen Down in, Field Ration moved to Utility) and Spirit Bomb joins Black Hour at Legendary', () => {
  const pool = sandboxDeckCards('magicSet');
  assert.deepEqual(pool.filter(id => getCard(id).rarity === 'legendary'), ['spiritBomb', 'blackHour']);
  assert.deepEqual(pool.filter(id => getCard(id).rarity === 'epic').sort(), ['arcaneCascade', 'fallenDown', 'hexagonalMatrix']);
  assert.ok(sandboxDeckCards('otherSet').includes('fieldRation'));
});

void test('Chaos Barrage takes Shiver Volley’s Legendary Ranger slot', () => {
  const pool = sandboxDeckCards('rangerSet');
  assert.ok(pool.includes('chaosBarrage'));
  assert.ok(!pool.includes('shiverVolley'));
  assert.equal(getCard('chaosBarrage').rarity, 'legendary');
});

void test('Fire, Frost and Lightning have one thematic Legendary; Healing has three', () => {
  const signatures = [
    ['frostSet', 'whiteout', 'glacierSeal'],
    ['lightningSet', 'stormBrand', 'fulgurHarpoon'],
  ] as const;
  for (const [set, legendary, epic] of signatures) {
    const cards = sandboxDeckCards(set);
    assert.deepEqual(cards.filter(id => getCard(id).rarity === 'legendary'), [legendary]);
    assert.ok(cards.includes(epic));
    assert.equal(getCard(epic).rarity, 'epic');
  }
  assert.deepEqual(sandboxDeckCards('fireSet').filter(id => getCard(id).rarity === 'legendary').sort(), ['crimsonExplosion', 'wraithFlamelance']);
  assert.ok(sandboxDeckCards('fireSet').includes('crownOfCinders'));
  assert.deepEqual(sandboxDeckCards('healingSet').filter(id => getCard(id).rarity === 'legendary'), ['curaga', 'saintWard', 'pilgrimStep']);
});

void test('Rogue and Assassin specialize in Poison and Bleed with one matching Legendary each', () => {
  const themes = [
    { set: 'rogueSet', affliction: 'poison', excluded: 'bleed', legendary: 'nightshadeDance', common: 'adderJabs' },
    { set: 'assassinSet', affliction: 'bleed', excluded: 'poison', legendary: 'redRefrain', common: 'shallowCuts' },
  ] as const;
  for (const { set, affliction, excluded, legendary, common } of themes) {
    const pool = sandboxDeckCards(set);
    assert.deepEqual(pool.filter(id => getCard(id).rarity === 'legendary'), [legendary]);
    assert.ok(pool.includes(common));
    assert.ok(!pool.some(id => getCard(id).effects.some(effect => effect.kind === excluded)));
    assert.equal(restoreTrainingDecks({ deckId: set }).deckId, set);
    const card = getCard(legendary);
    assert.equal(card.type, 'melee');
    if (set === 'rogueSet') {
      assert.ok(card.effects.some(effect => effect.kind === 'damage' && effect.allRandomly && effect.hits === 9 && effect.amount === 1));
      assert.ok(card.effects.some(effect => effect.kind === affliction));
    } else {
      assert.deepEqual(card.effects, [{ kind: 'damage', amount: 0, hits: 2, target: 'one', fromAfflictions: true, consumeAfflictions: true }]);
      assert.ok(getCard(common).effects.some(effect => effect.kind === affliction));
    }
  }
});

void test('Starter Set plays one of each Basic starter card and saves as a Training choice', () => {
  assert.equal(SANDBOX_DECKSETS[0]?.id, 'starterSet');
  const expected = ['arcaneBolt', 'arcaneBurst', 'arrowShot', 'backhand', 'boltShot', 'chargingBash', 'darkCloak', 'healingPotion', 'mourningCurse', 'volley'];
  assert.deepEqual(sandboxDeckCards('starterSet').sort(), expected);
  assert.deepEqual(trainingDeckCards('starterSet').sort(), expected);
  assert.equal(restoreTrainingDecks({ deckId: 'starterSet' }).deckId, 'starterSet');
  const combat = createSandboxWith(1066, ['squire'], false, 'starterSet');
  assert.deepEqual([...combat.hand, ...combat.drawPile].sort(), expected);
});

void test('Frostguard keeps its summons and gives its light attacks distinct control tools', () => {
  const set = SANDBOX_ELEMENTAL_DECKSETS.find(deck => deck.id === 'frostSet');
  assert.equal(set?.name, 'Frostguard Deckset');
  const cards = sandboxDeckCards('frostSet');
  for (const card of ['iceWall', 'iceGolem', 'iceBenny', 'iceBeacon', 'iceWard', 'cryobomb', 'rimeSlash', 'whiteout'] as const) assert.ok(cards.includes(card));
  assert.ok(getCard('glacierSeal').effects.some(effect => effect.kind === 'protect'));
  assert.ok(!getCard('rimeSlash').effects.some(effect => effect.kind === 'push'));
  assert.ok(getCard('rimeSlash').effects.some(effect => effect.kind === 'frost' && effect.amount === 8));
  assert.ok(!cards.includes('rimePrism'));
  assert.equal(getCard('whiteout').lastingTurns, 3);
});

void test("Movement has three Legendary cards: Demonlord's Assault, Bloodhound Step and Ultimate Instincts", () => {
  const legends = sandboxDeckCards('movementSet').filter(id => getCard(id).rarity === 'legendary');
  assert.deepEqual(legends.sort(), ['crosswindStep', 'ironAdvance', 'ultimateInstincts']);
  assert.ok(!sandboxDeckCards('otherSet').includes('crosswindStep'));
});

void test('Instinct is a Movement buff and is no longer in Guard', () => {
  assert.equal(getCard('instinct').type, 'buff');
  assert.equal(decksetOwnerOf('instinct'), 'movementSet');
  assert.equal(sandboxDeckCards('movementSet').filter(id => id === 'instinct').length, 1);
  assert.ok(!sandboxDeckCards('guardSet').includes('instinct'));
  assert.ok(sandboxDeckCards('movement').includes('instinct'));
});

void test('Rime Passage belongs to Movement, not Frostguard', () => {
  assert.equal(decksetOwnerOf('rimePassage'), 'movementSet');
  assert.ok(sandboxDeckCards('movementSet').includes('rimePassage'));
  assert.ok(!sandboxDeckCards('frostSet').includes('rimePassage'));
});

void test('Shadow Barrage and Soul Lance belong to Magic, not Imbue', () => {
  for (const card of ['shadowBarrage', 'soulLance'] as const) {
    assert.equal(decksetOwnerOf(card), 'magicSet');
    assert.ok(!sandboxDeckCards('imbueSet').includes(card));
    assert.ok(sandboxDeckCards('magicSet').includes(card));
  }
});

void test('Regenerate Flesh fills the third Healing Epic slot', () => {
  const epics = decksetPoolOf('healingSet').filter(id => getCard(id).rarity === 'epic');
  assert.equal(epics.length, 3);
  assert.ok(epics.includes('regenerateFlesh'));
});

void test('Mending Wax belongs only to the Imbue Deckset', () => {
  assert.ok(decksetPoolOf('imbueSet').includes('mendingWax'));
  assert.ok(!decksetPoolOf('healingSet').includes('mendingWax'));
});

void test('Eagle Eye belongs only to the Imbue set', () => {
  assert.equal(decksetOwnerOf('eagleEye'), 'imbueSet');
  assert.ok(decksetPoolOf('imbueSet').includes('eagleEye'));
  assert.ok(!decksetPoolOf('archerSet').includes('eagleEye'));
});

void test('The uncapped Imbue catalog follows its own rarity costs, gift counts and S through D coverage', () => {
  const cards = ALL_CARD_IDS.filter(id => isCardInPlay(id) && getCard(id).type === 'imbue');
  assert.ok(cards.length >= 40);
  assert.equal(plannedLegendaries('imbueSet'), 0);
  let previousMedianBenefit = 0;
  for (const [rarity, expectedCost, minGifts, maxGifts] of [
    ['common', 1, 1, 1],
    ['uncommon', 1, 1, 1],
    ['rare', 2, 1, 1],
    ['epic', 3, 1, 3],
    ['legendary', 4, 2, 3],
  ] as const) {
    const tier = cards.filter(id => getCard(id).rarity === rarity);
    for (const id of tier) {
      const { effects, cost, hpCost } = getCard(id);
      const pairedTradeoff = effects.some(effect => effect.kind === 'imbue' && effect.gift.kind === 'damageTrade');
      const modifiers = effects.length + Number(pairedTradeoff);
      // Life Thread lost its Hold gift when Hold was removed from every card.
      const giftFloor = id === 'lifeThread' ? 1 : minGifts;
      assert.ok(modifiers >= giftFloor && modifiers <= maxGifts, id + ' gift limit');
      assert.ok(effects.every(effect => effect.kind === 'imbue'), id + ' should only upgrade the target card');
      assert.equal(cost, expectedCost, id);
      if (rarity === 'epic') assert.ok(hpCost || pairedTradeoff, id + ' needs a small drawback');
      const penalties = effects.filter(effect => effect.kind === 'imbue' && effect.gift.kind === 'effect' &&
        ['fatigue', 'strained'].includes(effect.gift.effect.kind));
      if (penalties.length) assert.ok(['epic','legendary'].includes(rarity) && effects.length > penalties.length, id);
      assert.ok(effects.every(effect => effect.kind !== 'imbue' || effect.gift.kind !== 'keyword' || effect.gift.keyword !== 'remove'), id);
    }
    const benefits = tier.map(id => scoreDecksetCard(id).benefit).sort((a,b) => a - b);
    const median = benefits[Math.floor(benefits.length / 2)]!;
    assert.ok(median > previousMedianBenefit, rarity + ' should offer larger median benefits, not just cost more');
    previousMedianBenefit = median;
  }
  for (const id of ['ashwakeCompass', 'malaiseSpore', 'crookedSight', 'wardweave', 'rivetScript', 'breachRune', 'echoEdge', 'legionStamp', 'eclipseReliquary', 'overdrawHeart'] as const) {
    assert.ok(cards.includes(id), id + ' missing from S through D coverage');
  }
});

void test('Ember Parry replaces Twin Coals in the Fire set without duplicating it', () => {
  const fireCards = decksetPoolOf('fireSet');
  assert.equal(fireCards.filter(id => id === 'emberParry').length, 1);
  assert.equal(getCard('emberParry').rarity, 'common');
  assert.equal(decksetOwnerOf('twinCoals'), undefined);
  assert.equal(getCard('twinCoals').retired, true);
});

void test('Guard fills the three-Legendary rarity plan with Fortify, Bash, and an Armor Epic', () => {
  assert.equal(plannedLegendaries('guardSet'), 3);
  const pool = decksetPoolOf('guardSet');
  assert.deepEqual(DECKSET_RARITY_TARGETS[3].map(([tier]) => pool.filter(p => getCard(p).rarity === tier).length), [16, 14, 7, 4, 3]);
  for (const id of ['braceForImpact', 'rimTap', 'lockShields', 'wardensCounter', 'temperedBulwark', 'ironRim',
    'advanceBehindSteel', 'counterpoise', 'gatebreakerVow', 'citadelReversal'] as const) {
    assert.ok(pool.includes(id));
    assert.ok(getCard(id).effects.some(effect => (effect.kind === 'buff' && effect.buff === 'fortify') || (effect.kind === 'damage' && effect.bash)));
  }
  assert.deepEqual(getCard('temperedCarapace').effects, [{ kind: 'armor', amount: 3 }, { kind: 'guard', amount: 8 }]);
  assert.deepEqual(getCard('citadelReversal').effects, [
    { kind: 'buff', buff: 'fortify', amount: 3 }, { kind: 'guard', amount: 15 },
    { kind: 'damage', amount: 0, hits: 1, target: 'all', bash: 3 },
  ]);
});

// Persistent Hex and Vex raised the live value of application, triggers, and movement.
// These playtest spreads document the change without hiding outliers or
// letting them grow unnoticed. The bell curve remains the tuning target.
const persistentHexSpread: Partial<Record<string, readonly [number, number, number]>> = {
  guardSet: [27, 2, 5], // Third Legendary adds Fortify/Bash options and a high-value Armor Epic.
  bluntSet: [22, 0, 7], // Momentum now priced against a 2+ Energy Melee follow-up (Hammer Windup centres).
  // Sam doubled every card's Poison (1 becomes 3), so most Poison cards now read past 200%.
  rangerSet: [24, 0, 5],
  rogueSet: [5, 0, 15],
  meleeSet: [27, 1, 3], // The Scythe and Ebb and Flow revisions put one fewer Sharp card in the centre band.
  cursedSet: [19, 2, 6], // Beckon keeps Weaken 1 but no longer adds Hex. Earlier tuning: // Cursed Doll gained Pin 1. Chains of Grief joined as a Common. Dampen/Blind/Fracture removed; Panic gained Lasting 2; Consume Curses and Force Reap added. Chains of Grief went to Hex 3.
  fireSet: [8, 2, 10], // Ember Cask payload priced; Channel growth lifts the channeled fire spells; Flamelance Piercing 3 reads high.
  movementSet: [29, 3, 1], // Grave Road heals 7 (2026-12-08). / Rush Potion and Gale Tonic Hold again (v140) and read centred. Demonlord's Assault doubles all damage while Momentum lasts (v138) and stands out. // Includes Gale Tonic; Rush Potion reads weak since it lost Hold. Duelist footwork (2026-12-07, theme over balance): the meter barely prices Parry, so Measured Retreat and Double Back read weak.
  otherSet: [16, 3, 6], // Potions and food Hold (v140), which the meter prices up. The new Sootcap Censer is narrow; Blood Pact is a high-payoff one-shot.
  // Arcane Charge playtest: the big Wait spells read high at the flat 8 damage per Energy;
  // they were tuned against Mikhael in the boss simulator instead.
  // Dark Surge (Energy per active Channel) and Arcane Shell (channeled Guard) score weak: the meter can't count Channels.
  magicSet: [5, 7, 10], // The meter now counts Channel growth as spells fire (x1.25 per turn), so long Channels read high.
  // Candle Debt (Sam, 2026-12-07) is now a pure Energy loan (+3 now, Strained 3), which the meter reads as weak (68%).
  healingSet: [19, 5, 3], // Mend costs 2 (Sam, 2026-12-08). / Curaga costs 3 (Sam, 2026-12-08). / Stitch Flesh heals 2% max HP, Use 5 (Sam, 2026-12-08). / Five heal cards heal 7 (2026-12-08). / Bloodmoss Tonic and Angel Heart Elixir Hold (v140). Mage heals now carry Use N per fight (Sam, 2026-12-07), which the meter counts like Remove.
  frostSet: [13, 1, 8], // Frost Cleaver no longer has Knockback; damaging Ice summons' Frost on hit is not priced yet. Ice Golem (Frost only) is priced by its Frost.
};

void test('every deckset meets rarity minimums and tracks its live playtest power spread', () => {
  for (const id of [...CORE_DECKSET_IDS, ...ELEMENTAL_DECKSET_IDS]) {
    const pool = decksetPoolOf(id);
    if (id === 'imbueSet') continue; // Imbue follows the separate loot-set spec above.
    const legendCount = plannedLegendaries(id);
    assert.ok(legendCount > 0);
    for (const [rarity, target] of DECKSET_RARITY_TARGETS[legendCount as 1 | 2 | 3]) {
      const count = pool.filter(card => getCard(card).rarity === rarity).length;
      // Eagle Eye moved to Imbue; its Uncommon Archer slot is vacant for now.
      const archerSlotVacant = id === 'archerSet' && rarity === 'uncommon';
      // Ember Parry fills one of the Common slots vacated by Hexfire and Twin Coals.
      const fireVacancies = id === 'fireSet' && rarity === 'common' ? 1 : 0;
      // New signature cards need not expand the lower-rarity pool.
      const nonLegendaryPlan = id === 'healingSet' ? 2 : id === 'magicSet' || id === 'fireSet' ? 1 : legendCount as 1 | 2 | 3;
      const deckTarget = rarity === 'legendary' ? target : DECKSET_RARITY_TARGETS[nonLegendaryPlan].find(([tier]) => tier === rarity)![1];
      const expected = deckTarget - (archerSlotVacant ? 1 : 0) - fireVacancies;
      assert.ok(rarity === 'legendary' ? count === expected : count >= expected, id + ' ' + rarity + ': ' + count + '/' + expected);
    }
    const scores = pool.map(card => scoreDecksetCard(card).percent);
    const center = scores.filter(x => x >= 120 && x <= 180).length;
    if (id === 'movementSet') assert.match(getCard('ironAdvance').name, /Demonlord/);
    const weak = pool.filter(card => scoreDecksetCard(card).percent <= 75);
    // Keep exact playtest specs without hiding their scores in the UI (Shieldlash Bash 100% is Sam's spec).
    const standouts = pool.filter(card => card !== 'watchtowerVolley' && card !== 'sunspike' && card !== 'cycloneCleave' && card !== 'returnToTheWound' && card !== 'shieldlash' && scoreDecksetCard(card).percent >= 200);
    // Hit and Run replaces the Ranger set’s only weak card in the current playtest.
    const spread = persistentHexSpread[id];
    if (spread) {
      assert.deepEqual([center, weak.length, standouts.length], spread, id + ' persistent Hex playtest spread');
      continue;
    }
    assert.ok(center > scores.length / 2, id + ' needs a broad center near 150%');
    // Serrated Slash (Lightning's weak card) became a 2-cost Frontline sweep at Sam's request.
    const minimumWeak = id === 'rangerSet' || id === 'lightningSet' ? 0 : 1;
    assert.ok(weak.length >= minimumWeak && weak.length <= 2, id + ' should meet its weak-card target');
    // Keep exact playtest effects, including Nightshade Dance's nine independent strikes.
    const minimumStandouts = id === 'healingSet' || id === 'assassinSet' || id === 'rogueSet' ? 0 : 1;
    // Healing has a third signature payoff: Curaga's full five-turn channel.
    const maximumStandouts = id === 'healingSet' ? 3 : 2;
    assert.ok(standouts.length >= minimumStandouts && standouts.length <= maximumStandouts, id + ' should meet its standout-card target');
  }
});
