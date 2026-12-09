// ===================================================================
// SANDBOX TESTS
// Target dummies: hordes always fit, energy refills, and clearing the
// field brings a fresh horde with new uids.
// ===================================================================

import { test } from 'node:test';
import { EVENT_DECKSET_CARD_IDS } from './eventDeckset.ts';
import assert from 'node:assert/strict';
void test('admin training adds a fresh hand copy without changing the draw or original combat', () => {
  const opening = createSandboxWith(101, ['squire'], true, ['backhand', 'arcaneBolt']);
  const fight = { ...opening, handFatigue: opening.hand.map(() => 2) };
  assert.equal(grantTrainingCard(fight, 'nightshadeDance', false, 0), fight);
  const first = grantTrainingCard(fight, 'nightshadeDance', true, 0);
  const second = grantTrainingCard(first, 'nightshadeDance', true, 1);
  assert.deepEqual(second.hand.slice(-2), ['nightshadeDance', 'nightshadeDance']);
  assert.equal(second.hand.length, opening.hand.length + 2);
  assert.equal(second.drawPile, opening.drawPile);
  assert.equal(second.discardPile, opening.discardPile);
  assert.equal(second.energy, opening.energy);
  assert.deepEqual(second.handImbues.slice(-2), [[], []]);
  assert.deepEqual(second.handFatigue?.slice(-2), [0, 0]);
  if (second.copies) assert.deepEqual(second.copies.hand.slice(-2), [-1, -2]);
  const full = { ...fight, hand: Array<typeof fight.hand[number]>(30).fill('backhand') };
  assert.equal(grantTrainingCard(full, 'nightshadeDance', true, 0), full);
  assert.equal(grantTrainingCard({ ...fight, heroes: [] }, 'nightshadeDance', true, 0).hand.length, fight.hand.length);
});

import { FEATURES } from './features.ts';
import { trainingTurnDamage } from './combatHistory.ts';
import { buildStats, CURRENT_TRAIT_BOARD, characterBonuses, createCharacter } from './character.ts';
import { canPush, cellsOf, combatRowOf, fallBack, isAnchored, sizeOf } from './battlefield.ts';
import {
  SANDBOX_SCENARIOS,
  createSandbox,
  createSandboxWith,
  rollDummies,
  sandboxReducer,
  SANDBOX_HP,
  grantTrainingCard, stepSandbox, retryTrainingFight, setTrainingImmortal, setTrainingInfiniteEnergy, syncTrainingSkills,
  groupScenariosByUnitType,
  scenarioTier,
  ALL_HERO_IDS,
  groupUnitsByUnitType,
  soloUnitScenario,
  describeUnitStats,
} from './sandbox.ts';
import { getHero, unitTypeOf } from './heroes.ts';
import { applyBurn, bleedOnAttack, burstShock, hexBurn, loseHp, poisonTick, takeHit } from './combatant.ts';
import { describeHeroMoveList } from './describe.ts';
import { CARDS_PER_TURN, ENERGY_PER_TURN } from './rules.ts';
import { ALL_CARD_IDS, getCard, isCardInPlay, type CardId } from './cards.ts';
import { SANDBOX_DECKS, SANDBOX_DECKSETS, SANDBOX_ELEMENTAL_DECKSETS, PLAYTEST_DECKS, sandboxDeckCards, activeTrainingCards, restoreTrainingDecks, saveTrainingDeck } from './sandboxDecks.ts';
import { isActiveCard } from './cardAvailability.ts';
import { canPlayCard, endTurn, forcedMoveResistersOf, movementBlockReasonOn, movementFailsOn, plannedHeroMoves, playCard, startPlayerTurn } from './combat.ts';
import { canMove, move, movementBlockReason, movementCost, offeredMovement } from './movement.ts';
import { applyCharacterAction } from './run.ts';
import type { HeroUnit } from './types.ts';
import { dummyHeroes, EMPTY_UNLOCKS, isUnitUnlocked } from './unlocks.ts';

// This file checks the two-row field (rows.test.ts covers three rows).
FEATURES.threeRowField = false;

// --- HELPERS ---
/** Every (row, column) cell a hero stands in, as "row:col". */
const cellNamesOf = (unit: HeroUnit): string[] =>
  cellsOf(unit).map(({ row, col }) => `${row}:${col}`);

// --- TESTS ---
void test('rarity playtest decks contain exactly one of every playable card of that rarity', () => {
  for (const [id, rarity] of [['legendaryPlaytest', 'legendary'], ['epicPlaytest', 'epic']] as const) {
    assert.ok(PLAYTEST_DECKS.some(deck => deck.id === id));
    const expected = ALL_CARD_IDS.filter(card => isCardInPlay(card) && getCard(card).rarity === rarity);
    assert.ok(expected.length > 0);
    assert.deepEqual(sandboxDeckCards(id), expected);
    assert.deepEqual(activeTrainingCards(restoreTrainingDecks({ deckId: id })), expected);
  }
});

void test('every rolled horde fits the field without overlap', () => {
  for (let seed = 1; seed <= 300; seed += 1) {
    const { heroes } = createSandbox(seed);
    const [heroIds] = rollDummies(seed);
    assert.ok(heroIds.length >= 2, `seed ${seed} rolled too few`);
    const cells = heroes.flatMap(cellNamesOf);
    assert.equal(new Set(cells).size, cells.length, `seed ${seed} overlaps`);
    assert.ok(heroes.every((unit) => unit.col + sizeOf(unit) <= 3));
  }
});

