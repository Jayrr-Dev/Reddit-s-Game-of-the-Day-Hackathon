import assert from 'node:assert/strict';
import { test } from 'node:test';
import { characterBonuses, traitNodeArms, traitNodeGains } from './character.ts';
import { drawCards, endTurn, handCapacity, startCombat } from './combat.ts';
import type { CardId } from './cards.ts';
import { createRun, runReducer } from './run.ts';
import { createEndless } from './endless.ts';

const nodes = traitNodeArms('endurance').right.filter(id => !!traitNodeGains('endurance', id).handSize);
const deck = Array<CardId>(24).fill('backhand');

void test('Endurance adds five hand slots, without changing draw, Max Energy, or the remaining Reserve nodes', () => {
  assert.equal(nodes.length, 5);
  for (const id of nodes) {
    assert.deepEqual(traitNodeGains('endurance', id), { handSize: 1 });
    assert.deepEqual(traitNodeGains('endurance', id, false, false, false, true), { cardsPerTurn: 1 });
    assert.deepEqual(traitNodeGains('endurance', id, false, false, true), { retainEnergy: 1 });
  }
  const stats = characterBonuses({ endurance: 64 });
  assert.deepEqual([stats.retainEnergy, stats.maxEnergy, stats.cardsPerTurn, stats.handSize], [6, 15, 6, 5]);
  const setup = { hp: 200, maxHp: 200, deck, heroIds: ['squire' as const], might: 1, seed: 11 };
  for (const [traitNodes, cap] of [[[], 10], [nodes.slice(0, 1), 11], [nodes, 15]] as const) {
    const battle = startCombat({ ...setup, traitNodes: { endurance: [...traitNodes] } });
    assert.equal(battle.hand.length, 6);
    assert.equal(endTurn(battle).hand.length, 6);
    assert.equal(handCapacity(battle.player), cap);
    assert.equal(drawCards(battle, 20).hand.length, cap);
  }
  const legacy = startCombat({ ...setup, legacyEnduranceDraw: true, traitNodes: { endurance: nodes } });
  assert.equal(legacy.hand.length, 11);
  assert.equal(handCapacity(legacy.player), 11);
});

void test('Story and Daily keep their issued Endurance layout: Reserve, Draw, or Max hand size', () => {
  for (const version of [56, 57, 62, 63] as const) {
    const ready = createRun('endurance-draw', undefined, 0, 0, [], undefined, 1, undefined, false, version);
    const run = runReducer(ready, {type:'chooseStop',option:0});
    assert.equal(run.phase.kind,'combat');
    assert.equal(!!run.phase.combat.player.legacyRetainNodes, version === 56);
    assert.equal(!!run.phase.combat.player.legacyEnduranceDraw, version === 57 || version === 62);
  }
  for (const version of [9, 10, 15, 16] as const) {
    const run = createEndless('endurance-draw', deck, version);
    assert.equal(run.phase.kind,'combat');
    assert.equal(!!run.phase.combat.player.legacyRetainNodes, version === 9);
    assert.equal(!!run.phase.combat.player.legacyEnduranceDraw, version === 10 || version === 15);
  }
});
