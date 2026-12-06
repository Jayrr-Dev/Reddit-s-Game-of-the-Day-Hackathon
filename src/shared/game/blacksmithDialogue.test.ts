import assert from 'node:assert/strict';
import test from 'node:test';
import { BLACKSMITH_DIALOGUE, BLACKSMITH_DIALOGUE_TIMING, BLACKSMITH_IDLE_LINES, BLACKSMITH_LORE, BLACKSMITH_WORK_LINES, blacksmithVisitPair } from './sinShopDialogue.ts';

void test('each forge visit draws one lore line and one workshop line without a repeat', () => {
  const pairs = [0, .2, .4, .7, .92].map(value => blacksmithVisitPair(BLACKSMITH_DIALOGUE, BLACKSMITH_LORE.length, () => value));
  assert.ok(new Set(pairs.map(pair => pair?.join('/'))).size >= 3);
  for (const pair of pairs) {
    assert.ok(pair);
    assert.notEqual(pair[0], pair[1]);
    assert.ok((BLACKSMITH_LORE as readonly string[]).includes(pair[0]));
    assert.ok((BLACKSMITH_WORK_LINES as readonly string[]).includes(pair[1]));
  }
});

void test('idle remarks are separate from normal dialogue and wait at least one minute', () => {
  for (const line of BLACKSMITH_IDLE_LINES) assert.ok(!(BLACKSMITH_DIALOGUE as readonly string[]).includes(line));
  assert.ok(BLACKSMITH_DIALOGUE_TIMING.quiet >= 60_000);
  assert.equal(blacksmithVisitPair([], undefined, () => 0), undefined);
});