void test('training spends energy, blocks unaffordable cards, and refills on a new turn', () => {
  const start = { ...createSandbox(7), energy: 1, hand: ['ironHide', 'ironHide'] as CardId[] };
  const play = { type: 'playCard', handIndex: 0, targetUid: start.heroes[0]!.uid } as const;
  const spent = sandboxReducer(start, play);
  assert.equal(spent.energy, 0);
  assert.equal(spent.hand.length, 1);
  assert.equal(sandboxReducer(spent, play), spent);
  assert.equal(sandboxReducer(spent, { type: 'endTurn' }).energy, characterBonuses(createCharacter().traits).startingEnergy);
});

void test('practice starts every selected deck or scenario with its saved traits and bonus health', () => {
  const { traits } = createCharacter();
  const trained = { ...traits, vigor: 18, endurance: 32 };
  // Training always uses the current trait board, including Vigor's relocated HP.
  const expectedHp = buildStats({ traits: trained, ...CURRENT_TRAIT_BOARD }).maxHp;
  assert.ok(expectedHp > SANDBOX_HP);
  assert.equal(createSandbox(7).player.hp, SANDBOX_HP);
  for (const fight of [createSandbox(7, 'all', trained), createSandboxWith(7, ['archer'], true, 'fire', trained)]) {
    assert.deepEqual(fight.player.traits, trained);
    assert.equal(fight.player.maxHp, expectedHp);
    assert.equal(fight.player.hp, expectedHp);
    assert.equal(fight.energy, characterBonuses(trained).startingEnergy);
  }
});

void test('clearing the field brings a new horde with higher uids', () => {
  const start = createSandbox(11);
  const oneLeft = {
    ...start,
    hand: ['dispel' as const, 'backhand' as const],
    heroes: start.heroes
      .slice(0, 1)
      .map((unit) => ({ ...unit, hp: 1, guard: 0 })),
  };
  const { combat: next, victory, cleared } = stepSandbox(oneLeft, {
    type: 'playCard',
    handIndex: 0,
    targetUid: oneLeft.heroes[0]!.uid,
  });
  assert.equal(victory, true);
  // The emptied field is handed back too, so deaths can finish before the horde marches in.
  assert.equal(cleared?.heroes.length, 0);
  assert.equal(cleared?.turn, start.turn);
  assert.equal(stepSandbox(next, { type: 'playCard', handIndex: -1, targetUid: next.heroes[0]!.uid }).victory, false);
  assert.ok(next.heroes.length >= 2);
  assert.equal(next.turn, start.turn);
  assert.deepEqual(next.hand, ['backhand']);
  assert.equal(next.energy, cleared?.energy);
  assert.equal(next.player.hp, start.player.hp);
  assert.ok(next.heroes.every((unit) => unit.moveIndex === 0));
  const oldUid = oneLeft.heroes[0]!.uid;
  assert.ok(next.heroes.every((unit) => unit.uid > oldUid));
  const arrived = sandboxReducer(next, { type: 'endTurn' });
  assert.equal(arrived.waveArrival, false);
  assert.equal(arrived.turn, next.turn + 1);
  assert.equal(arrived.player.hp, next.player.hp);
  assert.ok(arrived.heroes.every(unit => unit.moveIndex === 0));
});

void test('Rampage can clear consecutive training waves without spending another turn', () => {
  // Siege Blast hits every enemy, so one Rampage kill clears the whole wave.
  let fight = { ...createSandboxWith(32, ['squire'], true, ['siegeBlast', 'siegeBlast', 'siegeBlast']), energy: 15 };
  const turn = fight.turn;
  for (let clear = 0; clear < 2; clear++) {
    // Keep this test about handoff, not how enemies are arranged on arrival.
    const enemies = fight.heroes.map((hero, col) => ({ ...hero, row: 'front' as const, col, hp: 1, guard: 0 }));
    const { combat, cleared, victory } = stepSandbox({ ...fight, heroes: enemies }, {
      type: 'playCard', handIndex: 0, targetUid: enemies[0]!.uid,
    }, ['squire']);
    assert.equal(victory, true);
    assert.equal(combat.turn, turn);
    assert.equal(combat.hand.length, 2 - clear);
    assert.equal(combat.energy, cleared?.energy);
    assert.ok(combat.slain > fight.slain);
    assert.ok(combat.player.statuses.momentum > 0);
    assert.ok(combat.heroes.every(hero => hero.uid >= fight.nextUid));
    fight = combat;
  }
});

void test('a poison clear during the enemy turn deals a fresh hand before the new wave acts', () => {
  const start = createSandboxWith(7, ['archer']);
  const combat = {
    ...start,
    hand: [], // Isolate the fresh draw from cards kept by Hold.
    heroes: start.heroes.map((hero) => ({
      ...hero, hp: 1, statuses: { ...hero.statuses, poison: 2 },
    })),
  };
  const { combat: next, victory } = stepSandbox(combat, { type: 'endTurn' });
  assert.equal(victory, true);
  assert.equal(next.turn, start.turn + 1);
  assert.equal(next.hand.length, CARDS_PER_TURN);
  assert.equal(next.player.hp, start.player.hp);
  assert.ok(next.heroes.every((unit) => unit.uid >= start.nextUid && unit.moveIndex === 0));
  assert.ok(next.energy > ENERGY_PER_TURN, 'unspent energy was reserved once');
});

// --- BOSSES ---
void test('the Holy Dragon holds a T: the front row and the back centre', () => {
  const { heroes } = createSandboxWith(5, ['holyDragon']);
  const [dragon] = heroes;
  assert.ok(dragon);
  assert.deepEqual(cellNamesOf(dragon), [
    'front:0', 'front:0.5', 'front:1', 'front:1.5', 'front:2', 'front:2.5',
    'back:1', 'back:1.5',
  ]);
});

void test('others fill the back flanks around a boss', () => {
  const { heroes } = createSandboxWith(5, ['holyDragon', 'squire', 'archer']);
  const others = heroes
    .filter((unit) => unit.heroId !== 'holyDragon')
    .flatMap(cellNamesOf)
    .sort();
  assert.deepEqual(others, ['back:0', 'back:0.5', 'back:2', 'back:2.5']);
});

