import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurn, startCombat } from './combat.ts';
import { starterEquipment } from './character.ts';
import { createRun, runReducer } from './run.ts';
import { createEndless } from './endless.ts';
import type { CardId } from './cards.ts';

const deck = Array<CardId>(16).fill('backhand');

void test('base draw is six on the first and later turns; a draw amulet adds one', () => {
  const setup = { hp: 100, maxHp: 100, deck, heroIds: ['squire' as const], might: 1, seed: 8 };
  for (const [amulet, expected] of [[null, 6], ['vr-a021', 7]] as const) {
    const fight = startCombat({ ...setup, equipment: { ...starterEquipment(), amulet } });
    assert.equal(fight.hand.length, expected);
    assert.equal(endTurn(fight).hand.length, expected);
  }
});

void test('older saves keep five cards; fresh Story and Daily runs draw six', () => {
  for (const [version, expected] of [[55, 5], [56, 6]] as const) {
    const ready = { ...createRun('six-draw-test', undefined, 0, 0, [], undefined, 1, undefined, false, version), deck };
    const state = runReducer(ready, { type: 'chooseStop', option: 0 });
    assert.equal(state.phase.kind, 'combat');
    assert.equal(state.phase.combat.hand.length, expected);
    assert.equal(endTurn(state.phase.combat).hand.length, expected);
  }
  for (const [version, expected] of [[8, 5], [9, 6]] as const) {
    const state = createEndless('six-draw-test', deck, version);
    assert.equal(state.phase.kind, 'combat');
    assert.equal(state.phase.combat.hand.length, expected);
    assert.equal(endTurn(state.phase.combat).hand.length, expected);
  }
});
