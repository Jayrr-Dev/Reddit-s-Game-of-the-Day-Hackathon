import assert from 'node:assert/strict';
import { test } from 'node:test';
import { regionConqueredSummary } from './regionSummary.ts';
import { computeScore } from '../../shared/game/run.ts';

void test('a conquered region shows the run tally under its banner', () => {
  const stats = { wavesCleared: 12, heroesSlain: 1, regionsConquered: 1, turns: 40, damageDealt: 1234 };
  assert.deepEqual(regionConqueredSummary({ stats }),
    ['12 waves', '1 foe defeated', '1,234 damage dealt', computeScore(stats).toLocaleString('en-US') + ' points']);
  const { damageDealt: _old, ...legacy } = stats;
  assert.equal(regionConqueredSummary({ stats: legacy }).length, 3, 'older saves skip damage');
});