void test('a deep boss cannot fit farther back on the two-row field', () => {
  const { heroes } = createSandboxWith(5, ['holyDragon']);
  const [dragon] = heroes;
  assert.ok(dragon);
  assert.equal(canPush(heroes, dragon), false);
  assert.equal(fallBack(heroes, 1)[0]?.row, 'front');
});

void test('random dummies never roll a boss', () => {
  for (let seed = 1; seed <= 300; seed += 1) {
    assert.ok(!rollDummies(seed)[0].includes('holyDragon'));
  }
});

// --- SCENARIOS ---
void test('every scenario places all its heroes without overlap', () => {
  for (const scenario of SANDBOX_SCENARIOS) {
    const { heroes } = createSandboxWith(9, scenario.heroIds);
    assert.equal(heroes.length, scenario.heroIds.length, scenario.name);
    const cells = heroes.flatMap(cellNamesOf);
    assert.equal(
      new Set(cells).size,
      cells.length,
      `${scenario.name} overlaps`
    );
    assert.ok(heroes.every((unit) => unit.col + sizeOf(unit) <= 3));
  }
});

void test('admin practice dummies hold their formation at both HP totals and deal 1 up close', () => {
  const previous = FEATURES.threeRowField;
  try {
    FEATURES.threeRowField = true;
    const rows = ['front', 'back', 'horizon'];
    const layouts = {
      dummyColumn: rows.map(row => row + ':1'),
      dummyField: rows.flatMap(row => [0, 1, 2].map(col => row + ':' + col)),
      dummyBack: ['horizon:1'], dummyMid: ['back:1'], dummyFront: ['front:1'],
    };
    for (const [id, tiles] of Object.entries(layouts)) for (const hp of [1000, 10]) {
      const scenario = SANDBOX_SCENARIOS.find(entry => entry.id === (hp === 1000 ? id : id + '10'))!;
      assert.ok(scenario.adminOnly);
      const fight = createSandboxWith(9, scenario.heroIds, scenario.startsInPlace, 'all', undefined, undefined, undefined, undefined, 5, scenario.dummyPractice);
      assert.deepEqual(fight.heroes.map(unit => unit.row + ':' + unit.col), tiles);
      assert.ok(fight.heroes.every(unit => unit.hp === hp && unit.maxHp === hp && !unit.inReserve));
      for (const unit of fight.heroes) {
        const attacks = plannedHeroMoves(unit, fight.heroes).flatMap(({ move }) => move.effects);
        assert.deepEqual(attacks, unit.row === 'front' ? [{ kind: 'attack', amount: 1, hits: 1, type: 'melee' }] : []);
      }
      const after = endTurn(fight);
      assert.equal(after.player.hp, fight.player.hp - fight.heroes.filter(unit => unit.row === 'front').length);
      assert.deepEqual(after.heroes.map(unit => unit.row + ':' + unit.col), tiles);
    }
  } finally {
    FEATURES.threeRowField = previous;
  }
  const nonAdmin = { ...EMPTY_UNLOCKS, killedUnits: ['punchingDummy' as const] };
  assert.equal(isUnitUnlocked(nonAdmin, 'punchingDummy'), false);
  assert.deepEqual(dummyHeroes(nonAdmin), []);
  assert.equal(isUnitUnlocked(null, 'punchingDummy'), true);
  assert.equal(soloUnitScenario('punchingDummy').adminOnly, true);
});

void test('Squire Army fills every lane with Squires and no overlap', () => {
  const scenario = SANDBOX_SCENARIOS.find(({ id }) => id === 'squireArmy');
  assert.ok(scenario);
  const previous = FEATURES.threeRowField;
  try {
    for (const threeRows of [true, false]) {
      FEATURES.threeRowField = threeRows;
      const { heroes } = createSandboxWith(9, scenario.heroIds, scenario.startsInPlace);
      assert.equal(heroes.length, threeRows ? 9 : 6);
      assert.ok(heroes.every(unit => unit.heroId === 'squire'));
      const expected = threeRows ? ['front', 'back', 'horizon'] : ['front', 'back'];
      assert.deepEqual(heroes.map(unit => unit.row + ':' + unit.col).sort(), expected.flatMap(row => [0, 1, 2].map(col => row + ':' + col)).sort());
    }
  } finally {
    FEATURES.threeRowField = previous;
  }
});

