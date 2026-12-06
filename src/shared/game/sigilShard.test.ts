import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard } from './cards.ts';
import { playCard, startCombat, startPlayerTurn } from './combat.ts';
import { addStatus, typeBonus } from './combatant.ts';
import { decksetOwnerOf } from './decksetCatalog.ts';
import { describeCard } from './describe.ts';

void test('Sigil Shard grants an independent flat Surge 3 for exactly four turns', () => {
  const start = startCombat({ hp: 99, maxHp: 99, deck: ['sigilShard'], heroIds: ['squire'], might: 1, seed: 3 });
  const initial = { ...start, hand: ['sigilShard' as const], energy: 5, player: addStatus(start.player, 'surge', 2) };
  const card = getCard('sigilShard');
  assert.equal(card.type, 'buff');
  assert.equal(card.cost, 2);
  assert.equal(decksetOwnerOf('sigilShard'), 'magicSet');
  assert.equal(card.waitTurns, undefined);
  assert.deepEqual(describeCard('sigilShard'), ['Surge 3 while active', 'Lasting 4']);
  let state = playCard(initial, 0, -1);
  assert.equal(state.energy, 3);
  assert.equal(state.lastingPlays?.[0]?.expiresOnTurn, start.turn + 4);
  for (let turn = 0; turn < 4; turn++) {
    assert.equal(typeBonus(state.player, 'magic'), 5);
    assert.equal(typeBonus(state.player, 'melee'), 0);
    assert.equal(state.player.statuses.surge, 2);
    assert.deepEqual(state.heroes.map(hero => hero.hp), initial.heroes.map(hero => hero.hp));
    state = startPlayerTurn(state);
  }
  assert.equal(typeBonus(state.player, 'magic'), 2);
  assert.equal(state.player.lastingSurge, undefined);
  assert.equal(state.lastingPlays?.length, 0);
});

