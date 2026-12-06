import assert from 'node:assert/strict';
import { test } from 'node:test';
import { preferredRow } from './battlefield.ts';
import { endTurn, passivesOf, plannedHeroMove, startCombat } from './combat.ts';
import { describeHeroIntent, describeHeroMoveList } from './describe.ts';
import { HEROES, heroArchetypeOf, REGIONAL_UNIT_IDS, type HeroId } from './heroes.ts';
import { createSandboxWith, describeUnitStats } from './sandbox.ts';
import { trainingUnitLabels } from './trainingUnitCatalog.ts';

const snipers = new Map<HeroId, number>([
  ['townCrossbowman', 0], ['harpoonWhaler', 1], ['reliquarySister', 3], ['dwarfCrossbow', 4],
  ['dwarfMusketeer', 4], ['princesMarksman', 6], ['drakeArcher', 7],
]);
const start = (heroId: HeroId, region?: number) => startCombat({
  heroIds: [heroId], deck: ['backhand'], hp: 300, maxHp: 300, might: 1, seed: 7,
  ...(region !== undefined && { regionalMoveRegion: region }),
});

void test('all designated marksmen become Snipers without creating a new encounter pick bucket', () => {
  assert.deepEqual(Object.keys(HEROES).filter(id => heroArchetypeOf(id as HeroId) === 'sniper').sort(), [...snipers.keys(), 'gildedArbalist'].sort());
  for (const [id, region] of snipers) {
    assert.equal(trainingUnitLabels(id).style, 'Sniper');
    assert.ok((REGIONAL_UNIT_IDS[region]!.ranged as readonly HeroId[]).includes(id), id);
  }
});

void test('regional Snipers begin on the Backline, can actually fire, and correctly describe Longrange', () => {
  for (const [id, region] of snipers) {
    const state = start(id, region);
    const unit = state.heroes[0]!;
    assert.equal(unit.row, 'horizon', id);
    assert.equal(preferredRow(unit), 'horizon', id);
    assert.ok(passivesOf(unit).includes('longRange'), id);
    const move = plannedHeroMove(unit, state.heroes)?.move;
    assert.ok(move, id);
    const shots = move.effects.filter(effect => effect.kind === 'attack' && effect.type === 'range');
    assert.ok(shots.length >= 1, id);
    assert.ok(shots.every(effect => effect.kind === 'attack' && effect.maxRange === 3 && effect.longshot), id);
    assert.ok(describeHeroIntent(unit, state.heroes, 0, state.player).intents.some(part => part.label.includes('Longrange')), id);
    assert.ok(endTurn(state).player.hp < state.player.hp, id);
  }
});

void test('isolated Training uses the same Sniper shots, preferred line, and passive labels', () => {
  for (const id of snipers.keys()) {
    const battle = createSandboxWith(7, [id], true);
    const unit = battle.heroes[0]!;
    assert.equal(unit.row, 'horizon', id);
    assert.equal(preferredRow(unit), 'horizon', id);
    const stats = describeUnitStats(id);
    assert.ok(stats.some(stat => stat.label === 'Archetype' && stat.value === 'Sniper'), id);
    assert.ok(stats.some(stat => stat.label === 'Preferred line' && stat.value === 'Backline'), id);
    assert.ok(stats.some(stat => stat.label === 'Trait' && /longrange/i.test(stat.value)), id);
    assert.ok(describeHeroMoveList(id).flatMap(m => m.intents).some(part => part.label.includes('Longrange')), id);
  }
});

void test('legacy fights retain crossbow range and normal archers, artillery, and bosses are excluded', () => {
  const state = start('townCrossbowman');
  const hero = state.heroes[0]!;
  assert.equal(preferredRow(hero), 'back');
  assert.ok(!passivesOf(hero).includes('longRange'));
  const shot = plannedHeroMove({ ...hero, row: 'back' }, [{ ...hero, row: 'back' }])?.move.effects[0];
  assert.ok(shot?.kind === 'attack' && shot.maxRange === 2 && !shot.longshot);
  for (const id of ['archer', 'snowRanger', 'dwarfCannon', 'ballista', 'elfQueen', 'starArcher'] as const)
    assert.notEqual(heroArchetypeOf(id), 'sniper');
});