void test('scenario ids are unique and the Holy Dragon has one', () => {
  const ids = SANDBOX_SCENARIOS.map((scenario) => scenario.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(
    SANDBOX_SCENARIOS.some((scenario) =>
      scenario.heroIds.includes('holyDragon')
    )
  );
});

void test('a push with no room for a deep boss still deals its base hit', () => {
  const start = createSandboxWith(5, ['holyDragon']);
  const dragon = start.heroes[0]!;
  const state = { ...start, hand: ['hurlAside' as const], energy: 3 };
  assert.ok(movementFailsOn(state, 'hurlAside', dragon.uid));
  assert.equal(movementBlockReasonOn(state, 'hurlAside', dragon.uid), 'No room behind');
  const after = sandboxReducer(state, {
    type: 'playCard',
    handIndex: 0,
    targetUid: dragon.uid,
  });
  const hit = after.heroes[0]!;
  assert.equal(hit.row, 'front');
  assert.ok(hit.hp + hit.guard < dragon.hp + dragon.guard);
});

void test('Back Step is offered but locked while a boss reaches back', () => {
  const state = createSandboxWith(5, ['holyDragon']);
  assert.equal(offeredMovement(state), 'backStep');
  assert.ok(movementBlockReason(state, 'backStep'));
  assert.equal(canMove(state, 'backStep'), false);
});

void test('Grand Griffon Rio starts alone and grounded on Frontline, then flies into Midline in his training scenario', () => {
  const scenario = SANDBOX_SCENARIOS.find(({ id }) => id === 'grandGriffon')!;
  const previous = FEATURES.threeRowField;
  try {
    for (const threeRows of [true, false]) {
      FEATURES.threeRowField = threeRows;
      const fight = createSandboxWith(5, scenario.heroIds, scenario.startsInPlace);
      const { heroes } = fight;
      assert.deepEqual(heroes.map(({ heroId }) => heroId), ['grandGriffon']);
      const rio = heroes[0]!;
      assert.equal(rio.row, 'front');
      assert.equal(combatRowOf(rio), 'front');
      assert.equal(rio.statuses.aloft, 0);
      assert.deepEqual(cellNamesOf(rio), ['front:1', 'front:1.5', 'back:1', 'back:1.5']);
      const flying = endTurn({ ...fight, heroes: [{ ...rio, moveIndex: 1 }] }).heroes[0]!;
      assert.equal(combatRowOf(flying), 'back');
      assert.equal(flying.statuses.aloft, 3);
    }
  } finally {
    FEATURES.threeRowField = previous;
  }
});

void test('Grand Griffon Rio holds the centre column, front and back', () => {
  const { heroes } = createSandboxWith(5, ['grandGriffon', 'squire']);
  const griffon = heroes.find((unit) => unit.heroId === 'grandGriffon');
  assert.ok(griffon);
  assert.deepEqual(cellNamesOf(griffon), ['front:1', 'front:1.5', 'back:1', 'back:1.5']);
  assert.equal(canPush(heroes, griffon), false);
});

// --- TEST DECKS ---
void test('test decks hold at least 4 cards in play, except the focused three-card barrel test', () => {
  for (const deck of SANDBOX_DECKS) {
    const cards = sandboxDeckCards(deck.id);
    if (deck.id === 'barrelKnockback') assert.deepEqual(new Set(cards), new Set(['bloodPact', 'explodingBarrel', 'ruin']));
    else assert.ok(new Set(cards).size >= 4, deck.id);
    const questOnly = cards.filter(card => !isCardInPlay(card));
    if (deck.id === 'metatronAppleTest') assert.deepEqual(new Set(questOnly), new Set(['goldenApple', 'enchantedGoldenApple']));
    else if (deck.id === 'questRewardsPlaytest') {
      assert.deepEqual(cards, ALL_CARD_IDS.filter(id => getCard(id).questOnly && isActiveCard(id) && !EVENT_DECKSET_CARD_IDS.includes(id)));
      assert.ok(cards.includes('sinWrathEpic') && cards.includes('sinWrathLegendary'));
      assert.ok(cards.includes('goldenApple') && cards.includes('enchantedGoldenApple'));
    } else if (deck.id === 'eventDeckset') {
      assert.deepEqual(cards, EVENT_DECKSET_CARD_IDS.filter(isActiveCard));
      assert.ok(cards.includes('colossus') && cards.includes('reedSickle'));
    } else assert.deepEqual(questOnly, [], deck.id);
  }
});

void test('Quest and Event Reward Decksets are disjoint and persist as Training selections', () => {
  const event = new Set(sandboxDeckCards('eventDeckset'));
  assert.ok(sandboxDeckCards('questRewardsPlaytest').every(card => !event.has(card)));
  assert.equal(restoreTrainingDecks({ deckId: 'eventDeckset' }).deckId, 'eventDeckset');
  assert.equal(restoreTrainingDecks({ deckId: 'questRewardsPlaytest' }).deckId, 'questRewardsPlaytest');
});

void test('deckset pools show only real, playable cards and preserve their signatures', () => {
  const listings = SANDBOX_DECKSETS.flatMap(deck => sandboxDeckCards(deck.id));
  assert.equal(SANDBOX_DECKSETS.length, 13);
  assert.ok(listings.every(id => sandboxDeckCards('all').includes(id)));
  for (const set of SANDBOX_DECKSETS) {
    const cards = sandboxDeckCards(set.id);
    assert.equal(new Set(cards).size, cards.length);
  }
  for (const id of ['sunspike', 'stormPiercer', 'steadyAim', 'deadeye', 'sharpshooter'] as const)
    assert.ok(sandboxDeckCards('archerSet').includes(id), id);
  for (const id of ['blackArrow', 'barbedVolley', 'retreatingShot', 'rimeArrow'] as const)
    assert.ok(sandboxDeckCards('rangerSet').includes(id), id);
  FEATURES.threeRowField = true;
  try { assert.ok(sandboxDeckCards('imbueSet').includes('eagleEye')); }
  finally { FEATURES.threeRowField = false; }
  assert.ok(sandboxDeckCards('meleeSet').includes('battleFury'));
  assert.ok(sandboxDeckCards('magicSet').includes('darkSurge'));
  assert.ok(sandboxDeckCards('cursedSet').includes('bane'));
  for (const id of ['boneWard', 'bulwark', 'plateArmor', 'standFirm'] as const)
    assert.ok(sandboxDeckCards('guardSet').includes(id), id);
  assert.ok(sandboxDeckCards('movementSet').includes('evasiveStep'));
  assert.ok(sandboxDeckCards('movementSet').includes('rushPotion'));
  assert.ok(sandboxDeckCards('imbueSet').includes('wardRune'));
  assert.ok(sandboxDeckCards('otherSet').includes('antidote'));
  assert.equal(restoreTrainingDecks({ deckId: 'otherSet' }).deckId, 'otherSet');
  assert.equal(restoreTrainingDecks({ deckId: 'archerSet' }).deckId, 'archerSet');
  assert.equal(restoreTrainingDecks({ deckId: 'range' }).deckId, 'range');
});

void test('elemental decksets include real projectile, melee, and magic cards without changing their playstyle', () => {
  assert.deepEqual(SANDBOX_ELEMENTAL_DECKSETS.map(deck => deck.id), ['fireSet', 'frostSet', 'lightningSet', 'healingSet']);
  for (const [set, projectile, melee, magic] of [
    ['fireSet', 'emberArrow', 'sear', 'emberParry'],
    ['frostSet', null, 'rimeSlash', 'frostBolt'],
    ['lightningSet', 'stormArrow', 'serratedSlash', 'forkedBolt'],
    ['healingSet', 'siphonArrow', 'drain', 'siphonBolt'],
  ] as const) {
    const cards = sandboxDeckCards(set);
    assert.equal(cards.length, new Set(cards).size);
    for (const [id, style] of [[projectile, 'archerSet'], [melee, 'meleeSet'], [magic, 'magicSet']] as const) {
      if (id === null) continue;
      assert.ok(cards.includes(id), id);
      assert.ok(!sandboxDeckCards(style).includes(id), id);
    }
    assert.equal(restoreTrainingDecks({ deckId: set }).deckId, set);
  }
  assert.ok(sandboxDeckCards('imbueSet').includes('emberRune'));
  assert.ok(!sandboxDeckCards('fireSet').includes('emberRune'));
  assert.equal(getCard('emberRune').rarity, 'epic');
  assert.ok(!sandboxDeckCards('lightningSet').includes('twinDaggers'), 'ordinary multi-hit cards are only in the practice build');
  assert.ok(!sandboxDeckCards('frostSet').includes('siphonArrow'));
});

void test('Stacked Buffs training deck has four copies of each family card', () => {
  const cards = sandboxDeckCards('stackedBuffs');
  assert.equal(cards.length, 16);
  for (const card of ['bulwark', 'instinct', 'sapStrength', 'sap'] as const) {
    assert.equal(cards.filter(id => id === card).length, 4);
  }
  const restored = restoreTrainingDecks({ deckId: 'stackedBuffs' });
  assert.deepEqual(activeTrainingCards(restored), cards);
  const fight = createSandbox(7, 'stackedBuffs');
  assert.equal(fight.hand.length + fight.drawPile.length, 16);
  assert.ok([...fight.hand, ...fight.drawPile].every(id => cards.includes(id)));
});

void test('a test deck leans on its theme: Lightning has Serrated Slash', () => {
  assert.ok(sandboxDeckCards('lightning').includes('serratedSlash'));
  for (const id of ['staticCharge', 'stormFront', 'overcharge'] as const)
    assert.ok(sandboxDeckCards('lightning').includes(id), id);
  assert.ok(!sandboxDeckCards('lightning').includes('darkCloak'));
  const fight = createSandbox(7, 'lightning');
  const all = [...fight.hand, ...fight.drawPile];
  assert.ok(all.every((id) => sandboxDeckCards('lightning').includes(id)));
});

void test('Fire, Poison and Bleed decks: every attack lays its status', () => {
  const themes = [
    ['fire', ['burn']],
    ['poison', ['poison']],
    ['bleed', ['bleed']],
  ] as const;
  for (const [deckId, status] of themes) {
    const cards = [...new Set(sandboxDeckCards(deckId))].map(getCard);
    assert.ok(cards.length >= 5, `${deckId} has ${cards.length}`);
    const attacks = cards.filter((card) =>
      card.effects.some((effect) => effect.kind === 'damage')
    );
    for (const card of attacks)
      assert.ok(
        card.effects.some((effect) =>
          (status as readonly string[]).includes(effect.kind)
        ),
        `${card.name} lays ${status}`
      );
  }
  assert.ok(!sandboxDeckCards('afflictions').includes('venomDart'));
});
void test('custom deck saves preserve distinct IDs and exact copy counts through editing and restoration', () => {
  const initial = restoreTrainingDecks(null);
  const hundred = Array<CardId>(100).fill('backhand');
  const first = saveTrainingDeck(initial, 'a', '  Hundred  ', hundred, false);
  assert.equal(first.customDecks[0]?.name, 'Hundred');
  assert.deepEqual(activeTrainingCards(first), hundred);
  assert.deepEqual(restoreTrainingDecks(JSON.parse(JSON.stringify(first))), first);
  assert.equal(saveTrainingDeck(first, 'a', 'bad', [...hundred, 'backhand'], true), first);
  assert.equal(saveTrainingDeck(first, 'a', 'bad', [], true), first);
  assert.equal(saveTrainingDeck(first, 'missing', 'bad', hundred, true), first);
  const invalid = restoreTrainingDecks({ customDecks: [{ id: 'broken', name: 'bad', cards: ['unknown'] }], activeCustomId: 'broken' });
  assert.equal(invalid.activeCustomId, null);
  const second = saveTrainingDeck(first, 'b', 'Second', ['frostBolt'], false);
  const edited = saveTrainingDeck(second, 'a', 'Pair', ['backhand', 'backhand'], true);
  assert.equal(edited.customDecks.length, 2);
  assert.equal(edited.activeCustomId, 'a');
  assert.deepEqual(edited.customDecks[1], second.customDecks[1]);
  assert.deepEqual(activeTrainingCards(edited), ['backhand', 'backhand']);
});

void test('custom deck hand, draw pile, scenarios, and subsequent hordes use the saved copies', () => {
  const deck = Array<CardId>(100).fill('backhand');
  const cardsOf = (combat: ReturnType<typeof createSandbox>) =>
    [...combat.hand, ...combat.drawPile, ...combat.discardPile].sort();
  assert.deepEqual(cardsOf(createSandbox(15, deck)), deck);
  assert.throws(() => createSandbox(15, [...deck, 'backhand']), RangeError);
  const scenario = createSandboxWith(25, ['squire'], true, deck);
  assert.deepEqual(cardsOf(scenario), deck);
  const enemy = { ...scenario.heroes[0]!, hp: 1 };
  const next = stepSandbox({ ...scenario, heroes: [enemy] }, { type: 'playCard', handIndex: 0, targetUid: enemy.uid });
  assert.equal(next.victory, true);
  assert.deepEqual(cardsOf(next.combat), deck);
  assert.deepEqual(cardsOf(createSandbox(7, ['frostBolt'])), ['frostBolt']);
});

void test('training defeat can retry the same encounter with its deck, restored HP, and current character', () => {
  const character = createCharacter();
  const deck: CardId[] = ['backhand', 'backhand', 'backhand'];
  const opening = createSandboxWith(11, ['squire'], true, deck, character.traits);
  const weak = { ...opening, player: { ...opening.player, hp: 1 } };
  const lost = stepSandbox(weak, { type: 'endTurn' });
  assert.equal(lost.victory, false);
  assert.equal(lost.combat.player.hp, 0);
  const trained = { ...character, traits: { ...character.traits, vigor: 64 } };
  const retry = retryTrainingFight(opening, trained);
  assert.deepEqual(retry.heroes, opening.heroes);
  assert.deepEqual(retry.hand, opening.hand);
  assert.equal(retry.player.hp, characterBonuses(trained.traits).maxHp);
  assert.equal(retry.player.traits?.vigor, 64);
  assert.equal(retry.turn, opening.turn);
});

void test('training applies skill picks to new fights, live purchases and refunds, and retry', () => {
  const character = { ...createCharacter(), level: 20 };
  const pick = { branch: 0, tier: 0, slot: 0 };
  const trained = applyCharacterAction(character, { type: 'skillPath', pick });
  const opening = createSandboxWith(11, ['squire'], true);
  const baseCost = movementCost(opening, 'charge');
  assert.equal(baseCost, 1);
  const pickedScenario = createSandboxWith(11, ['squire'], true, 'all', undefined, undefined, undefined, trained.skillPicks);
  const randomFight = createSandbox(11, 'all', undefined, undefined, undefined, undefined, trained.skillPicks);
  const edited = syncTrainingSkills({ ...opening, energy: 1 }, trained);
  for (const fight of [pickedScenario, randomFight, edited, retryTrainingFight(opening, trained)]) {
    assert.deepEqual(fight.player.skillPicks, trained.skillPicks);
    assert.equal(movementCost(fight, 'charge'), baseCost - 1);
    assert.equal(movementCost({ ...fight, lastMovement: { move: 'backStep', streak: 2, turn: fight.turn } }, 'charge'), 2);
  }
  assert.equal(edited.energy, 1, 'buying a skill does not refill energy');
  assert.equal(edited.heroes, opening.heroes, 'buying a skill does not reset the encounter');
  const refunded = applyCharacterAction(trained, { type: 'skillPath', pick });
  for (const fight of [syncTrainingSkills(edited, refunded), retryTrainingFight(pickedScenario, refunded)]) {
    assert.equal(movementCost(fight, 'charge'), baseCost);
    assert.equal(movementCost({ ...fight, lastMovement: { move: 'backStep', streak: 2, turn: fight.turn } }, 'charge'), 3);
  }
});

void test('scenarios are grouped by unit type, including the Seven Sins', () => {
  const groups = groupScenariosByUnitType();
  assert.deepEqual(groups.map((group) => group.label), ['Angels', 'Dragons', 'Beasts', 'Humans', 'Demi-humans', 'Demons', 'Seven Sins']);
  // Every scenario lands in exactly one section.
  const grouped = groups.flatMap((group) => group.scenarios.map((scenario) => scenario.id));
  assert.deepEqual([...grouped].sort(), SANDBOX_SCENARIOS.map((scenario) => scenario.id).sort());
  const idsOf = (label: string) => groups.find((group) => group.label === label)?.scenarios.map((scenario) => scenario.id).filter(id => !id.startsWith('regional:') && !id.startsWith('training:'));
  assert.deepEqual(idsOf('Dragons'), ['fulgurDragonknight', 'holyDragon', 'tempestWyrm']);
  assert.deepEqual(idsOf('Beasts'), ['wolfPack', 'grandGriffon']);
  // The Mage Borne bosses are Demi-humans, not Humans.
  assert.deepEqual(idsOf('Demi-humans'), ['mageBorneAstra', 'mageBorneAzula']);
  assert.deepEqual(idsOf('Demons'), ['kemor']);
  // Angel Mage is filed by its lead, not the sentinel standing in front.
  assert.ok(idsOf('Angels')?.includes('angelMage'));
});

void test('scenario tier follows its lead hero, so boss and elite names can be coloured', () => {
  const tierOf = (id: string) => {
    const scenario = SANDBOX_SCENARIOS.find((entry) => entry.id === id);
    assert.ok(scenario, id);
    return scenarioTier(scenario);
  };
  // The Angels from the playtest screenshot.
  assert.equal(tierOf('grandangelCerviel'), 'boss');
  assert.equal(tierOf('archangelZeruel'), 'boss');
  assert.equal(tierOf('zadkielOfDominations'), 'boss');
  // Elites, including one filed by its lead rather than the unit in front.
  assert.equal(tierOf('apollyonSeraph'), 'officer');
  // Angel Mage is a basic unit of the Angel Host (Sam, 2026-11-26).
  assert.equal(tierOf('angelMage'), 'grunt');
  assert.equal(tierOf('archers'), 'grunt');
  assert.equal(scenarioTier({ id: 'empty', name: 'Empty', blurb: '', heroIds: [] }), 'grunt');
});

void test('the Units tab lists every hero once, in unit type sections, weakest rank first', () => {
  const groups = groupUnitsByUnitType();
  assert.deepEqual(groups.map((group) => group.label), ['Angels', 'Dragons', 'Beasts', 'Humans', 'Demi-humans', 'Demons', 'Seven Sins', 'Stationary', 'Summons']);
  // Every hero in the catalog lands in exactly one section: Stationary if anchored, else its unit type.
  const listed = groups.flatMap((group) => group.heroIds);
  assert.deepEqual([...listed].sort(), [...ALL_HERO_IDS].sort());
  for (const group of groups) {
    for (const heroId of group.heroIds) {
      assert.equal(group.id, getHero(heroId).tier === 'summon' ? 'summons' : isAnchored({ heroId }) ? 'stationary' : unitTypeOf(heroId), heroId);
    }
  }
  const stationary = groups.find((group) => group.label === 'Stationary')?.heroIds ?? [];
  assert.ok(stationary.includes('ballista'));
  assert.ok(!groups.find((group) => group.label === 'Humans')?.heroIds.includes('ballista'));
  // Ranks never go backwards inside a section (grunts, elites, champions, bosses).
  const rank = ['grunt', 'elite', 'officer', 'boss', 'summon'];
  for (const group of groups) {
    const ranks = group.heroIds.map((id) => rank.indexOf(getHero(id).tier));
    assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b), group.label);
  }
  const humans = groups.find((group) => group.label === 'Humans')?.heroIds ?? [];
  assert.deepEqual(humans.slice(0, 2), ['squire', 'bard']);
  const demiHumans = groups.find((group) => group.label === 'Demi-humans')?.heroIds ?? [];
  assert.deepEqual(groups.find(group => group.id === 'demon')?.heroIds, ['kemor']);
  for (const id of ['mageBorneAstra', 'mageBorneAzula', 'elfQueen', 'dwarfKing'] as const)
    assert.ok(demiHumans.includes(id), id);
});

