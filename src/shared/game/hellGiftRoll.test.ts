import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NEW_SIN_REROLL_CONQUEST_VERSION } from '../constants/hellReroll.ts';
import { HELL_GIFT_POOLS, EXPANDED_HELL_GIFT_POOLS, SIN_CARD_GIFT_POOLS, SIN_LEGENDARY_GIFT_POOLS, sinDecksetLegendaries } from './hellArtifacts.ts';
import { runHellGiftHost, runHellGiftOffers, type HellGiftRun } from './hellGiftRoll.ts';

const runAt = (conquestVersion: number, dailyKey: string): HellGiftRun =>
  ({ dailyKey, attempt: 0, conquestVersion, deck: [], character: { inventory: [] } });

void test('from v154 the Hell reroll calls a different Sin and none of the first Sin\'s gifts', () => {
  for (let i = 0; i < 30; i++) {
    const run = runAt(NEW_SIN_REROLL_CONQUEST_VERSION, 'day-' + i);
    const first = runHellGiftHost(run);
    assert.notEqual(runHellGiftHost(run, true), first);
    const firstPool = new Set<string>([...HELL_GIFT_POOLS[first], ...EXPANDED_HELL_GIFT_POOLS[first], ...SIN_CARD_GIFT_POOLS[first],
      ...SIN_LEGENDARY_GIFT_POOLS[first], ...sinDecksetLegendaries(first, true)].map(gift => gift.id));
    for (const gift of runHellGiftOffers(run, true)) assert.ok(!firstPool.has(gift.id), gift.id + ' still comes from ' + first);
  }
});

void test('before v154 the reroll keeps the same Sin', () => {
  const run = runAt(NEW_SIN_REROLL_CONQUEST_VERSION - 1, 'day-1');
  assert.equal(runHellGiftHost(run, true), runHellGiftHost(run));
});
