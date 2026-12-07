import assert from 'node:assert/strict';
import test from 'node:test';
import { COST_CURVE_CONFIG, withOverride } from './costCurveConfig.ts';
import { averageTurnDamage, currentBuildPower, playerPower, powerWithTraits, skillBonusAt } from './playerPower.ts';
import { buildStats, CURRENT_TRAIT_BOARD } from '../game/character.ts';
import { getCard } from '../game/cards.ts';
import { sandboxDeckCards } from '../game/sandboxDecks.ts';
import { PLAY_STYLES } from './playerStyles.ts';

void test('Skill steps are bought in order while points last', () => {
  const steps = [
    { name: 'Entry', points: 3 },
    { name: 'Edge', points: 5, damage: 1.25 },
    { name: 'Cap', points: 1, damage: 1.2 },
  ];
  assert.deepEqual(skillBonusAt(steps, 7).bought, ['Entry']);
  assert.equal(skillBonusAt(steps, 9).damage, 1.25 * 1.2);
});

void test('Every style gets stronger from level 1 to level 50', () => {
  for (const style of PLAY_STYLES) {
    const early = playerPower(COST_CURVE_CONFIG, style, 1);
    const late = playerPower(COST_CURVE_CONFIG, style, 50);
    assert.ok(late.power > early.power, style.id);
    assert.ok(late.hp >= early.hp && late.damagePerTurn > early.damagePerTurn, style.id);
  }
});

void test('Each style damage trait raises its own deck damage', () => {
  const byStyle = {
    archer: 'dexterity',
    melee: 'strength',
    mage: 'intelligence',
    curses: 'scorn',
  } as const;
  for (const [id, trait] of Object.entries(byStyle)) {
    const style = PLAY_STYLES.find((entry) => entry.id === id)!;
    const without = powerWithTraits(COST_CURVE_CONFIG, style, {});
    const trained = powerWithTraits(COST_CURVE_CONFIG, style, { [trait]: 32 });
    assert.ok(trained.damagePerTurn > without.damagePerTurn * 1.5, `${trait} on ${id}`);
  }
});

void test('Reserve carries unspent Energy into the next turn', () => {
  const deck = [{ cost: 4, damage: 10, stopped: 0, distance: false, copies: 1 }];
  const withoutReserve = averageTurnDamage(deck, { start: 3, retain: 0, max: 5 }, 1, 10);
  const withReserve = averageTurnDamage(deck, { start: 3, retain: 1, max: 5 }, 1, 10);
  assert.equal(withoutReserve, 0);
  assert.equal(withReserve, 5);
});

void test('Healing and Guard count as damage stopped', () => {
  const style = PLAY_STYLES.find((entry) => entry.id === 'curses')!;
  const plain = powerWithTraits(COST_CURVE_CONFIG, style, {});
  const tough = powerWithTraits(COST_CURVE_CONFIG, style, {
    endurance: 64,
    vigor: 64,
  });
  assert.ok(tough.blockedPerTurn > plain.blockedPerTurn);
});

void test('Range damage follows the target row: Frontline shots deal less', () => {
  const archer = PLAY_STYLES.find((entry) => entry.id === 'archer')!;
  const rowsOnly = (front: number, back: number) =>
    withOverride(
      withOverride(withOverride(COST_CURVE_CONFIG, 'player.rangeTargetRows.front', front), 'player.rangeTargetRows.back', back),
      'player.rangeTargetRows.horizon',
      0
    );
  const atFront = powerWithTraits(rowsOnly(1, 0), archer, {}).damagePerTurn;
  const atMidline = powerWithTraits(rowsOnly(0, 1), archer, {}).damagePerTurn;
  assert.ok(atFront < atMidline * 0.8, `${atFront} vs ${atMidline}`);
});

void test('Mage skills buy Channel turns and growth, not a flat damage multiplier', () => {
  const mage = PLAY_STYLES.find((style) => style.id === 'mage')!;
  const all = skillBonusAt(mage.skills, 100);
  assert.equal(all.channelTurns, 1); // Herald of the Arcane
  assert.equal(all.channelGrowth, 0.05); // Overwhelming Power, 5 ranks
  assert.ok(all.bought.some((name) => name.startsWith('Herald of the Arcane')));
});

void test('current build power rises with damage traits and is zero for an empty deck', () => {
  const deck = PLAY_STYLES.find((style) => style.id === 'melee')!.decksets.flatMap((id) => sandboxDeckCards(id)).map(getCard);
  const base = buildStats({ traits: {}, equipment: { rings: [], amulet: null }, traitNodes: {}, ...CURRENT_TRAIT_BOARD });
  const strong = buildStats({ traits: { strength: 32 }, equipment: { rings: [], amulet: null }, traitNodes: {}, ...CURRENT_TRAIT_BOARD });
  assert.equal(currentBuildPower(COST_CURVE_CONFIG, [], base), 0);
  assert.ok(currentBuildPower(COST_CURVE_CONFIG, deck, strong) > currentBuildPower(COST_CURVE_CONFIG, deck, base));
});
