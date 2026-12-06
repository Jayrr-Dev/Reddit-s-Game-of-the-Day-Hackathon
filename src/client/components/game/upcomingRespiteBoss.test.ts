import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAreaBattles, LATEST_CONQUEST_VERSION, type AreaSite } from '../../../shared/game/conquestAreas.ts';
import { STOPS_PER_REGION } from '../../../shared/game/rules.ts';
import { beginAreaBattle, createRun, runReducer, type RunState } from '../../../shared/game/run.ts';
import { upcomingRespiteBoss } from './upcomingRespiteBoss.ts';

const previewKey = '2026-12-06';
const field: AreaSite = { name: 'Village Shrine', map: 'Village', kind: 'field', flavour: '' };
const startingRun = (stop: number) => ({
  ...createRun(previewKey, undefined, 0, 0, [], undefined, 1, undefined, false, LATEST_CONQUEST_VERSION), stop,
});

void test('region boss Respite reads the queued guardian and carries the same identity through Rested', () => {
  const sites = { ...field, name: 'Royal Court', kind: 'capital' } satisfies AreaSite;
  for (let i = 0; i < 9; i++) {
    const stop = (i + 1) * STOPS_PER_REGION;
    const battles = buildAreaBattles(sites, previewKey, stop, 0, LATEST_CONQUEST_VERSION);
    const bossBattle = battles.findIndex(battle => battle.finish === 'region-boss');
    assert.ok(bossBattle >= 0);
    const ids = battles[bossBattle]!.waves.at(-1)!.heroIds;
    const area = { site: sites, stop: { kind: 'champion' as const, heroIds: [...ids], site: sites }, battles, battle: bossBattle, wave: 0 };
    const prepared = beginAreaBattle(startingRun(stop), area);
    assert.equal(prepared.phase.kind, 'rest-site');
    assert.equal(upcomingRespiteBoss(prepared), ids[0]);
    const rested = runReducer(prepared, { type: 'restSite', choice: 'rest' });
    assert.equal(rested.phase.kind, 'rest-site');
    assert.equal(rested.phase.outcome?.title, 'Rested');
    assert.equal(upcomingRespiteBoss(rested), ids[0]);
    const next = runReducer(rested, { type: 'restSite', choice: 'continue' });
    assert.equal(next.phase.kind, 'combat');
    assert.equal(next.phase.combat.heroes[0]?.heroId, ids[0]);
  }
});

void test('regular map camps and inns have no boss art, even with the same region or a retained split flag', () => {
  const base = startingRun(STOPS_PER_REGION);
  const battles = buildAreaBattles(field, previewKey, base.stop, 0, LATEST_CONQUEST_VERSION);
  const area: NonNullable<RunState['area']> = { site: field,
    stop: { kind: 'horde', heroIds: [], site: field }, battle: 0, wave: 0, battles, separateBossWave: true };
  const resume = { kind: 'area-camp' as const, explored: 0 };
  assert.equal(upcomingRespiteBoss({ area, phase: { kind: 'rest-site', style: 'campfire', resume } }), undefined);
  assert.equal(upcomingRespiteBoss({ area, phase: { kind: 'rest-site', style: 'inn' } }), undefined);
  assert.equal(upcomingRespiteBoss({ area, phase: { kind: 'rest-site', style: 'campfire' } }), undefined);
});

void test('a city variant on the same stop uses the authored city boss, not the regional default', () => {
  const stop = STOPS_PER_REGION;
  const city: AreaSite = { ...field, name: 'City Gates', kind: 'city', cityBoss: 'heroOfTheNorth' };
  const battles = buildAreaBattles(city, previewKey, stop, 0, LATEST_CONQUEST_VERSION);
  const index = battles.findIndex(battle => battle.finish === 'location-boss');
  const area = { site: city, stop: { kind: 'champion' as const, heroIds: [], site: city }, battles, battle: index, wave: 0 };
  const run = beginAreaBattle(startingRun(stop), area);
  assert.equal(upcomingRespiteBoss(run), 'heroOfTheNorth');
});
