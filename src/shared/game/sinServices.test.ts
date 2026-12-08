import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LATEST_CONQUEST_VERSION, ROADSIDE_SINS_CONQUEST_VERSION, type ConquestVersion } from './conquestAreas.ts';
import { getCard } from './cards.ts';
import { matchesStoryRewardClass } from './rewards.ts';
import { blacksmithForgeTargets, createRun, sinServiceCardTargets, runReducer, sinCurioGold, type RunState } from './run.ts';
import { CHAOS_SMITH_PRICE, type SinCurioScene } from './sinCurios.ts';
import { implementedEquipment } from './equipmentCatalog.ts';
import { GLUTTONY_COURSES_CONQUEST_VERSION, SIN_SERVICES, SIN_SERVICES_CONQUEST_VERSION, baseMaxHpWithout, gearSalePrice, greedTradeRarity, prideBladePool, sinServicesFor } from './sinServices.ts';
import { WORLD_CURSES, worldCurseRules } from './worldCurses.ts';

// --- FIXTURES ---
/** A run standing in a Sin's shop with 500 spare Gold. */
function atShop(sin: SinCurioScene, version: ConquestVersion = SIN_SERVICES_CONQUEST_VERSION): RunState {
  const base = createRun('sin-service-test:' + sin, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  return { ...base, storyCurioGold: 500, phase: { kind: 'sin-curio', sin, offers: [], explored: 1 } };
}
const used = (run: RunState) => (run.phase.kind === 'sin-curio' ? run.phase.servicesUsed ?? [] : []);
const HP_CURSE = WORLD_CURSES.find((curse) => (worldCurseRules(curse.id)?.maxHpPercent ?? 0) < 0)!.id;

// --- OFFERS ---
void test('each Sin menu holds 2 to 3 options, cheapest first, from v116 only', () => {
  const ids = (sin: SinCurioScene) => sinServicesFor(sin, GLUTTONY_COURSES_CONQUEST_VERSION).map((service) => service.id);
  assert.deepEqual(ids('gluttony'), ['devour', 'feast', 'banquet']);
  assert.deepEqual(ids('envy'), ['curse', 'cleanse']);
  assert.deepEqual(ids('sloth'), ['unimbue', 'imbue']);
  assert.deepEqual(ids('pride'), ['sellGear', 'bladeRare', 'bladeEpic']);
  assert.deepEqual(ids('lust'), ['healLight', 'healMid', 'heal']);
  assert.deepEqual(ids('greed'), ['tradeSame', 'tradeUp']);
  for (const sin of ['gluttony', 'envy', 'sloth', 'pride', 'lust', 'greed'] as const) {
    const prices = sinServicesFor(sin, GLUTTONY_COURSES_CONQUEST_VERSION).map((service) => service.price);
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b), sin);
  }
  assert.deepEqual(sinServicesFor('gluttony', ROADSIDE_SINS_CONQUEST_VERSION), []);
});

// --- GLUTTONY ---
void test('Gluttony eats the chosen copy once per visit for its fee', () => {
  const run = atShop('gluttony');
  const gold = sinCurioGold(run);
  const eaten = runReducer(run, { type: 'sinService', service: 'devour', index: 0 });
  assert.equal(eaten.deck.length, run.deck.length - 1);
  assert.deepEqual(eaten.deck, run.deck.slice(1));
  assert.equal(sinCurioGold(eaten), gold - SIN_SERVICES.devour.price);
  assert.deepEqual(used(eaten), ['devour']);
  assert.equal(runReducer(eaten, { type: 'sinService', service: 'devour', index: 0 }), eaten);
  // Older runs and the wrong Sin do nothing.
  const old = atShop('gluttony', ROADSIDE_SINS_CONQUEST_VERSION);
  assert.equal(runReducer(old, { type: 'sinService', service: 'devour', index: 0 }), old);
  const envy = atShop('envy');
  assert.equal(runReducer(envy, { type: 'sinService', service: 'devour', index: 0 }), envy);
});

void test('no service without the Gold for it', () => {
  const run = { ...atShop('gluttony'), storyCurioGold: 0, goldVictories: [] };
  assert.equal(runReducer(run, { type: 'sinService', service: 'devour', index: 0 }), run);
});

