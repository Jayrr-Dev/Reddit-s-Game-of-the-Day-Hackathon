import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAreaBattles, conquestStops, MAP_VISITS_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { bonusShop, guaranteedShop, GUARANTEED_SHOP_ROOM, mapSinMerchant, regionalService, REGIONAL_INN_ROOM, REGIONAL_SMITH_ROOM } from './mapShops.ts';
import { createRun, isRunAction, runReducer, type RunState } from './run.ts';
import { REGION_NAMES, STOPS_PER_REGION } from './rules.ts';

const version = MAP_VISITS_CONQUEST_VERSION;
const dailyKey = 'sin-shop-regression';
const visit = (room: number) => ({ type: 'areaCamp', choice: 'explore', room, chooseReward: true, eventLibrary: true, shopMap: true } as const);

void test('first main routes offer an optional shop except the authored village patrol route', () => {
  for (const [region] of REGION_NAMES.entries()) {
    const stop = region * STOPS_PER_REGION + 1;
    const seed = { dailyKey, stop, attempt: 0, version, authoredVillage: true };
    for (const route of [0, 1] as const) {
      for (const [option, entry] of conquestStops(dailyKey, stop, route, version).entries()) {
        const site = entry.site!;
        const battles = buildAreaBattles(site, dailyKey, stop, option, version);
        const shop = guaranteedShop(site, battles, seed);
        if (battles.some(battle => battle.villageStage === 'patrol')) {
          assert.equal(guaranteedShop(site, battles, { ...seed, authoredVillage: false })?.room, GUARANTEED_SHOP_ROOM);
          assert.equal(shop, undefined, site.name);
          assert.equal(bonusShop(site, battles, seed), undefined, site.name);
          continue;
        }
        assert.equal(shop?.room, GUARANTEED_SHOP_ROOM, site.name);
        assert.equal(shop?.battle, battles.length - 1, site.name);
        assert.equal(bonusShop(site, battles, seed), undefined, site.name);
        assert.equal(guaranteedShop({ ...site, kind: 'secret' }, battles, seed), undefined);
        assert.equal(guaranteedShop(site, battles, { ...seed, stop: stop + 1 }), undefined);
      }
    }
  }
});

void test('the map shop is visitable after choosing a side route and always has one of the six merchants', () => {
  const site: AreaSite = { name: 'Old Road', map: 'Wayside Road', kind: 'field', flavour: '' };
  const state = createRun(dailyKey, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  const battles = buildAreaBattles(site, dailyKey, 1, 0, version);
  const camp: RunState = { ...state, phase: { kind: 'area-camp', explored: 1, visited: [0] },
    area: { site, stop: { kind: 'horde', site, heroIds: [] }, battle: battles.length - 1, wave: 0, battles } };
  const action = visit(GUARANTEED_SHOP_ROOM);
  assert.equal(isRunAction(action), true);
  const shop = runReducer(camp, action);
  assert.equal(shop.phase.kind, 'sin-curio');
  assert.notEqual(shop.phase.sin, 'wrath');
  assert.ok(shop.phase.offers.length > 0);
  const returned = runReducer(shop, { type: 'sinCurioExit' });
  assert.equal(runReducer(returned, action), returned);
  assert.equal(runReducer(camp, { type: 'areaCamp', choice: 'explore', room: GUARANTEED_SHOP_ROOM, chooseReward: true }), camp);
});

void test('the bonus shop is repeatable from the seed, reserves at most one extra, and can roll all six merchants', () => {
  const site: AreaSite = { name: 'Old Road', map: 'Wayside Road', kind: 'field', flavour: '' };
  const stop = 2;
  const battles = buildAreaBattles(site, dailyKey, stop, 0, version);
  const seed = { dailyKey, stop, attempt: 0, version };
  const seen = new Set<string>();
  let successful = 0;
  for (let attempt = 0; attempt < 128; attempt++) {
    const key = { ...seed, attempt };
    const extra = bonusShop(site, battles, key);
    assert.deepEqual(extra, bonusShop(site, battles, key));
    assert.equal(bonusShop(site, battles, key, 0), undefined);
    if (extra) {
      successful++;
      seen.add(mapSinMerchant(key, site, extra.battle, extra.room));
    }
  }
  assert.ok(successful > 0 && successful < 128);
  assert.deepEqual([...seen].sort(), ['envy', 'gluttony', 'greed', 'lust', 'pride', 'sloth']);
  const attempt = Array.from({ length: 128 }, (_, i) => i).find(i => bonusShop(site, battles, { ...seed, attempt: i }))!;
  const state = createRun(dailyKey, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  const camp: RunState = { ...state, stop, attempt, phase: { kind: 'area-camp', explored: 0 },
    area: { site, stop: { kind: 'horde', site, heroIds: [] }, battle: battles.length - 1, wave: 0, battles } };
  const next = runReducer(camp, { type: 'areaCamp', choice: 'continue', shopMap: true });
  assert.equal(next.bonusShopRegion, 0);
  assert.equal(next.stop, 3);
  assert.equal(runReducer(camp, { type: 'areaCamp', choice: 'continue' }).bonusShopRegion, undefined);
});

void test('both main routes across all regions offer the Inn and Blacksmith before the boss', () => {
  for (const [region] of REGION_NAMES.entries()) {
    for (const [step, room] of [[2, REGIONAL_INN_ROOM], [3, REGIONAL_SMITH_ROOM]]) {
      const stop = region * STOPS_PER_REGION + step!;
      const seed = { dailyKey, stop, attempt: 0, version };
      for (const route of [0, 1] as const) {
        for (const [option, entry] of conquestStops(dailyKey, stop, route, version).entries()) {
          const site = entry.site!;
          const battles = buildAreaBattles(site, dailyKey, stop, option, version);
          assert.equal(regionalService(site, battles, seed)?.room, site.kind === 'secret' ? undefined : room, site.name);
          if (site.kind !== 'secret') assert.equal(regionalService(site, battles, seed)?.battle, battles.length - 1, site.name);
        }
      }
    }
  }
});

void test('the guaranteed Inn and forge are usable after a side choice, once per visit', () => {
  const site: AreaSite = { name: 'Old Road', map: 'Wayside Road', kind: 'field', flavour: '' };
  const start = createRun(dailyKey, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  for (const [stop, room] of [[2, REGIONAL_INN_ROOM], [3, REGIONAL_SMITH_ROOM]] as const) {
    const battles = buildAreaBattles(site, dailyKey, stop, 0, version);
    const camp: RunState = { ...start, stop, hp: 20, maxHp: 100, phase: { kind: 'area-camp', explored: 1, visited: [0] },
      area: { site, stop: {kind:'horde', heroIds:[], site}, battle: battles.length - 1, wave: 0, battles } };
    const inside = runReducer(camp, visit(room));
    if (room === REGIONAL_INN_ROOM) {
      assert.equal(inside.phase.kind, 'rest-site');
      assert.equal(inside.phase.style, 'inn');
      const rested = runReducer(inside, { type: 'restSite', choice: 'rest' });
      assert.equal(rested.hp, 70);
      const returned = runReducer(rested, { type: 'restSite', choice: 'continue' });
      assert.equal(runReducer(returned, visit(room)), returned);
    } else {
      assert.equal(inside.phase.kind, 'sin-curio');
      assert.ok(inside.phase.blacksmith);
      assert.ok(inside.phase.offers.length > 0);
      const returned = runReducer(inside, { type: 'sinCurioExit' });
      assert.equal(runReducer(returned, visit(room)), returned);
    }
  }
});
