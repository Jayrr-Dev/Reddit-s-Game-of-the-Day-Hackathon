import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_CARD_IDS, getCard, isCardInPlay, type CardId } from './cards.ts';
import { CORE_DECKSET_IDS, DECKSET_RARITY_TARGETS, ELEMENTAL_DECKSET_IDS, decksetOwnerOf, decksetPoolOf, plannedLegendaries } from './decksetCatalog.ts';
import { scoreDecksetCard } from '../balance/decksetCostCurve.ts';
import { createSandboxWith } from './sandbox.ts';
import { decksetBattleDeck, isFeaturedDeckset, sandboxDeckCards, restoreTrainingDecks, SANDBOX_DECKSET_GROUPS, SANDBOX_DECKSETS, SANDBOX_ELEMENTAL_DECKSETS, trainingDeckCards } from './sandboxDecks.ts';
import { keepsUniqueLimit } from './unique.ts';

// --- EXCLUSIVE OWNERSHIP ---
void test('deck categories show shared and special pools without duplicate entries', () => {
  const [shared, specialized, special] = SANDBOX_DECKSET_GROUPS;
  assert.deepEqual(shared.decks.map(deck => deck.id), ['starterSet', 'guardSet', 'movementSet', 'healingSet']);
  assert.deepEqual(special.decks.map(deck => deck.id), ['imbueSet', 'otherSet']);
  assert.equal(specialized.decks.length, 11);
  const all = SANDBOX_DECKSET_GROUPS.flatMap(group => group.decks.map(deck => deck.id));
  assert.equal(new Set(all).size, 17);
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
    const recipe = decksetBattleDeck(id);
    assert.deepEqual([...recipe].sort(), [...pool].sort(), id + " must play exactly one copy of each owned card");
    assert.ok(recipe.every(card => pool.includes(card)) && keepsUniqueLimit(recipe), id);
    assert.deepEqual(trainingDeckCards(id), recipe, id);
    assert.ok(pool.filter(card => getCard(card).cost === 0).length >= 2, id + ' needs two 0-Energy options');
    const combat = createSandboxWith(1066, ['squire'], false, id);
    assert.deepEqual([...combat.hand, ...combat.drawPile].sort(), recipe.slice().sort(), id);
  }
  assert.deepEqual([...seen].sort(), ALL_CARD_IDS.filter(card => isCardInPlay(card) && getCard(card).rarity !== 'basic').sort());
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

void test('Sundering Blow belongs to Blunt even though its melee attack has Charge', () => {
  assert.equal(getCard('sunderingBlow').type, 'melee');
  assert.equal(getCard('sunderingBlow').edge, 'blunt');
  assert.ok(getCard('sunderingBlow').keywords.includes('charge'));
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

void test('Magic has Arcane Cascade and Field Ration at Epic, and Black Hour at Legendary', () => {
  const pool = sandboxDeckCards('magicSet');
  assert.deepEqual(pool.filter(id => getCard(id).rarity === 'legendary'), ['blackHour']);
  assert.deepEqual(pool.filter(id => getCard(id).rarity === 'epic'), ['fieldRation', 'arcaneCascade']);
});

void test('Fire, Frost and Lightning have one thematic Legendary; Healing keeps two', () => {
  const signatures = [
    ['fireSet', 'cataclysm', 'crownOfCinders'],
    ['frostSet', 'rimePrism', 'glacierSeal'],
    ['lightningSet', 'stormBrand', 'fulgurHarpoon'],
  ] as const;
  for (const [set, legendary, epic] of signatures) {
    const cards = sandboxDeckCards(set);
    assert.deepEqual(cards.filter(id => getCard(id).rarity === 'legendary'), [legendary]);
    assert.ok(cards.includes(epic));
    assert.equal(getCard(epic).rarity, 'epic');
  }
  assert.deepEqual(sandboxDeckCards('healingSet').filter(id => getCard(id).rarity === 'legendary'), ['saintWard', 'pilgrimStep']);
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
    assert.ok(card.effects.some(effect => effect.kind === 'damage' && effect.hits === 5 && effect.amount === 3));
    assert.ok(card.effects.some(effect => effect.kind === affliction));
  }
});

void test('Starter Set plays one of each Basic starter card and saves as a Training choice', () => {
  assert.equal(SANDBOX_DECKSETS[0]?.id, 'starterSet');
  const expected = ['arcaneBolt', 'arrowShot', 'backhand', 'chainsOfGrief', 'darkCloak', 'healingPotion', 'mourningCurse'];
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
  for (const card of ['iceWall', 'iceGolem', 'iceBenny', 'iceBeacon', 'iceWard', 'cryobomb', 'rimeSlash', 'rimePrism'] as const) assert.ok(cards.includes(card));
  assert.ok(getCard('glacierSeal').effects.some(effect => effect.kind === 'protect'));
  assert.ok(getCard('rimeSlash').effects.some(effect => effect.kind === 'push' && effect.rows === 1));
  assert.equal(getCard('rimePrism').pierceCount, 2);
});

void test('Movement has two Legendary cards, Iron Advance and Crosswind Step', () => {
  const legends = sandboxDeckCards('movementSet').filter(id => getCard(id).rarity === 'legendary');
  assert.deepEqual(legends.sort(), ['crosswindStep', 'ironAdvance']);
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

void test('every deckset meets its rarity minimums and has a bell-shaped power spread', () => {
  for (const id of [...CORE_DECKSET_IDS, ...ELEMENTAL_DECKSET_IDS]) {
    const pool = decksetPoolOf(id);
    const legendCount = plannedLegendaries(id);
    assert.ok(legendCount > 0);
    for (const [rarity, target] of DECKSET_RARITY_TARGETS[legendCount as 1 | 2 | 3]) {
      const count = pool.filter(card => getCard(card).rarity === rarity).length;
      assert.ok(rarity === 'legendary' ? count === target : count >= target, id + ' ' + rarity + ': ' + count + '/' + target);
    }
    const scores = pool.map(card => scoreDecksetCard(card).percent);
    assert.ok(scores.filter(x => x >= 120 && x <= 180).length > scores.length / 2, id + ' needs a broad center near 150%');
    for (const tail of [scores.filter(x => x <= 75), scores.filter(x => x >= 200)]) {
      assert.ok(tail.length >= 1 && tail.length <= 2, id + ' should have one or two in each tail');
    }
  }
});
