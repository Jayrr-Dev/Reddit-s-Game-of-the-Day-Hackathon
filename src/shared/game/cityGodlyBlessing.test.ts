import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GODLY_CITY_CONQUEST_VERSION } from '../constants/godlyCity.ts';
import { CAPITAL_ELITES_CONQUEST_VERSION, CAPITAL_GODLY_CHANCE_PERCENT } from '../constants/capitalElites.ts';
import { cityBlessingSlots, cityGodlyBlessingOf, godlyFightReward, GODLY_CITY_SPAWN, rollCityBlessing, type CityFight } from './cityGodlyBlessing.ts';
import type { AreaBattle } from './conquestAreas.ts';
import { hashSeed } from './rng.ts';

const battle: AreaBattle = { finish: 'elite', rooms: 0, secrets: 0, waves: [{ name: 'Watch', heroIds: ['wall', 'hornedSentinel', 'hornedSentinel'] }] } as AreaBattle;
const fightFor = (key: string, kind = 'city', version = GODLY_CITY_CONQUEST_VERSION): CityFight =>
  ({ run: { dailyKey: 'day', attempt: 0, hellGiftKey: key, conquestVersion: version }, stop: 3, site: { kind, name: 'Crownwatch' }, option: 0, battle, battleIndex: 1 });

void test('blessed fights pay double Gold and XP; only Blessing III adds a Legendary', () => {
  assert.deepEqual(godlyFightReward(undefined), { goldMultiplier: 1, xpMultiplier: 1, legendary: false });
  for (const tier of [1, 2] as const) assert.deepEqual(godlyFightReward(tier), { goldMultiplier: 2, xpMultiplier: 2, legendary: false });
  assert.deepEqual(godlyFightReward(3), { goldMultiplier: 2, xpMultiplier: 2, legendary: true });
});

void test('blessed units are rare, use every tier, and never take a blocked slot', () => {
  const rolls = Array.from({ length: 5000 }, (_, index) => rollCityBlessing(hashSeed('roll:' + index), [1, 2]));
  const blessed = rolls.filter(roll => roll !== undefined);
  const percent = blessed.length / rolls.length * 100;
  assert.ok(Math.abs(percent - GODLY_CITY_SPAWN.chancePercent) < 2, 'rate ' + percent);
  assert.deepEqual(new Set(blessed.map(roll => roll.tier)), new Set([1, 2, 3]));
  assert.ok(blessed.every(roll => roll.slot === 1 || roll.slot === 2));
  assert.equal(rollCityBlessing(hashSeed('x'), []), undefined);
});

void test('city blessings differ per run and skip old runs, fields and obstacles', () => {
  const runs = Array.from({ length: 400 }, (_, index) => cityGodlyBlessingOf(fightFor('run-' + index)));
  assert.ok(runs.some(Boolean) && runs.some(roll => !roll));
  assert.ok(runs.every(roll => !roll || roll.slot !== 0), 'the Wall is never blessed');
  assert.ok(Array.from({ length: 400 }, (_, index) => cityGodlyBlessingOf(fightFor('run-' + index, 'field'))).every(roll => !roll));
  assert.ok(Array.from({ length: 400 }, (_, index) => cityGodlyBlessingOf(fightFor('run-' + index, 'capital', GODLY_CITY_CONQUEST_VERSION - 1))).every(roll => !roll));
  assert.ok(Array.from({ length: 400 }, (_, index) => cityGodlyBlessingOf(fightFor('run-' + index, 'capital'))).some(Boolean));
  assert.deepEqual(cityBlessingSlots({ tier: 2, slot: 1 }, 3), [0, 2, 0]);
});

void test('v159 region capitals roll blessed units more often; cities keep their chance', () => {
  const rate = (kind: string) => Array.from({ length: 4000 }, (_, index) =>
    cityGodlyBlessingOf(fightFor('cap:' + index, kind, CAPITAL_ELITES_CONQUEST_VERSION))).filter(Boolean).length / 40;
  assert.ok(Math.abs(rate('capital') - CAPITAL_GODLY_CHANCE_PERCENT) < 2.5, 'capital ' + rate('capital'));
  assert.ok(Math.abs(rate('city') - GODLY_CITY_SPAWN.chancePercent) < 2, 'city ' + rate('city'));
});
