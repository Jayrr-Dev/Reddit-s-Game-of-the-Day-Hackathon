import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE_UNIT_STATS_CONQUEST_VERSION, buildAreaBattles, buildBranchSkirmish, storyWaveMight, LOCAL_ROUTE_CONQUEST_VERSION, LOCAL_TACTICS_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { beginAreaBattle, createRun } from './run.ts';
import { REGIONAL_UNIT_IDS } from './heroes.ts';
import { REGIONAL_SCENARIOS, REGIONAL_SCENARIO_POOLS, pickRegionalScenario } from './regionalScenarios.ts';
import { SANDBOX_SCENARIOS } from './sandbox.ts';
import { regionBalanceOf } from './regionBalance.ts';
import { STOPS_PER_REGION } from './rules.ts';

void test('hand-authored lineups appear in training and only use their own regional roster', () => {
  assert.equal(REGIONAL_SCENARIOS.length, 54);
  assert.equal(new Set(REGIONAL_SCENARIOS.map(row => row.id)).size, 54);
  for (const [region, pool] of REGIONAL_SCENARIO_POOLS.entries()) {
    assert.equal(pool.length, 4);
    const roster = new Set(Object.values(REGIONAL_UNIT_IDS[region]!).flat());
    const expanded = REGIONAL_SCENARIOS.filter(row => row.region === region);
    assert.equal(expanded.length, 6);
    assert.equal(new Set(expanded.map(row => [...row.heroIds].sort().join(':'))).size, 6);
    assert.deepEqual(['skirmish', 'standard', 'elite'].map(tier => expanded.filter(row => row.tier === tier).length), [2, 2, 2]);
    for (const row of expanded) {
      assert.ok(row.heroIds.every(id => roster.has(id)), row.name);
      assert.ok(row.blurb.length > 10);
      assert.ok(row.heroIds.length >= 2 && row.heroIds.length <= 4);
      assert.equal(SANDBOX_SCENARIOS.find(scenario => scenario.id === row.id), row);
    }
    const samples = Array.from({ length: 32 }, (_, i) => pickRegionalScenario(region, i)?.id);
    assert.equal(new Set(samples).size, 2);
  }
});

void test('new local ordinary waves mix whole scenarios with generated lineups without exposing the source', () => {
  const site: AreaSite = { name: 'Local test road', map: 'King’s Road', flavour: '', kind: 'field' };
  const region = 4;
  const stop = region * STOPS_PER_REGION + 2;
  const pool = REGIONAL_SCENARIO_POOLS[region]!;
  let difference = false;
  let unchanged = false;
  for (let i = 0; i < 30; i++) {
    const day = 'regional-sample-' + i;
    const before = buildAreaBattles(site, day, stop, 0, 6);
    const next = buildAreaBattles(site, day, stop, 0, LOCAL_ROUTE_CONQUEST_VERSION);
    assert.deepEqual(next, buildAreaBattles(site, day, stop, 0, LOCAL_ROUTE_CONQUEST_VERSION));
    assert.deepEqual(next.map(battle => battle.waves.map(wave => wave.name)), before.map(battle => battle.waves.map(wave => wave.name)));
    for (const [b, battle] of next.entries()) for (const [w, wave] of battle.waves.entries()) {
      if (JSON.stringify(wave.heroIds) === JSON.stringify(before[b]!.waves[w]!.heroIds)) unchanged = true;
      else {
        difference = true;
        assert.ok(pool.some(preset => JSON.stringify(preset.heroIds) === JSON.stringify(wave.heroIds)));
      }
    }
  }
  assert.ok(difference && unchanged);
});

