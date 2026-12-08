import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addFixedGuard, addStatus, createCombatant, endOfTurnUpkeep } from './combatant.ts';
import { playCard, startCombat } from './combat.ts';
import { describeCard, describeFortifyRule } from './describe.ts';

void test('Fortify 1–3 multiply one positive Guard gain and round down', () => {
  for (const [rank, bonus, multiplier] of [[1, 16, '1.5×'], [2, 19, '1.75×'], [3, 22, '2×']] as const) {
    const ready = addStatus(addFixedGuard(createCombatant(40, 40), 4), 'fortify', rank);
    assert.equal(addFixedGuard(ready, 0).statuses.fortify, rank);
    assert.equal(endOfTurnUpkeep(ready).statuses.fortify, rank);
    const spent = addFixedGuard(ready, 11);
    assert.equal(spent.guard, 4 + bonus);
    assert.equal(spent.statuses.fortify, 0);
    assert.equal(addFixedGuard(spent, 11).guard, 15 + bonus);
    assert.ok(describeFortifyRule('Fortify ' + rank)?.description.includes(multiplier));
  }
});

void test('Fortify keeps the highest rank rather than adding ranks', () => {
  const ready = addStatus(createCombatant(40, 40), 'fortify', 2);
  assert.equal(addStatus(ready, 'fortify', 1).statuses.fortify, 2);
  assert.equal(addStatus(ready, 'fortify', 3).statuses.fortify, 3);
});

void test('Ruin Shelter grants Guard first, then Fortify for the next gain', () => {
  const base = startCombat({ hp: 50, maxHp: 50, deck: ['ruinShelter', 'shoulderPlate'], heroIds: ['squire'], might: 1, seed: 7 });
  const state = { ...base, waveArrival: false, hand: ['ruinShelter' as const], energy: 4 };
  const played = playCard(state, 0, 0);
  assert.deepEqual(describeCard('ruinShelter'), ['Guard 16', 'Fortify 1']);
  assert.equal(played.player.guard, 16);
  assert.equal(played.player.statuses.fortify, 1);
  assert.equal(played.player.statuses.reflect, 0);
  assert.ok(describeCard('shoulderPlate', played.player).includes('Guard 16'));
  const followUp = playCard({ ...played, hand: ['shoulderPlate'] }, 0, 0);
  assert.equal(followUp.player.guard, 32);
  assert.equal(followUp.player.statuses.fortify, 0);
  const legacy = playCard({ ...state, player: { ...state.player, legacyRuinShelter: true } }, 0, 0);
  assert.equal(legacy.player.statuses.reflect, 1);
  assert.equal(legacy.player.statuses.fortify, 0);
});
