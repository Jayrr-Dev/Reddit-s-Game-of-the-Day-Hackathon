import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REGION_ARRIVAL_HEAL_CONQUEST_VERSION, SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION, isConquestVersion } from './conquestAreas.ts';
import { createRun, runReducer } from './run.ts';
import { STOPS_PER_REGION } from './rules.ts';

const arrival = (version: typeof REGION_ARRIVAL_HEAL_CONQUEST_VERSION | typeof SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION) => {
  const run = createRun('2026-12-06', undefined, 0, 0, [], undefined, 1, undefined, false, version);
  return { ...run, stop: STOPS_PER_REGION + 1, hp: 12, maxHp: 131, stats: { ...run.stats, regionsConquered: 1 } };
};

void test('choosing a new Story region heals to actual max HP once, not before or within the region', () => {
  assert.equal(isConquestVersion(REGION_ARRIVAL_HEAL_CONQUEST_VERSION), true);
  const crossroads = arrival(REGION_ARRIVAL_HEAL_CONQUEST_VERSION);
  assert.equal(crossroads.hp, 12);
  assert.equal(runReducer(crossroads, { type: 'chooseStop', option: 0 }), crossroads);

  for (const option of [0, 1] as const) {
    const action = { type: 'chooseRegion', option } as const;
    const arrival = runReducer(crossroads, action);
    assert.equal(arrival.hp, 131);
    assert.equal(arrival.maxHp, 131);
    assert.deepEqual(arrival.stats, crossroads.stats);
    const hurt = { ...arrival, hp: 17 };
    assert.equal(runReducer(hurt, action), hurt);
    const midRegion = { ...hurt, stop: arrival.stop + 1 };
    assert.equal(runReducer(midRegion, action), midRegion);
    const nextRegion = { ...hurt, stop: arrival.stop + STOPS_PER_REGION, stats: { ...hurt.stats, regionsConquered: 2 } };
    assert.equal(runReducer(nextRegion, action).hp, 131);
  }
});

void test('existing signed Story runs keep their previous travel HP for deterministic replays', () => {
  const old = arrival(SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION);
  assert.equal(runReducer(old, { type: 'chooseRegion', option: 0 }).hp, old.hp);
});
