import assert from 'node:assert/strict';
import { GILDED_BOSS_MIGHT } from './gildedBossMight.ts';
import { test } from 'node:test';
import { activeRows, formUp } from './battlefield.ts';
import { areaMapNodes, areaTerrain } from './areaMap.ts';
import { createHeroUnit, sealedTurnsOf } from './combat.ts';
import { combatantBonuses } from './combatant.ts';
import { ARCHANGEL_BOSSES, AREA_BOSSES, areaCounts, areaRoomEvent, BATTLE_WAVES, battleTierName, buildAreaBattles, CAMPAIGN_LENGTH, COLOSSUS_CURIO_CONQUEST_VERSION, CONQUEST_VERSION, conquestStops, FIRST_WAVE_HOME_CONQUEST_VERSION, issuedLocalRunVersion, LATEST_CONQUEST_VERSION, localRunId, REST_FINDS_CONQUEST_VERSION, GILDED_BANDS_CONQUEST_VERSION, PR_BATCH_CONQUEST_VERSION, WAVE_TURN_CONQUEST_VERSION, GRANDANGEL_BOSSES, LOCATION_BOSSES, MAX_WAVE_SIZE } from './conquestAreas.ts';
import { CONQUEST_SCENARIOS } from './conquestScenarios.ts';
import { CHAMPION_IDS, getHero, REGIONAL_UNIT_IDS } from './heroes.ts';
import { HALF_SKILL_POINTS_CONQUEST_VERSION, regionBalanceOf, regionBattleXp, SLOW_LEVELING_CONQUEST_VERSION } from './regionBalance.ts';
import { profileBaseRun } from './playerBuild.ts';
import { BOSS_CITY_CONQUEST_VERSION } from '../constants/bossCity.ts';
import { canChooseRegion, regionChoices } from './regionRoutes.ts';
import { PLAYER_HP_CAP, STOPS_PER_REGION } from './rules.ts';
import { createRun, freshWaveTurns, isRunAction, isRunOver, optionsFor, runReducer, type RunState } from './run.ts';
import { groupUnitsByUnitType, unitRankGroups, unitRankLabel } from './sandbox.ts';
import { replayForScoreAndUnlocks } from './replayForScore.ts';
import { restoreLoggedRun, saveLoggedRun } from './runSave.ts';

const DAY = 'campaign-test';
function campaign() {
  return createRun(DAY, undefined, 0, 0, [], undefined, undefined, undefined, false, CONQUEST_VERSION);
}

function routeAt(stop: number): RunState {
  return { ...campaign(), stop, phase: { kind: 'route', options: conquestStops(DAY, stop) } };
}

/** Bring a controlled winning hit through the real reducer. */
function clearWave(run: RunState): RunState {
  assert.equal(run.phase.kind, 'combat');
  const combat = run.phase.combat;
  const last = combat.heroes[0]!;
  const hero = createHeroUnit(last.heroId === 'cervielSword' ? 'squire' : last.heroId, last.uid, 1);
  const target = { ...hero, ...(hero.heroId === 'archangelMikhael' && { phase: 2 as const }), hp: 1, guard: 0, statuses: { ...hero.statuses, armor: 0 }, row: 'front' as const, col: 1 };
  const ready: RunState = { ...run, phase: { ...run.phase, combat: { ...combat, heroes: [target], energy: 5, hand: ['backhand'] } } };
  return runReducer(ready, { type: 'playCard', handIndex: 0, targetUid: target.uid });
}

/** This skirmish fixture with the new-wave turn rule switched on (Endless v18 carries the same flag). */
function freshWaveRun(): RunState {
  const run: RunState = { ...runReducer(campaign(), { type: 'chooseStop', option: 0 }), currentEndlessWaveTurns: true };
  assert.ok(freshWaveTurns(run) && !freshWaveTurns(campaign()) && freshWaveTurns({ conquestVersion: WAVE_TURN_CONQUEST_VERSION }));
  return run;
}

function clearBattle(run: RunState, choice: 'rest' | 'fight' = 'rest'): RunState {
  let next = run;
  const waves = run.area?.battles[run.area.battle]?.waves.length ?? 1;
  for (let wave = 0; wave < waves && next.phase.kind === 'combat'; wave++) {
    next = clearWave(next);
    if (next.area?.respite) {
      assert.ok(isRunAction({ type: 'battleRespite', choice }));
      assert.equal(runReducer(next, { type: 'nextBattleWave' }), next);
      next = runReducer(next, { type: 'battleRespite', choice });
    }
    if (next.area?.wavePending) next = runReducer(next, { type: 'nextBattleWave' });
  }
  assert.ok(next.phase.kind === 'reward' || next.phase.kind === 'sealing');
  return next;
}