void test('local tactical waves use Wraith’s power band, not a stat bump for stronger builds', () => {
  const site: AreaSite = { name: 'Test junction', map: "King's Road", flavour: '', kind: 'field' };
  const get = (stop: number, day: string, version: typeof LOCAL_ROUTE_CONQUEST_VERSION | typeof LOCAL_TACTICS_CONQUEST_VERSION, level: number) =>
    buildAreaBattles(site, day, stop, 0, version, undefined, level);
  for (let region = 0; region < 9; region++) {
    const stop = region * STOPS_PER_REGION + STOPS_PER_REGION - 1;
    const { arrival, challenge } = regionBalanceOf(region);
    const paths = new Set<string>();
    for (let seed = 0; seed < 16; seed++) {
      const day = 'power-band-' + seed;
      const novice = get(stop, day, LOCAL_TACTICS_CONQUEST_VERSION, Math.max(1, arrival - 5));
      const veteran = get(stop, day, LOCAL_TACTICS_CONQUEST_VERSION, challenge + 5);
      assert.deepEqual(veteran, get(stop, day, LOCAL_TACTICS_CONQUEST_VERSION, challenge + 5));
      assert.deepEqual(get(stop, day, LOCAL_ROUTE_CONQUEST_VERSION, 1), get(stop, day, LOCAL_ROUTE_CONQUEST_VERSION, 100));
      novice.forEach((battle, b) => {
        const stronger = veteran[b]!;
        assert.deepEqual(battle.waves[0], stronger.waves[0], 'keep the opening wave');
        assert.deepEqual(battle.waves.at(-1), stronger.waves.at(-1), 'keep the officer and boss tuning');
        assert.ok(battle.waves.slice(1, -1).every(wave => wave.heroIds.length <= 3));
        const finalReinforcement = stronger.waves.at(-2)!.heroIds;
        assert.ok(finalReinforcement.length === 4 || (region === 1 && finalReinforcement.length === 3 && finalReinforcement.includes('mammothRider')));
        assert.deepEqual(battle.waves.map(wave => wave.name), stronger.waves.map(wave => wave.name));
        assert.ok(!stronger.waves.some(wave => /authored|procedural|generated/.test(wave.name)));
      });
      paths.add(veteran[0]!.waves.at(-2)!.heroIds.join(':'));
    }
    assert.ok(paths.size > 2, 'reinforcements should vary by seed in region ' + region);
  }
});

void test('new Story skirmishes spawn at base strength while old saved rules retain their stats', () => {
  const battle = buildBranchSkirmish(0, 1, 0, true);
  const site: AreaSite = { name: 'Village Green', map: 'Village Green', flavour: '', kind: 'field' };
  const spawn = (version: 23 | typeof BASE_UNIT_STATS_CONQUEST_VERSION) => {
    const run = createRun('village-base-stats', undefined, 0, 0, [], undefined, 1, undefined, false, version);
    assert.equal(run.phase.kind, 'route');
    const fought = beginAreaBattle(run, { site, stop: { ...run.phase.options[0]!, site }, battles: [battle], battle: 0, wave: 0 });
    assert.equal(fought.phase.kind, 'combat');
    return fought.phase.combat.heroes.map(hero => [hero.heroId, hero.hp, hero.maxHp, hero.might]).sort();
  };
  assert.deepEqual(spawn(23), [['rogue', 4, 4, .3], ['squire', 4, 4, .3]]);
  assert.deepEqual(spawn(BASE_UNIT_STATS_CONQUEST_VERSION), [['rogue', 12, 12, 1], ['squire', 14, 14, 1]]);
});

void test('ordinary waves no longer respond to player level; boss finales and Endless retain tuning', () => {
  const version = BASE_UNIT_STATS_CONQUEST_VERSION;
  const site: AreaSite = { name: 'Test junction', map: "King's Road", flavour: '', kind: 'field' };
  const stop = 3 * STOPS_PER_REGION + 4;
  const plans = (level: number) => buildAreaBattles(site, 'base-stats', stop, 0, version, undefined, level);
  assert.deepEqual(plans(1), plans(70));
  for (const battle of plans(1)) {
    assert.ok(battle.waves.every((_, i) => storyWaveMight(battle, i, stop, version) === 1));
  }
  const capital = buildAreaBattles({ ...site, kind: 'capital' }, 'base-stats', 4 * STOPS_PER_REGION, 0, version)
    .find(battle => battle.finish === 'region-boss')!;
  assert.equal(storyWaveMight(capital, 0, stop, version), 1);
  assert.equal(storyWaveMight(capital, capital.waves.length - 1, stop, version), regionBalanceOf(3).bossMight);
  const endless = { ...capital, finish: 'endless-boss' as const };
  assert.equal(storyWaveMight(endless, 0, stop, version), endless.waves[0]!.might);
});

void test('later tactical cache forks are tougher while balm and old forks keep two enemies', () => {
  for (let region = 0; region < 9; region++) {
    const stop = region * STOPS_PER_REGION + STOPS_PER_REGION - 1;
    assert.equal(buildBranchSkirmish(2492, stop, 1, true, true).waves[0]?.heroIds.length, 3);
    assert.equal(buildBranchSkirmish(2492, stop, 0, true, false).waves[0]?.heroIds.length, 2);
    assert.equal(buildBranchSkirmish(2492, stop, 1, false, true).waves[0]?.heroIds.length, 2);
  }
});
