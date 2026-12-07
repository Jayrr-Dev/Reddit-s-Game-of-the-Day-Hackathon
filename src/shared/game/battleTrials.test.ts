import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BATTLE_TRIAL_FIRST_STOP, BATTLE_TRIALS_CONQUEST_VERSION, SIEGE_COMMAND_CONQUEST_VERSION, SIEGE_ELITE_WAVE, SIEGE_ENGINE_CONQUEST_VERSION, CITY_TRIALS_CONQUEST_VERSION, BATTLE_TRIAL_NAMES, FIRST_AREA_TRIALS_CONQUEST_VERSION } from '../constants/battleTrials.ts';
import { areaMapNodes } from './areaMap.ts';
import { battleTrialWaveCount, buildTrialBattle, fightStartLabel, laneTrialOf, siegeEngineOf, siegePreviewInfo, sideFight } from './battleTrials.ts';
import { RANGER_SINGLE_ACTION_CONQUEST_VERSION } from '../constants/rangerRework.ts';
import { buildAreaBattles, isConquestVersion, LATEST_CONQUEST_VERSION, EVEN_LANES_CONQUEST_VERSION, RUN_LONG_TOLLS_CONQUEST_VERSION, STORY_POLISH_CONQUEST_VERSION, UNKNOWN_STOPS_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { createHeroUnit } from './combat.ts';
import { itemAtVictory } from './gold.ts';
import { getHero, type HeroId } from './heroes.ts';
import { areaBranches } from './areaBranches.ts';
import { laneGuard } from './laneGuards.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { STOPS_PER_REGION } from './rules.ts';

// --- FIXTURES ---
const REGIONS = Array.from({ length: 9 }, (_, region) => region);
const ROAD: AreaSite = { name: "King's Road", map: "King's Road", kind: 'field', flavour: '' };
const PILGRIM_CAIRN = 40;
const STOP = 4;

/** Number of Officers and Elites in a wave. */
const commanders = (heroIds: readonly HeroId[]) => heroIds.filter(id => ['officer', 'elite'].includes(getHero(id).tier)).length;
const hasOfficer = (heroIds: readonly HeroId[]) => heroIds.some(id => getHero(id).tier === 'officer');

/** The camp after the first fight on King's Road at stop 4, where the roadside lanes hang off the second fight. */
function camp(dailyKey: string): RunState {
  const version = BATTLE_TRIALS_CONQUEST_VERSION;
  const run = createRun(dailyKey, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  const battles = buildAreaBattles(ROAD, dailyKey, STOP, 0, version);
  return { ...run, stop: STOP, hp: 30, phase: { kind: 'area-camp', explored: 0 },
    area: { site: ROAD, stop: { kind: 'horde', heroIds: [], site: ROAD }, battles, battle: 1, wave: 0, branchRules: STORY_POLISH_CONQUEST_VERSION } };
}

/** The first daily key whose Pilgrim Cairn lane is guarded by a Challenge. */
function challengeKey(): string {
  for (let index = 0; index < 400; index++) {
    const key = 'trial-' + index;
    const battles = buildAreaBattles(ROAD, key, STOP, 0, BATTLE_TRIALS_CONQUEST_VERSION);
    const guard = laneGuard(ROAD, battles, 1, PILGRIM_CAIRN, { dailyKey: key, stop: STOP, attempt: 0, version: STORY_POLISH_CONQUEST_VERSION, rulesVersion: BATTLE_TRIALS_CONQUEST_VERSION });
    if (guard?.trial === 'challenge') return key;
  }
  throw new Error('no Challenge lane found');
}

// --- WAVES ---
void test('a Gauntlet is five waves and its last always has an Officer or Elite', () => {
  for (const region of REGIONS) for (let seed = 0; seed < 6; seed++) {
    const battle = buildTrialBattle('gauntlet', region * STOPS_PER_REGION + 3, seed * 977);
    assert.equal(battle.waves.length, 5);
    assert.ok(commanders(battle.waves.at(-1)!.heroIds) >= 1, 'region ' + region);
  }
});

void test('a Challenge is one wave led by an Officer or Elite', () => {
  for (const region of REGIONS) for (let seed = 0; seed < 6; seed++) {
    const [wave] = buildTrialBattle('challenge', region * STOPS_PER_REGION + 3, seed * 977).waves;
    assert.ok(wave && commanders(wave.heroIds) >= 1 && wave.heroIds.length <= 3, 'region ' + region);
  }
});

void test('a Siege is ten waves: an Elite with support on wave 5, an Officer with support on wave 10', () => {
  for (const region of REGIONS) {
    const { waves } = buildTrialBattle('siege', region * STOPS_PER_REGION + 3, 4242);
    assert.equal(waves.length, 10);
    const elite = waves[SIEGE_ELITE_WAVE - 1]!.heroIds;
    assert.ok(commanders(elite) >= 1 && elite.length === 3, 'region ' + region + ' wave 5');
    const officer = waves[9]!.heroIds;
    // Regions without an Officer field two Elites in its place.
    assert.ok(hasOfficer(officer) || commanders(officer) >= 2, 'region ' + region + ' wave 10');
    assert.ok(officer.length >= 3);
  }
});

// --- PLACEMENT ---
void test('side fights roll trials only in v87 runs after the first area', () => {
  const rolls = (stop: number, version: number) => Array.from({ length: 300 }, (_, seed) => laneTrialOf(stop, version, seed * 7919));
  assert.ok(rolls(BATTLE_TRIAL_FIRST_STOP - 1, BATTLE_TRIALS_CONQUEST_VERSION).every(trial => trial === undefined));
  assert.ok(rolls(5, UNKNOWN_STOPS_CONQUEST_VERSION).every(trial => trial === undefined));
  const found = new Set(rolls(5, BATTLE_TRIALS_CONQUEST_VERSION));
  for (const trial of ['challenge', 'gauntlet', 'siege', undefined] as const) assert.ok(found.has(trial), String(trial));
});

void test('from v119 the first area (King\'s Road) rolls varied side fights too', () => {
  const rolls = Array.from({ length: 300 }, (_, seed) => laneTrialOf(1, FIRST_AREA_TRIALS_CONQUEST_VERSION, seed * 7919));
  const found = new Set(rolls);
  for (const trial of ['challenge', 'gauntlet', 'siege', undefined] as const) assert.ok(found.has(trial), String(trial));
  assert.ok(Array.from({ length: 300 }, (_, seed) => laneTrialOf(1, RUN_LONG_TOLLS_CONQUEST_VERSION, seed * 7919)).every(trial => trial === undefined));
});

void test('older runs keep the exact v85 Skirmish on every lane', () => {
  const key = challengeKey();
  const battles = buildAreaBattles(ROAD, key, STOP, 0, EVEN_LANES_CONQUEST_VERSION);
  const seed = { dailyKey: key, stop: STOP, attempt: 0, version: STORY_POLISH_CONQUEST_VERSION, rulesVersion: UNKNOWN_STOPS_CONQUEST_VERSION };
  assert.equal(laneGuard(ROAD, battles, 1, PILGRIM_CAIRN, seed)?.trial, undefined);
});

// --- SPOILS ---
void test('a trial win drops items more often than an ordinary win', () => {
  const count = (trial?: Parameters<typeof itemAtVictory>[5]) =>
    Array.from({ length: 400 }, (_, i) => itemAtVictory('trial-drop-' + i, 5, 'elite', 0, 0, trial)).filter(Boolean).length;
  const plain = count();
  const siege = count({ kind: 'siege', lane: 40 });
  assert.ok(siege > plain * 3, plain + ' vs ' + siege);
});

void test('winning a Challenge lane pays Gold and a card pick, then enters the lane stop', () => {
  const started = runReducer(camp(challengeKey()), { type: 'areaCamp', choice: 'explore', room: PILGRIM_CAIRN, chooseReward: true });
  assert.equal(started.phase.kind, 'combat');
  assert.equal(started.area?.battles[started.area.battle]?.trial, 'challenge');
  const uid = started.phase.combat.heroes[0]!.uid;
  const ready: RunState = { ...started, phase: { ...started.phase, combat: { ...started.phase.combat,
    heroes: [{ ...createHeroUnit('squire', uid, 1), hp: 1, guard: 0, row: 'front', col: 1 }], hand: ['backhand'], energy: 5 } } };
  const won = runReducer(ready, { type: 'playCard', handIndex: 0, targetUid: uid });
  assert.equal(won.phase.kind, 'reward');
  assert.equal(won.phase.trial, 'challenge');
  assert.ok((won.phase.goldEarned ?? 0) >= 25 && won.phase.offers.length > 0);
  assert.deepEqual(won.goldVictories.at(-1)?.trial, { kind: 'challenge', lane: PILGRIM_CAIRN });
  const picked = runReducer(won, { type: 'pickCard', offerIndex: 0 });
  assert.equal(picked.deck.length, won.deck.length + 1);
  assert.notEqual(picked.phase.kind, 'reward');
  assert.notEqual(picked.phase.kind, 'combat');
  assert.equal(picked.area?.branchWon?.room, PILGRIM_CAIRN);
});

void test('seeded fork fights roll their type too, from v87 only', () => {
  const MINES: AreaSite = { name: 'Old Mines', map: 'Mines', kind: 'depths', flavour: '' };
  const trialsAt = (rulesVersion: number) => Array.from({ length: 60 }, (_, index) => 'fork-trial-' + index).flatMap(key => {
    const battles = buildAreaBattles(MINES, key, 5, 0, BATTLE_TRIALS_CONQUEST_VERSION);
    return battles.flatMap((battle, battleIndex) => areaBranches(MINES, battle, battleIndex,
      { dailyKey: key, stop: 5, attempt: 0, version: STORY_POLISH_CONQUEST_VERSION, rulesVersion }));
  }).filter(branch => branch.skirmish);
  const fresh = trialsAt(BATTLE_TRIALS_CONQUEST_VERSION);
  assert.ok(fresh.length > 0 && fresh.some(branch => branch.skirmish?.trial));
  assert.ok(trialsAt(UNKNOWN_STOPS_CONQUEST_VERSION).every(branch => !branch.skirmish?.trial));
});

// --- v93 SIEGE COMMAND ---
void test('from v93 a Siege closes with two leaders plus support', () => {
  for (const region of REGIONS) for (let seed = 0; seed < 5; seed++) {
    const last = buildTrialBattle('siege', region * STOPS_PER_REGION + 3, seed * 6151, SIEGE_COMMAND_CONQUEST_VERSION).waves[9]!.heroIds;
    assert.ok(hasOfficer(last) ? commanders(last) >= 2 : commanders(last) >= 3, 'region ' + region + ': ' + last.join('+'));
    assert.equal(last.length - commanders(last), 2, 'two supporting grunts');
  }
});

void test('from v93 the Dwarf Cannon, a siege engine, can lead', () => {
  const dominion = 4 * STOPS_PER_REGION + 3;
  const leaders = (version: number) => Array.from({ length: 40 }, (_, seed) => buildTrialBattle('challenge', dominion, seed * 31, version).waves[0]!.heroIds[0]);
  assert.ok(leaders(SIEGE_COMMAND_CONQUEST_VERSION).includes('dwarfCannon'));
  assert.ok(!leaders(BATTLE_TRIALS_CONQUEST_VERSION).includes('dwarfCannon'));
});

void test('from v94 the last Siege wave always has a siege engine', () => {
  for (const region of REGIONS) for (let seed = 0; seed < 5; seed++) {
    const last = buildTrialBattle('siege', region * STOPS_PER_REGION + 3, seed * 6151, SIEGE_ENGINE_CONQUEST_VERSION).waves[9]!.heroIds;
    assert.ok(last.includes('ballista') || last.includes('dwarfCannon'), 'region ' + region + ': ' + last.join('+'));
  }
});

// --- v96 CITY TRIALS ---
const CAPITAL: AreaSite = { name: 'Crowncross', map: 'City Square', kind: 'capital', flavour: '' };
const CITY: AreaSite = { name: 'Lantern Ward', map: 'Fallen City', kind: 'city', flavour: '' };

void test('from v96 a city entry route is always a trial, and the map names it', () => {
  for (let index = 0; index < 20; index++) {
    const key = 'city-route-' + index;
    for (const approach of [0, 1] as const) {
      const entry = buildAreaBattles(CAPITAL, key, 9, 0, CITY_TRIALS_CONQUEST_VERSION, approach)[0]!;
      assert.ok(entry.trial, key + ' route ' + approach);
      const nodes = areaMapNodes(CAPITAL, buildAreaBattles(CAPITAL, key, 9, 0, CITY_TRIALS_CONQUEST_VERSION), true, { dailyKey: key, stop: 9, version: CITY_TRIALS_CONQUEST_VERSION });
      assert.equal(nodes.find(node => node.approach === approach && node.kind === 'battle')?.label, BATTLE_TRIAL_NAMES[entry.trial]);
      assert.equal(nodes.find(node => node.approach === approach && node.kind === 'battle')?.trial, entry.trial, 'the entry button reads the same trial');
    }
  }
  const older = buildAreaBattles(CAPITAL, 'city-route-0', 9, 0, SIEGE_ENGINE_CONQUEST_VERSION, 0)[0]!;
  assert.equal(older.trial, undefined, 'v94 runs keep the old entry fight');
});

void test('a fight start button names its own type', () => {
  assert.equal(fightStartLabel(undefined), 'Start skirmish');
  assert.equal(fightStartLabel('challenge'), 'Start challenge');
  assert.equal(fightStartLabel('gauntlet'), 'Start gauntlet');
  assert.equal(fightStartLabel('siege'), 'Start siege');
});

void test('from v96 city fork fights never roll a plain Skirmish', () => {
  const forks = Array.from({ length: 40 }, (_, index) => 'city-fork-' + index).flatMap(key =>
    buildAreaBattles(CITY, key, 12, 0, CITY_TRIALS_CONQUEST_VERSION).flatMap((battle, battleIndex) => areaBranches(CITY, battle, battleIndex,
      { dailyKey: key, stop: 12, attempt: 0, version: STORY_POLISH_CONQUEST_VERSION, rulesVersion: CITY_TRIALS_CONQUEST_VERSION })))
    .filter(branch => branch.skirmish);
  assert.ok(forks.length > 0);
  assert.ok(forks.every(branch => branch.skirmish?.trial));
});

void test('city trials field bigger packs than outdoor ones', () => {
  const size = (stronger: boolean) => buildTrialBattle('gauntlet', 12, 99, CITY_TRIALS_CONQUEST_VERSION, stronger).waves.slice(0, 4)
    .reduce((sum, wave) => sum + wave.heroIds.length, 0);
  assert.ok(size(true) > size(false));
});


// --- FIVE-WAVE SIEGE ---
void test('new Sieges have five waves, including a middle Elite and the regional engine in the finale', () => {
  assert.ok(isConquestVersion(LATEST_CONQUEST_VERSION));
  for (const region of REGIONS) for (const stronger of [false, true]) for (let seed = 0; seed < 10; seed++) {
    const stop = region * STOPS_PER_REGION + 3;
    const battle = buildTrialBattle('siege', stop, seed * 6151, LATEST_CONQUEST_VERSION, stronger);
    assert.equal(battle.waves.length, 5);
    assert.equal(battleTrialWaveCount('siege', LATEST_CONQUEST_VERSION), battle.waves.length);
    assert.equal(battle.finish, 'elite');
    assert.equal(battle.trial, 'siege');
    assert.equal(getHero(battle.waves[2]!.heroIds[0]!).tier, 'elite');
    const finale = battle.waves[4]!.heroIds;
    assert.ok(finale.includes(siegeEngineOf(region, true)));
    assert.ok(commanders(finale) >= 2);
    assert.match(siegePreviewInfo(LATEST_CONQUEST_VERSION, battle.waves.length), /wave 3.*siege engine/);

    const older = buildTrialBattle('siege', stop, seed * 6151, RANGER_SINGLE_ACTION_CONQUEST_VERSION, stronger);
    assert.equal(older.waves.length, 10);
    assert.equal(battleTrialWaveCount('siege', RANGER_SINGLE_ACTION_CONQUEST_VERSION), older.waves.length);
    assert.equal(getHero(older.waves[4]!.heroIds[0]!).tier, 'elite');
    assert.match(siegePreviewInfo(RANGER_SINGLE_ACTION_CONQUEST_VERSION, older.waves.length), /wave 5.*siege engine/);

    const gauntlet = buildTrialBattle('gauntlet', stop, seed * 6151, LATEST_CONQUEST_VERSION, stronger);
    assert.deepEqual(gauntlet, buildTrialBattle('gauntlet', stop, seed * 6151, RANGER_SINGLE_ACTION_CONQUEST_VERSION, stronger));
    assert.equal(commanders(gauntlet.waves.at(-1)!.heroIds), 1);
  }
});

void test('new city entries and side routes use the same five-wave Siege count as their map previews', () => {
  const version = LATEST_CONQUEST_VERSION;
  let siegeEntries = 0;
  let siegeSides = 0;
  for (let seed = 0; seed < 30; seed++) {
    const key = 'five-wave-city-' + seed;
    const battles = buildAreaBattles(CAPITAL, key, 9, 0, version);
    const nodes = areaMapNodes(CAPITAL, battles, true, { dailyKey: key, stop: 9, version });
    for (const approach of [0, 1] as const) {
      const entry = buildAreaBattles(CAPITAL, key, 9, 0, version, approach)[0]!;
      if (entry.trial !== 'siege') continue;
      const pin = nodes.find(node => node.approach === approach && node.kind === 'battle');
      assert.equal(pin?.trial, entry.trial);
      assert.equal(entry.waves.length, battleTrialWaveCount(entry.trial, version));
      siegeEntries++;
    }
    const side = sideFight(9, version, seed * 6151, () => battles[0]!, true);
    if (side.trial !== 'siege') continue;
    assert.equal(side.waves.length, battleTrialWaveCount(side.trial, version));
    siegeSides++;
  }
  assert.ok(siegeEntries > 0);
  assert.ok(siegeSides > 0);
});
