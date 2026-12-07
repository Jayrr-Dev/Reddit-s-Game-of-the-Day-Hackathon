import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaPhaseLocationOf, campaignLocationOf, locationDisplayName } from './locationDisplayName.ts';

void test('Winterfall relabels the old site without changing other places', () => {
  assert.equal(locationDisplayName("Griffon's Watch"), 'Winterfall');
  assert.equal(locationDisplayName('Winterfall'), 'Winterfall');
  assert.equal(locationDisplayName('Frostwatch'), 'Frostwatch');
});

void test('Story spoils keep the encounter location, not its enclosing region', () => {
  const road = { site: { name: "King's Road", kind: 'field' } } as const;
  assert.equal(campaignLocationOf(1, road), "King's Road");
  assert.equal(campaignLocationOf(1, undefined), undefined);
  assert.equal(campaignLocationOf(1, { ...road, curioAmbush: { duel: 'kemor' } }), 'Eclipse Basin');
});

void test('shops, rest stops and bargains inside an area show that area, not the region', () => {
  const grove = { site: { name: 'Birch Grove', kind: 'field' } } as const;
  for (const kind of ['area-camp', 'sin-curio', 'rest-site', 'greed-bargain'] as const)
    assert.equal(areaPhaseLocationOf(kind, grove), 'Birch Grove', kind);
  assert.equal(areaPhaseLocationOf('route', grove), undefined, 'the region map names the region');
  assert.equal(areaPhaseLocationOf('sin-curio', undefined), undefined);
});
