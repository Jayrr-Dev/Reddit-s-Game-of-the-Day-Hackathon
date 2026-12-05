// ===================================================================
// SCORE COMMENT TESTS
// ===================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SHARE_MESSAGE_LENGTH,
  buildScoreComment,
  cleanShareMessage,
} from './scoreComment.ts';

const DAILY_RUN = {
  board: 'dailyRun',
  dailyKey: '2026-12-05',
  best: 24,
  rank: 2,
  streak: 3,
} as const;

void test('a Daily Run comment names the day, waves, rank and streak', () => {
  assert.equal(
    buildScoreComment(DAILY_RUN, ''),
    '**Villain Run · Daily Run · Sat, Dec 5**\n\n24 waves cleared · Rank #2 today · 🔥 3-day streak'
  );
});

void test('a Story comment counts points and skips a missing rank and a 0 streak', () => {
  assert.equal(
    buildScoreComment(
      {
        board: 'story',
        dailyKey: '2026-12-05',
        best: 4820,
        rank: null,
        streak: 0,
      },
      ''
    ),
    '**Villain Run · Story Mode · Sat, Dec 5**\n\n4,820 points'
  );
});

void test('the player message follows the score', () => {
  assert.match(
    buildScoreComment(DAILY_RUN, 'Pride hits hard'),
    /streak\n\nPride hits hard$/
  );
});

void test('messages are trimmed and capped', () => {
  assert.equal(cleanShareMessage('  hi  '), 'hi');
  assert.equal(cleanShareMessage(42), '');
  assert.equal(
    cleanShareMessage('x'.repeat(MAX_SHARE_MESSAGE_LENGTH + 9)).length,
    MAX_SHARE_MESSAGE_LENGTH
  );
});
