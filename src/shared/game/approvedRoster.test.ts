import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  APPROVED_OFFICERS_BY_REGION, APPROVED_ROSTER_MOVES, APPROVED_ROSTER_VARIANTS,
  APPROVED_SIEGE_BY_REGION, isApprovedRosterId,
} from './approvedRoster.ts';
import { APPROVED_ROSTER_CONQUEST_VERSION as V100 } from './approvedRosterVersion.ts';
import { buildTrialBattle } from './battleTrials.ts';
import { plannedHeroMove, SIEGE_REPEL, startCombat, type CombatSetup } from './combat.ts';
import { isConquestVersion, LATEST_CONQUEST_VERSION, SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION as V98 } from './conquestAreas.ts';
import { spendsBolt } from './heroPhases.ts';
import { getCatalogHero, LEGACY_REGIONAL_UNIT_IDS, REGIONAL_UNIT_IDS, type HeroId } from './heroes.ts';
import { regionBalanceOf } from './regionBalance.ts';
import { tunedBaseHp, tunedMoves, tunedRegionFor } from './regionalEncounterBalance.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { trainingUnitRegion } from './trainingUnitCatalog.ts';

const fixture = (id: HeroId, extra: Partial<CombatSetup> = {}) => startCombat({
  heroIds: [id], deck: ['backhand'], hp: 120, maxHp: 120, might: 1, seed: 28,
  siegeCloseKnockback: true, ...extra,
});
const stop = (act: number) => act * STOPS_PER_REGION + 3;
const ids = Object.keys(APPROVED_ROSTER_VARIANTS).filter(isApprovedRosterId);

void test('the approved units are cataloged in their unique home region with stable authored action labels', () => {
  assert.equal(ids.length, 15);
  for (const id of ids) {
    const entry = APPROVED_ROSTER_MOVES[id];
    const hero = getCatalogHero(id);
    const region = entry.act - 1;
    assert.equal(trainingUnitRegion(id), region);
    assert.ok(Object.values(REGIONAL_UNIT_IDS[region]!).flat().includes(id), id);
    assert.ok(!Object.values(LEGACY_REGIONAL_UNIT_IDS[region]!).flat().some(unit => String(unit) === id), id);
    const names = hero.moves.map(move => move.name);
    for (const name of [...entry.setup, ...entry.payoff].filter(name => name !== 'Repel'))
      assert.ok(names.includes(name), id + ': ' + name);
    const tuning = tunedRegionFor(region);
    assert.equal(tunedBaseHp(tuning, id, hero.maxHp), Math.round(hero.maxHp * regionBalanceOf(region).scale));
    assert.deepEqual(tunedMoves(tuning, id, hero.moves).map(move => move.name), names);
  }
});

void test('v100 trial wave ten brings the correct siege weapon and the named new officer in every newly filled act', () => {
  assert.equal(LATEST_CONQUEST_VERSION, V100);
  assert.equal(isConquestVersion(V100), true);
  assert.equal(isConquestVersion(V98), true);
  for (const [act, engine] of APPROVED_SIEGE_BY_REGION.entries()) for (let seed = 1; seed < 30; seed++) {
    const battle = buildTrialBattle('siege', stop(act), seed * 9176, V100);
    const terminal = battle.waves[9]!.heroIds;
    assert.ok(terminal.includes(engine), act + ': ' + engine);
    const officer = APPROVED_OFFICERS_BY_REGION[act];
    if (officer) assert.equal(terminal[0], officer);
    const legacy = buildTrialBattle('siege', stop(act), seed * 9176, V98);
    assert.ok(legacy.waves.flatMap(wave => wave.heroIds).every(hero => !isApprovedRosterId(hero)));
    assert.ok(legacy.waves[9]!.heroIds.includes(act === 4 ? 'dwarfCannon' : 'ballista'));
  }
});

void test('v100 Lowlands mid-Siege can field either new Elite without replacing the legacy commanders', () => {
  const leaders = Array.from({ length: 35 }, (_, seed) =>
    buildTrialBattle('siege', stop(0), seed * 9329, V100).waves[4]!.heroIds[0]);
  assert.ok(leaders.includes('gildedHalberdier'));
  assert.ok(leaders.includes('gildedArbalist'));
});

void test('all seven new siege units trade the scheduled shot for Repel knockback 2 only at close range', () => {
  for (const id of APPROVED_SIEGE_BY_REGION.filter(isApprovedRosterId)) {
    const hero = getCatalogHero(id);
    assert.equal(hero.tier, 'elite');
    assert.equal(hero.row, 'back');
    assert.deepEqual(hero.passives, ['anchored', 'longRange']);
    const shot = hero.moves.findIndex(move => move.closeRangeShove);
    assert.ok(shot >= 0, id);
    const unit = { ...fixture(id).heroes[0]!, moveIndex: shot };
    const close = { ...unit, row: 'front' as const };
    const far = { ...unit, row: 'back' as const };
    const setup = { ...close, moveIndex: shot + 1 };
    assert.deepEqual(plannedHeroMove(close, [close])?.move, SIEGE_REPEL, id);
    assert.equal(plannedHeroMove(far, [far])?.move.name, hero.moves[shot]?.name, id);
    assert.equal(plannedHeroMove(setup, [setup])?.move.name, hero.moves[(shot + 1) % hero.moves.length]?.name, id);
    assert.deepEqual(SIEGE_REPEL.effects, [{ kind: 'knockBack', lines: 2 }]);
  }
});

void test('Arbalist and Hilde use their own reload beats without an extra auto reload', () => {
  for (const id of ['gildedArbalist', 'hildeBrassbeard'] as const) {
    const unit = fixture(id, { boltReloads: true }).heroes[0]!;
    const attacks = getCatalogHero(id).moves.flatMap(move => move.effects).filter(effect => effect.kind === 'attack');
    assert.ok(attacks.length > 0);
    assert.ok(attacks.every(attack => !spendsBolt(unit, attack)));
  }
});

