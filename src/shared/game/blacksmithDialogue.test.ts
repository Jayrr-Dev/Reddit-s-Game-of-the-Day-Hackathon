import assert from 'node:assert/strict';
import test from 'node:test';
import { BLACKSMITH_DIALOGUE, BLACKSMITH_DIALOGUE_TIMING, BLACKSMITH_IDLE_LINES, blacksmithVisitLine } from './sinShopDialogue.ts';

void test('each forge visit speaks exactly one line from the dialogue pool', () => {
  const lines = [0, .2, .4, .7, .92].map(value => blacksmithVisitLine(BLACKSMITH_DIALOGUE, () => value));
  assert.ok(new Set(lines).size >= 3);
  for (const line of lines) assert.ok(typeof line === 'string' && (BLACKSMITH_DIALOGUE as readonly string[]).includes(line));
});

void test('idle remarks are separate from normal dialogue and wait at least one minute', () => {
  for (const line of BLACKSMITH_IDLE_LINES) assert.ok(!(BLACKSMITH_DIALOGUE as readonly string[]).includes(line));
  assert.ok(BLACKSMITH_DIALOGUE_TIMING.quiet >= 60_000);
  assert.equal(blacksmithVisitLine([], () => 0), undefined);
});
