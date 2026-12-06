import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eventRuleTokens } from './eventRuleTokens.ts';

void test('formats event keywords without changing casing, punctuation, or unrelated words', () => {
  const input = 'Find an event or risk an ambush. Gain 10 GOLD and a Legendary Imbue.';
  const tokens = eventRuleTokens(input);
  assert.equal(tokens.map(token => token.text).join(''), input);
  assert.deepEqual(tokens.filter(token => token.tone).map(token => [token.text, token.tone]), [
    ['event', 'neutral'], ['ambush', 'neutral'], ['GOLD', 'energy'], ['Legendary', 'legendary'], ['Imbue', 'imbue'],
  ]);
  assert.deepEqual(eventRuleTokens('The water is black and still.'), [{ text: 'The water is black and still.' }]);
});

void test('shows HP costs in red and healing in green even in a single sentence', () => {
  const tokens = eventRuleTokens('Spend 10% of max HP and Heal 25 HP; lose 5 HP.');
  assert.deepEqual(tokens.filter(token => token.tone).map(token => [token.text, token.tone]), [
    ['max HP', 'hp'], ['Heal', 'heal'], ['HP', 'heal'], ['HP', 'hp'],
  ]);
});