void test('V4 crowds and oversized weapons do not multiply region power unchecked', () => {
  let sawCrowd = false;
  let sawCannon = false;
  for (let index = 0; index < CAMPAIGN_LENGTH; index++) {
    const capital = (index + 1) * STOPS_PER_REGION;
    const scale = regionBalanceOf(index).scale;
    for (let seed = 0; seed < 18; seed++) {
      const day = 'pressure-audit-' + seed;
      const site = conquestStops(day, capital, 0, CONQUEST_VERSION)[0]!.site!;
      const plans = buildAreaBattles(site, day, capital, 0, CONQUEST_VERSION);
      for (const wave of plans.flatMap(battle => battle.waves)) {
        const cannons = wave.heroIds.filter(id => id === 'dwarfCannon').length;
        assert.ok(cannons <= 1);
        if (cannons) sawCannon = true;
        if (wave.heroIds.length < 5) continue;
        sawCrowd = true;
        const cap = wave.heroIds.length === 6 ? .62 : .74;
        assert.ok((wave.might ?? Infinity) <= scale * cap + .001, wave.name);
      }
    }
  }
  assert.ok(sawCrowd && sawCannon);
});

void test('hand-authored waves have at most six units and valid non-overlapping entry positions', () => {
  for (const scenario of Object.values(CONQUEST_SCENARIOS)) {
    assert.ok(scenario.heroIds.length > 0 && scenario.heroIds.length <= MAX_WAVE_SIZE, scenario.name);
    const spawned = formUp(scenario.heroIds.map((id, i) => createHeroUnit(id, i + 1, 1)), 'furthest');
    assert.equal(new Set(spawned.map(unit => unit.row + ':' + unit.col)).size, spawned.length, scenario.name);
  }
});

void test('reinforcements march in from the back with the same hand, player, and battle clock; no reward for a wave', () => {
  const initial = runReducer(campaign(), { type: 'chooseStop', option: 0 });
  assert.equal(initial.phase.kind, 'combat');
  assert.equal(initial.phase.combat.heroes[0]?.row, activeRows().at(-1));
  const advanced = runReducer(initial, { type: 'endTurn' });
  assert.equal(advanced.phase.kind, 'combat');
  assert.equal(advanced.phase.combat.player.hp, initial.phase.combat.player.hp);
  assert.notEqual(advanced.phase.combat.heroes[0]?.row, initial.phase.combat.heroes[0]?.row);
  const pending = clearWave(advanced);
  assert.equal(pending.phase.kind, 'combat');
  assert.equal(pending.area?.wavePending, true);
  assert.equal(pending.goldVictories.length, 0);
  assert.equal(runReducer(pending, { type: 'pickCard', offerIndex: null }), pending);
  const next = runReducer(pending, { type: 'nextBattleWave' });
  assert.equal(next.phase.kind, 'combat');
  assert.equal(next.phase.combat.player, pending.phase.combat.player);
  assert.equal(next.phase.combat.hand, pending.phase.combat.hand);
  assert.equal(next.phase.combat.turn, pending.phase.combat.turn);
  const nextUid = pending.phase.combat.nextUid;
  assert.ok(next.phase.combat.heroes.every(unit => unit.uid >= nextUid));
  assert.equal(runReducer(next, { type: 'nextBattleWave' }), next);
  const won = clearBattle(next);
  assert.equal(won.phase.kind, 'reward');
  assert.equal(won.goldVictories.length, 1);
  assert.equal(won.stats.wavesCleared, BATTLE_WAVES.skirmish);
  // Every wave's killing blow counts toward the results screen's Damage dealt.
  assert.ok((won.stats.damageDealt ?? 0) >= BATTLE_WAVES.skirmish);
});

