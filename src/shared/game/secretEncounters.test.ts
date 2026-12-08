import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAreaBattles, conquestStops } from './conquestAreas.ts';
import { getCard } from './cards.ts';
import { createHeroUnit } from './combat.ts';
import { createRun, optionsFor, runReducer, type RunState } from './run.ts';
import { buildSecretBattles, readDefeatedSins, secretAftermath, secretUnlocked, SIN_IDS, type SecretProgress } from './secretEncounters.ts';
import { EMPTY_UNLOCKS, isUnlocks, mergeUnlocks, replayWithUnlocks } from './unlocks.ts';

const DAY = 'secret-encounters-test';

function route(stop: number, secretProgress: SecretProgress = {}): RunState {
  const run = { ...createRun(DAY, undefined, 0, 0, [], undefined, 1, undefined, false, 4), stop, secretProgress };
  return { ...run, phase: { kind: 'route', options: optionsFor(run, stop) } };
}

function enterSecret(run: RunState): RunState {
  assert.equal(run.phase.kind, 'route');
  const option = run.phase.options.findIndex(stop => stop.site?.kind === 'secret');
  assert.ok(option >= 0);
  return runReducer(run, { type: 'chooseStop', option });
}

function prepareWinningHit(run: RunState): RunState {
  assert.equal(run.phase.kind, 'combat');
  const combat = run.phase.combat;
  const last = combat.heroes[0]!;
  const hero = createHeroUnit(last.heroId, last.uid, 1);
  const target = { ...hero, hp: 1, guard: 0, statuses: { ...hero.statuses, armor: 0 }, row: 'front' as const, col: 1 };
  return { ...run, phase: { ...run.phase, combat: { ...combat, heroes: [target], energy: 5, hand: ['backhand'] } } };
}

function clearWave(run: RunState): RunState {
  const ready = prepareWinningHit(run);
  assert.equal(ready.phase.kind, 'combat');
  const won = runReducer(ready, { type: 'playCard', handIndex: 0, targetUid: ready.phase.combat.heroes[0]!.uid });
  const afterRespite = won.area?.respite ? runReducer(won, { type: 'battleRespite', choice: 'rest' }) : won;
  return afterRespite.area?.wavePending ? runReducer(afterRespite, { type: 'nextBattleWave' }) : afterRespite;
}

void test('legacy paths omit secret sites; locked v4 pins cannot be selected', () => {
  assert.ok(conquestStops(DAY, 3, undefined, 3, true).every(stop => stop.site?.kind !== 'secret'));
  const locked = route(3);
  assert.equal(enterSecret(locked), locked);
  assert.equal(route(5).phase.kind, 'route');
  assert.ok(conquestStops(DAY, 5, undefined, 4, true).some(stop => stop.site?.kind === 'capital'));
});

void test('trials lead straight to the Sin; victory is rare, recorded, and returns to the same road', () => {
  const entered = enterSecret(route(3, { door: true }));
  assert.equal(entered.area?.battles[0]?.waves.length, 5);
  let battle = entered;
  for (let i = 0; i < 5; i++) battle = clearWave(battle);
  assert.equal(battle.phase.kind, 'combat');
  assert.equal(battle.area?.battle, 1);
  assert.equal(battle.goldVictories.length, 0);
  const ready = prepareWinningHit(battle);
  assert.equal(ready.phase.kind, 'combat');
  const finishing = [{ type: 'playCard' as const, handIndex: 0, targetUid: ready.phase.combat.heroes[0]!.uid }];
  const { state: won, unlocks } = replayWithUnlocks(ready, finishing);
  assert.deepEqual(unlocks.defeatedSins, ['greed']);
  assert.equal(won.phase.kind, 'reward');
  assert.equal(getCard(won.phase.offers[0]!).rarity, 'rare');
  assert.match(won.phase.secretAftermath ?? '', /returns to Hell/);
  const selected = runReducer(won, { type: 'pickCard', offerIndex: 0 });
  const road = runReducer(selected, { type: 'areaCamp', choice: 'continue' });
  assert.equal(road.stop, 3);
  assert.equal(road.phase.kind, 'route');
  assert.ok(road.phase.options.every(stop => stop.site?.kind !== 'secret'));
});

void test('the Summit needs six authenticated clears, and the echoes are not clear credits', () => {
  assert.equal(secretUnlocked(8, { defeatedSins: SIN_IDS.slice(0, 5) }), false);
  assert.equal(secretUnlocked(8, { defeatedSins: SIN_IDS }), true);
  assert.deepEqual(readDefeatedSins(['greed', 'greed', 'fake']), ['greed']);
  assert.ok(isUnlocks(EMPTY_UNLOCKS));
  assert.deepEqual(mergeUnlocks({ ...EMPTY_UNLOCKS, defeatedSins: ['greed'] }, { ...EMPTY_UNLOCKS, defeatedSins: ['envy'] }).defeatedSins, ['greed', 'envy']);
  const summit = route(43, { defeatedSins: SIN_IDS });
  const entered = enterSecret(summit);
  assert.deepEqual(entered.area?.battles[1]?.waves[0]?.heroIds, ['previousLordOfWrath']);
  assert.deepEqual(buildSecretBattles(8)[0]?.waves.flatMap(wave => wave.heroIds), [...SIN_IDS]);
});

