import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOSPITALITY_CONQUEST_VERSION as V106, HOSPITALITY_CURIOS } from './hospitality.ts';
import { capacityQuestVisit, capacityQuestDrops } from './capacityQuests.ts';
import { capacityTiersForBag } from './capacityUpgrades.ts';
import { INN_DRINK_CONQUEST_VERSION, isConquestVersion, type AreaSite, type ConquestVersion } from './conquestAreas.ts';
import { createRun, runReducer, type RunAction, type RunState } from './run.ts';
import { shrineChoiceVisit, SHRINE_BLESSED_FIGHTS } from './shrineBlessing.ts';

const make = (where: 'inn' | 'shrine', day = 'hospitality', version: ConquestVersion = V106, full = false): RunState => {
  const seed = createRun(day, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  const site: AreaSite = { name: 'Frostbridge', map: 'Village', kind: 'field', flavour: '' };
  const area = { site, battle: 0, wave: 0, restRoom: 0, stop: { kind: 'horde' as const, heroIds: [], site },
    battles: [{ finish: 'elite' as const, waves: [{ name: 'Watch', heroIds: ['squire' as const] }], rooms: 3, secrets: 0 }] };
  const startingCapacity = full ? { ...capacityTiersForBag({}), stash: 3, backpack: 3, carry: 3 } : { ...capacityTiersForBag({}), externalActive: 999 };
  const resume = { kind: 'area-camp' as const, explored: 1, visited: [where === 'inn' ? 0 : 2] };
  return { ...seed, hp: seed.maxHp - 14, storyCurioGold: 32, area, startingCapacity, phase: where === 'inn'
    ? { kind: 'rest-site', style: 'inn', resume }
    : { ...resume, event: { title: 'Village Shrine', detail: 'An old candle burns.' } } };
};
const actions = { inn: { type: 'restSite', choice: 'drink' }, shrine: { type: 'shrineChoice', choice: 'explore' } } as const satisfies Record<string, RunAction>;
const choose = { type: 'storyCurioChoice', choice: 0 } as const;
const leave = { type: 'storyCurioChoice', choice: 'leave' } as const;
const continueEvent = { type: 'storyCurioChoice', choice: 'continue' } as const;

void test('both interactions guarantee the same eligible quest across seeds, even with unfinished quests', () => {
  assert.ok(isConquestVersion(V106));
  for (const where of ['inn', 'shrine'] as const) for (let seed = 0; seed < 32; seed++) {
    const initial = make(where, 'many-missed-old-rolls-' + seed);
    assert.equal(capacityQuestVisit(initial), undefined);
    const shown = runReducer(initial, actions[where]);
    const quest = capacityQuestVisit(shown);
    assert.equal(quest?.stage, 'offer');
    assert.equal(quest.item.id, 'wayfarer-cache');
    assert.equal(shown.capacityQuestStarted, undefined);
    assert.deepEqual(runReducer(initial, actions[where]), shown);
    assert.equal(shown.hp, initial.hp);
    assert.equal(shown.storyCurioGold, initial.storyCurioGold);
    const decided = runReducer(shown, { type: 'capacityQuest', accept: true });
    assert.equal(decided.capacityQuestStarted?.['wayfarer-cache'], 0);
    assert.equal(runReducer(decided, actions[where]), decided);
    assert.equal(decided.capacityQuestVisits?.length, 1);
  }
});

void test('a ready turn-in gets priority and is granted only by choosing Claim', () => {
  const base = make('shrine');
  const ready: RunState = { ...base, capacityQuestStarted: { 'wayfarer-cache': 0 }, capacityCardsDestroyed: 10 };
  const shown = runReducer(ready, actions.shrine);
  assert.equal(capacityQuestVisit(shown)?.stage, 'turnIn');
  assert.deepEqual(capacityQuestDrops(shown), []);
  const claimed = runReducer(shown, { type: 'capacityQuest', accept: true });
  assert.deepEqual(capacityQuestDrops(claimed), [{ id: 'capacity:wayfarer-cache', item: 'wayfarer-cache' }]);
  assert.equal(runReducer(claimed, actions.shrine), claimed);
  assert.equal(runReducer(claimed, { type: 'capacityQuest', accept: true }), claimed);
});

void test('no eligible quest opens the distinct existing optional encounter, with no automatic health, gold or item gain', () => {
  for (const where of ['inn', 'shrine'] as const) {
    const initial = make(where, 'exhausted', V106, true);
    const shown = runReducer(initial, actions[where]);
    assert.equal(shown.phase.kind, 'area-camp');
    assert.equal(shown.phase.storyCurio?.id, HOSPITALITY_CURIOS[where]);
    assert.ok(shown.curioEventsSeen?.includes(HOSPITALITY_CURIOS[where]));
    assert.equal(shown.phase.event, undefined);
    assert.equal(capacityQuestVisit(shown), undefined);
    assert.equal(shrineChoiceVisit(shown), undefined);
    assert.equal(shown.hp, initial.hp);
    assert.equal(shown.storyCurioGold, initial.storyCurioGold);
    assert.equal(shown.character.inventory, initial.character.inventory);
    assert.equal(shown.storyCurioModifiers, undefined);
    const declined = runReducer(shown, leave);
    assert.ok(declined.phase.kind === 'area-camp' && declined.phase.visited?.includes(where === 'inn' ? 0 : 2));
    assert.equal(runReducer(declined, actions[where]), declined);
    assert.equal(declined.storyCurioModifiers, undefined);
    const resolved = runReducer(shown, choose);
    assert.ok(resolved.phase.kind === 'area-camp' && resolved.phase.storyCurio?.result?.timedModifier);
    assert.equal(resolved.hp, initial.hp);
    assert.equal(resolved.storyCurioGold, initial.storyCurioGold);
    assert.equal(resolved.character.inventory, initial.character.inventory);
    assert.equal(runReducer(resolved, choose), resolved);
    const done = runReducer(resolved, continueEvent);
    assert.ok(done.phase.kind === 'area-camp' && !done.phase.storyCurio);
    assert.equal(runReducer(done, actions[where]), done);
  }
});

void test('old saves keep the quiet-drink outcome and shrine Blessing and non-Inn drink behavior remain independent', () => {
  const old = make('inn', 'old', INN_DRINK_CONQUEST_VERSION, true);
  const resolved = runReducer(old, actions.inn);
  assert.ok(resolved.phase.kind === 'rest-site' && resolved.phase.outcome?.title === 'A Quiet Drink');
  const shrine = make('shrine');
  const blessed = runReducer(shrine, { type: 'shrineChoice', choice: 'bless' });
  assert.equal(blessed.shrineBlessedFights, SHRINE_BLESSED_FIGHTS);
  assert.equal(capacityQuestVisit(blessed), undefined);
  assert.ok(blessed.phase.kind === 'area-camp' && !blessed.phase.storyCurio);
  const campfire: RunState = { ...make('inn'), phase: { kind: 'rest-site', style: 'campfire' } };
  assert.equal(runReducer(campfire, actions.inn), campfire);
});