void test('reinforcements march in from the back on a fresh player turn; they act after it; no reward for a wave', () => {
  const initial = freshWaveRun();
  assert.equal(initial.phase.kind, 'combat');
  assert.equal(initial.phase.combat.heroes[0]?.row, activeRows().at(-1));
  const advanced = runReducer(initial, { type: 'endTurn' });
  assert.equal(advanced.phase.kind, 'combat');
  assert.equal(advanced.phase.combat.player.hp, initial.phase.combat.player.hp);
  assert.notEqual(advanced.phase.combat.heroes[0]?.row, initial.phase.combat.heroes[0]?.row);
  const pending = clearWave(advanced);
  assert.equal(pending.phase.kind, 'combat');
  assert.equal(pending.area?.wavePending, true);
  assert.equal(pending.goldVictories.length, 0);
  assert.equal(runReducer(pending, { type: 'pickCard', offerIndex: null }), pending);
  const next = runReducer(pending, { type: 'endTurn' });
  assert.equal(next.area?.wave, 1, 'End Turn brings in the waiting wave');
  assert.deepEqual(next, runReducer(pending, { type: 'nextBattleWave' }));
  assert.equal(next.phase.kind, 'combat');
  assert.equal(next.phase.combat.player.hp, pending.phase.combat.player.hp);
  assert.equal(next.phase.combat.turn, pending.phase.combat.turn + 1, 'the new wave opens a fresh player turn');
  assert.ok(next.phase.combat.energy >= combatantBonuses(pending.phase.combat.player).startingEnergy, 'energy refills for the new turn');
  assert.ok(next.phase.combat.hand.length > 0);
  assert.ok(!next.phase.combat.waveArrival, 'the new wave acts after the player\'s first turn');
  const nextUid = pending.phase.combat.nextUid;
  assert.ok(next.phase.combat.heroes.every(unit => unit.uid >= nextUid));
  assert.equal(runReducer(next, { type: 'nextBattleWave' }), next);
  const won = clearBattle(next);
  assert.equal(won.phase.kind, 'reward');
  assert.equal(won.goldVictories.length, 1);
  assert.equal(won.stats.wavesCleared, BATTLE_WAVES.skirmish);
});

void test('a Channel spell keeps counting into the next wave as if it were the next turn', () => {
  const initial = freshWaveRun();
  assert.equal(initial.phase.kind, 'combat');
  const { combat } = initial.phase;
  const { copies: _copies, ...uncopied } = combat;
  const ready: RunState = { ...initial, phase: { ...initial.phase, combat: { ...uncopied, hand: ['crimsonExplosion'], handImbues: [[]], energy: 9 } } };
  const cast = runReducer(ready, { type: 'playCard', handIndex: 0, targetUid: combat.heroes[0]!.uid });
  assert.equal(cast.phase.kind, 'combat');
  const sealed = cast.phase.combat.pendingWaitPlays?.[0];
  assert.ok(sealed);
  const pending = clearWave(cast);
  assert.equal(pending.area?.wavePending, true);
  const next = runReducer(pending, { type: 'nextBattleWave' });
  assert.equal(next.phase.kind, 'combat');
  const carried = next.phase.combat.pendingWaitPlays?.[0];
  assert.ok(carried);
  assert.equal(sealedTurnsOf(carried, next.phase.combat.turn), sealedTurnsOf(sealed, combat.turn) + 1);
});

void test('an End Turn wave clear opens a fresh hand and refills energy on reinforcement arrival', () => {
  const initial = runReducer(campaign(), { type: 'chooseStop', option: 0 });
  assert.equal(initial.phase.kind, 'combat');
  const combat = initial.phase.combat;
  const last = createHeroUnit('squire', combat.heroes[0]!.uid, 1);
  for (const status of ['burn', 'poison'] as const) {
    const enemy = { ...last, row: status === 'burn' ? 'back' as const : 'front' as const, col: 1, hp: 1, statuses: { ...last.statuses, [status]: 3 } };
    const ready = { ...initial, phase: { ...initial.phase, combat: { ...combat, waveArrival: false, heroes: [enemy], energy: 1 } } };
    const pending = runReducer(ready, { type: 'endTurn' });
    assert.equal(pending.phase.kind, 'combat');
    assert.equal(pending.area?.wavePending, true);
    assert.equal(pending.phase.combat.energy, 0, 'End Turn has already spent this turn');
    const next = runReducer(pending, { type: 'nextBattleWave' });
    assert.equal(next.phase.kind, 'combat');
    assert.equal(next.area?.wave, 1);
    assert.equal(next.phase.combat.turn, combat.turn + 1);
    const { maxEnergy, startingEnergy } = combatantBonuses(combat.player);
    assert.equal(next.phase.combat.energy, Math.min(maxEnergy, startingEnergy + pending.phase.combat.reserve));
    assert.equal(next.phase.combat.reserve, 0);
    assert.ok(next.phase.combat.hand.length > 0);
    assert.equal(next.phase.combat.player.hp, combat.player.hp);
    assert.deepEqual(next.phase.combat.heroes.map(h => h.row), next.phase.combat.heroes.map(() => activeRows().at(-1)));
    assert.equal(runReducer(next, { type: 'nextBattleWave' }), next, 'cannot refill a second time');
  }
});