void test('a solo unit fight puts just that unit on the field', () => {
  for (const heroId of ALL_HERO_IDS) {
    const scenario = soloUnitScenario(heroId);
    const fight = createSandboxWith(1, scenario.heroIds, scenario.startsInPlace);
    assert.deepEqual(fight.heroes.map((unit) => unit.heroId), [heroId], heroId);
  }
});

void test('a unit info lists its rotation, conditional alternatives, and second phase', () => {
  for (const heroId of ALL_HERO_IDS) {
    const hero = getHero(heroId);
    const moves = describeHeroMoveList(heroId);
    const conditional = hero.moves.filter(move => move.closeRangeShove).length;
    const comboMoves = ['holt', 'lysa', 'ivoryWerewolf', 'wolfCentaur', 'apollyonSeraph', 'ballista'].includes(heroId) ? 2 : 0;
    const stagAlternatives = heroId === 'winterfallStag' ? 2 : 0;
    const yulaelBarrier = heroId === 'angelknightYulael' ? 1 : 0;
    const rioAirAttacks = heroId === 'grandGriffon' ? 3 : 0;
    if (heroId === 'holyKing') {
      assert.deepEqual(moves.map(move => move.name), ["Call the King's Hand", 'Rally', 'Royal Protection', 'Rally', 'Royal Recovery',
        'Advance', 'Relieve', 'Rally', 'Rage Charge', 'Call High Priest Leo', 'Royal Advance', 'Royal Bastion',
        'Royal Back Step', 'Royal Charge', 'Execution Windup', "King's Execution", 'Crownfall', 'Oath of Judgment']);
      assert.equal(moves.find(move => move.name === 'Rage Charge')?.intents[0]?.text, '2');
    } else {
      assert.equal(moves.length, hero.moves.length + conditional + comboMoves + stagAlternatives + yulaelBarrier + rioAirAttacks + Number(!!hero.openingMove) + (hero.secondPhase?.moves.length ?? 0), heroId);
    }
    assert.equal(moves.filter(move => move.name === 'Repel').length, conditional, heroId);
    assert.ok(moves.every((move) => move.intents.length > 0), heroId);
  }
  const yulael = describeHeroMoveList('angelknightYulael');
  assert.ok(yulael.some(move => move.name === 'Concentrate Power' && move.isSignature));
  assert.ok(yulael.some(move => move.name === 'Angel Barrier' && move.isSignature));
  assert.ok(!yulael.some(move => move.name === 'Angel Parry'));
  assert.ok(describeHeroMoveList('winterfallStag').some(move => move.name === 'Antler Clamp'));
  assert.ok(describeHeroMoveList('winterfallStag').some(move => move.name === 'Iron Avalanche'));
  assert.deepEqual(describeHeroMoveList('squire').map((move) => [move.name, move.intents.map((intent) => intent.text)]), [
    ['Swing', ['5']],
    ['Raise Shield', ['4', '3']],
  ]);
  assert.ok(describeHeroMoveList('cervielSword').some((move) => move.name.startsWith('Phase 2 · ')));
  assert.equal(describeHeroMoveList('kemor').at(-1)?.name, 'Ruthless Sun');
});

