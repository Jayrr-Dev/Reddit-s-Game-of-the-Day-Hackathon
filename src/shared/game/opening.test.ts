import assert from 'node:assert/strict';
import test from 'node:test';
import { getCard, type CardId } from './cards.ts';
import { startCombat } from './combat.ts';
import { describeCard } from './describe.ts';
import { imbueEffectsOf } from './imbue.ts';
import type { Imbue } from './types.ts';

void test('the Rare Opening Imbue guarantees the exact upgraded copy without adding an ordinary draw', () => {
  const deck: CardId[] = ['ruin','backhand','darkCloak','boneWard','spiteBolt','ruin','frostBolt','wardingBolt'];
  const [effect] = imbueEffectsOf('firstLightSigil');
  assert.equal(getCard('firstLightSigil').rarity, 'rare');
  assert.ok(describeCard('firstLightSigil').includes('Imbue: Opening'));
  assert.ok(effect);
  for (let seed = 1; seed < 30; seed++) {
    const setup = { hp: 66, maxHp: 66, deck, heroIds: ['squire' as const], seed, might: 1 };
    const regular = startCombat(setup);
    const upgraded = startCombat({ ...setup, copyImbues: { 5: [{ gift: effect.gift } satisfies Imbue] } });
    assert.equal(upgraded.turn, 1);
    assert.equal(upgraded.copies?.hand[0], 5);
    assert.equal(upgraded.hand.length, regular.hand.length);
    assert.equal(new Set([...(upgraded.copies?.hand ?? []), ...(upgraded.copies?.draw ?? [])]).size, deck.length);
  }
});