void test('large locations retain room visits; new Rest is part of the five-wave Respite', () => {
  const first = runReducer(routeAt(4), { type: 'chooseStop', option: 1 });
  assert.equal(first.area?.site.name, 'Basilica Ward');
  assert.deepEqual(areaCounts(first.area!.site), { battles: 2, rooms: 5 });
  const reward = clearBattle(first);
  const camp = runReducer({ ...reward, hp: 20 }, { type: 'pickCard', offerIndex: null });
  assert.equal(camp.phase.kind, 'area-camp');
  const explored = runReducer(camp, { type: 'areaCamp', choice: 'explore' });
  assert.equal(explored.phase.kind, 'area-camp');
  assert.equal(explored.phase.explored, 1);
  assert.equal(runReducer(explored, { type: 'areaCamp', choice: 'rest' }), explored);
  assert.equal(runReducer(camp, { type: 'areaCamp', choice: 'rest' }), camp);
  const rested = runReducer(camp, { type: 'areaCamp', choice: 'continue' });
  assert.equal(rested.phase.kind, 'combat');
  assert.equal(rested.hp, camp.hp);
  assert.equal(rested.area?.battle, 1);
  assert.equal(rested.area?.site.map, first.area?.site.map);
  const bossWin = clearBattle(rested);
  assert.equal(bossWin.stats.regionsConquered, 0);
  assert.deepEqual(bossWin.goldVictories.map(v => [v.encounter, v.battle]), [['elite', 0], ['champion', 1]]);
});

void test('boss approaches are one-wave, one-way choices connected through their own curio', () => {
  const route = routeAt(4);
  const defaultEntry = runReducer(route, { type: 'chooseStop', option: 1 });
  const entries = ([0, 1] as const).map(approach => {
    const action = { type: 'chooseStop', option: 1, approach } as const;
    assert.ok(isRunAction(action));
    assert.ok(!isRunAction({ ...action, approach: 2 }));
    assert.equal(runReducer(campaign(), { ...action, option: 0 }).phase.kind, 'route');
    const first = runReducer(route, action);
    assert.deepEqual(runReducer(route, action), first);
    assert.equal(first.area?.approach, approach);
    assert.equal(first.area?.battles[0]?.waves.length, 1);
    assert.deepEqual(first.area?.battles[1], defaultEntry.area?.battles[1]);
    const map = areaMapNodes(first.area!.site, first.area!.battles, true);
    assert.equal(map.filter(pin => pin.kind === 'battle' && pin.approach !== undefined).length, 2);
    assert.ok(map.some(pin => pin.kind === 'curio' && pin.approach === approach && pin.battle === 0));
    const camp = runReducer(clearBattle(first), { type: 'pickCard', offerIndex: null });
    const explore = { type: 'areaCamp', choice: 'explore' } as const;
    assert.equal(runReducer(camp, { ...explore, room: 1 - approach }), camp);
    const visited = runReducer(camp, explore);
    assert.equal(visited.phase.kind, 'area-camp');
    assert.deepEqual(visited.phase.visited, [approach]);
    assert.equal(runReducer(visited, explore), visited);
    const boss = runReducer(visited, { type: 'areaCamp', choice: 'continue' });
    assert.equal(boss.phase.kind, 'combat');
    assert.equal(boss.area?.battle, 1);
    return first.area!.battles[0]!.waves[0]!.heroIds;
  });
  assert.notDeepEqual(entries[0], entries[1]);
});

void test('Keep Fighting banks one Gold and rarity bonus per Respite, only paid after the boss', () => {
  const city = runReducer(routeAt(4), { type: 'chooseStop', option: 1 });
  const cleared = clearBattle(city);
  const camp = runReducer(cleared, { type: 'pickCard', offerIndex: null });
  const regimental = runReducer(camp, { type: 'areaCamp', choice: 'continue' });
  const won = clearBattle(regimental, 'fight');
  assert.equal(won.goldVictories.length, 2);
  assert.deepEqual(won.goldVictories.at(-1), { stop: 4, encounter: 'champion', battle: 1, waves: 10, pushes: 2, xp: regionBattleXp(0, city.character.level, 10) });
});

void test('roads are straight with curios; Village Green has three separate buildings around its square', () => {
  const road = conquestStops(DAY, 1)[1]!.site!;
  const village = conquestStops(DAY, 1)[0]!.site!;
  assert.equal(areaTerrain(road), 'road');
  const roadPins = areaMapNodes(road, buildAreaBattles(road, DAY, 1, 1));
  assert.deepEqual(roadPins.map(pin => pin.kind), ['battle', 'curio', 'curio']);
  assert.equal(new Set(roadPins.map(pin => pin.x)).size, 1);
  const buildings = areaMapNodes(village, buildAreaBattles(village, DAY, 1, 0)).filter(pin => pin.kind === 'building');
  assert.deepEqual(buildings.map(pin => pin.label), ['Wayside Inn', 'Blacksmith', 'Village Shrine']);
  assert.equal(new Set(buildings.map(pin => pin.x)).size, 3);
});

