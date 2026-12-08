import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cityBattleStageOf, cityInteriorStem } from './cityBattleStage.ts';
import { buildAreaBattles, conquestStops, LATEST_CONQUEST_VERSION } from './conquestAreas.ts';
import { STOPS_PER_REGION } from './rules.ts';

void test('expanded cities advance through outdoor approach, gate, street and interior before the untouched boss', () => {
  const observed = new Set<string>();
  const stop = STOPS_PER_REGION - 1;
  for (let i = 0; i < 32; i++) {
    const seed = 'city-stage:' + i;
    const site = conquestStops(seed, stop, 0, LATEST_CONQUEST_VERSION)[0]!.site!;
    const battles = buildAreaBattles(site, seed, stop, 0, LATEST_CONQUEST_VERSION);
    observed.add(battles[2]!.street!);
    assert.deepEqual(battles.map((_, battle) => cityBattleStageOf({ site, battles, battle })),
      ['approach', 'gate', 'street', 'interior', undefined]);
  }
  assert.deepEqual(observed, new Set(['blockage', 'wall']));
});

void test('current city and capital names provide 35 unique ASCII keys without use of UI aliases', () => {
  const names = new Set<string>();
  for (let region = 0; region < 9; region++) {
    const capital = (region + 1) * STOPS_PER_REGION;
    const stops = [...conquestStops('roster', capital - 1, 0, LATEST_CONQUEST_VERSION),
      ...conquestStops('roster', capital, 0, LATEST_CONQUEST_VERSION),
      ...conquestStops('roster', capital, 1, LATEST_CONQUEST_VERSION)];
    for (const { site } of stops) if (site?.kind === 'city' || site?.kind === 'capital') names.add(site.name);
  }
  assert.equal(names.size, 35);
  const keys = [...names].map(cityInteriorStem);
  keys.forEach(key => assert.match(key, /^city-interior-[a-z0-9]+(?:-[a-z0-9]+)*$/));
  assert.equal(new Set(keys).size, names.size);
  assert.equal(cityInteriorStem("Griffon's Watch"), 'city-interior-griffons-watch');
  assert.equal(cityInteriorStem('Khan’s Bastion'), 'city-interior-khans-bastion');
});

void test('unchanged legacy or unexpanded locations do not invent a street backdrop', () => {
  const stop = STOPS_PER_REGION - 1;
  const site = conquestStops('legacy', stop, 0, 4)[0]!.site!;
  const battles = buildAreaBattles(site, 'legacy', stop, 0, 4);
  battles.forEach((_, battle) => assert.equal(cityBattleStageOf({ site, battles, battle }), undefined));
});
