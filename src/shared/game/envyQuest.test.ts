import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TOME_SHOPS_CONQUEST_VERSION } from './conquestAreas.ts';
import { envyQuestVisit } from './envyQuest.ts';
import { RESPEC_ITEM } from './items.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { ALL_CARD_IDS, getCard } from './cards.ts';

const base = createRun('2026-12-03', undefined, 0, 0, [], undefined, 1, undefined, false, TOME_SHOPS_CONQUEST_VERSION);
const site: NonNullable<RunState['area']>['site'] = { name: 'A Wayside Shop', kind: 'field', map: 'Wayside Road', flavour: '' };
const poison = ALL_CARD_IDS.filter(id => getCard(id).effects.some(effect => effect.kind === 'poison')).slice(0, 3);
const shop: RunState = {
  ...base,
  deck: poison.slice(0, 1),
  phase: { kind: 'sin-curio', sin: 'envy', offers: [], explored: 1, visited: [2] },
  area: { site, battle: 0, wave: 0, battles: [], stop: { kind: 'elite', site, heroIds: [] } },
};

void test('Envy waits for ten owned Tomes; a purchase during the visit can cross the threshold', () => {
  assert.equal(envyQuestVisit({ ...shop, startingTomes: 9 }), undefined);
  assert.equal(envyQuestVisit({ ...shop, startingTomes: 10 })?.kind, 'offer');
  const eligible: RunState = { ...shop, startingTomes: 9, worldShopPurchases: [RESPEC_ITEM] };
  assert.equal(envyQuestVisit(eligible)?.kind, 'offer');
  assert.equal(envyQuestVisit(runReducer(eligible, { type: 'envyQuestVisit', accept: false })), undefined);
});

void test('only two newly acquired distinct Poison cards count, and Green Hunger is granted once', () => {
  const accepted = runReducer({ ...shop, startingTomes: 10 }, { type: 'envyQuestVisit', accept: true });
  assert.deepEqual(accepted.envyQuest?.acceptedWith, poison.slice(0, 1));
  assert.equal(envyQuestVisit({ ...accepted, stop: 2, deck: [poison[0]!, poison[1]!, poison[1]!] }), undefined);
  const ready = { ...accepted, stop: 2, deck: poison };
  assert.equal(envyQuestVisit(ready)?.kind, 'turnIn');
  const won = runReducer(ready, { type: 'envyQuestVisit', accept: true });
  assert.equal(won.deck.filter(id => id === 'sinEnvyEpic').length, 1);
  assert.equal(won.startingTomes, 10);
  assert.equal(envyQuestVisit(won), undefined);
  assert.equal(runReducer(won, { type: 'envyQuestVisit', accept: true }), won);
});
