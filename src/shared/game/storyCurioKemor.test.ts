import assert from 'node:assert/strict';
import { test } from 'node:test';
import { playCard, startCombat, startPlayerTurn } from './combat.ts';
import { buildAreaBattles, isConquestVersion, KEMOR_QUEST_CONQUEST_VERSION as version, ROLLED_MAIN_CURIO_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { createRun, kemorQuestMapRef, runReducer, type RunState } from './run.ts';
import { storyCurioChainPermitsSite } from './storyCurioChains.ts';
import { KEMOR_FOLLOWUP_ID, KEMOR_FOLLOWUP_LENS, KEMOR_QUEST_ID, KEMOR_QUEST_LEDGER, KEMOR_QUEST_GATE, KEMOR_QUEST_ROOM } from './storyCurioKemor.ts';

const astral = 26;
const dawnfire = 31;
const twinEclipse = 36;
const site: AreaSite = { name: 'Salt Road', map: 'Oasis', kind: 'field', flavour: '' };
const explore = { type: 'areaCamp', choice: 'explore', curatedEvents: true, room: KEMOR_QUEST_ROOM } as const;
const choose = { type: 'storyCurioChoice', choice: 0 } as const;
const advance = { type: 'storyCurioChoice', choice: 'continue' } as const;

/** Build a post-fight map state without bypassing the quest's reducers. */
function atCamp(base: RunState, stop: number, location = site): RunState {
  const battles = buildAreaBattles(location, base.dailyKey, stop, 0, base.conquestVersion ?? version);
  return { ...base, stop, phase: { kind: 'area-camp', explored: 0 },
    area: { site: location, stop: { kind: 'horde', heroIds: [], site: location }, battles, battle: battles.length - 1, wave: 0 } };
}

/** Turn an offered map scene into a normal player choice. */
const takeClue = (state: RunState) => runReducer(runReducer(runReducer(state, explore), choose), advance);

void test('the optional Kemor trail is versioned, region-locked, and never a random draw', () => {
  const base = atCamp(createRun('kemor-quest', undefined, 0, 0, [], undefined, 1, undefined, false, version), astral);
  assert.equal(isConquestVersion(version), true);
  assert.equal(kemorQuestMapRef(base)?.stageId, KEMOR_QUEST_ID);
  assert.equal(storyCurioChainPermitsSite(KEMOR_QUEST_ID, site, dawnfire), false);
  const blockedStates: readonly RunState[] = [
    { ...base, conquestVersion: ROLLED_MAIN_CURIO_CONQUEST_VERSION },
    atCamp(base, astral - 1),
    atCamp(base, dawnfire),
    atCamp(base, twinEclipse),
    atCamp(base, dawnfire, { ...site, kind: 'secret', secretBoss: 'pride' }),
  ];
  for (const blocked of blockedStates) {
    assert.equal(kemorQuestMapRef(blocked), undefined);
    assert.equal(runReducer(blocked, explore), blocked);
  }
  const left = runReducer(runReducer(base, explore), { type: 'storyCurioChoice', choice: 'leave' });
  assert.equal(kemorQuestMapRef(atCamp(left, astral + 1)), undefined);
});

void test('the first trail crosses regions; victory awards only the Epic and enables the next quest', () => {
  const base = atCamp(createRun('kemor-quest', undefined, 0, 0, [], undefined, 1, undefined, false, version), astral);
  const shadow = takeClue(base);
  assert.equal(kemorQuestMapRef(shadow), undefined);
  const second = atCamp(shadow, astral + 1);
  assert.equal(kemorQuestMapRef(second)?.stageId, KEMOR_QUEST_LEDGER);
  const ledger = takeClue(second);
  assert.equal(kemorQuestMapRef(ledger), undefined);
  assert.equal(kemorQuestMapRef(atCamp(ledger, astral + 2)), undefined);
  const gate = atCamp(ledger, dawnfire);
  assert.equal(kemorQuestMapRef(gate)?.stageId, KEMOR_QUEST_GATE);
  const opened = runReducer(gate, explore);
  const fight = runReducer(opened, choose);
  assert.ok(fight.phase.kind === 'combat');
  assert.equal(fight.phase.combat.ambushStrike, undefined);
  assert.deepEqual(fight.phase.combat.heroes.map(unit => [unit.heroId, unit.maxHp]), [['kemor', 540]]);
  assert.ok(!fight.deck.includes('cinderDecree'));
  assert.equal(runReducer(fight, { type: 'abandon' }).kemorDefeated, undefined);

  const target = fight.phase.combat.heroes[0]!;
  const attacking = startCombat({ hp: 90, maxHp: 90, deck: ['cleave'], heroIds: ['kemor'], might: 1, seed: 4 });
  const win = runReducer({ ...fight, phase: { ...fight.phase, combat: { ...attacking, waveArrival: false,
    heroes: [{ ...target, hp: 1, guard: 0, row: 'front', col: 1 }] } } },
    { type: 'playCard', handIndex: 0, targetUid: target.uid });
  assert.ok(win.phase.kind === 'area-camp');
  assert.equal(win.phase.storyCurio?.result?.card, 'cinderDecree');
  assert.equal(win.kemorDefeated, true);
  assert.equal(win.deck.filter(id => id === 'cinderDecree').length, 1);
  assert.ok(!win.deck.includes('corruptedSun'));
  assert.deepEqual(win.area, gate.area);
  assert.deepEqual(win.secretProgress, gate.secretProgress);
  assert.equal(kemorQuestMapRef(atCamp(win, dawnfire + 3)), undefined);
  assert.equal(runReducer(win, choose), win);

  const keeper = atCamp(win, twinEclipse);
  assert.equal(kemorQuestMapRef(keeper)?.stageId, KEMOR_FOLLOWUP_ID);
  const sworn = takeClue(keeper);
  assert.equal(kemorQuestMapRef(sworn), undefined);
  const lens = atCamp(sworn, twinEclipse + 1);
  assert.equal(kemorQuestMapRef(lens)?.stageId, KEMOR_FOLLOWUP_LENS);
  const openedLens = runReducer(lens, explore);
  const burned = runReducer(openedLens, { type: 'storyCurioChoice', choice: 1 });
  assert.ok(!burned.deck.includes('corruptedSun'));
  assert.equal(kemorQuestMapRef(atCamp(burned, twinEclipse + 2)), undefined);
  const claimed = runReducer(openedLens, choose);
  assert.equal(claimed.deck.filter(id => id === 'corruptedSun').length, 1);
  assert.equal(runReducer(claimed, choose), claimed);
});


void test('Corrupted Sun applies Burn 5 on cast and nineteen openings, then expires', () => {
  const setup = startCombat({ hp: 100, maxHp: 100, deck: ['corruptedSun'], heroIds: ['squire', 'squire'], might: 500, seed: 10 });
  let active = playCard({ ...setup, energy: 4, waveArrival: false }, 0, 0);
  assert.equal(active.lastingPlays?.[0]?.expiresOnTurn, setup.turn + 20);
  assert.deepEqual(active.heroes.map(hero => hero.statuses.burn), [5, 5]);
  for (let opening = 1; opening <= 20; opening++) {
    // Keep this independent of the global Burn stack cap and natural decay.
    const heroes = active.heroes.map(hero => ({ ...hero, statuses: { ...hero.statuses, burn: 0 } }));
    active = startPlayerTurn({ ...active, heroes });
    const stacks = opening < 20 ? 5 : 0;
    assert.deepEqual(active.heroes.map(hero => hero.statuses.burn), [stacks, stacks]);
  }
  assert.equal(active.lastingPlays?.length, 0);
});
