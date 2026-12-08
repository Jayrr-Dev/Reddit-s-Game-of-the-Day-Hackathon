// ===================================================================
// SCORE COMMENT TESTS
// ===================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SHARE_MESSAGE_LENGTH,
  buildPodiumText,
  buildScoreComment,
  cleanShareMessage,
} from './scoreComment.ts';
import { FEATURES } from '../game/features.ts';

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
    '**Villain Run · Endless Run · Sat, Dec 5**\n\n24 waves cleared · Rank #2 today · 🔥 3-day streak'
  );
});

void test('turning endlessRunName off restores the Daily Run name', () => {
  FEATURES.endlessRunName = false;
  try {
    assert.match(buildScoreComment(DAILY_RUN, ''), /· Daily Run ·/);
  } finally {
    FEATURES.endlessRunName = true;
  }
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

void test('yesterday podium lists each board top 3 without pinging players', () => {
  const entries = [
    { rank: 1, username: 'alpha', score: 31 },
    { rank: 2, username: 'beta', score: 24 },
    { rank: 3, username: 'gamma', score: 19 },
    { rank: 4, username: 'delta', score: 9 },
  ];
  assert.equal(
    buildPodiumText('2026-12-04', { dailyRun: entries, story: [] }),
    "**Yesterday's top villains · Fri, Dec 4**\n\nEndless Run: 🥇 alpha (31 waves) · 🥈 beta (24 waves) · 🥉 gamma (19 waves)"
  );
  assert.equal(buildPodiumText('2026-12-04', { dailyRun: [], story: [] }), '');
});
