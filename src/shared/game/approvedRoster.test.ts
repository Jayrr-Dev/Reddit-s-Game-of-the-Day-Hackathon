import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  APPROVED_OFFICERS_BY_REGION, APPROVED_ROSTER_MOVES, APPROVED_ROSTER_VARIANTS,
  APPROVED_SIEGE_BY_REGION, isApprovedRosterId, JUDGMENT_HALO_CHARGE, JUDGMENT_SPEAR_OF_HEAVEN,
} from './approvedRoster.ts';
import { APPROVED_ROSTER_CONQUEST_VERSION as V100 } from './approvedRosterVersion.ts';
import { buildTrialBattle } from './battleTrials.ts';
import { endTurn, endTurnSteps, plannedHeroMove, scrambleHero, SIEGE_REPEL, startCombat, type CombatSetup } from './combat.ts';
import { isConquestVersion, LATEST_CONQUEST_VERSION, SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION as V98 } from './conquestAreas.ts';
import { describeHeroIntent } from './describe.ts';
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
    assert.equal(tunedBaseHp(tuning, id, hero.maxHp, false, false, false), Math.round(hero.maxHp * regionBalanceOf(region).scale));
    assert.deepEqual(tunedMoves(tuning, id, hero.moves).map(move => move.name), names);
  }
});

void test('v100 trial wave ten brings the correct siege weapon and the named new officer in every newly filled act', () => {
  assert.ok(LATEST_CONQUEST_VERSION >= V100);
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

void test('the Halberdier uses its short title without changing its footprint', () => {
  const hero = getCatalogHero('gildedHalberdier');
  assert.equal(hero.name, 'Halberdier');
  assert.equal(hero.size, 1.5);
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
    const unit = { ...fixture(id).heroes[0]!, moveIndex: shot, ...(id === 'judgmentEngine' && { judgmentSpearReady: true as const }) };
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


void test('Judgment Engine winds up, casts its same homing spear on the next turn, then repeats', () => {
  const opening = fixture('judgmentEngine', {
    hp: 500, maxHp: 500, regionalMoveRegion: 8, tunedRegion: 8,
  });
  const getIntent = (fight: typeof opening) =>
    describeHeroIntent(fight.heroes[0]!, fight.heroes, 0, fight.player, fight.fieldObjects, fight);
  const first = getIntent(opening);
  assert.equal(first.name, JUDGMENT_HALO_CHARGE);
  assert.ok(first.intents.some(intent => /wind-up.*next turn/i.test(intent.label)));
  assert.ok(!first.intents.some(intent => intent.kind === 'attack'));

  const charged = endTurn(opening);
  assert.equal(charged.player.hp, opening.player.hp);
  assert.equal(charged.heroes[0]!.judgmentSpearReady, true);
  assert.ok(charged.heroes[0]!.guard > 0);
  assert.equal(getIntent(charged).name, JUDGMENT_SPEAR_OF_HEAVEN);
  assert.ok(getIntent(charged).intents.some(intent => /Divine Aim/.test(intent.label)));
  const spear = plannedHeroMove(charged.heroes[0]!, charged.heroes)?.move.effects[0];
  assert.equal(spear?.kind, 'attack');
  assert.equal(spear.isHoming, true);

  const steps = endTurnSteps(charged);
  const released = steps.at(-1)!.state;
  assert.equal(released.player.hp, charged.player.hp - spear.amount);
  assert.equal(released.heroes[0]!.judgmentSpearReady, undefined);
  assert.equal(getIntent(released).name, JUDGMENT_HALO_CHARGE);
  assert.equal(endTurn(released).player.hp, released.player.hp);
});

void test('an uncharged Judgment Engine cannot fire even when Scramble targets the spear slot', () => {
  const opening = fixture('judgmentEngine');
  const scrambled = scrambleHero(opening, opening.heroes[0]!.uid);
  assert.notEqual(scrambled.heroes[0]!.moveIndex, opening.heroes[0]!.moveIndex);
  assert.equal(plannedHeroMove(scrambled.heroes[0]!, scrambled.heroes)?.move.name, JUDGMENT_HALO_CHARGE);
  const interrupted = { ...opening, heroes: [{ ...opening.heroes[0]!, stunTurns: 1 }] };
  const afterStun = endTurn(interrupted);
  assert.equal(afterStun.player.hp, opening.player.hp);
  assert.equal(afterStun.heroes[0]!.judgmentSpearReady, undefined);
  assert.equal(plannedHeroMove(afterStun.heroes[0]!, afterStun.heroes)?.move.name, JUDGMENT_HALO_CHARGE);
});
