import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_CARD_IDS, getCard } from './cards.ts';
import { canImbueOnto, imbueLimitFor } from './imbue.ts';
import type { Imbue } from './types.ts';

void test('Imbue slots follow the target card rarity, including stackable gifts', () => {
  const caps = { basic: 3, common: 3, uncommon: 3, rare: 2, epic: 1, legendary: 1 };
  const bonus: Imbue = { gift: { kind: 'effect', effect: { kind: 'guard', amount: 1 } } };
  for (const card of ALL_CARD_IDS) {
    const { type, rarity } = getCard(card);
    assert.equal(imbueLimitFor(card), type === 'buff' || type === 'imbue' || type === 'utility' ? 0 : caps[rarity]);
    if (type === 'utility') assert.equal(canImbueOnto(bonus.gift, card, []), false);
    assert.equal(canImbueOnto(bonus.gift, card, Array.from({ length: imbueLimitFor(card) }, () => bonus)), false);
  }
});
