import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startCombat } from './combat.ts';
import { energyDetails } from './energyDetails.ts';

void test('energy details split per-turn gain, cap and Reserve into base and run sources', () => {
  const state = startCombat({ hp: 100, maxHp: 100, deck: ['backhand'], heroIds: ['squire'], might: 1, seed: 19 });
  const player = { ...state.player, borrowedStats: { startingEnergy: 1, maxEnergy: -1, retainEnergy: 2 } };
  const details = energyDetails({ ...state, player, reserve: 1 });
  for (const [split, base, run] of [[details.perTurn, 3, 1], [details.max, 5, -1], [details.reserveSlots, 0, 2]] as const) {
    assert.equal(split.base, base);
    assert.equal(split.run, run);
    assert.equal(split.total, split.base + split.build + split.run, 'parts add up to what combat uses');
  }
  assert.equal(details.reserve, 1);
  assert.equal(details.isCarryBlocked, false);
});
