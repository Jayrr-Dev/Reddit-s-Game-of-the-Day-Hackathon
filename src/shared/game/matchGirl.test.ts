import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CENTER_OUTDOOR_CURIO } from './roadsideCurios.ts';
import { buildAreaBattles, HOLLOW_WATCH_CONQUEST_VERSION, MATCH_GIRL_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { MATCH_GIRL_ID, type MatchGirlEnding } from './matchGirl.ts';
import { drawCurioEvent } from './eventLibrary.ts';
import { beginAreaBattle, createRun, isRunAction, runReducer, type RunState } from './run.ts';
import { worldCurseFor, combineWorldCurseRules } from './worldCurses.ts';

const version = MATCH_GIRL_CONQUEST_VERSION;
const visit = { type: 'areaCamp', choice: 'explore', room: CENTER_OUTDOOR_CURIO, chooseReward: true, eventLibrary: true, curatedEvents: true } as const;

function enterCamp(state: RunState, stop: number): RunState {
  const site: AreaSite = { name: 'River Bridge', map: 'River Bridge', kind: 'field', flavour: '' };
  const battles = buildAreaBattles(site, state.dailyKey, stop, 0, version);
  return { ...state, stop, foundHexBox: true, curioEventsSeen: [...new Set([...(state.curioEventsSeen ?? []), 'frostbound-benny', 'hollow-watch'])],
    phase: { kind: 'area-camp', explored: 0 }, area: { site, stop: { kind: 'horde', heroIds: [], site }, battles, battle: battles.length - 1, wave: 0 } };
}

function firstClue() {
  for (let i = 0; i < 300; i++) {
    const start = createRun('match-girl-story-' + i, undefined, 0, 0, [], 'curse-of-the-crown', 1, undefined, false, version);
    const camp = enterCamp(start, 1);
    const opened = runReducer(camp, visit);
    if (opened.matchGirl) return { camp, opened };
  }
  throw Error('No Match Girl Curio found');
}

function finale(ending: MatchGirlEnding): RunState {
  let { opened } = firstClue();
  const length = opened.matchGirl!.length;
  assert.ok(length >= 4 && length <= 6);
  for (let i = 1; i < length; i++) {
    assert.equal(opened.matchGirl?.visit, i);
    assert.equal(opened.phase.kind, 'area-camp');
    assert.ok(opened.phase.matchGirlScene);
    assert.equal(runReducer(opened, visit), opened);
    assert.equal(runReducer(opened, { type: 'matchGirlChoice', choice: 'seal' }), opened);
    const followed = runReducer(opened, { type: 'matchGirlChoice', choice: 'follow' });
    assert.equal(runReducer(followed, visit), followed);
    const fresh = enterCamp(followed, 1 + i * 5);
    opened = runReducer(fresh, visit);
  }
  assert.equal(opened.matchGirl?.visit, length);
  assert.equal(opened.phase.kind, 'area-camp');
  assert.ok(opened.phase.matchGirlScene);
  assert.equal(opened.matchGirl.ending, undefined);
  for (const choice of ['take', 'seal', 'stop', 'follow'] as const)
    assert.equal(runReducer(opened, { type: 'matchGirlChoice', choice }), opened);
  const chosen = runReducer(opened, { type: 'matchGirlChoice', choice: ending === 'awake' ? 'hold' : 'steal' });
  assert.equal(chosen.matchGirl?.ending, ending);
  assert.equal(runReducer(chosen, { type: 'matchGirlChoice', choice: ending === 'awake' ? 'steal' : 'hold' }), chosen);
  return chosen;
}

void test('Legendary trail starts in a real Story Curio, never at an inn or in earlier logs', () => {
  const { camp, opened } = firstClue();
  assert.deepEqual(runReducer(camp, visit), opened);
  assert.ok(opened.curioEventsSeen?.includes(MATCH_GIRL_ID));
  assert.equal(opened.matchGirl?.visit, 1);
  const older = runReducer({ ...camp, conquestVersion: HOLLOW_WATCH_CONQUEST_VERSION }, visit);
  assert.equal(older.matchGirl, undefined);
  for (let seed = 0; seed < 20; seed++) assert.notEqual(drawCurioEvent({ site: camp.area!.site, fromRest: true, version }, [], seed, true)?.id, MATCH_GIRL_ID);
});

void test('stop following is permanent and reload cannot reopen the trail', () => {
  const { camp, opened } = firstClue();
  const action = { type: 'matchGirlChoice', choice: 'stop' } as const;
  assert.ok(isRunAction(action));
  assert.ok(!isRunAction({ ...action, choice: 'reroll' }));
  const left = runReducer(opened, action);
  assert.equal(left.matchGirl?.status, 'stopped');
  const restored = JSON.parse(JSON.stringify(left)) as RunState;
  const later = runReducer(enterCamp(restored, 6), visit);
  assert.equal(later.matchGirl?.status, 'stopped');
  assert.equal(later.matchGirl?.visit, 1);
  assert.equal(later.phase.kind, 'area-camp');
  assert.equal(later.phase.matchGirlScene, undefined);
  const rerolled = runReducer({ ...camp, matchGirl: restored.matchGirl! }, visit);
  assert.equal(rerolled.phase.kind, 'area-camp');
  assert.equal(rerolled.phase.matchGirlScene, undefined);
  assert.notEqual(rerolled.phase.event?.scene, MATCH_GIRL_ID);
});

void test('both endings award one real Matchbox with the right remaining uses and never also award the curse', () => {
  for (const ending of ['awake', 'asleep'] as const) {
    const state = finale(ending);
    const action = { type: 'matchGirlChoice', choice: 'take' } as const;
    const withBox = runReducer(state, action);
    assert.equal(withBox.matchGirl?.status, 'completed');
    assert.equal(withBox.deck.at(-1), 'finalMatch');
    assert.equal(withBox.usesSpent.finalMatch ?? 0, ending === 'awake' ? 0 : 2);
    assert.equal(withBox.matchGirlCurse, undefined);
    assert.equal(runReducer(withBox, action), withBox);
    assert.equal(runReducer(withBox, { type: 'matchGirlChoice', choice: 'seal' }), withBox);
    const existing = { ...state, deck: [...state.deck, 'finalMatch' as const] };
    assert.equal(runReducer(existing, action), existing);
  }
});

void test('sealing either ending rolls a deterministic unused active curse without a Matchbox', () => {
  for (const ending of ['awake', 'asleep'] as const) {
    const state = finale(ending);
    const action = { type: 'matchGirlChoice', choice: 'seal' } as const;
    const sealed = runReducer(state, action);
    assert.equal(sealed.matchGirl?.status, 'completed');
    assert.deepEqual(runReducer(state, action), sealed);
    assert.equal(runReducer(sealed, action), sealed);
    assert.equal(sealed.pandoraEffect, state.pandoraEffect);
    const curse = worldCurseFor(sealed.matchGirlCurse);
    assert.ok(curse);
    assert.notEqual(curse.id, sealed.pandoraEffect);
    assert.equal(sealed.deck.includes('finalMatch'), false);
    assert.equal(runReducer(sealed, { type: 'matchGirlChoice', choice: 'take' }), sealed);
    const battle = beginAreaBattle(sealed, { ...sealed.area!, battle: 0 });
    assert.equal(battle.phase.kind, 'combat');
    assert.deepEqual(battle.phase.combat.player.worldCurse, combineWorldCurseRules(state.pandoraEffect, curse.id));
  }
});
