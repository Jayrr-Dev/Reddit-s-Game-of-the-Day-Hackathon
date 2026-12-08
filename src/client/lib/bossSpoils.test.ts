import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunState } from '../../shared/game/run.ts';
import { isBossSpoils } from './bossSpoils.ts';

const reward: RunState['phase'] = { kind: 'reward', offers: [] };
const city = (finish: string) => ({ battle: 0, battles: [{ finish }] }) as unknown as RunState['area'];

void test('only finished boss fights cue the Spoils score, including city and secret guardians', () => {
  for (const finish of ['location-boss', 'region-boss', 'secret-boss', 'dragon-boss', 'endless-boss'])
    assert.equal(isBossSpoils(reward, city(finish)), true, finish);
  assert.equal(isBossSpoils(reward, city('elite')), false);
  assert.equal(isBossSpoils(reward, undefined), false);
  assert.equal(isBossSpoils({ kind: 'reward', offers: [], source: 'champion' }, undefined), true);
  assert.equal(isBossSpoils({ kind: 'altar', offers: [] }, city('location-boss')), false);
});

void test('rerolling a boss reward keeps its classification while a side trial stays ordinary', () => {
  const finale = city('location-boss');
  assert.equal(isBossSpoils({ kind: 'reward', offers: [], rerolled: true }, finale), true);
  assert.equal(isBossSpoils({ kind: 'reward', offers: [], trial: 'skirmish' }, finale), false);
  assert.equal(isBossSpoils(reward, { ...finale, branchCombat: {} } as RunState['area']), false);
});
