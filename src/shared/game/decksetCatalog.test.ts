import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard } from './cards.ts';
import { createSandboxWith } from './sandbox.ts';
import { decksetBattleDeck, isFeaturedDeckset, sandboxDeckCards, SANDBOX_DECKSETS, SANDBOX_ELEMENTAL_DECKSETS, trainingDeckCards } from './sandboxDecks.ts';
import { keepsUniqueLimit } from './unique.ts';

void test('twelve decksets place exactly three Legendaries in each reward pool and battle deck', () => {
  let memberships = 0;
  for (const [group, size, epics] of [[SANDBOX_DECKSETS, 30, 2], [SANDBOX_ELEMENTAL_DECKSETS, 20, 1]] as const) {
    for (const { id } of group) {
      assert.ok(isFeaturedDeckset(id), id);
      if (!isFeaturedDeckset(id)) throw new Error('Reference is not a deckset');
      const pool = sandboxDeckCards(id);
      const rewards = pool.filter(card => getCard(card).rarity !== 'basic');
      const recipe = decksetBattleDeck(id);
      assert.equal(rewards.length, size, id);
      assert.equal(rewards.filter(card => getCard(card).rarity === 'epic').length, epics, id);
      assert.equal(rewards.filter(card => getCard(card).rarity === 'legendary').length, 3, id);
      assert.equal(pool.length, new Set(pool).size, id);
      assert.equal(recipe.length, 20, id);
      assert.equal(recipe.filter(card => getCard(card).rarity === 'legendary').length, 3, id);
      assert.ok(recipe.every(card => pool.includes(card)) && keepsUniqueLimit(recipe), id);
      assert.deepEqual(trainingDeckCards(id), recipe, id);
      const combat = createSandboxWith(1066, ['squire'], false, id);
      assert.deepEqual([...combat.hand, ...combat.drawPile].sort(), recipe.slice().sort(), id);
      memberships += rewards.length;
    }
  }
  assert.equal(memberships, 320);
});
