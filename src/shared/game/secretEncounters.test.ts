import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAreaBattles, conquestStops, VACANT_CITY_BOSSES_CONQUEST_VERSION, GILTGATE_GRIFFON_CONQUEST_VERSION, DAWNFIRE_PRIDE_CONQUEST_VERSION, RED_TRAIL_CONQUEST_VERSION } from './conquestAreas.ts';
import { getCard } from './cards.ts';
import { redTrailVisit } from './redTrail.ts';
import { hellGiftStats } from './hellArtifacts.ts';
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

void test('Red Trail only counts fresh bargains, grants its key once, and pays Wraith Ender only on victory', () => {
  const action = { type: 'redTrailVisit' as const, accept: true };
  const start = createRun(DAY, undefined, 0, 0, [], 'curse-of-the-crown', 1, undefined, false, RED_TRAIL_CONQUEST_VERSION);
  const combat = runReducer({ ...start, regionPath: { 0: 0 } }, { type: 'chooseStop', option: 0 });
  assert.ok(combat.area);
  assert.equal(runReducer(combat, action), combat);
  const visit = (run: RunState, stop: number): RunState => ({
    ...run, stop, phase: { kind: 'rest-site', style: 'inn' },
  });
  let run = visit({ ...combat, stats: { ...combat.stats, heroesSlain: 10 } }, 1);
  assert.equal(redTrailVisit({ ...run, pandoraEffect: 'the-pale-vex' }), undefined);
  assert.equal(redTrailVisit(run)?.kind, 'curse');
  run = runReducer(run, action);
  assert.equal(runReducer(run, action), run);
  run = runReducer(visit(run, 2), action);
  assert.equal(run.artifacts?.length, 2);
  assert.equal(hellGiftStats(run.artifacts, true)?.afflictionDamagePercent, 25);
  run = runReducer(visit(run, 3), action);
  assert.equal(run.redTrail?.acceptedAt, 3);
  run = runReducer(visit(run, 4), action);
  assert.equal(redTrailVisit(visit(run, 5))?.kind, 'curse');
  run = runReducer(visit(run, 5), action);
  assert.equal(run.redTrail?.key, undefined);
  run = runReducer(visit(run, 6), action);
  assert.equal(run.redTrail?.key, true);
  assert.equal(run.deck.filter(id => id === 'sinWrathEpic').length, 1);
  assert.equal(runReducer(run, action), run);
  assert.ok(!run.deck.includes('sinWrathLegendary'));
  const summit = { ...run, stop: 43 };
  const locked = { ...summit, redTrail: {} };
  assert.equal(optionsFor(locked, 43).find(option => option.site?.secretBoss === 'previousLordOfWrath')?.site?.secretLocked, true);
  const entered = enterSecret({ ...summit, phase: { kind: 'route', options: optionsFor(summit, 43) } });
  assert.deepEqual(entered.area?.battles.map(battle => battle.finish), ['secret-boss']);
  assert.ok(!entered.deck.includes('sinWrathLegendary'));
  const rested = runReducer(entered, { type: 'restSite', choice: 'rest' });
  const duel = runReducer(rested, { type: 'restSite', choice: 'continue' });
  const won = clearWave(duel);
  assert.equal(won.phase.kind, 'reward');
  assert.equal(won.redTrail?.won, true);
  assert.equal(won.deck.filter(id => id === 'sinWrathLegendary').length, 1);
  assert.ok(optionsFor(won, 43).every(option => option.site?.secretBoss !== 'previousLordOfWrath'));
});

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

void test('The new Giltgate guardian is the Grand Griffon without changing the other city or old runs', () => {
  const [giltgate, basilica] = conquestStops(DAY, 4, 0, GILTGATE_GRIFFON_CONQUEST_VERSION);
  assert.equal(giltgate?.site?.name, 'Giltgate');
  assert.equal(giltgate?.site?.cityBoss, 'grandGriffon');
  assert.equal(basilica?.site?.cityBoss, 'holyKing');
  assert.equal(conquestStops(DAY, 4, 0, DAWNFIRE_PRIDE_CONQUEST_VERSION)[0]?.site?.cityBoss, 'twinAxeKnight');
  const city = buildAreaBattles(giltgate!.site!, DAY, 4, 0, GILTGATE_GRIFFON_CONQUEST_VERSION);
  assert.ok(city.find(battle => battle.finish === 'location-boss')?.waves.at(-1)?.heroIds.includes('grandGriffon'));
});

void test('new Story routes leave five repeat city slots vacant and preserve the cities and other bosses', () => {
  const version = VACANT_CITY_BOSSES_CONQUEST_VERSION;
  const occupied: string[] = [];
  const vacant: string[] = [];
  for (let region = 0; region < 9; region++) {
    const stop = region * 5 + 4;
    for (const [index, option] of conquestStops(DAY, stop, 0, version).entries()) {
      if (option.site?.kind !== 'city') continue;
      const battles = buildAreaBattles(option.site, DAY, stop, index, version);
      assert.ok(battles.length && battles.every(battle => battle.waves.length));
      if (option.site.cityBoss) {
        occupied.push(option.site.cityBoss);
        assert.ok(battles.some(battle => battle.finish === 'location-boss'));
      } else {
        vacant.push(option.site.name);
        assert.ok(!battles.some(battle => battle.finish === 'location-boss'));
      }
    }
  }
  assert.deepEqual(vacant, ["Griffon's Watch", 'Starvault', 'Two-Sun Keep', "Pilgrim's Crown", 'High Vigil']);
  assert.equal(occupied.length, 13);
  assert.equal(new Set(occupied).size, 13);
  assert.equal(conquestStops(DAY, 9, 0, GILTGATE_GRIFFON_CONQUEST_VERSION)[1]?.site?.cityBoss, 'grandGriffon');
});

void test('new routes swap Pride and the Holy Dragon and keep each regional gate reachable', () => {
  for (const [stop, boss, oldBoss, progress, clue] of [
    [18, 'holyDragon', 'pride', { abbess: true }, /Abbess/],
    [33, 'pride', 'holyDragon', { oasis: true }, /Oasis/],
  ] as const) {
    const match = (version: typeof DAWNFIRE_PRIDE_CONQUEST_VERSION | typeof RED_TRAIL_CONQUEST_VERSION, unlocked: boolean) =>
      conquestStops(DAY, stop, 0, version, unlocked).find(option => option.site?.kind === 'secret')?.site;
    const locked = match(DAWNFIRE_PRIDE_CONQUEST_VERSION, false);
    assert.ok(locked?.secretLocked);
    assert.match(locked.flavour ?? '', clue);
    assert.equal(match(RED_TRAIL_CONQUEST_VERSION, true)?.secretBoss, oldBoss);
    const region = Math.floor((stop - 1) / 5);
    assert.ok(secretUnlocked(region, progress));
    const site = match(DAWNFIRE_PRIDE_CONQUEST_VERSION, true);
    assert.equal(site?.secretBoss, boss);
    assert.deepEqual(buildAreaBattles(site!, DAY, stop, 2, DAWNFIRE_PRIDE_CONQUEST_VERSION).at(-1)?.waves[0]?.heroIds, [boss]);
    assert.match(secretAftermath(region, true) ?? '', boss === 'pride' ? /Pinnacle of Strength/ : /fire/);
  }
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
