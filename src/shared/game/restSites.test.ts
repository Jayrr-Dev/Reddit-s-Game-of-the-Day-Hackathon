import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CardId } from './cards.ts';
import { equipItem } from './character.ts';
import { createHeroUnit } from './combat.ts';
import { preferredRow } from './battlefield.ts';
import { buildAreaBattles, conquestStops, FIRST_WAVE_HOME_CONQUEST_VERSION, HOLLOW_WATCH_CONQUEST_VERSION, MAP_VISITS_CONQUEST_VERSION, REST_FINDS_CONQUEST_VERSION, type AreaBattle, type AreaSite, type ConquestVersion } from './conquestAreas.ts';
import { nextInt } from './rng.ts';
import { stopSeed } from './kingdom.ts';
import { bossRestOpensFirst } from './restSites.ts';
import { beginAreaBattle, createRun, isRunAction, runReducer, type RunState } from './run.ts';
import { CAMPFIRE_ROOM, PILGRIM_HEARTH, REST_AMBUSH_PERCENT, REST_AMULET_FIND_PERCENT, sharedRestBattle, battleNeedsRest } from './restSites.ts';
import type { Imbue } from './types.ts';
import { REGION_NAMES, STOPS_PER_REGION } from './rules.ts';
import { areaMapNodes, areaTerrain } from './areaMap.ts';

const ROAD: AreaSite = { name: 'Old Road', kind: 'field', map: 'Wayside Road', flavour: '' };
const VILLAGE: AreaSite = { name: 'Village Green', kind: 'field', map: 'Village', flavour: '' };
const WAVE = { name: 'Watch', heroIds: ['squire'] } as const;
const ELITE: AreaBattle = { finish: 'elite', waves: [WAVE], rooms: 2, secrets: 0 };
const CALL_CAMP = { type: 'restSite', choice: 'rest' } as const;
const LEAVE = { type: 'restSite', choice: 'continue' } as const;
const EXPLORE = { type: 'restSite', choice: 'explore' } as const;

