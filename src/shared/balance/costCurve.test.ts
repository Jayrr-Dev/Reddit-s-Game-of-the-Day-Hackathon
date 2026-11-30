import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_CARD_IDS, getCard, isCardInPlay } from '../game/cards.ts';
import { cardValueParts, scoreAllCards, scoreCard, targetValue } from './costCurve.ts';
import { COST_CURVE_CONFIG, withOverride } from './costCurveConfig.ts';
import { burnValue, frostPreventionValue, halvingValue, hexOnPrimedValue, hexValue, poisonValue } from './statusValues.ts';

const CONFIG = COST_CURVE_CONFIG;

void test('The target follows the curve: slot + energy x cost, times the rarity premium', () => {
  assert.equal(targetValue(CONFIG, 1, 'common'), 9);
  assert.equal(targetValue(CONFIG, 2, 'common'), 17);
  assert.equal(targetValue(CONFIG, 0, 'common'), CONFIG.curve.zeroCostFloor);
  assert.equal(targetValue(CONFIG, 1, 'basic'), 9 * CONFIG.rarityPremium.basic);
});

void test('Status values replay the game rules', () => {
  // Burn 3 deals 3 upfront, then 3 and 1 after actions. Frost is bounded by incoming damage.
  assert.equal(burnValue(3), 7);
  assert.equal(halvingValue(3), 4);
  // One follow-up per turn consumes the original 3 stacks on later turns, 3 then 1.
  const plain = { ...CONFIG, battle: { ...CONFIG.battle, hexCardsPerTurn: 1, afflictionTurnsLeft: 3, delayKeptPerTurn: 1, hexLandsLate: 1 } };
  assert.equal(hexValue(plain, 3), 8);
  assert.equal(poisonValue(plain, 8), 21);
});

void test('Hex on a hexed target bursts the new total at once', () => {
  const plain = { ...CONFIG, battle: { ...CONFIG.battle, hexCardsPerTurn: 1, afflictionTurnsLeft: 3, delayKeptPerTurn: 1, hexLandsLate: 1 } };
  // Hex 4 + 3 bursts for 14 and leaves 3 (worth 8); the old 4 alone was worth 12.
  assert.equal(hexOnPrimedValue(plain, 4, 3), 14 + 8 - 12);
});

void test('Per-hit Poison stacks add up before it is priced', () => {
  const parts = cardValueParts(CONFIG, getCard('venomCoat'));
  const stacks = 3 * CONFIG.imbue.hitsPerPlay;
  assert.equal(parts[0]?.points, poisonValue(CONFIG, stacks) * CONFIG.imbue.playsLeft);
});

void test('A forced move on ALL moves every hero in reach', () => {
  const one = cardValueParts(CONFIG, getCard('forcePull')).find((part) => part.label === 'pull');
  const all = cardValueParts(CONFIG, getCard('convergence')).find((part) => part.label === 'pull');
  assert.equal(all?.points, (one?.points ?? 0) * CONFIG.battle.heroesInReach);
});

void test('Every effect on every card in play gets a price', () => {
  for (const id of ALL_CARD_IDS.filter(isCardInPlay)) {
    const card = getCard(id);
    for (const part of cardValueParts(CONFIG, card)) {
      assert.ok(Number.isFinite(part.points), `${id}: ${part.label} is not a number`);
      // Unique limits copies in deck construction; the per-play benchmark prices it as neutral.
      if (part.label !== 'unique') assert.notEqual(part.points, 0, `${id}: ${part.label} is priced at 0; give it a price in costCurve.ts`);
    }
  }
});

void test('Known cards land where the benchmark put them', () => {
  assert.equal(scoreCard(CONFIG, 'boneWard').verdict, 'on curve');
  assert.equal(scoreCard(CONFIG, 'whisperHex').verdict, 'too strong');
  assert.equal(scoreCard(CONFIG, 'dispel').verdict, 'too weak');
  assert.equal(scoreAllCards(CONFIG).length, ALL_CARD_IDS.filter(isCardInPlay).length);
});

void test('An override changes one number and leaves the defaults alone', () => {
  const cheaperEnergy = withOverride(CONFIG, 'curve.energyValue', 6);
  assert.equal(targetValue(cheaperEnergy, 1, 'common'), 7);
  assert.equal(CONFIG.curve.energyValue, 8);
  assert.throws(() => withOverride(CONFIG, 'battle.typo', 1), /Unknown config number/);
});

void test('Frost can only prevent damage up to the available enemy hits', () => {
  assert.equal(frostPreventionValue(CONFIG, 3), 6);
  assert.equal(frostPreventionValue(CONFIG, 20), 15);
});