void test('a solo unit names the line it prefers to fight from', () => {
  // FEATURES.threeRowField is off in this file, so rows fold onto two lines.
  assert.match(soloUnitScenario('squire').blurb, /Frontline$/);
  assert.match(soloUnitScenario('archer').blurb, /Midline$/);
});

void test('unit stats read its rank, HP, line and traits from the catalog', () => {
  const statsOf = (heroId: Parameters<typeof describeUnitStats>[0]) =>
    Object.fromEntries(describeUnitStats(heroId).map((stat) => [stat.label === 'Trait' ? stat.value : stat.label, stat.value]));
  assert.equal(statsOf('holyKing')['HP'], '120');
  assert.equal(statsOf('holyKing')['Preferred line'], 'Backline');
  const ballista = statsOf('ballista');
  assert.equal(ballista['Rank'], 'Elite');
  assert.equal(ballista['HP'], String(getHero('ballista').maxHp));
  assert.equal(ballista['Unit type'], 'Humans');
  assert.ok('Anchored' in ballista && 'Longrange' in ballista);
  // Armor only shows on a hero that has some.
  assert.ok(!('Armor' in statsOf('squire')));
  assert.equal(statsOf('hornedSentinel')['Armor'], String(getHero('hornedSentinel').armor));
});

void test('Infinite Energy waives training costs without changing the hand or refilling energy', () => {
  const opening = createSandboxWith(7, ['squire', 'archer'], true, ['decimate', 'decimate']);
  const ready = { ...opening, energy: 0, playHistory: [] };
  const target = ready.heroes.find(unit => unit.row === 'front')!;
  assert.equal(canPlayCard(ready, 0), false);
  const training = setTrainingInfiniteEnergy(ready, true);
  assert.equal(training.hand, ready.hand);
  const played = playCard(training, 0, target.uid);
  assert.ok(played.discardPile.includes('decimate'));
  assert.equal(played.energy, 0);
  assert.equal(played.playHistory?.find(entry => 'cardId' in entry && entry.cardId === 'decimate' && 'cost' in entry && entry.cost === 0)?.turn, training.turn);
  assert.equal(retryTrainingFight(training, createCharacter()).trainingInfiniteEnergy, true);
  assert.equal(canPlayCard(setTrainingInfiniteEnergy(training, false), 0), false);
  const tired = { ...training, movementFatigue: 2 };
  assert.ok(movementCost(tired, 'backStep') > 0);
  assert.equal(canMove(setTrainingInfiniteEnergy(tired, false), 'backStep'), false);
  assert.equal(move(tired, 'backStep').lastMovement?.move, 'backStep');
  assert.equal(move(tired, 'backStep').energy, 0);
});

