import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard } from './cards.ts';
import { equipmentItem, STATUS_AMULET_IDS } from './equipmentCatalog.ts';
import { conquestStops, LOCAL_CURIO_CONQUEST_VERSION } from './conquestAreas.ts';
import { createRun, isRunAction, runReducer, sinCurioGold, type RunState } from './run.ts';
import { currentStoryStockPrices, type SinCurioOffer, rollSinCurio, rollSinCurioStock, SIN_CURIO_SCENES } from './sinCurios.ts';
import { hashSeed } from './rng.ts';
import { SIN_QUEST_DRAFTS } from './sinQuests.ts';
import { usesOf } from './uses.ts';

void test('new Story prices discount limited-use utilities but preserve old logs and fixed offers', () => {
  const base: SinCurioOffer[] = [
    { kind: 'card', id: 'bloodPact', name: 'Blood Pact', rarity: 'Uncommon', price: 52 },
    { kind: 'card', id: 'cutpursesBreath', name: "Cutpurse's Breath", rarity: 'Uncommon', price: 52 },
    { kind: 'card', id: 'rushPotion', name: 'Rush Potion', rarity: 'Common', price: 28 },
    { kind: 'card', id: 'bloodPact', name: 'Mystery', rarity: 'Rare', price: 75, mystery: true },
    { kind: 'world', id: 'hex-box', name: 'Hex Box', rarity: 'Rare', price: 180 },
  ];
  assert.deepEqual(currentStoryStockPrices(base).map(offer => offer.price), [52, 52, 28, 75, 180]);
  // Every Utility has 3+ uses now, so none is discounted for missing uses.
  assert.deepEqual(currentStoryStockPrices(base, true).map(offer => offer.price), [52, 52, 28, 75, 180]);
  assert.ok(isRunAction({ type: 'areaCamp', choice: 'explore', room: 0, chooseReward: true, eventLibrary: true, shopMap: true, currentShopStock: true, discountLimitedUses: true }));
  assert.ok(!isRunAction({ type: 'areaCamp', choice: 'explore', discountLimitedUses: true }));
});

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
        } else if (offer.kind === 'card') assert.equal(getCard(offer.id).type, 'utility');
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
      else if (offer.kind === 'card') {
        const card = getCard(offer.id);
        assert.ok(card.type === 'defend' || card.effects.some(e => ['guard','brace','armor'].includes(e.kind) || e.kind === 'buff' && /protect|guard|fortif/i.test(e.buff)));
      }
    }
  }
  assert.deepEqual(rollSinCurioStock('envy', 2000, 1, false), []);
  assert.deepEqual(rollSinCurioStock('wrath', 2000, 1), []);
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

