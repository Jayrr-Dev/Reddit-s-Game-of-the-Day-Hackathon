import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GLACIER_MATCH_GIRL_CONQUEST_VERSION, MORAL_CURIOS_CONQUEST_VERSION, buildAreaBattles, type AreaSite } from './conquestAreas.ts';
import { drawCurioEvent, EVENT_LIBRARY } from './eventLibrary.ts';
import { CENTER_OUTDOOR_CURIO } from './roadsideCurios.ts';
import { canChooseStoryCurio, createRun, runReducer, sinCurioGold, type RunState } from './run.ts';
import { storyCurioChoices, storyCurioFor } from './storyCurios.ts';
import { MORAL_CURIOS } from './storyCuriosMoral.ts';
import { WORLD_CURSES, worldCurseFor } from './worldCurses.ts';

const site: AreaSite = { name: 'River Bridge', map: 'River Bridge', kind: 'field', flavour: '' };
const version = MORAL_CURIOS_CONQUEST_VERSION;
const atScene = (id: string): RunState => {
  const run = createRun('moral-curio-test:' + id, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  return { ...run, hp: Math.ceil(run.maxHp / 2), storyCurioGold: 100, curioEventsSeen: [id],
    phase: { kind: 'area-camp', explored: 1, storyCurio: { id } } };
};

void test('moral Curios are versioned, regional, and only appear once in a Story run', () => {
  for (const entry of MORAL_CURIOS) {
    const seen = EVENT_LIBRARY.filter(event => event.id !== entry.id).map(event => event.id);
    const context = { site, regionName: entry.region, version } as const;
    assert.equal(drawCurioEvent(context, seen, 9, true)?.id, entry.id);
    assert.equal(drawCurioEvent({ ...context, version: GLACIER_MATCH_GIRL_CONQUEST_VERSION }, seen, 9, true), undefined);
    assert.equal(drawCurioEvent({ ...context, regionName: 'World Summit' }, seen, 9, true), undefined);
    assert.equal(drawCurioEvent({ ...context, fromRest: true }, seen, 9, true), undefined);
    assert.equal(drawCurioEvent(context, [...seen, entry.id], 9, true), undefined);
    assert.deepEqual(storyCurioChoices(entry, GLACIER_MATCH_GIRL_CONQUEST_VERSION), []);
  }
});

void test('opening the Story map Curio can surface Bread for Tomorrow and consumes its encounter immediately', () => {
  const id = 'curio-bread-for-tomorrow';
  let encounter: RunState | undefined;
  for (let seed = 0; seed < 200; seed++) {
    const initial = createRun('moral-real-curio:' + seed, undefined, 0, 0, [], undefined, 1, undefined, false, version);
    const battles = buildAreaBattles(site, initial.dailyKey, 1, 0, version);
    const state: RunState = { ...initial, foundHexBox: true, curioEventsSeen: EVENT_LIBRARY.filter(e => e.id !== id).map(e => e.id),
      phase: { kind: 'area-camp', explored: 0 }, area: { site, stop: { kind: 'horde', heroIds: [], site }, battles, battle: battles.length - 1, wave: 0 } };
    const next = runReducer(state, { type: 'areaCamp', choice: 'explore', room: CENTER_OUTDOOR_CURIO,
      chooseReward: true, eventLibrary: true, curatedEvents: true, manualCurio: true });
    if (next.phase.kind === 'area-camp' && next.phase.storyCurio?.id === id) { encounter = next; break; }
  }
  assert.ok(encounter);
  assert.ok(encounter.curioEventsSeen?.includes(id));
});

void test('the Stone Brake resolves mercy without a prize and salvage without a curse', () => {
  const run = atScene('curio-the-stone-brake');
  const mercy = runReducer(run, { type: 'storyCurioChoice', choice: 0 });
  assert.equal(sinCurioGold(mercy), 100);
  assert.deepEqual(mercy.deck, run.deck);
  assert.equal(mercy.hp, run.hp);
  assert.ok(mercy.phase.kind === 'area-camp' && mercy.phase.storyCurio?.result?.choice === 0);
  const take = { type: 'storyCurioChoice', choice: 1 } as const;
  const salvage = runReducer(run, take);
  assert.equal(sinCurioGold(salvage), 112);
  assert.equal(salvage.storyCurioCurses, undefined);
  assert.equal(runReducer(salvage, take), salvage);
  const left = runReducer(run, { type: 'storyCurioChoice', choice: 'leave' });
  assert.equal(sinCurioGold(left), 100);
  assert.ok(left.phase.kind === 'area-camp' && !left.phase.storyCurio);
});

void test('the mill grants a seeded Famine curse exactly once, and exhausted pools cannot pay gold', () => {
  const id = 'curio-bread-for-tomorrow';
  const run = atScene(id);
  const shared = runReducer(run, { type: 'storyCurioChoice', choice: 0 });
  assert.ok(shared.hp > run.hp && shared.hp <= run.maxHp);
  assert.equal(shared.storyCurioCurses, undefined);
  const take = { type: 'storyCurioChoice', choice: 1 } as const;
  const stolen = runReducer(run, take);
  assert.equal(sinCurioGold(stolen), 190);
  assert.equal(stolen.storyCurioCurses?.length, 1);
  assert.equal(worldCurseFor(stolen.storyCurioCurses?.[0])?.family, 'Famine');
  assert.deepEqual(runReducer(run, take), stolen);
  assert.equal(runReducer(stolen, take), stolen);
  const exhausted = { ...run, storyCurioCurses: WORLD_CURSES.filter(curse => curse.family === 'Famine').map(curse => curse.id) };
  const event = storyCurioFor(id)!;
  const option = event.choices[1];
  assert.ok(option);
  assert.equal(canChooseStoryCurio(exhausted, option), false);
  assert.equal(runReducer(exhausted, take), exhausted);
});
