import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard } from './cards.ts';
import { equipmentItem } from './equipmentCatalog.ts';
import { conquestStops, LOCAL_CURIO_CONQUEST_VERSION } from './conquestAreas.ts';
import { createRun, isRunAction, runReducer, sinCurioGold, type RunState } from './run.ts';
import { rollSinCurio, rollSinCurioStock, SIN_CURIO_SCENES } from './sinCurios.ts';
import { hashSeed } from './rng.ts';

void test('Curio rooms can seed all seven Sin scenes without forcing a visit every time', () => {
  const visits = Array.from({length: 1000}, (_, i) => rollSinCurio(hashSeed('curio:' + i)));
  assert.ok(visits.includes(undefined));
  assert.deepEqual(new Set(visits.filter(Boolean)), new Set(SIN_CURIO_SCENES));
});

void test('Greed has five distinct offers and swaps to Rare through Legendary strictly above 1,000 Gold', () => {
  const premium = { Epic: 0, Legendary: 0 };
  for (let i = 0; i < 200; i++) {
    const seed = hashSeed('stock:' + i);
    for (const gold of [0, 1000, 1001]) {
      const offers = rollSinCurioStock('greed', gold, seed);
      assert.equal(offers.length, 5);
      assert.equal(new Set(offers.map(row => row.id)).size, 5);
      assert.deepEqual(offers, rollSinCurioStock('greed', gold, seed));
      for (const offer of offers) {
        assert.ok((gold > 1000 ? ['Rare', 'Epic', 'Legendary'] : ['Common', 'Uncommon', 'Rare']).includes(offer.rarity));
        if (offer.kind === 'item') {
          assert.equal(offer.slot, 'amulet');
          assert.ok(equipmentItem(offer.id)?.implemented);
        } else assert.equal(getCard(offer.id).type, 'utility');
        if (gold > 1000 && (offer.rarity === 'Epic' || offer.rarity === 'Legendary')) premium[offer.rarity]++;
      }
    }
  }
  assert.ok(premium.Epic > premium.Legendary && premium.Legendary > 50);
});

void test('Sloth sells a five-offer defensive mix; story-only scenes do not invent inventory', () => {
  for (let i = 0; i < 100; i++) {
    const offers = rollSinCurioStock('sloth', 0, hashSeed('sloth:' + i));
    assert.equal(offers.length, 5);
    assert.ok(offers.some(offer => offer.kind === 'item') && offers.some(offer => offer.kind === 'card'));
    for (const offer of offers) {
      if (offer.kind === 'item') assert.ok(/guard|brace|protection|shield|armor|emergency survival/i.test(equipmentItem(offer.id)!.family));
      else {
        const card = getCard(offer.id);
        assert.ok(card.type === 'defend' || card.effects.some(e => ['guard','brace','armor'].includes(e.kind) || e.kind === 'buff' && /protect|guard|fortif/i.test(e.buff)));
      }
    }
  }
  assert.deepEqual(rollSinCurioStock('envy', 2000, 1, false), []);
  assert.deepEqual(rollSinCurioStock('pride', 2000, 1), []);
});

void test('buying a Curio offer debits once, adds the real item or card, and returns to the visited Curio map', () => {
  const start = createRun('sin-curio-shop', undefined, 0, 0, [], undefined, 1, undefined, false, LOCAL_CURIO_CONQUEST_VERSION);
  const offers = rollSinCurioStock('greed', 0, 17);
  const state: RunState = { ...start, goldVictories: Array.from({length: 6}, (_, i) => ({ stop: i+1, encounter: 'champion' as const })),
    phase: { kind: 'sin-curio', sin: 'greed', offers, explored: 1, visited: [0] } };
  const item = offers[0]!;
  const card = offers[1]!;
  assert.equal(item.kind, 'item');
  assert.equal(card.kind, 'card');
  const buy = { type: 'sinCurioBuy', index: 0 } as const;
  assert.ok(isRunAction(buy));
  assert.ok(!isRunAction({ ...buy, index: 10 }));
  assert.equal(runReducer(state, { ...buy, index: 5 }), state);
  assert.equal(runReducer({ ...state, goldVictories: [] }, buy).sinCurioSpent, undefined);
  const next = runReducer(state, buy);
  assert.equal(sinCurioGold(next), sinCurioGold(state) - item.price);
  assert.ok(next.character.inventory.some(candidate => candidate.id === item.id));
  assert.equal(runReducer(next, buy), next);
  const withCard = runReducer(next, { ...buy, index: 1 });
  assert.equal(withCard.deck.at(-1), card.id);
  assert.deepEqual(runReducer(withCard, { type: 'sinCurioExit' }).phase, { kind: 'area-camp', explored: 1, visited: [0] });
});


