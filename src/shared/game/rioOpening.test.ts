import assert from 'node:assert/strict';
import test from 'node:test';
import { cellsOf, combatRowOf, rowsOf } from './battlefield.ts';
import { endTurn, plannedHeroMove, targetsFor } from './combat.ts';
import { buildAreaBattles, conquestStops, isConquestVersion, type ConquestVersion } from './conquestAreas.ts';
import { canMove, move } from './movement.ts';
import { RIO_AIR_CONQUEST_VERSION, RIO_TWIN_LIGHTNING } from './rioAir.ts';
import { RIO_DIVE_CONQUEST_VERSION } from './rioDive.ts';
import { RIO_DISTANT_OPENING_CONQUEST_VERSION, RIO_FRONTLINE_OPENING_CONQUEST_VERSION, RIO_MIDLINE_AIR_OPENING_CONQUEST_VERSION, RIO_GROUNDED_MIDLINE_FLIGHT_CONQUEST_VERSION } from './rioOpening.ts';
import { beginAreaBattle, createRun } from './run.ts';

const day = '2026-12-08';
const stopNumber = 4;

function startGiltgateRio(version: ConquestVersion, dailyKey = day, ranked = false) {
  const stop = conquestStops(dailyKey, stopNumber, 0, version).find(candidate => candidate.site?.name === 'Giltgate')!;
  const site = stop.site!;
  const battles = buildAreaBattles(site, dailyKey, stopNumber, stop.optionIndex ?? 0, version);
  const index = battles.findIndex(battle => battle.finish === 'location-boss');
  const wave = battles[index]!.waves.findIndex(entry => entry.heroIds.includes('grandGriffon'));
  assert.ok(wave >= 0);
  const start = createRun(dailyKey, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  const result = beginAreaBattle({ ...start, stop: stopNumber, ...(ranked && { rankedDaily: { deck: ['backhand'] } }) },
    { site, stop, battles, battle: index, wave, separateBossWave: true });
  assert.equal(result.phase.kind, 'combat');
  return result.phase.combat;
}

void test('solo Rio opens grounded on Horizon, needing two normal Charges to reach melee distance', () => {
  const combat = startGiltgateRio(RIO_DISTANT_OPENING_CONQUEST_VERSION);
  const [rio] = combat.heroes;
  assert.equal(rio?.heroId, 'grandGriffon');
  assert.equal(rio.statuses.aloft, 0);
  assert.equal(rio.row, 'horizon');
  assert.deepEqual(rowsOf(rio), ['horizon']);
  assert.deepEqual(cellsOf(rio).map(cell => cell.row), ['horizon', 'horizon']);
  const opening = { ...combat, energy: 12 };
  assert.deepEqual(targetsFor(opening, 'backhand'), []);
  assert.ok(canMove(opening, 'charge'));
  const nearing = move(opening, 'charge');
  assert.equal(nearing.heroes[0]?.row, 'back');
  assert.deepEqual(rowsOf(nearing.heroes[0]!), ['back', 'horizon']);
  assert.deepEqual(targetsFor(nearing, 'backhand'), []);
  assert.ok(canMove(nearing, 'charge'));
  const melee = move(nearing, 'charge');
  assert.equal(melee.heroes[0]?.row, 'front');
  assert.deepEqual(rowsOf(melee.heroes[0]!), ['front', 'back']);
  assert.deepEqual(targetsFor(melee, 'backhand').map(unit => unit.uid), [rio.uid]);
  assert.equal(melee.travelRows, 2);
});

void test('opening distance version preserves the previous signed fight and already-published Daily', () => {
  assert.ok(isConquestVersion(RIO_DIVE_CONQUEST_VERSION));
  assert.ok(isConquestVersion(RIO_DISTANT_OPENING_CONQUEST_VERSION));
  const legacy = startGiltgateRio(RIO_DIVE_CONQUEST_VERSION);
  const fresh = startGiltgateRio(RIO_DISTANT_OPENING_CONQUEST_VERSION);
  assert.equal(legacy.heroes[0]?.row, 'front');
  assert.equal(legacy.heroes[0]?.hp, fresh.heroes[0]?.hp);
  assert.equal(legacy.heroes[0]?.might, fresh.heroes[0]?.might);
  assert.equal(startGiltgateRio(RIO_DISTANT_OPENING_CONQUEST_VERSION, day, true).heroes[0]?.row, 'front');
  assert.equal(startGiltgateRio(RIO_DISTANT_OPENING_CONQUEST_VERSION, '2026-12-09', true).heroes[0]?.row, 'horizon');
});

void test('new Rio kit reaches the real Giltgate Story fight and preserves older signed starts', () => {
  assert.equal(startGiltgateRio(RIO_AIR_CONQUEST_VERSION).heroes[0]?.rioAirKit, true);
  assert.equal(startGiltgateRio(RIO_DISTANT_OPENING_CONQUEST_VERSION).heroes[0]?.rioAirKit, undefined);
  assert.equal(startGiltgateRio(RIO_AIR_CONQUEST_VERSION, day, true).heroes[0]?.rioAirKit, undefined);
  assert.equal(startGiltgateRio(RIO_AIR_CONQUEST_VERSION, '2026-12-09', true).heroes[0]?.rioAirKit, true);
});

void test('v182 Giltgate fights start Rio grounded on Frontline and old replay spacing stays unchanged', () => {
  const fresh = startGiltgateRio(RIO_FRONTLINE_OPENING_CONQUEST_VERSION);
  const [rio] = fresh.heroes;
  assert.ok(isConquestVersion(RIO_FRONTLINE_OPENING_CONQUEST_VERSION));
  assert.equal(rio?.row, 'front');
  assert.equal(rio.statuses.aloft, 0);
  assert.equal(rio.rioAirKit, true);
  assert.equal(rio.rioAloftLightning, true);
  assert.deepEqual(targetsFor(fresh, 'backhand').map(unit => unit.uid), [rio.uid]);
  assert.equal(startGiltgateRio(RIO_AIR_CONQUEST_VERSION).heroes[0]?.row, 'horizon');
  assert.equal(startGiltgateRio(RIO_AIR_CONQUEST_VERSION).heroes[0]?.rioAloftLightning, undefined);
  assert.equal(startGiltgateRio(RIO_FRONTLINE_OPENING_CONQUEST_VERSION, '2026-12-09', true).heroes[0]?.row, 'front');
  assert.equal(startGiltgateRio(RIO_FRONTLINE_OPENING_CONQUEST_VERSION, day, true).heroes[0]?.rioAloftLightning, undefined);
  assert.ok(endTurn({ ...fresh, heroes: [{ ...rio, moveIndex: 1 }] }).heroes[0]!.statuses.aloft > 0);
});

void test('v184 Giltgate opens airborne in the effective Midline and queues the true airborne follow-up', () => {
  const fresh = startGiltgateRio(RIO_MIDLINE_AIR_OPENING_CONQUEST_VERSION);
  const [rio] = fresh.heroes;
  assert.ok(isConquestVersion(RIO_MIDLINE_AIR_OPENING_CONQUEST_VERSION));
  assert.equal(rio?.row, 'back');
  assert.equal(combatRowOf(rio), 'back');
  assert.equal(rio.statuses.aloft, 3);
  assert.equal(rio.approachedAloft, 1);
  assert.deepEqual(targetsFor(fresh, 'backhand'), []);
  assert.equal(plannedHeroMove(rio, fresh.heroes, fresh.fieldObjects, fresh)?.move.name, RIO_TWIN_LIGHTNING);
  const cast = endTurn(fresh);
  assert.equal(combatRowOf(cast.heroes[0]!), 'back');
  assert.ok(cast.heroes[0]?.rioTwinLightning);
  assert.equal(plannedHeroMove(cast.heroes[0]!, cast.heroes, cast.fieldObjects, cast)?.move.name, 'Heavenly Dive');
  assert.equal(endTurn(cast).heroes[0]?.statuses.aloft, 0);
  const ranked = startGiltgateRio(RIO_MIDLINE_AIR_OPENING_CONQUEST_VERSION, day, true).heroes[0]!;
  assert.equal(ranked.row, 'front');
  assert.equal(ranked.statuses.aloft, 0);
});

void test('v185 Rio opens grounded but takes his real Heavenly Drive flight into Midline', () => {
  const fresh = startGiltgateRio(RIO_GROUNDED_MIDLINE_FLIGHT_CONQUEST_VERSION);
  const [rio] = fresh.heroes;
  assert.ok(isConquestVersion(RIO_GROUNDED_MIDLINE_FLIGHT_CONQUEST_VERSION));
  assert.equal(rio?.row, 'front');
  assert.equal(combatRowOf(rio), 'front');
  assert.equal(rio.statuses.aloft, 0);
  assert.equal(rio.rioMidlineAirStart, undefined);
  assert.equal(rio.rioMidlineFlight, true);
  assert.equal(plannedHeroMove(rio, fresh.heroes)?.move.name, 'Triple Slice');
  const airborne = endTurn(endTurn(fresh));
  const flying = airborne.heroes[0]!;
  assert.equal(combatRowOf(flying), 'back');
  assert.equal(flying.statuses.aloft, 3);
  assert.equal(plannedHeroMove(flying, airborne.heroes)?.move.name, RIO_TWIN_LIGHTNING);
  const charged = endTurn(airborne);
  assert.equal(combatRowOf(charged.heroes[0]!), 'back');
  assert.equal(plannedHeroMove(charged.heroes[0]!, charged.heroes)?.move.name, 'Heavenly Dive');
  const landed = endTurn(charged).heroes[0]!;
  assert.equal(landed.statuses.aloft, 0);
  assert.equal(landed.row, 'front');
  assert.equal(startGiltgateRio(RIO_GROUNDED_MIDLINE_FLIGHT_CONQUEST_VERSION, day, true).heroes[0]?.rioMidlineFlight, undefined);
});
