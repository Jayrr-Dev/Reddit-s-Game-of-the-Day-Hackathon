// ===================================================================
// STREAK FLAIR TESTS
// ===================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mayReplaceFlair, streakFlairText } from './streakFlair.ts';

void test('flair names the current streak in days', () => {
  assert.equal(
    streakFlairText({ current: 1, best: 1 }),
    '🔥 1-day villain streak'
  );
  assert.equal(
    streakFlairText({ current: 7, best: 9 }),
    '🔥 7-day villain streak'
  );
});

void test('the game may set flair when the player has none', () => {
  assert.equal(mayReplaceFlair(undefined), true);
  assert.equal(mayReplaceFlair(''), true);
});

void test('the game only replaces flair it set itself', () => {
  assert.equal(mayReplaceFlair('🔥 3-day villain streak'), true);
  assert.equal(mayReplaceFlair('Lore enjoyer'), false);
});
