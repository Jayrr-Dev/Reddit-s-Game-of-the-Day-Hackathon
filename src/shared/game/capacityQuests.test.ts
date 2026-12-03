import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrangeBag } from './bagLayout.ts';
import { CAPACITY_QUESTS, capacityOfferChance, capacityQuestDrops, capacityQuestVisit } from './capacityQuests.ts';
import { backpackSlotsForBag, capacityTiersForBag, carrySlotsForBag } from './capacityUpgrades.ts';
import { WORLD_CAPACITY_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { restStashCapacity, restStashDeckFloor } from './restSites.ts';
import { beginAreaBattle, createRun, isRunAction, runReducer, type RunState } from './run.ts';
import { shrineChoiceVisit, SHRINE_DAMAGE_BONUS } from './shrineBlessing.ts';

const site: AreaSite = { name: 'Village Shrine', map: 'Village', kind: 'field', flavour: '' };
const area: NonNullable<RunState['area']> = { site, stop: { kind: 'horde', heroIds: [], site }, battle: 0, wave: 0,
  battles: [{ finish: 'elite', waves: [{ name: 'Watch', heroIds: ['squire'] }], rooms: 0, secrets: 0 }] };
const initial = (day = '2026-12-03'): RunState => ({
  ...createRun(day, undefined, 0, 0, [], undefined, 1, undefined, false, WORLD_CAPACITY_CONQUEST_VERSION,
    undefined, false, 0, [], false, false, undefined, undefined, capacityTiersForBag({})), area,
  phase: { kind: 'area-camp', explored: 1, event: { title: 'Village Shrine', detail: 'A lamp burns.' }, visited: [2] },
});

void test('the nine quests unlock separate tiers and do not reduce existing inventory access', () => {
  assert.equal(CAPACITY_QUESTS.length, 9);
  for (const group of ['stash', 'carry', 'backpack'])
    assert.deepEqual(CAPACITY_QUESTS.filter(q => q.item.upgrade === group).map(q => q.item.tier), [1, 2, 3]);
  assert.equal(carrySlotsForBag({}), 4);
  assert.equal(carrySlotsForBag({ 'hellbound-reliquary': 1 }), 7);
  assert.equal(backpackSlotsForBag({ 'endless-knapsack': 1 }), 24);
  assert.equal(arrangeBag(undefined, [], 24).backpack.length, 24);
  assert.equal(restStashCapacity(initial()), 1);
  assert.equal(restStashDeckFloor(initial()), 1);
  assert.equal(restStashCapacity({ ...initial(), capacityQuestClaims: ['vault-of-embers'] }), 4);
});

void test('shrine exploration has better quest odds, unfinished quests lower the roll, and a turn-in is one-time', () => {
  assert.ok(capacityOfferChance('chapel', 0) > capacityOfferChance('inn', 0));
  assert.ok(capacityOfferChance('chapel', 3) < capacityOfferChance('chapel', 1));
  const offered = Array.from({ length: 25 }, (_, i) => runReducer(initial('quest-' + i), { type: 'shrineChoice', choice: 'explore' }))
    .find(run => capacityQuestVisit(run)?.stage === 'offer');
  assert.ok(offered);
  const accepted = runReducer(offered, { type: 'capacityQuest', accept: true });
  assert.equal(capacityQuestDrops(accepted).length, 0);
  const inn: RunState = { ...accepted, stop: 2, phase: { kind: 'rest-site', style: 'inn' },
    goldVictories: [{ stop: 1, encounter: 'horde' }] };
  assert.equal(capacityQuestVisit(inn)?.stage, 'turnIn');
  const claimed = runReducer(inn, { type: 'capacityQuest', accept: true });
  assert.deepEqual(capacityQuestDrops(claimed), [{ id: 'capacity:wayfarer-cache', item: 'wayfarer-cache' }]);
  const newRun = { ...initial(), startingCapacity: capacityTiersForBag({ 'wayfarer-cache': 1 }) };
  assert.equal(capacityQuestVisit(runReducer(newRun, { type: 'shrineChoice', choice: 'explore' })), undefined);
});

void test('the blessing skips exploration and applies a non-stacking 25% combat buff', () => {
  const run = initial();
  assert.ok(shrineChoiceVisit(run));
  const blessed = runReducer(run, { type: 'shrineChoice', choice: 'bless' });
  assert.equal(blessed.shrineBlessedFights, 2);
  assert.equal(capacityQuestVisit(blessed), undefined);
  assert.equal(shrineChoiceVisit(blessed), undefined);
  const started = beginAreaBattle(blessed, area);
  assert.equal(started.phase.kind === 'combat' && started.phase.combat.player.shrineDamagePercent, SHRINE_DAMAGE_BONUS);
});

void test('a new run can stash from a small deck but cannot stash its last card', () => {
  const camp: RunState = { ...initial(), deck: ['ruin', 'wardingBolt'], phase: { kind: 'rest-site', style: 'inn' } };
  const action = { type: 'restSite', choice: 'stash', indices: [0] } as const;
  assert.ok(isRunAction(action));
  assert.equal(runReducer(camp, { ...action, indices: [0] }).deck.length, 1);
  const single = { ...camp, deck: camp.deck.slice(0, 1) };
  assert.equal(runReducer(single, { ...action, indices: [0] }), single);
});
