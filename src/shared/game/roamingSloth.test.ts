import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard } from './cards.ts';
import { ROAMING_SLOTH_CONQUEST_VERSION, type AreaBattle, type AreaSite } from './conquestAreas.ts';
import { isTrap } from './fieldObjects.ts';
import { mapSinMerchant } from './mapShops.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { hashSeed } from './rng.ts';
import { rollRoamingSlothStock, rollSinCurioStock } from './sinCurios.ts';

const version = ROAMING_SLOTH_CONQUEST_VERSION;
const road: AreaSite = { name: 'Wayside Trail', kind: 'field', map: 'Wayside Road', flavour: '' };
const village: AreaSite = { name: 'Village Green', kind: 'field', map: 'Village', flavour: '' };
const battle: AreaBattle = { finish: 'elite', waves: [{ name: 'Watch', heroIds: ['squire'] }], rooms: 3, secrets: 0 };
const camp = (dailyKey: string, site: AreaSite): RunState => ({
  ...createRun(dailyKey, undefined, 0, 0, [], undefined, 1, undefined, false, version),
  area: { site, stop: { kind: 'elite', site, heroIds: [] }, battle: 0, wave: 0, battles: [battle] },
  phase: { kind: 'area-camp', explored: 0 },
});
const visit = (room: number) => ({ type: 'areaCamp', choice: 'explore', room, chooseReward: true, eventLibrary: true } as const);

void test('Sloth adds two traps and three utilities above the original five goods', () => {
  for (let index = 0; index < 40; index++) {
    const seed = hashSeed('sloth-road:' + index);
    const stock = rollRoamingSlothStock(400, seed);
    assert.equal(stock.length, 10);
    assert.equal(new Set(stock.map(offer => offer.id)).size, 10);
    assert.deepEqual(stock.slice(5), rollSinCurioStock('sloth', 400, seed));
    for (const [slot, offer] of stock.slice(0, 5).entries()) {
      assert.equal(offer.kind, 'card');
      assert.equal(getCard(offer.id).type, 'utility');
      assert.equal(getCard(offer.id).effects.some(effect => effect.kind === 'place' && isTrap(effect.object)), slot < 2);
    }
  }
});

void test('Sloth is found by chance on the road, never running the forge or fixed shop', () => {
  const shop = runReducer(camp('village-smith', village), visit(1));
  assert.equal(shop.phase.kind, 'sin-curio');
  assert.deepEqual(shop.phase.blacksmith, { sloth: false });
  assert.ok(shop.phase.offers.length >= 4 && shop.phase.offers.length <= 5);
  const keys = Array.from({ length: 180 }, (_, i) => 'roaming-' + i);
  const found = keys.flatMap(key => {
    const start = camp(key, road);
    assert.notEqual(mapSinMerchant({ dailyKey: key, stop: 1, attempt: 0, version }, road, 0, 45), 'sloth');
    const run = runReducer(start, visit(0));
    return run.phase.kind === 'sin-curio' && run.phase.sin === 'sloth' ? [run.phase] : [];
  });
  assert.ok(found.length > 0 && found.length < keys.length);
  assert.ok(found.every(phase => !phase.blacksmith && phase.offers.length === 10));
});
