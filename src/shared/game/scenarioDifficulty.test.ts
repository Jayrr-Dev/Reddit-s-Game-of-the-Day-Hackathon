import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SANDBOX_SCENARIOS } from './sandbox.ts';
import { scenarioDifficultyOf } from './scenarioDifficulty.ts';
import { groupTrainingScenariosByRegion, trainingScenarioRegion } from './trainingScenarioCatalog.ts';

void test('every region meets the 5/4/3/2/1 difficulty quota, easiest first', { todo: 'v151 slower Grunt/Elite growth shifted labels; re-pick lineups (Sam to confirm)' }, () => {
  const regions = groupTrainingScenariosByRegion(SANDBOX_SCENARIOS).filter(group => group.id.startsWith('region-'));
  assert.equal(regions.length, 9);
  for (const group of regions) {
    const labels = group.scenarios.map(scenario => scenarioDifficultyOf(scenario, trainingScenarioRegion(scenario))?.id)
      .filter(label => label !== undefined);
    const count = (id: string) => labels.filter(label => label === id).length;
    assert.deepEqual([count('easy'), count('normal'), count('hard'), count('challenging'), count('impossible')], [5, 4, 3, 2, 1], group.label);
    const order = ['easy', 'normal', 'hard', 'challenging', 'impossible'];
    assert.deepEqual(labels, [...labels].sort((a, b) => order.indexOf(a) - order.indexOf(b)), group.label);
  }
});

void test('Boss Support and Walls and Gates are their own labelled sections, Mikhael never helped', () => {
  const groups = groupTrainingScenariosByRegion(SANDBOX_SCENARIOS);
  for (const id of ['bossSupport', 'terrain']) {
    const section = groups.find(group => group.id === id);
    assert.ok(section && section.scenarios.length > 0, id);
    for (const scenario of section.scenarios) assert.ok(scenarioDifficultyOf(scenario, scenario.region), scenario.id);
  }
  assert.ok(!SANDBOX_SCENARIOS.some(scenario => scenario.heroIds.length > 1 && scenario.heroIds.includes('archangelMikhael')));
});
