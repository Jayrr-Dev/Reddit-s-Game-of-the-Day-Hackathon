import assert from 'node:assert/strict';
import { test } from 'node:test';
import { characterBonuses, traitNodeArms, traitNodeGains } from './character.ts';
import { endTurn, startCombat } from './combat.ts';
import type { CardId } from './cards.ts';
import { createRun, runReducer } from './run.ts';
import { createEndless } from './endless.ts';

const nodes = traitNodeArms('endurance').right.filter(id => !!traitNodeGains('endurance', id).cardsPerTurn);
const deck = Array<CardId>(20).fill('backhand');

void test('five Reserve points become one draw each, without changing Max Energy', () => {
  assert.equal(nodes.length, 5);
  for (const id of nodes) {
    assert.deepEqual(traitNodeGains('endurance', id), { cardsPerTurn: 1 });
    assert.deepEqual(traitNodeGains('endurance', id, false, false, true), { retainEnergy: 1 });
  }
  const stats = characterBonuses({ endurance: 64 });
  assert.deepEqual([stats.retainEnergy, stats.maxEnergy, stats.cardsPerTurn], [6, 15, 11]);
  const setup = { hp: 200, maxHp: 200, deck, heroIds: ['squire' as const], might: 1, seed: 11 };
  for (const [traitNodes, expected] of [[nodes.slice(0, 1), 7], [nodes, 11]] as const) {
    const battle = startCombat({ ...setup, traitNodes: { endurance: traitNodes } });
    assert.equal(battle.hand.length, expected);
    assert.equal(endTurn(battle).hand.length, expected);
  }
});

void test('Story and Daily keep the exact Endurance layout issued with the run', () => {
  for (const version of [56, 57] as const) {
    const ready = createRun('endurance-draw', undefined, 0, 0, [], undefined, 1, undefined, false, version);
    const run = runReducer(ready, {type:'chooseStop',option:0});
    assert.equal(run.phase.kind,'combat');
    assert.equal(!!run.phase.combat.player.legacyRetainNodes, version === 56);
  }
  for (const version of [9, 10] as const) {
    const run = createEndless('endurance-draw', deck, version);
    assert.equal(run.phase.kind,'combat');
    assert.equal(!!run.phase.combat.player.legacyRetainNodes, version === 9);
  }
});