void test('village buildings can be visited in any order once, without breaking old room actions', () => {
  const battle = runReducer(campaign(), { type: 'chooseStop', option: 0 });
  const camp = runReducer(clearBattle(battle), { type: 'pickCard', offerIndex: null });
  assert.equal(camp.area?.site.map, 'Village Green');
  const shrine = { type: 'areaCamp', choice: 'explore', room: 2 } as const;
  assert.ok(isRunAction(shrine));
  assert.ok(!isRunAction({ ...shrine, room: -1 }));
  assert.ok(!isRunAction({ ...shrine, choice: 'rest' }));
  assert.equal(runReducer(battle, shrine), battle);
  const visited = runReducer(camp, shrine);
  assert.equal(visited.phase.kind, 'area-camp');
  assert.equal(visited.phase.event?.title, 'Village Shrine');
  assert.equal(runReducer(visited, shrine), visited);
  assert.equal(runReducer(visited, { ...shrine, room: 3 }), visited);
  const inn = runReducer(visited, { ...shrine, room: 0 });
  assert.equal(inn.phase.kind, 'area-camp');
  assert.deepEqual(inn.phase.visited, [2, 0]);
  assert.equal(inn.phase.event?.title, 'Wayside Inn');
  assert.equal(runReducer(inn, { type: 'areaCamp', choice: 'rest' }), inn);
  const oldAction = { type: 'areaCamp', choice: 'explore' } as const;
  const oldVisit = runReducer(camp, oldAction);
  assert.equal(oldVisit.phase.kind, 'area-camp');
  assert.equal(oldVisit.phase.visited, undefined);
  assert.equal(runReducer(oldVisit, oldAction), oldVisit);
});

void test('each of the nine capitals has one distinct region guardian, and only the last grants victory', () => {
  assert.equal(CAMPAIGN_LENGTH, 9);
  const guardians = [...GRANDANGEL_BOSSES, ...ARCHANGEL_BOSSES];
  assert.equal(new Set(guardians).size, 9);
  for (let index = 0; index < guardians.length; index++) {
    const stop = (index + 1) * STOPS_PER_REGION;
    const site = conquestStops(DAY, stop, 1)[0]?.site;
    assert.equal(site?.kind, 'capital');
    const plan = buildAreaBattles(site!, DAY, stop, 0);
    const wave = plan.at(-1)?.waves.at(-1);
    assert.equal(wave?.heroIds[0], guardians[index]);
    assert.equal(plan.at(-1)?.finish, 'region-boss');
    assert.equal(wave?.name, index < GRANDANGEL_BOSSES.length ? 'Region Boss' : 'Final Boss');
  }
  const penultimate = runReducer(routeAt(40), { type: 'chooseStop', option: 0 });
  const final = runReducer(routeAt(45), { type: 'chooseStop', option: 0 });
  for (const start of [penultimate, final]) {
    const before = { ...start, stats: { ...start.stats, regionsConquered: Math.floor(start.stop / 5) - 1 } };
    const claim = (won: RunState) => runReducer(won, { type: 'pickCard', offerIndex: null });
    const proceed = (run: RunState) => runReducer(run, { type: 'areaCamp', choice: 'continue' });
    const halfway = clearBattle(before);
    assert.equal(halfway.stats.regionsConquered, before.stats.regionsConquered, 'capital guard is not the region boss');
    const won = clearBattle(proceed(claim(halfway)));
    assert.equal(won.stats.regionsConquered, before.stats.regionsConquered + 1);
    assert.equal(isRunOver(won), false);
    const isFinale = start.stop === 45;
    if (isFinale) {
      assert.equal(won.phase.kind, 'sealing');
      assert.equal(runReducer(won, { type: 'abandon' }), won);
      assert.equal(runReducer(won, { type: 'finishSealing' }).phase.kind, 'conquered');
    } else {
      const next = proceed(claim(won));
      assert.equal(isRunOver(next), false);
      assert.equal(canChooseRegion(next), true);
      assert.equal(runReducer(next, { type: 'chooseStop', option: 0 }), next);
    }
  }
});

