import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AreaSite } from '../../shared/game/conquestAreas.ts';
import { areaArrivalCue } from './areaArrivalCue.ts';

function site(name: string, map: string, kind: AreaSite['kind']): AreaSite {
  return { name, map, kind, flavour: '' };
}

test('actual cities and citadels open with an iron gate', () => {
  assert.equal(areaArrivalCue(site('Gilgate', 'Castle Gates', 'city')), 'cityGateArrival');
  assert.equal(areaArrivalCue(site('Basilica Ward', 'City Square', 'city')), 'cityGateArrival');
  assert.equal(areaArrivalCue(site('Crowncross', 'Royal Court', 'capital')), 'cityGateArrival');
});

test('woodlands sound like woods even when guarded by a city boss', () => {
  assert.equal(areaArrivalCue(site('Birch Grove', 'Birch Grove', 'field')), 'forestArrival');
  assert.equal(areaArrivalCue(site('Veilcross', 'Elven Forest', 'city')), 'forestArrival');
});

test('ordinary arrivals keep their existing cue', () => {
  assert.equal(areaArrivalCue(site('Old Aqueduct', 'Old Aqueduct', 'field')), 'doorOpen');
  assert.equal(areaArrivalCue(site('Village Green', 'Village Green', 'field')), 'doorOpen');
});
