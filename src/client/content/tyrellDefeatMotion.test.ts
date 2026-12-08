import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TYRELL_DEFEAT_CEL_START_MS, TYRELL_DEFEAT_CONTACT_MS, TYRELL_DEFEAT_MS, TYRELL_DEFEAT_FADE_MS } from './tyrellDefeatMotion.ts';

test('Tyrell contacts the floor before the final pose is held and faded', () => {
  assert.deepEqual(TYRELL_DEFEAT_CEL_START_MS, [0, 65, 115, 175, 265, 355, 445]);
  assert.equal(TYRELL_DEFEAT_CONTACT_MS, 445);
  assert.ok(TYRELL_DEFEAT_MS - TYRELL_DEFEAT_FADE_MS > TYRELL_DEFEAT_CONTACT_MS + 100);
});