void test('City Bosses, optional dragon Area Bosses, and hidden room outcomes are distinct', () => {
  const seen = new Set<string>();
  for (let stop = 1; stop <= CAMPAIGN_LENGTH * STOPS_PER_REGION; stop++) {
    for (const key of [DAY, 'draw-2', 'draw-3', 'draw-4', 'draw-5']) {
      const sites = conquestStops(key, stop, 1, 3);
      for (const { site } of sites) {
        assert.ok(site);
        const plan = buildAreaBattles(site, key, stop, 0, 3);
        for (const battle of plan) {
          const expected: number = battle.finish === 'region-boss' || battle.finish === 'dragon-boss' ? BATTLE_WAVES.grand
            : site.kind === 'capital' || battle.finish === 'location-boss' ? BATTLE_WAVES.regimental : BATTLE_WAVES.skirmish;
          assert.equal(battle.waves.length, expected, site.name);
          assert.ok(battle.waves.every(wave => wave.heroIds.length > 0 && wave.heroIds.length <= MAX_WAVE_SIZE));
        }
        if (site.cityBoss) {
          assert.equal(plan.at(-1)?.waves.at(-1)?.heroIds[0], site.cityBoss);
          assert.equal(plan.at(-1)?.finish, 'location-boss');
          seen.add(site.cityBoss);
        }
        if (site.dragon) {
          assert.equal(plan[0]?.finish, 'dragon-boss');
          assert.equal(plan[0]?.waves.at(-1)?.heroIds[0], site.dragon);
          assert.equal(buildAreaBattles(site, key, stop, 0, 2)[0]?.waves.length, 1);
          assert.equal(sites[0]?.site?.dragon, undefined);
          assert.ok((AREA_BOSSES as readonly string[]).includes(site.dragon));
        }
        plan.forEach((battle, index) => {
          const events = Array.from({ length: battle.rooms }, (_, room) => areaRoomEvent(key, stop, site, index, battle, room, false));
          assert.equal(events.filter(event => event.secret).length, battle.secrets);
        });
      }
    }
  }
  assert.deepEqual([...seen].sort(), [...LOCATION_BOSSES].sort());
  assert.equal(battleTierName(5), 'Skirmish');
  assert.equal(battleTierName(10), 'Regimental');
  assert.equal(battleTierName(16), 'Grand Battle');
});

void test('both roads in every region have a distinct guarded city before the capital', () => {
  for (let region = 0; region < CAMPAIGN_LENGTH; region++) {
    const capital = (region + 1) * STOPS_PER_REGION;
    const stop = capital - 1;
    for (const route of [0, 1] as const) {
      const cities = conquestStops(DAY, stop, route);
      assert.equal(cities.length, 2);
      assert.notEqual(cities[0]?.site?.name, cities[1]?.site?.name);
      assert.notEqual(cities[0]?.site?.cityBoss, cities[1]?.site?.cityBoss);
      for (const [option, city] of cities.entries()) {
        assert.equal(city.site?.kind, 'city');
        assert.ok(city.site?.cityBoss);
        const battle = buildAreaBattles(city.site, DAY, stop, option).at(-1);
        assert.equal(battle?.finish, 'location-boss');
        assert.equal(battle?.waves.at(-1)?.heroIds[0], city.site.cityBoss);
      }
      assert.equal(conquestStops(DAY, capital, route)[0]?.site?.kind, 'capital');
    }
  }
});

void test('Light Lord Mori closes Penitent Court with both retainers', () => {
  const stop = 6 * STOPS_PER_REGION + 4;
  const site = conquestStops(DAY, stop, undefined, 3)[1]?.site;
  assert.equal(site?.name, 'Penitent Court');
  assert.equal(site?.cityBoss, 'lightLordMori');
  assert.ok(site);
  const battle = buildAreaBattles(site, DAY, stop, 1, 3).at(-1);
  assert.equal(battle?.finish, 'location-boss');
  assert.deepEqual(battle?.waves.at(-1)?.heroIds, ['lightLordMori', 'paladin', 'hornedSentinel']);
});

void test('the Training roster exposes two grouping layers and late-game HP and attack scale', () => {
  const groups = groupUnitsByUnitType();
  const summons = groups.find(group => group.id === 'summons');
  assert.deepEqual(new Set(summons?.heroIds), new Set(['grandangelCerviel', 'cervielBow', 'zeruelRedSun', 'zeruelBlueSun']));
  for (const group of groups) assert.equal(unitRankGroups(group.heroIds).flatMap(rank => rank.heroIds).length, group.heroIds.length);
  assert.equal(unitRankLabel('angelAssassin'), 'Grunt');
  assert.equal(unitRankLabel('lightLordMori'), 'City Boss');
  assert.equal(unitRankLabel('ballista'), 'Elite');
  assert.equal(getHero('ballista').maxHp, 100);
  for (const id of CHAMPION_IDS) assert.equal(unitRankLabel(id), 'Officer');
  assert.deepEqual(ARCHANGEL_BOSSES.map(id => getHero(id).maxHp), [1000, 1500, 2000]);
  for (const id of ARCHANGEL_BOSSES) {
    assert.equal(unitRankLabel(id), 'Final Boss');
    const attacks = getHero(id).moves.map(move => move.effects.reduce((damage, effect) => damage + (effect.kind === 'attack' ? effect.amount * effect.hits : 0), 0));
    assert.ok(Math.max(...attacks) >= 60 && Math.max(...attacks) <= PLAYER_HP_CAP * 0.25);
  }
});