void test('Pride, Lust and Gluttony stock only their assigned goods without changing older shops', () => {
  for (const sin of ['pride', 'lust', 'gluttony'] as const) {
    assert.deepEqual(rollSinCurioStock(sin, 500, 1, true, false), []);
    for (let index = 0; index < 30; index++) {
      const offers = rollSinCurioStock(sin, 500, hashSeed(sin + ':' + index)).slice(0, 5);
      assert.equal(offers.length, 5);
      assert.equal(new Set(offers.map(offer => offer.id)).size, 5);
      assert.ok(offers.some(offer => offer.kind === 'item' && offer.slot === 'amulet'));
      assert.ok(offers.some(offer => offer.kind === 'card'));
      for (const offer of offers) {
        if (offer.kind === 'card') {
          const card = getCard(offer.id);
          assert.ok(sin === 'pride' ? ['melee', 'range'].includes(card.type)
            : sin === 'lust' ? card.type === 'magic' || card.effects.some(effect => effect.kind === 'bleed')
              : card.effects.some(effect => effect.kind === 'hex'));
        } else if (offer.kind === 'item' && sin === 'gluttony') assert.equal(offer.slot, 'amulet');
      }
      if (sin === 'pride') {
        assert.ok(offers.some(offer => offer.kind === 'card' && getCard(offer.id).type === 'melee'));
        assert.ok(offers.some(offer => offer.kind === 'card' && getCard(offer.id).type === 'range'));
      }
    }
  }
});
void test('Pride reflects the current deck rather than always rolling a fixed weapon mix', () => {
  const seed = hashSeed('pride:equipment-test');
  const onOffer = (deck: Parameters<typeof rollSinCurioStock>[5]) =>
    rollSinCurioStock('pride', 500, seed, true, true, deck).slice(0, 5).flatMap(offer =>
      offer.kind === 'card' ? [getCard(offer.id).type] : []);
  const ranged = 'arrowShot';
  const melee = 'backhand';
  assert.equal(getCard(melee).type, 'melee');
  assert.equal(getCard(ranged).type, 'range');
  assert.deepEqual(onOffer([melee, melee, ranged, 'darkCloak']), ['melee', 'melee', 'range']);
  assert.deepEqual(onOffer([ranged, ranged, melee]), ['melee', 'range', 'range']);
  assert.deepEqual(onOffer([ranged]), ['range', 'range', 'range']);
});
void test('Pride adds five distinct Movement cards after the unchanged gear and weapon shelf', () => {
  for (let index = 0; index < 40; index++) {
    const seed = hashSeed('pride-movement:' + index);
    const stock = (excluded = [] as Parameters<typeof rollSinCurioStock>[7]) =>
      rollSinCurioStock('pride', 500, seed, true, true, ['backhand', 'arrowShot'], undefined, excluded);
    const offers = stock();
    assert.equal(offers.length, 10);
    assert.deepEqual(offers, stock());
    const movement = offers.slice(5);
    const ids = movement.flatMap(offer => offer.kind === 'card' ? [offer.id] : []);
    assert.equal(ids.length, 5);
    assert.equal(new Set(ids).size, 5);
    assert.ok(ids.every(id => getCard(id).type === 'movement' && getCard(id).rarity !== 'basic' && !getCard(id).trainingOnly));
    const rerolled = stock(ids);
    assert.deepEqual(rerolled.slice(0, 5), offers.slice(0, 5));
    assert.ok(rerolled.slice(5).every(offer => !movement.some(previous => previous.id === offer.id)));
  }
});

void test('Lust adds five distinct status amulets after her unchanged first shelf', () => {
  for (let index = 0; index < 40; index++) {
    const seed = hashSeed('lust-amulets:' + index);
    const before = rollSinCurioStock('lust', 500, seed, true, true, [], { tomes: true });
    const offers = rollSinCurioStock('lust', 500, seed, true, true, [], { tomes: true, statusAmulets: true });
    assert.equal(before.length, 5);
    assert.equal(offers.length, 10);
    assert.deepEqual(offers.slice(0, 5), before);
    const shelf = offers.slice(5);
    assert.equal(new Set(shelf.map(offer => offer.id)).size, 5);
    for (const offer of shelf) {
      assert.ok(offer.kind === 'item' && offer.slot === 'amulet' && STATUS_AMULET_IDS.some(id => id === offer.id), offer.name);
      assert.equal(offer.rarity, equipmentItem(offer.id)!.rarity);
    }
  }
  // Other Sins never get the shelf.
  assert.equal(rollSinCurioStock('envy', 500, 9, true, true, [], { tomes: true, statusAmulets: true }).length, 10);
  assert.equal(rollSinCurioStock('pride', 500, 9, true, true, [], { tomes: true, statusAmulets: true }).length, 10);
});

void test('buying a status amulet from Lust adds it to the run inventory once', () => {
  const start = createRun('lust-amulet-buy', undefined, 0, 0, [], undefined, 1, undefined, false, LOCAL_CURIO_CONQUEST_VERSION);
  const offers = rollSinCurioStock('lust', 0, 17, true, true, [], { tomes: true, statusAmulets: true });
  const picked = offers[7]!;
  assert.equal(picked.kind, 'item');
  const state: RunState = { ...start, goldVictories: Array.from({ length: 15 }, (_, i) => ({ stop: i + 1, encounter: 'champion' as const })),
    phase: { kind: 'sin-curio', sin: 'lust', offers, explored: 1, visited: [0] } };
  const action = { type: 'sinCurioBuy', index: 7 } as const;
  assert.ok(isRunAction(action));
  const bought = runReducer(state, action);
  assert.ok(bought.character.inventory.some(item => item.id === picked.id));
  assert.equal(sinCurioGold(bought), sinCurioGold(state) - picked.price);
  assert.equal(runReducer(bought, action), bought);
});

