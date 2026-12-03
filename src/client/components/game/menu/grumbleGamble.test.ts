import assert from 'node:assert/strict';
import test from 'node:test';
import { beginGrumbleVisit, buyGrumbleSpin, GRUMBLE_MACHINES } from './grumbleGamble.ts';

void test('one chosen machine per visit, with a free first spin except the 3x3 buy-in', () => {
  for (const machine of GRUMBLE_MACHINES) {
    let visit = beginGrumbleVisit(machine);
    const prices: number[] = [];
    for (let index = 0; index < 4; index++) {
      prices.push(visit.nextPrice);
      const next = buyGrumbleSpin({ ...visit, coins: 100 });
      assert.equal(next?.coins, 100 - visit.nextPrice);
      assert.equal(next?.machine, machine);
      visit = next!;
    }
    assert.deepEqual(prices, machine.kind === 'card-grid' ? [20, 30, 45, 68] : [0, 10, 15, 23]);
    assert.equal(buyGrumbleSpin({ ...visit, coins: visit.nextPrice - 1 }), undefined);
  }
});