void test('Immortal damage history totals each turn and excludes damage while off', () => {
  const start = createSandboxWith(7, ['squire'], true);
  assert.equal(start.trainingDamage, undefined);
  const on = setTrainingImmortal(start, true);
  const hit = { ...on, player: loseHp(on.player, 7) };
  assert.equal(trainingTurnDamage(hit), 7);
  const off = setTrainingImmortal(hit, false);
  const real = { ...off, player: loseHp(off.player, 3) };
  assert.equal(trainingTurnDamage(real), 7);
  const resumed = setTrainingImmortal(real, true);
  const after = sandboxReducer(resumed, { type: 'endTurn' });
  assert.equal(after.player.hp, real.player.hp);
  assert.deepEqual(after.trainingDamage?.completed, [{
    turn: start.turn, damage: 7 + after.player.damageTaken - resumed.player.damageTaken,
  }]);
  assert.equal(trainingTurnDamage(after), 0);

  const next = { ...after, player: { ...after.player,
    statuses: { ...after.player.statuses, poison: 7 } } };
  const opening = startPlayerTurn(next);
  assert.equal(trainingTurnDamage(opening), 7, 'Poison belongs to the turn it opens');
  assert.deepEqual(opening.trainingDamage?.completed?.at(-1), { turn: next.turn, damage: 0 });
});