void test('local Curio exploration opens a non-combat scene without changing older saves', () => {
  let sawScene = false;
  for (let i = 0; i < 500 && !sawScene; i++) {
    const base = createRun('curio-explore:' + i, undefined, 0, 0, [], undefined, 1, undefined, false, LOCAL_CURIO_CONQUEST_VERSION);
    const stop = 4;
    const route: RunState = { ...base, stop, phase: { kind: 'route', options: conquestStops(base.dailyKey, stop, undefined, LOCAL_CURIO_CONQUEST_VERSION) } };
    const entered = runReducer(route, { type: 'chooseStop', option: 1 });
    if (!entered.area || !entered.area.battles[0]?.rooms) continue;
    const camp: RunState = { ...entered, phase: { kind: 'area-camp', explored: 0 } };
    const explore = { type: 'areaCamp', choice: 'explore', room: 0 } as const;
    const found = runReducer(camp, explore);
    if (found.phase.kind !== 'sin-curio') continue;
    sawScene = true;
    assert.deepEqual(runReducer(camp, explore), found);
    assert.equal(runReducer({ ...camp, conquestVersion: 4 }, explore).phase.kind, 'area-camp');
    const exited = runReducer(found, { type: 'sinCurioExit' });
    assert.equal(runReducer(exited, explore), exited);
  }
  assert.ok(sawScene);
});

void test('Envy has ten distinct bargains, all categories, and much lower Rare+ odds', () => {
  let rarePlus = 0;
  let slothRarePlus = 0;
  for (let n = 0; n < 400; n++) {
    const seed = hashSeed('envy:' + n);
    const stock = rollSinCurioStock('envy', 2000, seed);
    assert.equal(stock.length, 10);
    assert.equal(new Set(stock.map(item => item.id)).size, 10);
    assert.ok(stock.some(item => item.kind === 'item' && item.slot === 'ring'));
    assert.ok(stock.some(item => item.kind === 'item' && item.slot === 'amulet'));
    assert.ok(stock.some(item => item.kind === 'card'));
    assert.deepEqual(stock, rollSinCurioStock('envy', 0, seed));
    rarePlus += stock.filter(item => !['Common','Uncommon'].includes(item.rarity)).length;
    slothRarePlus += rollSinCurioStock('sloth', 0, seed).filter(item => !['Common','Uncommon'].includes(item.rarity)).length;
  }
  assert.ok(rarePlus > 0 && rarePlus / 4000 < slothRarePlus / 2000);
  const seed = hashSeed('envy-purchase');
  const offers = rollSinCurioStock('envy', 2000, seed);
  const state: RunState = { ...createRun('envy-buy'), conquestVersion: 7,
    goldVictories: Array.from({ length: 6 }, (_, i) => ({ stop: i + 1, encounter: 'champion' as const })),
    phase: { kind: 'sin-curio', sin: 'envy', offers, explored: 1 } };
  const action = { type: 'sinCurioBuy', index: 9 } as const;
  assert.ok(isRunAction(action));
  const bought = runReducer(state, action);
  assert.ok(bought.phase.kind === 'sin-curio' && bought.phase.offers[9] === null);
  assert.equal(sinCurioGold(state) - sinCurioGold(bought), offers[9]!.price);
});
