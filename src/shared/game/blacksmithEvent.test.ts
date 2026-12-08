import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLACKSMITH_EVENT_CONQUEST_VERSION } from './conquestAreas.ts';
import { blacksmithForgeTargets, createRun, isRunAction, runReducer, sinCurioGold, type RunState } from './run.ts';
import { BLACKSMITH_BOX_PRICE, CHAOS_SMITH_PRICE, rollBlacksmithStock } from './sinCurios.ts';

const stock = rollBlacksmithStock(19);
const atForge = (gold = 200): RunState => ({
  ...createRun('blacksmith-test', undefined, 0, 0, [], undefined, 1, undefined, false, BLACKSMITH_EVENT_CONQUEST_VERSION),
  hellGiftGold: gold,
  phase: { kind: 'sin-curio', sin: 'sloth', offers: stock, explored: 1, blacksmith: { sloth: false } },
});

void test('buying an Imbue uses one choice and cannot charge twice', () => {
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

void test('a valid forge drop rolls one deterministic compatible Imbue with no refund or reroll', () => {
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

void test('Chaos Smith requires 150 Gold and charges only on a successful forge', () => {
  const choose = { type: 'blacksmithPath', path: 'forge', currentPrice: true } as const;
  const short = atForge(149);
  assert.equal(runReducer(short, choose), short);
  const entered = runReducer(atForge(150), choose);
  assert.equal(sinCurioGold(entered), 150);
  const forged = runReducer(entered, { type: 'blacksmithForge', index: blacksmithForgeTargets(entered)[0]! });
  assert.notEqual(forged, entered);
  assert.equal(sinCurioGold(forged), 0);
  assert.equal(CHAOS_SMITH_PRICE, 150);
  assert.equal(stock.find(offer => offer.kind === 'card' && offer.mystery)?.price, 75);
  assert.equal(isRunAction(choose), true);
});

void test('the forge stocks six real shelf entries for every seed and leaves the legacy stock layout intact', () => {
  for (let seed = 0; seed < 100; seed++) {
    const latest = rollBlacksmithStock(seed);
    const shelf = latest.filter(offer => offer.kind === 'card' && !offer.mystery);
    assert.equal(shelf.length, 6);
    assert.equal(new Set(shelf.map(offer => offer.id)).size, 6);
    assert.ok(shelf.every(offer => offer.rarity === 'Legendary' ? offer.price === 350 : offer.rarity === 'Epic' ? offer.price === 250 : true));
    assert.equal(rollBlacksmithStock(seed, () => true, false, false).filter(offer => offer.kind === 'card' && !offer.mystery).length, 4);
    assert.equal(rollBlacksmithStock(seed, () => false, true).filter(offer => !(offer.kind === 'card' && offer.mystery)).length, 6);
  }
});

void test("forge validation allows later deck copies without expanding buy slots", () => {
  assert.equal(isRunAction({ type: "blacksmithForge", index: 19 }), true);
  assert.equal(isRunAction({ type: "blacksmithForge", index: -1 }), false);
  assert.equal(isRunAction({ type: "sinCurioBuy", index: 19 }), false);
});

void test('leaving a screen with nothing bought or forged returns to the Blacksmith menu, not the map', () => {
  const visit = atForge();
  const back = { type: 'blacksmithBack' } as const;
  assert.ok(isRunAction(back));
  for (const path of ['cards', 'forge'] as const) {
    const screen = runReducer(visit, { type: 'blacksmithPath', path, ...(path === 'forge' && { currentPrice: true as const }) });
    const menu = runReducer(screen, back);
    assert.equal(menu.phase.kind, 'sin-curio');
    assert.deepEqual(menu.phase.kind === 'sin-curio' && menu.phase.blacksmith, { sloth: false });
  }
  const bought = runReducer(runReducer(visit, { type: 'blacksmithPath', path: 'cards' }), { type: 'sinCurioBuy', index: 0 });
  assert.equal(runReducer(bought, back), bought);
});
