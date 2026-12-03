import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLACK_NOTE_CONQUEST_VERSION, MATCH_GIRL_CONQUEST_VERSION, buildAreaBattles, type AreaSite } from './conquestAreas.ts';
import { drawCurioEvent } from './eventLibrary.ts';
import { createRun, isRunAction, runReducer, type RunState } from './run.ts';
import { CENTER_OUTDOOR_CURIO } from './roadsideCurios.ts';
import { REALM_APPLE } from './items.ts';
import { SHINIGAMI_ID, shinigamiAppleReceipt } from './shinigami.ts';
import { combineWorldCurseRules, WORLD_CURSES, worldCurseFor } from './worldCurses.ts';

const version = BLACK_NOTE_CONQUEST_VERSION;
const site: AreaSite = { name: 'River Bridge', map: 'River Bridge', kind: 'field', flavour: '' };
const visit = { type: 'areaCamp', choice: 'explore', room: CENTER_OUTDOOR_CURIO, chooseReward: true, eventLibrary: true, curatedEvents: true } as const;
const steal = { type: 'shinigamiChoice', choice: 'steal' } as const;

function camp(seed: number): RunState {
  const state = createRun('black-notebook-test-' + seed, undefined, 0, 0, [], 'grave-hunger', 1, undefined, false, version);
  const battles = buildAreaBattles(site, state.dailyKey, 1, 0, version);
  return { ...state, foundHexBox: true, matchGirlCurse: 'the-pale-vex',
    curioEventsSeen: ['little-match-girl', 'frostbound-benny', 'hollow-watch'],
    phase: { kind: 'area-camp', explored: 0 }, area: { site, stop: { kind: 'horde', heroIds: [], site }, battles, battle: battles.length - 1, wave: 0 } };
}

void test('all Death family curses lower max HP, and older logged runs do not roll the Notebook event', () => {
  const death = WORLD_CURSES.filter(curse => curse.family === 'Death');
  assert.equal(death.length, 8);
  for (const curse of death) assert.ok((worldCurseFor(curse.id)?.rules.maxHpPercent ?? 0) < 0);
  for (let seed = 0; seed < 100; seed++) {
    assert.notEqual(drawCurioEvent({ site, version: MATCH_GIRL_CONQUEST_VERSION }, [], seed, true)?.id, SHINIGAMI_ID);
    assert.notEqual(drawCurioEvent({ site, version, fromRest: true }, [], seed, true)?.id, SHINIGAMI_ID);
  }
});

void test('the Notebook Curio grants the card and an unused stable Death curse exactly once, or can be left', () => {
  let opened: RunState | undefined;
  for (let seed = 0; seed < 100; seed++) {
    const entry = camp(seed);
    assert.equal(runReducer(entry, steal), entry);
    const trial = runReducer(entry, visit);
    if (trial.phase.kind === 'area-camp' && trial.phase.shinigamiScene === 'offer') { opened = trial; break; }
  }
  assert.ok(opened);
  assert.ok(opened.curioEventsSeen?.includes(SHINIGAMI_ID));
  assert.equal(runReducer(opened, visit), opened);
  assert.ok(isRunAction(steal));
  assert.ok(!isRunAction({ ...steal, choice: 'reroll' }));
  const left = runReducer(opened, { type: 'shinigamiChoice', choice: 'leave' });
  assert.ok(left.phase.kind === 'area-camp' && !left.phase.shinigamiScene);
  assert.deepEqual(left.curioEventsSeen, opened.curioEventsSeen);
  assert.deepEqual(left.deck, opened.deck);
  assert.equal(left.shinigamiTradedApple, undefined);
  assert.equal(left.blackNoteCurse, undefined);
  assert.equal(left.hp, opened.hp);
  assert.equal(left.maxHp, opened.maxHp);
  assert.equal(runReducer(left, steal), left);
  const hand = { type: 'shinigamiChoice', choice: 'handApple' } as const;
  assert.ok(isRunAction(hand));
  const trade = runReducer(opened, hand);
  assert.equal(trade.shinigamiTradedApple, true);
  assert.deepEqual(trade.deck, opened.deck);
  assert.equal(trade.blackNoteCurse, undefined);
  assert.equal(runReducer(trade, steal), trade);
  assert.equal(runReducer(trade, hand), trade);
  assert.deepEqual(shinigamiAppleReceipt('run-1'), { id: 'run-1:shinigami-apple', item: REALM_APPLE });
  const continued = runReducer(trade, { type: 'shinigamiChoice', choice: 'continue' });
  assert.ok(continued.phase.kind === 'area-camp' && !continued.phase.shinigamiScene);
  assert.equal(continued.shinigamiTradedApple, true);
  const stolen = runReducer(opened, steal);
  assert.equal(stolen.shinigamiTradedApple, undefined);
  assert.deepEqual(runReducer(opened, steal), stolen);
  assert.equal(stolen.deck.filter(id => id === 'blackNote').length, 1);
  assert.equal(worldCurseFor(stolen.blackNoteCurse)?.family, 'Death');
  assert.notEqual(stolen.blackNoteCurse, opened.pandoraEffect);
  assert.notEqual(stolen.blackNoteCurse, opened.matchGirlCurse);
  assert.ok(stolen.maxHp < opened.maxHp);
  assert.ok(stolen.hp <= stolen.maxHp);
  assert.equal(runReducer(stolen, steal), stolen);
  assert.equal(stolen.pandoraEffect, opened.pandoraEffect);
  assert.equal(stolen.matchGirlCurse, opened.matchGirlCurse);
  assert.ok((combineWorldCurseRules(stolen.pandoraEffect, stolen.matchGirlCurse, stolen.blackNoteCurse)?.maxHpPercent ?? 0) <= -55);
});
