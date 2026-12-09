import assert from 'node:assert/strict';
import { test } from 'node:test';
import { battleTrialWaveCount, SHORT_GAUNTLET_CONQUEST_VERSION, SHORT_SIEGE_CONQUEST_VERSION, BATTLE_TRIAL_WAVES, BATTLE_TRIAL_FIRST_STOP, BATTLE_TRIALS_CONQUEST_VERSION, SIEGE_COMMAND_CONQUEST_VERSION, SIEGE_ELITE_WAVE, SIEGE_ENGINE_CONQUEST_VERSION, CITY_TRIALS_CONQUEST_VERSION, BATTLE_TRIAL_NAMES, FIRST_AREA_TRIALS_CONQUEST_VERSION } from '../constants/battleTrials.ts';
import { areaMapNodes } from './areaMap.ts';
import { buildTrialBattle, fightStartLabel, laneTrialOf, siegeEngineOf } from './battleTrials.ts';
import { LATEST_CONQUEST_VERSION, buildAreaBattles, EVEN_LANES_CONQUEST_VERSION, RUN_LONG_TOLLS_CONQUEST_VERSION, STORY_POLISH_CONQUEST_VERSION, UNKNOWN_STOPS_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { createHeroUnit } from './combat.ts';
import { cellsOf, formUp } from './battlefield.ts';
import { itemAtVictory } from './gold.ts';
import { getHero, type HeroId } from './heroes.ts';
import { areaBranches } from './areaBranches.ts';
import { laneGuard } from './laneGuards.ts';
import { beginAreaBattle, createRun, isRunAction, runReducer, type RunState } from './run.ts';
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

// --- ADOPTING THE NEW RULES MID-RUN ---
void test('a replayable rule update shortens an old lane preview and its actual fight without resetting the run', () => {
  for (const trial of ['gauntlet', 'siege'] as const) {
    const cap = trial === 'gauntlet' ? 3 : 5;
    const day = Array.from({ length: 400 }, (_, i) => 'live-short-trials-' + i).find(dailyKey => {
      const state = camp(dailyKey);
      return laneGuard(ROAD, state.area!.battles, 1, PILGRIM_CAIRN,
        { dailyKey, stop: STOP, attempt: 0, version: STORY_POLISH_CONQUEST_VERSION, rulesVersion: state.conquestVersion })?.trial === trial;
    });
    assert.ok(day);
    const state = camp(day);
    const action = { type: 'shortBattleTrials' } as const;
    assert.ok(isRunAction(action));
    const updated = runReducer(state, action);
    assert.equal(updated.hp, state.hp);
    assert.equal(updated.deck, state.deck);
    assert.equal(updated.conquestVersion, state.conquestVersion);
    assert.equal(runReducer(updated, action), updated);
    const branchSeed = { dailyKey: day, stop: STOP, attempt: 0, version: STORY_POLISH_CONQUEST_VERSION, rulesVersion: state.conquestVersion };
    assert.equal(laneGuard(ROAD, state.area!.battles, 1, PILGRIM_CAIRN, branchSeed)?.waves.length, trial === 'gauntlet' ? 5 : 10);
    assert.equal(laneGuard(ROAD, updated.area!.battles, 1, PILGRIM_CAIRN, { ...branchSeed, shortTrials: true })?.waves.length, cap);
    const opened = runReducer(updated, { type: 'areaCamp', choice: 'explore', room: PILGRIM_CAIRN, chooseReward: true });
    assert.equal(opened.area?.battles[opened.area.battle]?.waves.length, cap);
    assert.deepEqual([action, { type: 'areaCamp', choice: 'explore', room: PILGRIM_CAIRN, chooseReward: true } as const].reduce(runReducer, state), opened);
  }
});

void test('an in-flight older trial keeps its current enemies; a cleared wave at the cap pays victory immediately', () => {
  const start = camp('legacy-active-trial');
  const battle = buildTrialBattle('gauntlet', STOP, 3, BATTLE_TRIALS_CONQUEST_VERSION);
  const area = { ...start.area!, battles: [battle], battle: 0, wave: 2 };
  const active = beginAreaBattle(start, area);
  assert.equal(active.phase.kind, 'combat');
  if (active.phase.kind !== 'combat') return;
  const adopted = runReducer(active, { type: 'shortBattleTrials' });
  assert.equal(adopted.phase, active.phase);
  assert.deepEqual(adopted.area?.battles[0]?.waves, battle.waves.slice(0, 3));
  const oldPending: RunState = { ...active, stats: { ...active.stats, wavesCleared: 2 }, area: { ...area, wavePending: true }, phase: { ...active.phase, combat: { ...active.phase.combat, heroes: [] } } };
  const settled = runReducer(oldPending, { type: 'shortBattleTrials' });
  assert.notEqual(settled.phase.kind, 'combat');
  assert.equal(settled.stats.wavesCleared, oldPending.stats.wavesCleared + 1);
  const overCap = runReducer(beginAreaBattle(start, { ...area, wave: 3 }), { type: 'shortBattleTrials' });
  assert.equal(overCap.area?.wave, 3);
  assert.equal(overCap.area?.battles[0]?.waves.length, 4);
});

void test('a ranked save cannot switch layouts after the challenge starts', () => {
  const state = { ...camp('ranked-locked-trials'), rankedDaily: {} as NonNullable<RunState['rankedDaily']> };
  assert.equal(runReducer(state, { type: 'shortBattleTrials' }), state);
});

// --- WAVES ---
void test('a Gauntlet is five waves and its last always has an Officer or Elite', () => {
  for (const region of REGIONS) for (let seed = 0; seed < 6; seed++) {
    const battle = buildTrialBattle('gauntlet', region * STOPS_PER_REGION + 3, seed * 977);
    assert.equal(battle.waves.length, 5);
    assert.ok(commanders(battle.waves.at(-1)!.heroIds) >= 1, 'region ' + region);
  }
});

void test('new Story Gauntlets use three role-balanced waves and preserve old saves', () => {
  assert.ok(LATEST_CONQUEST_VERSION >= SHORT_GAUNTLET_CONQUEST_VERSION);
  assert.equal(battleTrialWaveCount('gauntlet', LATEST_CONQUEST_VERSION), 3);
  assert.equal(battleTrialWaveCount('gauntlet', SHORT_GAUNTLET_CONQUEST_VERSION - 1), 5);
  const isMelee = (id: HeroId) => ['tank', 'fighter', 'assassin'].includes(getHero(id).archetype ?? '');
  for (const region of REGIONS) for (const city of [false, true]) for (let seed = 0; seed < 12; seed++) {
    const stop = region * STOPS_PER_REGION + 3;
    const { waves } = buildTrialBattle('gauntlet', stop, seed * 977, LATEST_CONQUEST_VERSION, city);
    assert.equal(waves.length, 3);
    const [first, second, finale] = waves.map(wave => wave.heroIds);
    assert.equal(first!.filter(id => !isMelee(id)).length, 1);
    assert.equal(second!.filter(isMelee).length, 1);
    assert.equal(commanders(first!), 0);
    assert.equal(commanders(second!), 0);
    for (const wave of [first!, second!, finale!]) assert.ok(wave.length >= 2 && wave.length <= 4);
    assert.equal(commanders(finale!), 1);
    assert.ok(finale!.slice(1).every(id => isMelee(id) !== isMelee(finale![0]!)));
    assert.deepEqual(waves, buildTrialBattle('gauntlet', stop, seed * 977, LATEST_CONQUEST_VERSION, city).waves);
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

void test('v201 Story Sieges share the Gauntlet opening and rotate three fortified or open finales', () => {
  assert.ok(LATEST_CONQUEST_VERSION >= SHORT_SIEGE_CONQUEST_VERSION);
  assert.equal(BATTLE_TRIAL_WAVES.siege, 5);
  assert.equal(battleTrialWaveCount('siege', SHORT_GAUNTLET_CONQUEST_VERSION), 10);
  assert.equal(battleTrialWaveCount('siege', LATEST_CONQUEST_VERSION), 5);
  const isMelee = (id: HeroId) => ['tank', 'fighter', 'assassin'].includes(getHero(id).archetype ?? '');
  for (const region of REGIONS) for (const city of [false, true]) {
    const stop = region * STOPS_PER_REGION + 3;
    const engine = siegeEngineOf(region, true);
    const variants = new Set<string>();
    assert.equal(buildTrialBattle('siege', stop, 42, SHORT_GAUNTLET_CONQUEST_VERSION, city).waves.length, 10);
    for (let seed = 0; seed < 48; seed++) {
      const rng = seed * 977;
      const battle = buildTrialBattle('siege', stop, rng, SHORT_SIEGE_CONQUEST_VERSION, city);
      assert.equal(battle.waves.length, 5);
      assert.deepEqual(battle, buildTrialBattle('siege', stop, rng, SHORT_SIEGE_CONQUEST_VERSION, city));
      const opening: ReturnType<typeof buildTrialBattle>['waves'] = buildTrialBattle('gauntlet', stop, rng, SHORT_SIEGE_CONQUEST_VERSION, city).waves;
      assert.deepEqual(battle.waves.slice(0, 3).map(w => w.heroIds), opening.map(w => w.heroIds));
      const [officer, elite, ...escort] = battle.waves[3]!.heroIds;
      assert.equal(getHero(officer!).tier, 'officer');
      assert.equal(getHero(elite!).tier, 'elite');
      assert.notEqual(elite, engine);
      assert.ok(escort.length >= 1 && escort.length <= 3);
      assert.ok(escort.every(id => getHero(id).tier === 'grunt' && !isMelee(id)));

      const finale = battle.waves[4]!.heroIds;
      const engines = finale.filter(id => id === engine).length;
      const officers = finale.filter(id => getHero(id).tier === 'officer').length;
      const walls = finale.filter(id => id === 'wall').length;
      const blockages = finale.filter(id => id === 'blockage').length;
      const frontliners = finale.filter(id => getHero(id).tier === 'grunt' && isMelee(id) && id !== 'wall' && id !== 'blockage');
      if (!walls && !blockages) {
        assert.ok(engines >= 1 && engines <= 2);
        assert.equal(officers, 1);
        assert.equal(frontliners.length, 2);
        assert.ok(frontliners.every(id => getHero(id).row === 'front'));
        variants.add('open:' + engines);
      } else if (!officers) {
        assert.equal(walls, 1);
        assert.equal(blockages, 0);
        assert.equal(engines, 3);
        variants.add('wall:3');
      } else {
        assert.equal(officers, 1);
        assert.equal(engines, 2);
        assert.ok((walls === 1 && blockages === 0) || (walls === 0 && blockages === 3));
        variants.add(walls ? 'wall:2' : 'obstacles:2');
      }
      assert.equal(finale.length, engines + officers + walls + blockages + frontliners.length);
      const formation = formUp(finale.map((id, uid) => createHeroUnit(id, uid, 1)), 'furthest');
      const seats = formation.flatMap(unit => cellsOf(unit)).map(cell => JSON.stringify(cell));
      assert.equal(new Set(seats).size, seats.length, `overlapping Siege defenders in region ${region}, seed ${seed}`);
    }
    assert.deepEqual([...variants].sort(), ['obstacles:2', 'open:1', 'open:2', 'wall:2', 'wall:3']);
  }
});

void test('latest Sieges keep the two opening waves, then field one Elite, a regular wave, and an Officer with Ballistas', () => {
  for (const region of REGIONS) for (const city of [false, true]) for (let rng = 0; rng < 12; rng++) {
    const stop = region * STOPS_PER_REGION + 3;
    const { waves } = buildTrialBattle('siege', stop, rng, LATEST_CONQUEST_VERSION, city);
    assert.equal(waves.length, 5);
    assert.deepEqual(waves.slice(0, 2).map(wave => wave.heroIds),
      buildTrialBattle('gauntlet', stop, rng, LATEST_CONQUEST_VERSION, city).waves.slice(0, 2).map(wave => wave.heroIds));
    assert.equal(commanders(waves[2]!.heroIds), 1);
    assert.equal(getHero(waves[2]!.heroIds[0]!).tier, 'elite');
    assert.ok(waves[3]!.heroIds.every(id => getHero(id).tier === 'grunt'));
    assert.ok(waves[3]!.heroIds.length <= 2);
    assert.deepEqual(waves[4]!.heroIds.filter(id => id === 'ballista'), ['ballista', 'ballista']);
    assert.equal(waves[4]!.heroIds.filter(id => getHero(id).tier === 'officer').length, 1);
  }
});