void test('Gluttony eats 1, 2 or 3 chosen cards for 75, 180 and 300 from v133', () => {
  const run = atShop('gluttony', GLUTTONY_COURSES_CONQUEST_VERSION);
  assert.deepEqual(sinServicesFor('gluttony', GLUTTONY_COURSES_CONQUEST_VERSION).map((service) => service.price), [75, 180, 300]);
  const eaten = runReducer(run, { type: 'sinService', service: 'banquet', indices: [0, 1, 2] });
  assert.deepEqual(eaten.deck, run.deck.slice(3));
  assert.equal(sinCurioGold(eaten), sinCurioGold(run) - 300);
  // The plate must be exactly full, with distinct copies.
  assert.equal(runReducer(run, { type: 'sinService', service: 'feast', indices: [0] }), run);
  assert.equal(runReducer(run, { type: 'sinService', service: 'feast', indices: [0, 0] }), run);
  assert.equal(runReducer(run, { type: 'sinService', service: 'feast', indices: [0, 1] }).deck.length, run.deck.length - 2);
});

void test('runs before v133 keep the old Full Feast: every copy of one card for 150, no Banquet', () => {
  const run = atShop('gluttony');
  assert.deepEqual(sinServicesFor('gluttony', SIN_SERVICES_CONQUEST_VERSION).map((service) => [service.id, service.price]), [['devour', 75], ['feast', 150]]);
  const card = run.deck.find((id, index) => run.deck.indexOf(id) !== index)!;
  const eaten = runReducer(run, { type: 'sinService', service: 'feast', index: run.deck.indexOf(card) });
  assert.ok(!eaten.deck.includes(card));
  assert.equal(sinCurioGold(eaten), sinCurioGold(run) - 150);
});

// --- PRIDE BLADES ---
void test('Pride hands over one random weapon card of each blade rarity', () => {
  const run = atShop('pride');
  for (const [service, rarity] of [['bladeRare', 'rare'], ['bladeEpic', 'epic']] as const) {
    const armed = runReducer(run, { type: 'sinService', service });
    const gained = armed.deck.at(-1)!;
    assert.equal(armed.deck.length, run.deck.length + 1);
    assert.ok(prideBladePool(rarity).includes(gained));
    assert.equal(armed.phase.kind === 'sin-curio' && armed.phase.serviceCard, gained);
    assert.equal(sinCurioGold(armed), sinCurioGold(run) - SIN_SERVICES[service].price);
    assert.equal(runReducer(armed, { type: 'sinService', service }), armed);
  }
});

void test('Pride’s premium blade purchase can roll Epic or Legendary Melee or Range for 140 Gold', () => {
  const run = atShop('pride', LATEST_CONQUEST_VERSION);
  const premium = sinServicesFor('pride', LATEST_CONQUEST_VERSION).find(service => service.id === 'bladeEpic')!;
  assert.match(premium.detail, /Epic\+ Melee or Range/);
  assert.equal(premium.price, 140);
  const earned = new Set<string>();
  for (let attempt = 0; attempt < 64; attempt++) {
    const armed = runReducer({ ...run, attempt }, { type: 'sinService', service: 'bladeEpic' });
    const gained = armed.deck.at(-1)!;
    assert.equal(armed.deck.length, run.deck.length + 1);
    assert.equal(sinCurioGold(armed), sinCurioGold(run) - 140);
    assert.equal(armed.phase.kind === 'sin-curio' && armed.phase.serviceCard, gained);
    const { type, rarity } = getCard(gained);
    assert.ok(type === 'melee' || type === 'range');
    earned.add(rarity);
  }
  assert.deepEqual(earned, new Set(['epic', 'legendary']));
  const legacy = sinServicesFor('pride', SIN_SERVICES_CONQUEST_VERSION).find(service => service.id === 'bladeEpic')!;
  assert.match(legacy.detail, /Epic Melee or Range/);
});

// --- GREED TRADES ---
void test('Greed swaps a card for a random class card of the same rarity, or one higher', () => {
  const run = { ...atShop('greed'), rewardStarter: 'Warrior' as const };
  for (const service of ['tradeSame', 'tradeUp'] as const) {
    const index = sinServiceCardTargets(run, service)[0]!;
    const given = run.deck[index]!;
    const traded = runReducer(run, { type: 'sinService', service, index });
    const dealt = traded.deck.at(-1)!;
    assert.equal(traded.deck.length, run.deck.length);
    assert.equal(getCard(dealt).rarity, greedTradeRarity(getCard(given).rarity, service));
    assert.ok(matchesStoryRewardClass(dealt, 'Warrior'), dealt);
    assert.equal(sinCurioGold(traded), sinCurioGold(run) - SIN_SERVICES[service].price);
  }
  assert.equal(greedTradeRarity('basic', 'tradeSame'), 'common');
  assert.equal(greedTradeRarity('legendary', 'tradeUp'), undefined);
});

