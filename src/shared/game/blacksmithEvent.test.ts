import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLACKSMITH_EVENT_CONQUEST_VERSION } from './conquestAreas.ts';
import { blacksmithForgeTargets, createRun, runReducer, sinCurioGold, type RunState } from './run.ts';
import { BLACKSMITH_BOX_PRICE, rollBlacksmithStock } from './sinCurios.ts';

const stock = rollBlacksmithStock(19);
const atForge = (gold = 200): RunState => ({
  ...createRun('blacksmith-test', undefined, 0, 0, [], undefined, 1, undefined, false, BLACKSMITH_EVENT_CONQUEST_VERSION),
  hellGiftGold: gold,
  phase: { kind: 'sin-curio', sin: 'sloth', offers: stock, explored: 1, blacksmith: { sloth: false } },
});

test('buying an Imbue uses one choice and cannot charge twice', () => {
  const visit = atForge();
  const buy = { type: 'sinCurioBuy', index: 0 } as const;
  assert.equal(runReducer(visit, buy), visit);
  const shop = runReducer(visit, { type: 'blacksmithPath', path: 'cards' });
  assert.equal(runReducer(shop, { type: 'blacksmithPath', path: 'forge' }), shop);
  const bought = runReducer(shop, buy);
  assert.equal(bought.deck.length, visit.deck.length + 1);
  assert.equal(sinCurioGold(bought), 200 - stock[0]!.price);
  assert.equal(runReducer(bought, { type: 'sinCurioBuy', index: 1 }), bought);
});

test('a valid forge drop rolls one deterministic compatible Imbue with no refund or reroll', () => {
  const visit = atForge();
  const choose = { type: 'blacksmithPath', path: 'forge' } as const;
  const broke = atForge(BLACKSMITH_BOX_PRICE - 1);
  assert.equal(runReducer(broke, choose), broke);
  const forge = runReducer(visit, choose);
  assert.equal(sinCurioGold(forge), 200);
  assert.equal(runReducer(forge, { type: 'blacksmithForge', index: forge.deck.length }), forge);
  assert.equal(runReducer(forge, { type: 'sinCurioBuy', index: 0 }), forge);
  const target = blacksmithForgeTargets(forge)[0]!;
  const action = { type: 'blacksmithForge', index: target } as const;
  const forged = runReducer(forge, action);
  assert.deepEqual(forged, runReducer(forge, action));
  assert.deepEqual(forged.deck, forge.deck);
  assert.ok(forged.deckImbues?.[target]?.length);
  assert.equal(sinCurioGold(forged), 200 - BLACKSMITH_BOX_PRICE);
  assert.equal(runReducer(forged, action), forged);
});