void test('buying from Pride’s Movement shelf leaves existing stock untouched', () => {
  const start = createRun('pride-movement-buy', undefined, 0, 0, [], undefined, 1, undefined, false, LOCAL_CURIO_CONQUEST_VERSION);
  const offers = rollSinCurioStock('pride', 0, 17);
  const picked = offers[5]!;
  assert.equal(picked.kind, 'card');
  const state: RunState = { ...start, goldVictories: Array.from({ length: 15 }, (_, i) => ({ stop: i + 1, encounter: 'champion' as const })),
    phase: { kind: 'sin-curio', sin: 'pride', offers, explored: 1, visited: [0] } };
  const action = { type: 'sinCurioBuy', index: 5 } as const;
  assert.ok(isRunAction(action));
  const bought = runReducer(state, action);
  assert.equal(bought.deck.at(-1), picked.id);
  assert.equal(sinCurioGold(bought), sinCurioGold(state) - picked.price);
  assert.equal(bought.phase.kind, 'sin-curio');
  assert.deepEqual(bought.phase.offers.slice(0, 5), offers.slice(0, 5));
  assert.equal(runReducer(bought, action), bought);
});

void test('only designated Sin shops roll rare world items and never change their offer count', () => {
  const expected = { sloth: 'hex-box', greed: 'realm-apple', envy: 'tome-of-regret', gluttony: 'metatrons-apple' } as const;
  for (const merchant of ['greed', 'sloth', 'envy', 'gluttony', 'lust', 'pride'] as const) {
    let rareVisits = 0;
    for (let visit = 0; visit < 600; visit++) {
      const seed = hashSeed('world-shop:' + merchant + ':' + visit);
      const legacy = rollSinCurioStock(merchant, 400, seed);
      const stock = rollSinCurioStock(merchant, 400, seed, true, true, [], {});
      const last = stock.at(-1);
      assert.equal(stock.length, legacy.length);
      assert.deepEqual(stock.slice(0, -1), legacy.slice(0, -1));
      if (last?.kind !== 'world') continue;
      rareVisits++;
      assert.ok(merchant !== 'lust' && merchant !== 'pride');
      assert.equal(last.id, expected[merchant]);
      assert.equal(last.rarity, 'Rare');
      if (merchant === 'sloth') assert.deepEqual(rollSinCurioStock(merchant, 400, seed, true, true, [], { hexBoxFound: true }), legacy);
    }
    assert.ok(merchant === 'lust' || merchant === 'pride' ? rareVisits === 0 : rareVisits > 15 && rareVisits < 90);
  }
});

void test('buying a world item spends run Gold and records the reward only once', () => {
  const started = createRun('shop-world-item', undefined, 0);
  const stock = { kind:'world', id:'metatrons-apple', name:'Apple', rarity:'Rare', price:1 } as const;
  const shop: RunState = { ...started, goldVictories: [{ stop: 3, encounter: 'champion' }],
    phase: { kind:'sin-curio', sin:'gluttony', explored:1, offers:[stock] } };
  const action = { type:'sinCurioBuy', index:0 } as const;
  const purchased = runReducer(shop, action);
  assert.deepEqual(purchased.worldShopPurchases, ['metatrons-apple']);
  assert.equal(purchased.sinCurioSpent, 1);
  assert.equal(runReducer(purchased, action), purchased);
  const empty: RunState = { ...shop, goldVictories: [] };
  assert.equal(runReducer(empty, action), empty);
});

void test('Envy favors Poison while Lust favors Bleed and retains Magic stock', () => {
  let envyPoison = 0;
  let earlierPoison = 0;
  let lustBleed = 0;
  let lustMagic = 0;
  for (let visit = 0; visit < 200; visit++) {
    const seed = hashSeed('affliction-shop:' + visit);
    const envy = rollSinCurioStock('envy', 400, seed);
    const earlier = rollSinCurioStock('envy', 400, seed, true, false);
    const lust = rollSinCurioStock('lust', 400, seed);
    const applies = (stock: typeof envy, kind: 'poison' | 'bleed') => stock.filter(offer =>
      offer.kind === 'card' && getCard(offer.id).effects.some(effect => effect.kind === kind)).length;
    envyPoison += applies(envy, 'poison');
    earlierPoison += applies(earlier, 'poison');
    lustBleed += applies(lust, 'bleed');
    lustMagic += lust.filter(offer => offer.kind === 'card' && getCard(offer.id).type === 'magic').length;
  }
  assert.ok(envyPoison > earlierPoison * 2, 'Poison count ' + envyPoison + ' vs legacy ' + earlierPoison);
  assert.ok(lustBleed >= 90 && lustMagic >= 90, 'Bleed ' + lustBleed + ', Magic ' + lustMagic);
});