void test('all issued versions replay with their own immutable wave plans and route options', () => {
  const originalGuardians = ['holyKing', 'grandGriffon', 'mageBorneAzula', 'twinAxeKnight', 'mageBorneAstra', 'holyDragon', 'lightLordMori'];
  const actions = [{ type: 'chooseStop', option: 0 }] as const;
  const map = new Map<string, string>();
  const storage = { get length() { return map.size; }, key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value); } };
  for (const conquestVersion of [1, 2, 3, CONQUEST_VERSION] as const) {
    const profile = { id: 'version-' + conquestVersion, wins: 0, cardRules: 1, progressionVersion: 2, conquestVersion, vigorVersion: 1, xpStartWins: 0 } as const;
    const fresh = createRun(DAY, undefined, 0, 0, [], undefined, 1, undefined, false, conquestVersion, 0);
    const run = runReducer(fresh, actions[0]);
    assert.equal(run.area?.battles[0]?.waves.length, conquestVersion >= 3 ? 5 : 2);
    for (const savedProfile of [undefined, profile]) {
      saveLoggedRun({ run, actions: [...actions], attempt: 0, initialRings: fresh.character.ringProgress, ...(savedProfile && { profile: savedProfile }) }, storage);
      const restored = restoreLoggedRun(DAY, storage);
      assert.deepEqual(restored.run, run);
      assert.equal(restored.profile?.conquestVersion, savedProfile?.conquestVersion);
    }
    const ranked = replayForScoreAndUnlocks(DAY, actions, 0, [], undefined, 1, undefined, false, conquestVersion, 0).state;
    assert.equal(ranked.conquestVersion, conquestVersion);
    for (let region = 0; region < CAMPAIGN_LENGTH; region++) {
      const stop = (region + 1) * STOPS_PER_REGION - 1;
      const [left, right] = optionsFor(ranked, stop);
      if (conquestVersion === 1) {
        assert.equal(left?.site?.cityBoss, undefined);
        assert.equal(right?.site?.cityBoss, originalGuardians[region]);
      } else {
        assert.ok(left?.site?.cityBoss);
        assert.ok(right?.site?.cityBoss);
      }
    }
  }
  assert.equal(runReducer(createRun(DAY), actions[0]).area, undefined);
});

void test('V4 uses every mandatory field map, exact capital tuning, and seeded regional waves', () => {
  const newMaps = ['Snowfield', 'Frozen Lake', 'Ice Cave', 'Cathedral Nave', 'Dwarf Forge Hall',
    'Starfall Plateau', 'Dragon Roost', 'Oasis', 'Desert Palace'];
  const reached = new Set<string>();
  for (let index = 0; index < CAMPAIGN_LENGTH; index++) {
    const pool = new Set(Object.values(REGIONAL_UNIT_IDS[index]!).flat());
    const first = index * STOPS_PER_REGION + 1;
    const capital = first + STOPS_PER_REGION - 1;
    for (const route of [0, 1] as const) {
      for (let stop = first; stop < capital; stop++) {
        const sites = conquestStops(DAY, stop, route, CONQUEST_VERSION).slice(0, 2);
        for (const [option, entry] of sites.entries()) {
          const site = entry.site!;
          reached.add(site.map);
          const plan = buildAreaBattles(site, DAY, stop, option);
          assert.deepEqual(plan, buildAreaBattles(site, DAY, stop, option));
          for (const battle of plan) {
            for (const wave of battle.waves.slice(0, -1)) {
              assert.ok(wave.heroIds.length >= 1 && wave.heroIds.length <= MAX_WAVE_SIZE, wave.name);
              for (const id of wave.heroIds) assert.ok(pool.has(id), 'not regional: ' + id);
            }
          }
        }
      }
    }
    const site = conquestStops(DAY, capital)[0]!.site!;
    const wave = buildAreaBattles(site, DAY, capital, 0).at(-1)!.waves.at(-1);
    // V4 runs were issued before the Gilded Lowlands band change, so Cambiel keeps his old might.
    assert.equal(wave?.might, index === 0 ? GILDED_BOSS_MIGHT.grandangelCambiel.issued : regionBalanceOf(index).bossMight);
  }
  for (const map of newMaps) assert.ok(reached.has(map), 'missing map: ' + map);
  assert.equal(regionChoices(1, 3)[0].map, "King's Road");
  assert.equal(regionChoices(1, CONQUEST_VERSION)[0].map, 'Snowfield');
});

