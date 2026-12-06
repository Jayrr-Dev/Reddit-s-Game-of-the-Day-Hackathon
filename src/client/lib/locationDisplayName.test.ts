import assert from 'node:assert/strict';
import { test } from 'node:test';
import { locationDisplayName } from './locationDisplayName.ts';

void test('Winterfall relabels the old site without changing other places', () => {
  assert.equal(locationDisplayName("Griffon's Watch"), 'Winterfall');
  assert.equal(locationDisplayName('Winterfall'), 'Winterfall');
  assert.equal(locationDisplayName('Frostwatch'), 'Frostwatch');
});