void test('Envy and Lust quest rewards match their affliction themes', () => {
  for (const [epic, legendary, kind] of [
    ['sinEnvyEpic', 'sinEnvyLegendary', 'poison'],
    ['sinLustEpic', 'sinLustLegendary', 'bleed'],
  ] as const) {
    assert.equal(getCard(epic).rarity, 'epic');
    assert.ok(getCard(epic).effects.some(effect => effect.kind === kind && effect.target === 'one'));
    assert.equal(getCard(legendary).rarity, 'legendary');
    if (legendary === 'sinEnvyLegendary') {
      assert.equal(getCard(legendary).lastingAfflictionDamagePercent, 50);
      assert.equal(getCard(legendary).lastingTurns, 3);
      assert.deepEqual(getCard(legendary).effects, []);
    } else assert.ok(getCard(legendary).effects.some(effect => effect.kind === kind && effect.target === 'all'));
  }
});


void test('only Utility Sin quest rewards limit plays per fight', () => {
  const limited = [];
  for (const line of Object.values(SIN_QUEST_DRAFTS)) {
    for (const { card } of line) {
      if (getCard(card).type === 'utility') {
        assert.equal(usesOf(card), 3);
        limited.push(card);
      } else {
        assert.equal(usesOf(card), null);
      }
    }
  }
  assert.equal(limited.length, 2);
});

void test('Greed adds four distinct world consumables without changing the five seeded regular offers', () => {
  for (const gold of [400, 1500]) {
    for (let i = 0; i < 25; i++) {
      const seed = hashSeed('greed-full-shelf:' + i);
      const before = rollSinCurioStock('greed', gold, seed);
      const after = rollSinCurioStock('greed', gold, seed, true, true, [], { tomes: true, greedWorldShelf: true });
      assert.deepEqual(after.slice(0, 5), before);
      assert.deepEqual(after.slice(5).map(offer => [offer.kind, offer.id, offer.price]), [
        ['world','metatrons-apple',75], ['world','tome-of-regret',95], ['world','realm-apple',145], ['world','hex-box',180],
      ]);
      for (const merchant of ['envy','lust','sloth','pride','gluttony'] as const) {
        assert.deepEqual(rollSinCurioStock(merchant, gold, seed, true, true, [], { greedWorldShelf: true }),
          rollSinCurioStock(merchant, gold, seed, true, true, [], {}));
      }
    }
  }
});

void test('Greed can sell a world item once without moving the other slots', () => {
  const initial = createRun('greed-world-shelf-purchase', undefined, 0);
  const stock = rollSinCurioStock('greed', 400, 19, true, true, [], { greedWorldShelf: true });
  const shop: RunState = { ...initial, storyCurioGold: 400,
    phase: { kind:'sin-curio', sin:'greed', explored:1, offers:stock } };
  const purchase = {type:'sinCurioBuy', index:6} as const;
  const result = runReducer(shop,purchase);
  assert.deepEqual(result.worldShopPurchases,['tome-of-regret']);
  assert.equal(sinCurioGold(result),305);
  assert.equal(result.phase.kind,'sin-curio');
  assert.deepEqual(result.phase.offers.slice(0,5),stock.slice(0,5));
  assert.equal(result.phase.offers[6],null);
  assert.equal(runReducer(result,purchase),result);
  const delivered = runReducer(shop,{type:'sinCurioBuy',index:8});
  assert.ok(delivered.foundHexBox);
  assert.equal(sinCurioGold(delivered),220);
  assert.equal(runReducer({...shop, foundHexBox: true},{type:'sinCurioBuy',index:8}).sinCurioSpent,shop.sinCurioSpent);
});