// --- ENVY ---
void test('Envy lifts a Curse and gives back the max HP it cost', () => {
  const run = { ...atShop('envy'), storyCurioCurses: [HP_CURSE], baseMaxHp: 72, maxHp: 72, hp: 50 };
  const lifted = runReducer(run, { type: 'sinService', service: 'cleanse' });
  assert.deepEqual(lifted.storyCurioCurses, []);
  assert.equal(lifted.baseMaxHp, baseMaxHpWithout(72, HP_CURSE));
  assert.ok(lifted.maxHp > run.maxHp);
  assert.equal(lifted.maxHp - run.maxHp, lifted.baseMaxHp! - 72);
  assert.equal(sinCurioGold(lifted), sinCurioGold(run) - SIN_SERVICES.cleanse.price);
  // Nothing to lift, nothing to pay.
  const clean = atShop('envy');
  assert.equal(runReducer(clean, { type: 'sinService', service: 'cleanse' }), clean);
});

void test('Envy sells a Curse the run does not already carry', () => {
  const run = { ...atShop('envy'), storyCurioCurses: [HP_CURSE] };
  const cursed = runReducer(run, { type: 'sinService', service: 'curse' });
  assert.equal(cursed.storyCurioCurses?.length, 2);
  assert.notEqual(cursed.storyCurioCurses?.[1], HP_CURSE);
  assert.equal(sinCurioGold(cursed), sinCurioGold(run) - SIN_SERVICES.curse.price);
});

// --- SLOTH ---
void test('Sloth adds one random fitting Imbue, then can strip the newest one', () => {
  const run = atShop('sloth');
  const target = blacksmithForgeTargets(run)[0]!;
  const imbued = runReducer(run, { type: 'sinService', service: 'imbue', index: target });
  assert.equal(imbued.deckImbues?.[target]?.length, 1);
  assert.equal(SIN_SERVICES.imbue.price, CHAOS_SMITH_PRICE);
  assert.equal(imbued.phase.kind === 'sin-curio' && imbued.phase.serviceImbue?.index, target);
  assert.equal(sinCurioGold(imbued), sinCurioGold(run) - SIN_SERVICES.imbue.price);
  const stripped = runReducer(imbued, { type: 'sinService', service: 'unimbue', index: target });
  assert.equal(stripped.deckImbues?.[target]?.length ?? 0, 0);
  assert.deepEqual(used(stripped), ['imbue', 'unimbue']);
  // A card with no Imbue has nothing to strip.
  assert.equal(runReducer(run, { type: 'sinService', service: 'unimbue', index: target }), run);
});

// --- PRIDE ---
void test('Pride buys up to 3 pieces of equipment at half the shop price', () => {
  const shop = atShop('pride');
  const gear = implementedEquipment.filter((item) => !shop.character.inventory.some((owned) => owned.id === item.id)).slice(0, 4);
  const run = { ...shop, character: { ...shop.character, inventory: [...shop.character.inventory,
    ...gear.map((item) => ({ id: item.id, name: item.name, slot: item.slot }))] } };
  let sold = run;
  for (const item of gear.slice(0, 3)) {
    const before = sinCurioGold(sold);
    sold = runReducer(sold, { type: 'sinService', service: 'sellGear', itemId: item.id });
    assert.equal(sinCurioGold(sold) - before, gearSalePrice(item.rarity));
    assert.ok(!sold.character.inventory.some((owned) => owned.id === item.id));
  }
  assert.equal(runReducer(sold, { type: 'sinService', service: 'sellGear', itemId: gear[3]!.id }), sold);
  // Gear the run started with stays.
  const starting = shop.character.inventory[0];
  if (starting) assert.equal(runReducer(shop, { type: 'sinService', service: 'sellGear', itemId: starting.id }), shop);
});

// --- LUST ---
void test('Lust offers 10%, 25% and 50% heals, cheapest first', () => {
  assert.deepEqual(sinServicesFor('lust', SIN_SERVICES_CONQUEST_VERSION).map((service) => [service.id, service.price]),
    [['healLight', 20], ['healMid', 50], ['heal', 100]]);
  const run = { ...atShop('lust'), hp: 1 };
  const light = runReducer(run, { type: 'sinService', service: 'healLight' });
  const mid = runReducer(run, { type: 'sinService', service: 'healMid' });
  assert.ok(light.hp > run.hp && mid.hp > light.hp);
});

void test('Lust heals half your max HP for her fee, never at full HP', () => {
  const run = { ...atShop('lust'), hp: 10 };
  const healed = runReducer(run, { type: 'sinService', service: 'heal' });
  assert.ok(healed.hp > run.hp && healed.hp <= run.maxHp);
  assert.equal(sinCurioGold(healed), sinCurioGold(run) - SIN_SERVICES.heal.price);
  const full = atShop('lust');
  assert.equal(runReducer({ ...full, hp: full.maxHp }, { type: 'sinService', service: 'heal' }).hp, full.maxHp);
});
