import assert from 'node:assert/strict';
import test from 'node:test';
import { resultsStatPages } from './resultsPages.ts';

const stats = { wavesCleared: 13, heroesSlain: 31, regionsConquered: 0, turns: 40 };

void test('older runs without damage tracking leave the Damage dealt row out', () => {
  const [slaughter] = resultsStatPages(stats);
  assert.ok(!slaughter!.stats.some(row => row.label === 'Damage dealt'));
  const [tracked] = resultsStatPages({ ...stats, damageDealt: 0 });
  assert.ok(tracked!.stats.some(row => row.label === 'Damage dealt'));
});

void test('spoils add gold and deck rows after regions', () => {
  const [, spoils] = resultsStatPages(stats, { goldEarned: 120, deckSize: 18 });
  assert.deepEqual(spoils!.stats.map(row => row.label), ['Regions conquered', 'Gold earned', 'Cards in deck']);
});
