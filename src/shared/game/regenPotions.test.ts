import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardsOfRarity, getCard, type CardId } from './cards.ts';
import { playCard, startCombat, startPlayerTurn } from './combat.ts';
import { describeCard } from './describe.ts';
import { usesOf } from './uses.ts';

const potions = [
  ['bloodmossTonic', 'rare', 'Heal 4'],
  ['galeTonic', 'rare', 'Rush 1'],
  ['bastionDraught', 'rare', 'Guard 6'],
  ['starheartElixir', 'legendary', 'Energy 2'],
] as const;

void test('regeneration potions are real Utility offers with Lasting 3 and three uses per fight', () => {
  for (const [id, rarity, rule] of potions) {
    const card = getCard(id);
    assert.equal(card.type, 'utility');
    assert.equal(card.rarity, rarity);
    assert.ok(cardsOfRarity(rarity).includes(id));
    assert.equal(usesOf(id), 3);
    const lines = describeCard(id);
    assert.ok(lines.includes(rule));
    assert.ok(lines.some(line => line.includes('Lasting 3')));
    assert.ok(lines.some(line => line.includes('Consume 3/3')));
  }
});

void test('potions pulse three times in all and stop without returning to the deck', () => {
  for (const [id] of potions) {
    const setup = startCombat({ hp: 30, maxHp: 70, deck: [], heroIds: ['squire'], might: 1, seed: 6 });
    const ready = { ...setup, hand: [id] as CardId[], energy: 2, usesSpent: { [id]: 2 } };
    const played = playCard(ready, 0, -1);
    const next = startPlayerTurn(played);
    const third = startPlayerTurn(next);
    const expired = startPlayerTurn(third);
    for (const active of [played, next, third]) {
      assert.equal(active.lastingPlays?.[0]?.cardId, id);
      assert.ok(!active.hand.includes(id) && !active.removedPile.includes(id));
    }
    assert.equal(expired.lastingPlays?.length, 0);
    assert.ok(expired.removedPile.includes(id));
    assert.ok(!expired.hand.includes(id) && !expired.discardPile.includes(id));
    if (id === 'bloodmossTonic') assert.deepEqual([played, next, third, expired].map(s => s.player.hp), [34, 38, 42, 42]);
    if (id === 'galeTonic') assert.deepEqual([played, next, third, expired].map(s => s.player.statuses.rush), [1, 2, 3, 3]);
    if (id === 'bastionDraught') assert.deepEqual([played, next, third, expired].map(s => s.player.guard), [6, 6, 6, 0]);
    if (id === 'starheartElixir') {
      const normal = startPlayerTurn({ ...ready, hand: [] });
      assert.equal(played.energy, 2);
      assert.equal(next.energy, normal.energy + 2);
      assert.equal(third.energy, normal.energy + 2);
      assert.equal(expired.energy, normal.energy);
    }
  }
});