void test('each unlocked secret route has an authored trial and matching boss', () => {
  for (let region = 0; region < 9; region++) {
    const stop = region * 5 + 3;
    const site = conquestStops(DAY, stop, undefined, 4, true).find(option => option.site?.kind === 'secret')?.site;
    assert.ok(site);
    const battles = buildAreaBattles(site, DAY, stop, 2, 4);
    assert.ok(battles[0]?.waves.length);
    assert.equal(battles[1]?.finish, 'secret-boss');
    assert.deepEqual(battles[1]?.waves[0]?.heroIds, [site.secretBoss]);
  }
});
void test('Lust takes the Fallen Chapel and Pride takes the Star Garden without changing regional unlocks', () => {
  const encounters = [
    { stop: 18, region: 3, progress: { abbess: true }, boss: 'lust', site: 'Fallen Chapel', trial: 'Penance' },
    { stop: 28, region: 5, progress: { fragments: 3 }, boss: 'pride', site: 'Star Garden', trial: 'Starfall' },
  ] as const;
  for (const { stop, region, progress, boss, site, trial } of encounters) {
    assert.equal(secretUnlocked(region, {}), false);
    const entered = enterSecret(route(stop, progress));
    assert.equal(entered.area?.site.name, site);
    assert.equal(entered.area?.site.secretBoss, boss);
    assert.equal(entered.area?.battles[0]?.waves[0]?.name, trial);
    assert.deepEqual(entered.area?.battles[1]?.waves[0]?.heroIds, [boss]);
    assert.ok(secretAftermath(region)?.toLowerCase().startsWith(boss));
  }
});

void test('Sun Trial keeps its counter after the enemies are gone and deals Burn for three turns', () => {
  const entered = enterSecret(route(33, { oasis: true }));
  assert.equal(entered.phase.kind, 'combat');
  const combat = entered.phase.combat;
  let run: RunState = { ...entered, phase: { ...entered.phase, combat: { ...combat, heroes: [], player: { ...combat.player, hp: 500 } } } };
  for (let turns = 0; turns < 2; turns++) {
    run = runReducer(run, { type: 'endTurn' });
    assert.equal(run.phase.kind, 'combat');
    assert.equal(run.area?.battle, 0);
  }
  run = runReducer(run, { type: 'endTurn' });
  assert.equal(run.phase.kind, 'combat');
  assert.equal(run.area?.battle, 1);
  assert.ok(run.hp < 500);
});

void test('two cleared depths unlock the Feast Hall without removing the guarded city', () => {
  let run = route(22);
  for (const stop of [22, 23]) {
    assert.equal(run.stop, stop);
    assert.equal(run.phase.kind, 'route');
    const choice = run.phase.options.findIndex(option => option.site?.kind === 'depths');
    assert.ok(choice >= 0);
    const entered = runReducer(run, { type: 'chooseStop', option: choice });
    assert.ok(entered.area?.battles.length);
    run = runReducer({ ...entered, area: { ...entered.area, battle: entered.area.battles.length - 1 },
      phase: { kind: 'area-camp', explored: 0 } }, { type: 'areaCamp', choice: 'continue' });
  }
  assert.equal(run.stop, 24);
  assert.equal(run.secretProgress?.depths, 2);
  assert.equal(run.phase.kind, 'route');
  assert.ok(run.phase.options.some(option => option.site?.kind === 'city'));
  assert.ok(run.phase.options.some(option => option.site?.secretBoss === 'gluttony' && !option.site.secretLocked));
});

void test('the roost counter credits distinct cleared waves and ordinary regional routes contain enough riders', () => {
  const run = route(36, { riders: 2 });
  const entered = runReducer(run, { type: 'chooseStop', option: 0 });
  assert.equal(entered.phase.kind, 'combat');
  const combat = entered.phase.combat;
  const rider = createHeroUnit('wyvernRider', combat.heroes[0]!.uid, 1);
  const won = clearWave({ ...entered, phase: { ...entered.phase, combat: { ...combat, heroes: [{ ...rider, row: 'front', col: 1 }] } } });
  assert.equal(won.secretProgress?.riders, 3);
  assert.equal(secretUnlocked(7, won.secretProgress), true);

  for (let roll = 0; roll < 30; roll++) {
    const day = DAY + ':' + roll;
    const riderCount = [36, 37, 38, 39].flatMap(stop => {
      const site = conquestStops(day, stop, 0, 4)[0]?.site;
      return site ? buildAreaBattles(site, day, stop, 0, 4).flatMap(battle => battle.waves) : [];
    }).flatMap(wave => wave.heroIds).filter(id => id === 'wyvernRider').length;
    assert.ok(riderCount >= 3, 'seed ' + day + ' should not strand the player');
  }
});
