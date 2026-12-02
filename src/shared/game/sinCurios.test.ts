import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard } from './cards.ts';
import { equipmentItem } from './equipmentCatalog.ts';
import { conquestStops, LOCAL_CURIO_CONQUEST_VERSION } from './conquestAreas.ts';
import { createRun, isRunAction, runReducer, sinCurioGold, type RunState } from './run.ts';
import { rollSinCurio, rollSinCurioStock, SIN_CURIO_SCENES } from './sinCurios.ts';
import { hashSeed } from './rng.ts';
import { SIN_QUEST_DRAFTS } from './sinQuests.ts';
import { describeCardUse } from './describe.ts';
import { spendUse, usesOf } from './uses.ts';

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
      const offers = rollSinCurioStock(sin, 500, hashSeed(sin + ':' + index));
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
    rollSinCurioStock('pride', 500, seed, true, true, deck).flatMap(offer =>
      offer.kind === 'card' ? [getCard(offer.id).type] : []);
  const ranged = 'arrowShot';
  const melee = 'backhand';
  assert.equal(getCard(melee).type, 'melee');
  assert.equal(getCard(ranged).type, 'range');
  assert.deepEqual(onOffer([melee, melee, ranged, 'darkCloak']), ['melee', 'melee', 'range']);
  assert.deepEqual(onOffer([ranged, ranged, melee]), ['melee', 'range', 'range']);
  assert.deepEqual(onOffer([ranged]), ['range', 'range', 'range']);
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


void test('every Sin quest Legendary has three plays per fight and exhausts on the third', () => {
  const legendaries = Object.values(SIN_QUEST_DRAFTS).map(([, legendary]) => legendary.card);
  assert.equal(legendaries.length, 7);
  for (const id of legendaries) {
    assert.equal(usesOf(id), 3);
    assert.match(describeCardUse(id)?.description ?? '', /\*\*3\*\* plays left this fight/);
    const first = spendUse({}, id);
    assert.equal(first.isExhausted, false);
    const second = spendUse(first.usesSpent, id);
    assert.equal(second.isExhausted, false);
    assert.equal(spendUse(second.usesSpent, id).isExhausted, true);
  }
  assert.equal(usesOf('sinGreedEpic'), 1);
});