void test('V4 previews the optional secret at stop three and only shows its capital route if unlocked', () => {
  const threes = conquestStops(DAY, 3);
  assert.equal(threes[2]?.site?.kind, 'secret');
  assert.equal(threes[2]?.site?.secretLocked, true);
  assert.equal(conquestStops(DAY, 3, undefined, 3).length, 2);
  assert.equal(conquestStops(DAY, 5).length, 1);
  const open = conquestStops(DAY, 5, undefined, CONQUEST_VERSION, true);
  assert.equal(open[0]?.site?.kind, 'capital');
  assert.equal(open[1]?.site?.secretLocked, false);
  const trial = buildAreaBattles(open[1]!.site!, DAY, 5, 1);
  assert.equal(trial.at(-1)?.finish, 'secret-boss');
  assert.equal(conquestStops(DAY, 5, undefined, CONQUEST_VERSION, true, true).length, 1);
});

void test('new runs meet the Gilded Lowlands bosses at their banded might; older runs keep the issued might', () => {
  /** Every boss wave might in the first region for one conquest version, by hero. */
  const bossMights = (version: typeof GILDED_BANDS_CONQUEST_VERSION | typeof PR_BATCH_CONQUEST_VERSION) => {
    const mights: Record<string, number> = {};
    for (let stop = 1; stop <= STOPS_PER_REGION; stop++) {
      for (const [option, entry] of conquestStops(DAY, stop, 0, version, true).entries()) {
        if (!entry.site) continue;
        for (const battle of buildAreaBattles(entry.site, DAY, stop, option, version)) {
          if (battle.finish === 'elite') continue;
          const wave = battle.waves.at(-1)!;
          for (const id of wave.heroIds) if (id in GILDED_BOSS_MIGHT && wave.might !== undefined) mights[id] = wave.might;
        }
      }
    }
    return mights;
  };
  const pick = (key: 'issued' | 'banded') =>
    Object.fromEntries(Object.entries(GILDED_BOSS_MIGHT).map(([id, might]) => [id, might[key]]));
  assert.deepEqual(bossMights(PR_BATCH_CONQUEST_VERSION), pick('issued'));
  assert.deepEqual(bossMights(GILDED_BANDS_CONQUEST_VERSION), pick('banded'));
});

void test('local preview runs are issued the latest rules, so Rest Site finds and the first-wave rule show up locally', () => {
  const id = localRunId(LATEST_CONQUEST_VERSION, 'abc');
  assert.equal(issuedLocalRunVersion(id), LATEST_CONQUEST_VERSION);
  assert.ok(LATEST_CONQUEST_VERSION >= REST_FINDS_CONQUEST_VERSION && LATEST_CONQUEST_VERSION >= FIRST_WAVE_HOME_CONQUEST_VERSION);
  assert.equal(issuedLocalRunVersion(localRunId(COLOSSUS_CURIO_CONQUEST_VERSION, 'abc')), COLOSSUS_CURIO_CONQUEST_VERSION, 'older local runs keep their rules');
  assert.equal(issuedLocalRunVersion('local-tactics-v54:abc'), undefined, 'pre-v74 ids still go through the prefix list');
  assert.equal(issuedLocalRunVersion('local-tactics-v999:abc'), undefined);
});

void test('slow leveling runs earn half the Story battle XP; older runs keep full XP', () => {
  assert.equal(regionBattleXp(0, 1, undefined, SLOW_LEVELING_CONQUEST_VERSION), Math.round(regionBattleXp(0, 1) / 2));
  assert.equal(regionBattleXp(1, 1, 10, SLOW_LEVELING_CONQUEST_VERSION), Math.round(regionBattleXp(1, 1, 10) / 2));
  assert.equal(regionBattleXp(0, 1, undefined, SLOW_LEVELING_CONQUEST_VERSION - 1), regionBattleXp(0, 1));
});

void test('new Story runs and the profile earn half skill points; older runs keep 1 per level', () => {
  assert.equal(createRun(DAY, undefined, 0, 0, [], undefined, 1, undefined, false, HALF_SKILL_POINTS_CONQUEST_VERSION).character.halfSkillPoints, true);
  assert.equal(createRun(DAY, undefined, 0, 0, [], undefined, 1, undefined, false, BOSS_CITY_CONQUEST_VERSION).character.halfSkillPoints, undefined);
  assert.equal(profileBaseRun(DAY, { wins: 0, shopRings: [] }).character.halfSkillPoints, true);
});