void test('Immortal training still reports attacks and afflictions without losing or restoring HP', () => {
  const opening = createSandboxWith(7, ['squire'], true);
  const wounded = { ...opening, player: { ...opening.player, hp: 50,
    statuses: { ...opening.player.statuses, burn: 4, poison: 5, hex: 6, bleed: 3, shock: 6 } } };
  const protectedFight = setTrainingImmortal(wounded, true);
  assert.equal(protectedFight.player.hp, 50);
  const { player } = protectedFight;
  const damageSources = [(target: typeof player) => takeHit(target, 20, 'melee'),
    (target: typeof player) => takeHit(target, 20, 'magic', true),
    (target: typeof player) => applyBurn(target, 9), poisonTick, hexBurn,
    (target: typeof player) => bleedOnAttack(target, 3), burstShock,
    (target: typeof player) => loseHp(target, 1000)];
  for (const dealDamage of damageSources) {
    const after = dealDamage(player);
    const ordinary = dealDamage(wounded.player);
    assert.ok(after.damageTaken > player.damageTaken);
    assert.deepEqual(after, { ...ordinary, hp: player.hp, trainingImmortal: true });
  }
  const guarded = takeHit({ ...player, guard: 15 }, 20, 'magic');
  assert.equal(guarded.hp, player.hp);
  assert.equal(guarded.guard, 0);
  assert.equal(guarded.damageTaken - player.damageTaken, 5);
  const live = sandboxReducer(protectedFight, { type: 'endTurn' });
  assert.equal(live.player.hp, 50);
  assert.ok(live.turn > opening.turn);
  assert.equal(live.player.trainingImmortal, true);
  assert.ok(live.playHistory?.some(entry => 'heroId' in entry && entry.hpLost === 0 && (entry.simulatedDamage ?? 0) > 0));
  const vulnerable = setTrainingImmortal(live, false);
  assert.equal(vulnerable.player.hp, 50);
  assert.equal(vulnerable.player.trainingImmortal, undefined);
  assert.equal(takeHit(vulnerable.player, 10, 'magic', true).hp, 40);
  assert.equal(opening.player.trainingImmortal, undefined);
});

void test('a push on every enemy reports the Anchored Ballista it could not move', () => {
  const start = createSandboxWith(5, ['ballista', 'squire']);
  const ballista = start.heroes.find(unit => unit.heroId === 'ballista')!;
  const state = { ...start, hand: ['forceReap' as const], energy: 3 };
  // Force Reap aims at no one: it pushes everyone, so the Ballista resists without being targeted.
  assert.deepEqual(forcedMoveResistersOf(state, 'forceReap', undefined), [ballista.uid]);
});
