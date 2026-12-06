import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EVENT_RARITY_ODDS,
  nextRarityMisses,
  risingRarityOdds,
  rollRatedEvent,
  type EventRarity,
} from './eventRarity.ts';

// --- HELPERS ---
const NO_MISSES = { rare: 0, epic: 0, legendary: 0 };
const weightOf = (
  odds: ReturnType<typeof risingRarityOdds>,
  tier: EventRarity
) => odds.find(([name]) => name === tier)![1];
const total = (odds: ReturnType<typeof risingRarityOdds>) =>
  odds.reduce((sum, [, weight]) => sum + weight, 0);

// --- RISING ODDS ---
void test('no misses keeps the published rarity odds', () => {
  assert.deepEqual(risingRarityOdds(NO_MISSES), EVENT_RARITY_ODDS);
});

void test('Rare +2, Epic +1 and Legendary +0.5 per miss; Common and Uncommon give up the difference', () => {
  const odds = risingRarityOdds({ rare: 3, epic: 4, legendary: 6 });
  assert.equal(weightOf(odds, 'Rare'), 24);
  assert.equal(weightOf(odds, 'Epic'), 18);
  assert.equal(weightOf(odds, 'Legendary'), 13);
  assert.ok(Math.abs(total(odds) - 100) < 1e-9);
  assert.ok(
    Math.abs(weightOf(odds, 'Common') / weightOf(odds, 'Uncommon') - 35 / 23) <
      1e-9
  );
  const extreme = risingRarityOdds({ rare: 99, epic: 99, legendary: 99 });
  assert.ok(Math.abs(total(extreme) - 100) < 1e-9);
  assert.ok(extreme.every(([, weight]) => weight >= 0));
});

void test('drawing a rarity resets only that rarity, every other one adds a miss', () => {
  const misses = { rare: 2, epic: 5, legendary: 9 };
  assert.deepEqual(nextRarityMisses(misses, 'Common'), {
    rare: 3,
    epic: 6,
    legendary: 10,
  });
  assert.deepEqual(nextRarityMisses(misses, 'Rare'), {
    rare: 0,
    epic: 6,
    legendary: 10,
  });
  assert.deepEqual(nextRarityMisses(misses, 'Epic'), {
    rare: 3,
    epic: 0,
    legendary: 10,
  });
  assert.deepEqual(nextRarityMisses(misses, 'Legendary'), {
    rare: 3,
    epic: 6,
    legendary: 0,
  });
});

void test('rolls use the odds they are given', () => {
  const pool = (
    ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'] as const
  ).map((rarity) => ({ rarity }));
  const boosted = risingRarityOdds({ rare: 0, epic: 0, legendary: 20 });
  assert.equal(rollRatedEvent(pool, 0.85, 0).tier, 'Epic');
  assert.equal(
    rollRatedEvent(pool, 0.85, 0, undefined, boosted).tier,
    'Legendary'
  );
});
