import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardsOfRarity, getCard, isCardInPlay } from './cards.ts';
import { SIN_CARD_SET, SIN_QUEST_DRAFTS } from './sinQuests.ts';

void test('the Sin Card Set has a unique Epic and Legendary per Sin, never ordinary random loot', () => {
  assert.equal(Object.keys(SIN_QUEST_DRAFTS).length, 7);
  assert.equal(new Set(SIN_CARD_SET).size, 14);
  for (const line of Object.values(SIN_QUEST_DRAFTS)) {
    assert.deepEqual(line.map(draft => getCard(draft.card).rarity), ['epic', 'legendary']);
    for (const draft of line) {
      assert.equal(getCard(draft.card).questOnly, true);
      assert.ok(getCard(draft.card).keywords.includes('unique'));
      assert.equal(isCardInPlay(draft.card), false);
      assert.ok(!cardsOfRarity(getCard(draft.card).rarity).includes(draft.card));
      assert.ok(draft.trigger && draft.objective && draft.offer && draft.turnIn);
    }
  }
});
