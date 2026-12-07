import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SANDBOX_SCENARIOS } from './sandbox.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';
import { groupTrainingScenariosByRegion } from './trainingScenarioCatalog.ts';

void test('regional scenario groups keep every preset once in campaign order', () => {
  const groups = groupTrainingScenariosByRegion(SANDBOX_SCENARIOS);
  assert.deepEqual(groups.map(group => group.label), ['Playtest', ...CAMPAIGN_REGION_NAMES, 'Boss Support', 'Walls and Gates', 'General Practice']);
  assert.deepEqual(groups.flatMap(group => group.scenarios.map(scenario => scenario.id)).toSorted(),
    SANDBOX_SCENARIOS.map(scenario => scenario.id).toSorted());
  const labelOf = (id: string) => groups.find(group => group.scenarios.some(scenario => scenario.id === id))?.label;
  assert.equal(labelOf('roadPatrol'), 'Gilded Lowlands');
  assert.equal(labelOf('pride'), 'Dawnfire Basin');
  assert.equal(labelOf('lust'), 'Astral Highlands');
  assert.equal(labelOf('archangelMikhael'), 'World Summit');
  assert.equal(labelOf('dummyColumn'), 'Playtest');
  assert.equal(labelOf('dummyField'), 'Playtest');
  assert.ok(groups[0]?.scenarios.every(scenario => scenario.adminOnly));
  assert.equal(labelOf('squireArmy'), 'General Practice');
  assert.equal(labelOf('mixedRows'), 'General Practice');
});