const runAt = (site = ROAD, version: ConquestVersion = MAP_VISITS_CONQUEST_VERSION, key = 'map-rest-test'): RunState & { area: NonNullable<RunState['area']> } => {
  const run = createRun(key, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  return { ...run, hp: 20, maxHp: 100, deck: Array<CardId>(26).fill('backhand'),
    area: { site, stop: { kind: 'horde', site, heroIds: [] }, battle: 0, wave: 0, battles: [ELITE] }, phase: { kind: 'area-camp', explored: 0 } };
};

const visit = (run: RunState, room: number) => runReducer(run, { type: 'areaCamp', choice: 'explore', room, chooseReward: true });
const restCamp = (run: RunState = runAt()) => visit(run, CAMPFIRE_ROOM);
const restInn = (run: RunState = runAt(VILLAGE)) => visit(run, 0);

function winOneHit(run: RunState): RunState {
  assert.equal(run.phase.kind, 'combat');
  const { combat } = run.phase;
  const hero = createHeroUnit('squire', combat.heroes[0]!.uid, 1);
  const ready: RunState = { ...run, phase: { ...run.phase, combat: { ...combat,
    heroes: [{ ...hero, hp: 1, guard: 0, row: 'front', col: 1 }],
    hand: ['backhand'], energy: 5 } } };
  return runReducer(ready, { type: 'playCard', handIndex: 0, targetUid: hero.uid });
}

void test('campfires heal 33% and inns heal 50% of max HP, once before moving on', () => {
  for (const [site, expected] of [[restCamp(), 53], [restInn(), 70]] as const) {
    assert.equal(site.phase.kind, 'rest-site');
    assert.equal(runReducer(site, LEAVE), site);
    const rested = runReducer(site, CALL_CAMP);
    assert.equal(rested.hp, expected);
    assert.equal(runReducer(rested, CALL_CAMP), rested);
    assert.equal(runReducer(rested, EXPLORE), rested);
    assert.equal(runReducer(rested, LEAVE).phase.kind, 'area-camp');
  }
  assert.equal(runReducer(restCamp({ ...runAt(), hp: 87 }), CALL_CAMP).hp, 100);
  assert.equal(restCamp(runAt(ROAD, 12)).phase.kind, 'area-camp');
  assert.equal(restInn(runAt(VILLAGE, 12)).phase.kind, 'area-camp');
});

void test('Pilgrim Hearth raises rest healing by 10 points when equipped, not when merely owned', () => {
  const base = runAt(VILLAGE);
  base.character.inventory.push({ id: PILGRIM_HEARTH, name: 'Pilgrim Hearth', slot: 'amulet' });
  assert.equal(runReducer(restInn(base), CALL_CAMP).hp, 70);
  const character = equipItem(base.character, 'amulet', PILGRIM_HEARTH);
  assert.equal(runReducer(restInn({ ...base, character }), CALL_CAMP).hp, 80);
});

void test('stash is one choice, caps at five cards, retains a 20-card deck and restores copy-specific imbues', () => {
  const run = runAt();
  const imbue: Imbue = { gift: { kind: 'keyword', keyword: 'piercing', pierceCount: 2 } };
  run.deck[3] = 'arrowShot';
  run.deckImbues = { 3: [imbue], 4: [imbue] };
  const camp = restCamp(run);
  for (const indices of [[0, 1, 2, 3, 4, 5], [3, 3], [999]]) assert.equal(runReducer(camp, { type: 'restSite', choice: 'stash', indices }), camp);
  const stashed = runReducer(camp, { type: 'restSite', choice: 'stash', indices: [3] });
  assert.equal(stashed.deck.length, 25);
  assert.deepEqual(stashed.restStash, [{ id: 'arrowShot', imbues: [imbue] }]);
  assert.deepEqual(stashed.deckImbues?.[3], [imbue]);
  assert.equal(runReducer(stashed, CALL_CAMP), stashed);
  const nextMap = runAt(VILLAGE);
  const nextRest = visit({ ...stashed, area: nextMap.area, phase: nextMap.phase }, 0);
  assert.equal(nextRest.phase.kind, 'rest-site');
  assert.equal(nextRest.phase.returned, 1);
  assert.equal(nextRest.deck.at(-1), 'arrowShot');
  assert.deepEqual(nextRest.deckImbues?.[25], [imbue]);
  assert.equal(nextRest.restStash, undefined);
  const tooSmall = restCamp({ ...run, deck: run.deck.slice(0, 20) });
  assert.equal(runReducer(tooSmall, { type: 'restSite', choice: 'stash', indices: [3] }), tooSmall);
  assert.ok(isRunAction({ type: 'restSite', choice: 'stash', indices: [0, 1] }));
  assert.ok(!isRunAction({ type: 'restSite', choice: 'stash', indices: ['3'] }));
});

void test('confirming a current campfire stash immediately returns to its map or starts its boss', () => {
  const run = runAt(ROAD, HOLLOW_WATCH_CONQUEST_VERSION);
  const card = 'arrowShot';
  const equipped: Imbue = { gift: { kind: 'keyword', keyword: 'piercing', pierceCount: 2 } };
  run.deck[0] = card;
  run.deckImbues = { 0: [equipped] };
  const stash = { type: 'restSite' as const, choice: 'stash' as const, indices: [0] };
  const camp = restCamp(run);
  assert.equal(runReducer(camp, { ...stash, indices: [] }), camp);
  const map = runReducer(camp, stash);
  assert.equal(map.phase.kind, 'area-camp');
  assert.ok(!map.deck.includes(card));
  assert.deepEqual(map.restStash, [{ id: card, imbues: [equipped] }]);

  const rest = beginAreaBattle(run, { ...run.area, battles: [{ ...ELITE, finish: 'location-boss' }] });
  assert.equal(rest.phase.kind, 'rest-site');
  const boss = runReducer(rest, stash);
  assert.equal(boss.phase.kind, 'combat');
  assert.ok(!boss.deck.includes(card));
  assert.deepEqual(boss.restStash, map.restStash);
  assert.equal(runReducer(boss, LEAVE), boss);

  const inn = runReducer(restInn(runAt(VILLAGE, HOLLOW_WATCH_CONQUEST_VERSION)), stash);
  assert.equal(inn.phase.kind, 'rest-site');
  assert.equal(inn.phase.outcome?.title, 'Deck prepared');
});

void test('mandatory rest precedes every named boss final wave, including standalone secret and dragon bosses', () => {
  for (const finish of ['location-boss', 'region-boss', 'dragon-boss', 'secret-boss'] as const) {
    for (const waves of [[WAVE], [WAVE, WAVE]] as const) {
      const run = runAt();
      const site = finish === 'secret-boss' ? { ...ROAD, kind:'secret' as const } : ROAD;
      const first = beginAreaBattle(run, { ...run.area, site, battles: [{ ...ELITE, finish, waves }] });
      const stage = waves.length === 1 ? first : runReducer(winOneHit(first), { type: 'nextBattleWave' });
      assert.equal(stage.phase.kind, 'rest-site');
      assert.equal(stage.area?.wave, waves.length - 1);
      assert.equal(stage.stats.wavesCleared, waves.length - 1);
      const boss = runReducer(runReducer(stage, CALL_CAMP), LEAVE);
      assert.equal(boss.phase.kind, 'combat');
      assert.equal(boss.phase.combat.player.hp, 53);
      assert.equal(boss.area?.wave, waves.length - 1);
      const won = winOneHit(boss);
      assert.equal(won.stats.wavesCleared, waves.length);
    }
  }
  const legacy = runAt(ROAD, 12);
  assert.equal(beginAreaBattle(legacy, { ...legacy.area, battles: [{ ...ELITE, finish: 'location-boss' }] }).phase.kind, 'combat');
});

void test('explore spends the rest action and resolves deterministic library outcomes or a single ambush', () => {
  const candidates = Array.from({ length: 100 }, (_, index) => runAt(ROAD, MAP_VISITS_CONQUEST_VERSION, 'camp-risk-' + index));
  const choose = (ambush: boolean) => candidates.find(run => {
    const seed = stopSeed(run.dailyKey, 'rest-site:' + ROAD.name + ':0:' + CAMPFIRE_ROOM, run.stop);
    return (nextInt(seed, 100)[0] < REST_AMBUSH_PERCENT) === ambush;
  })!;
  const explored = runReducer(restCamp(choose(false)), EXPLORE);
  assert.equal(explored.phase.kind, 'rest-site');
  assert.equal(explored.curioEventsSeen?.length, 1);
  assert.equal(runReducer(explored, CALL_CAMP), explored);
  const ambush = runReducer(restCamp(choose(true)), EXPLORE);
  assert.equal(ambush.phase.kind, 'combat');
  const result = winOneHit(ambush);
  assert.equal(result.phase.kind, 'rest-site');
  assert.equal(result.phase.outcome?.title, 'Ambush survived');
  assert.equal(runReducer(result, CALL_CAMP), result);
  assert.equal(runReducer(result, LEAVE).phase.kind, 'area-camp');
});

void test('an ambush starts with enemies in place, and they strike before your first turn', () => {
  const run = Array.from({ length: 100 }, (_, index) => runAt(ROAD, MAP_VISITS_CONQUEST_VERSION, 'camp-risk-' + index)).find(row => {
    const seed = stopSeed(row.dailyKey, 'rest-site:' + ROAD.name + ':0:' + CAMPFIRE_ROOM, row.stop);
    return nextInt(seed, 100)[0] < REST_AMBUSH_PERCENT;
  })!;
  const ambush = runReducer(restCamp(run), EXPLORE);
  assert.equal(ambush.phase.kind, 'combat');
  if (ambush.phase.kind !== 'combat') return;
  const { combat } = ambush.phase;
  assert.equal(combat.ambushStrike, true);
  assert.equal(combat.waveArrival, false, 'already in position, no march in');
  assert.ok(combat.heroes.every(unit => unit.row === preferredRow(unit)), 'every enemy stands in its home line');
  const hand = combat.hand;
  const struck = runReducer(ambush, { type: 'endTurn' });
  assert.equal(struck.phase.kind, 'combat');
  if (struck.phase.kind !== 'combat') return;
  assert.equal(struck.phase.combat.ambushStrike, undefined);
  assert.ok(struck.phase.combat.player.hp < combat.player.hp || struck.phase.combat.heroes.some(unit => unit.row !== combat.heroes.find(old => old.uid === unit.uid)?.row), 'the heroes took their turn');
  assert.deepEqual(struck.phase.combat.hand.slice(0, hand.length), hand, 'your opening hand comes back untouched');
});

void test('exploring an inn can award the amulet', () => {
  const run = Array.from({ length: 100 }, (_, index) => runAt(VILLAGE, MAP_VISITS_CONQUEST_VERSION, 'inn-keepsake-' + index)).find(row => {
    const seed = stopSeed(row.dailyKey, 'rest-site:' + VILLAGE.name + ':0:0', row.stop);
    const [risk, after] = nextInt(seed, 100);
    return risk >= REST_AMBUSH_PERCENT && nextInt(after, 100)[0] < REST_AMULET_FIND_PERCENT;
  })!;
  const explored = runReducer(restInn(run), EXPLORE);
  assert.equal(explored.character.inventory.filter(item => item.id === PILGRIM_HEARTH).length, 1);
  // The find screen shows the amulet itself, the way Card Cache shows its card.
  assert.deepEqual(explored.phase.kind === 'rest-site' && explored.phase.outcome?.found, { kind: 'equipment', id: PILGRIM_HEARTH });
  assert.equal(runReducer(explored, EXPLORE), explored);
});

void test('inn exploration can trigger a Hex Box only after the early stops and only once', () => {
  const run = Array.from({ length: 100 }, (_, index) => ({ ...runAt(VILLAGE, MAP_VISITS_CONQUEST_VERSION, 'inn-reliquary-' + index), stop: 3 })).find(row => {
    const seed = stopSeed(row.dailyKey, 'rest-site:' + VILLAGE.name + ':0:0', row.stop);
    const [risk, after] = nextInt(seed, 100);
    return risk >= REST_AMBUSH_PERCENT && nextInt(after, 100)[0] < REST_AMULET_FIND_PERCENT;
  })!;
  run.character.inventory.push({ id: PILGRIM_HEARTH, name: 'Pilgrim Hearth', slot: 'amulet' });
  const found = runReducer(restInn(run), EXPLORE);
  assert.equal(found.foundHexBox, true);
  assert.equal(found.phase.kind, 'rest-site');
  assert.equal(found.phase.outcome?.title, 'The Unclaimed Reliquary');
  const alreadyFound = runReducer(restInn({ ...run, foundHexBox: true }), EXPLORE);
  assert.equal(alreadyFound.phase.kind, 'rest-site');
  assert.notEqual(alreadyFound.phase.outcome?.title, 'The Unclaimed Reliquary');
  assert.equal(runReducer(restInn({ ...run, stop: 2 }), EXPLORE).foundHexBox, undefined);
});

void test('every playable Story area generates a shared rest or a mandatory boss rest', () => {
  const seed = 'all-story-area-rests';
  let checked = 0;
  for (const regionChoice of [0, 1] as const) {
    for (let stop = 1; stop <= REGION_NAMES.length * STOPS_PER_REGION; stop++) {
      const stops = conquestStops(seed, stop, regionChoice, MAP_VISITS_CONQUEST_VERSION, true);
      for (const [option, route] of stops.entries()) {
        if (!route.site || route.site.secretLocked) continue;
        const battles = buildAreaBattles(route.site, seed, stop, option, MAP_VISITS_CONQUEST_VERSION);
        const shared = sharedRestBattle(route.site, battles);
        if (battles.some(battleNeedsRest)) {
          assert.equal(shared, undefined, route.site.name + ' must not duplicate its boss rest');
        } else if (battles.length === 1 && areaTerrain(route.site) === 'village') {
          assert.equal(shared, undefined, route.site.name + ' already has an unlocked inn');
          assert.ok(areaMapNodes(route.site, battles).some(node => node.kind === 'building' && node.room === 0));
        } else {
          assert.equal(typeof shared, 'number', route.site.name);
          assert.equal(battles[shared!]?.finish, 'elite', route.site.name);
        }
        checked++;
      }
    }
  }
  assert.ok(checked > 100);
});

void test('Ice Cave opens its shared rest between encounters even after a side choice', () => {
  const site: AreaSite = { name: 'Ice Cave', map: 'Ice Cave', kind: 'depths', flavour: '' };
  const base = runAt(site);
  const battles = buildAreaBattles(site, base.dailyKey, 8, 0, MAP_VISITS_CONQUEST_VERSION);
  assert.equal(battles.length, 2);
  assert.equal(sharedRestBattle(site, battles), 0);
  const run: RunState = { ...base, stop: 8, area: { ...base.area, battles }, phase: { kind: 'area-camp', explored: 1, visited: [0] } };
  const rest = restCamp(run);
  assert.equal(rest.phase.kind, 'rest-site');
  assert.equal(rest.phase.style, 'campfire');
  const onward = runReducer(runReducer(rest, CALL_CAMP), LEAVE);
  assert.equal(onward.hp, 53);
  assert.equal(onward.phase.kind, 'area-camp');
  assert.deepEqual(onward.phase.visited, [0, CAMPFIRE_ROOM]);
  assert.equal(restCamp(onward), onward);
  const nextFight = runReducer(onward, { type: 'areaCamp', choice: 'continue' });
  assert.equal(nextFight.phase.kind, 'combat');
  assert.equal(nextFight.area?.battle, 1);
  assert.equal(nextFight.phase.combat.player.hp, 53);
});

void test('a previous shrine, fork or cache cannot close the shared campfire', () => {
  for (const priorRoom of [0, 40, 42, 43]) {
    const run: RunState = { ...runAt(), phase: { kind: 'area-camp', explored: 1, visited: [priorRoom] } };
    const rest = restCamp(run);
    assert.equal(rest.phase.kind, 'rest-site');
    assert.equal(rest.area?.restRoom, CAMPFIRE_ROOM);
  }
});

void test('the inn counts once, or a village offers a campfire after the patrol on another route', () => {
  const base = runAt(VILLAGE);
  const battles: AreaBattle[] = [{ ...ELITE, villageStage: 'approach' }, { ...ELITE, villageStage: 'patrol', rooms: 0 }];
  const route = { ...base, area: { ...base.area, battles } };
  assert.equal(restCamp(route), route);
  const inn = restInn(route);
  assert.equal(inn.phase.kind, 'rest-site');
  const prepared = runReducer(runReducer(inn, CALL_CAMP), LEAVE);
  assert.equal(prepared.area?.restRoom, 0);
  assert.equal(prepared.hp, 70);
  const bypassed: RunState = { ...route, area: { ...route.area, battle: 1 }, phase: { kind:'area-camp', explored: 0 } };
  const fallback = restCamp(bypassed);
  assert.equal(fallback.phase.kind, 'rest-site');
  const alreadyRested = { ...bypassed, area: { ...bypassed.area!, restRoom: prepared.area!.restRoom! } };
  assert.equal(restCamp(alreadyRested), alreadyRested);
});

void test('finishing the inn stash commits the selected copy and exits in one replayable action', () => {
  const inn = restInn();
  const action = { type: 'restSite', choice: 'stash', indices: [1], finishVisit: true } as const;
  const saved = { ...action, indices: [...action.indices] };
  assert.equal(isRunAction(saved), true);
  assert.equal(isRunAction({ ...saved, finishVisit: false }), false);
  assert.equal(isRunAction({ type: 'restSite', choice: 'rest', finishVisit: true }), false);
  const after = runReducer(inn, saved);
  assert.equal(after.phase.kind, 'area-camp');
  assert.equal(after.deck.length, inn.deck.length - 1);
  assert.equal(after.restStash?.[0]?.id, inn.deck[1]);
  assert.equal(runReducer(inn, { ...saved, indices: [] }), inn);
  assert.equal(runReducer(inn, { type: 'restSite', choice: 'stash', indices: [1] }).phase.kind, 'rest-site');
});

void test('the boss Rest Site opens on entry only when the boss fight is a single wave', () => {
  const boss = { finish: 'location-boss', waves: [[]] } as unknown as AreaBattle;
  assert.equal(bossRestOpensFirst(boss), true);
  assert.equal(bossRestOpensFirst({ ...boss, waves: [[], []] } as unknown as AreaBattle), false);
  assert.equal(bossRestOpensFirst({ ...boss, finish: 'elite' } as unknown as AreaBattle), false);
  assert.equal(bossRestOpensFirst(undefined), false);
});

void test('rest exploration never finds nothing: it is an ambush, an event, or a card or equipment to take or leave', () => {
  const bridge: AreaSite = { name: 'River Bridge', kind: 'field', map: 'River Bridge', flavour: '' };
  let equipmentTaken = false;
  for (let i = 0; i < 48; i++) {
    const key = 'rest-find-' + i;
    const start = createRun(key, undefined, 0, 0, [], undefined, 1, undefined, false, REST_FINDS_CONQUEST_VERSION);
    const rest: RunState = { ...start, phase: { kind: 'rest-site', style: 'campfire' },
      area: { site: bridge, stop: { kind: 'horde', heroIds: [], site: bridge }, battles: [ELITE], battle: 0, wave: 0 } };
    const explored = runReducer(rest, { type: 'restSite', choice: 'explore', curatedEvents: true });
    if (explored.phase.kind !== 'rest-site') continue;
    const outcome = explored.phase.outcome!;
    assert.notEqual(outcome.title, 'Nothing found');
    if (!outcome.equipmentOffer) continue;
    assert.equal(runReducer(explored, { type: 'restSite', choice: 'continue' }), explored);
    const left = runReducer(explored, { type: 'restSite', choice: 'leaveItem' });
    assert.equal(left.character.inventory.length, explored.character.inventory.length);
    const taken = runReducer(explored, { type: 'restSite', choice: 'takeItem' });
    assert.ok(taken.character.inventory.some(item => item.id === outcome.equipmentOffer));
    assert.equal(taken.phase.kind === 'rest-site' && taken.phase.outcome?.equipmentOffer, undefined);
    equipmentTaken = true;
  }
  assert.ok(equipmentTaken);
});

// --- FIRST WAVE IN PLACE (Sam, 2026-12-06) ---
void test('from v84 a fight\'s first wave starts in its best lines with no Arriving turn; later waves still arrive', () => {
  const waves = [{ name: 'Line', heroIds: ['squire', 'archer'] }, { name: 'Line 2', heroIds: ['squire'] }] as const;
  const battle: AreaBattle = { ...ELITE, finish: 'elite', waves: [...waves] };
  const start = (version: ConquestVersion) => {
    const run = runAt(ROAD, version);
    const begun = beginAreaBattle(run, { ...run.area, battles: [battle] });
    assert.equal(begun.phase.kind, 'combat');
    if (begun.phase.kind !== 'combat') throw new Error('no fight');
    return begun.phase.combat;
  };
  const current = start(FIRST_WAVE_HOME_CONQUEST_VERSION);
  assert.equal(current.waveArrival, false);
  assert.equal(current.ambushStrike, undefined, 'no free strike, just no Arriving turn');
  assert.ok(current.heroes.every(unit => unit.row === preferredRow(unit)), 'every unit stands in its home line');
  assert.equal(start(REST_FINDS_CONQUEST_VERSION).waveArrival, true, 'older runs keep the Arriving turn');
  const later = (version: ConquestVersion) => {
    const run = runAt(ROAD, version);
    const second = beginAreaBattle(run, { ...run.area, wave: 1, battles: [battle] });
    return second.phase.kind === 'combat' ? second.phase.combat : undefined;
  };
  assert.deepEqual(later(FIRST_WAVE_HOME_CONQUEST_VERSION)?.heroes, later(REST_FINDS_CONQUEST_VERSION)?.heroes, 'later waves enter as before');
  assert.equal(later(FIRST_WAVE_HOME_CONQUEST_VERSION)?.waveArrival, later(REST_FINDS_CONQUEST_VERSION)?.waveArrival);
});

void test('an older run adopts the first-wave rule through a logged action, for fights started after it', () => {
  const battle: AreaBattle = { ...ELITE, waves: [{ name: 'Line', heroIds: ['squire', 'archer'] }] };
  assert.ok(isRunAction({ type: 'firstWaveHome' }));
  assert.ok(!isRunAction({ type: 'firstWaveHome', extra: 1 }));
  const old = runAt(ROAD, REST_FINDS_CONQUEST_VERSION);
  const adopted = runReducer(old, { type: 'firstWaveHome' }) as typeof old;
  assert.equal(adopted.firstWaveHome, true);
  assert.equal(runReducer(adopted, { type: 'firstWaveHome' }), adopted, 'adopting twice changes nothing');
  const fight = beginAreaBattle(adopted, { ...adopted.area, battles: [battle] });
  assert.equal(fight.phase.kind === 'combat' && fight.phase.combat.waveArrival, false);
  const current = runAt(ROAD, FIRST_WAVE_HOME_CONQUEST_VERSION);
  assert.equal(runReducer(current, { type: 'firstWaveHome' }), current, 'v84 runs already have it');
});
