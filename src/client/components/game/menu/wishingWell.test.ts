import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rollWishingWell, WELL_OFFERINGS } from '../../../../shared/game/wishingWell.ts';

void test('higher offerings improve the odds at every reward threshold without guaranteeing a reward', () => {
  const rolls = WELL_OFFERINGS.map(amount =>
    Array.from({ length: 100 }, (_, step) => rollWishingWell(amount, (step + .5) / 100, 0)));
  assert.deepEqual(rolls.map(results => results.filter(result => result.quality === 0).length), [45, 33, 23]);
  for (const quality of [1, 2, 3, 4]) {
    const counts = rolls.map(results => results.filter(result => result.quality >= quality).length);
    assert.ok(counts[0]! < counts[1]! && counts[1]! < counts[2]!);
  }
});

void test('all three offerings can reach the same broad pool, including nothing and legendary', () => {
  const pools = WELL_OFFERINGS.map(amount => {
    const texts = new Set<string>();
    for (let step = 0; step < 100; step++) {
      for (let variant = 0; variant < 20; variant++) {
        texts.add(rollWishingWell(amount, (step + .5) / 100, (variant + .5) / 20).text);
      }
    }
    return [...texts].sort();
  });
  assert.equal(pools[0]?.length, 20);
  assert.deepEqual(pools[1], pools[0]);
  assert.deepEqual(pools[2], pools[0]);
});
