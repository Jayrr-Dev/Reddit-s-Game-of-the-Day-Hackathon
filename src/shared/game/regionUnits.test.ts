import { describeHeroMoveList } from './describe.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHeroUnit, endTurn, plannedHeroMove, startCombat } from './combat.ts';
import { createCombatant, takeHit } from './combatant.ts';
import { getCatalogHero, heroVisualTemplateOf, REGIONAL_UNIT_IDS, type HeroId } from './heroes.ts';

const encounter = (heroId: HeroId) => startCombat({
  heroIds: [heroId], deck: ['backhand'], hp: 300, maxHp: 300, might: 1, seed: 7,
});

void test('all nine regional catalogs field six roles with usable hero definitions', () => {
  assert.equal(REGIONAL_UNIT_IDS.length, 9);
  for (const roster of REGIONAL_UNIT_IDS) {
    assert.equal(Object.keys(roster).length, 6);
    for (const ids of Object.values(roster)) {
      assert.ok(ids.length > 0);
      for (const id of ids) {
        assert.ok(getCatalogHero(id).name);
        assert.ok(getCatalogHero(id).weapon);
        assert.ok(getCatalogHero(id).archetype);
      }
    }
  }
  assert.equal(heroVisualTemplateOf('previousLordOfWrath'), 'pride');
  assert.equal(createHeroUnit('hedgeWizard', 1, 1).maxHp, 22);
});

void test('blunt spends extra Guard but does not multiply damage that overflows to HP', () => {
  const defended = { ...createCombatant(60, 60), guard: 6 };
  const hit = takeHit(defended, 10, 'melee', false, 'blunt');
  assert.equal(hit.guard, 0);
  assert.equal(hit.hp, 54);
  assert.equal(takeHit({ ...defended, guard: 25 }, 10, 'melee', false, 'blunt').guard, 10);
});

void test('a sharp reskin only lays weapon Bleed on HP contact', () => {
  const prepared = encounter('frostbornSpearman');
  const state = { ...prepared, heroes: [{ ...prepared.heroes[0]!, row: 'front' as const }] };
  assert.equal(endTurn(state).player.statuses.bleed, 1);
  assert.equal(endTurn({ ...state, player: { ...state.player, guard: 40 } }).player.statuses.bleed, 0);
  assert.equal(endTurn(encounter('squire')).player.statuses.bleed, 0);
});

void test('guns bypass Guard and visibly alternate shots and reloads', () => {
  const state = encounter('dwarfMusketeer');
  const shot = endTurn({ ...state, player: { ...state.player, guard: 100 } });
  assert.ok(shot.player.hp < 300);
  assert.equal(plannedHeroMove(shot.heroes[0]!, shot.heroes)?.move.name, 'Reload');
  const reloaded = endTurn(shot);
  assert.equal(reloaded.player.hp, shot.player.hp);
  assert.equal(plannedHeroMove(reloaded.heroes[0]!, reloaded.heroes)?.move.name, 'Musket Fire');
});

void test('range intents distinguish arrows from bolts without changing shot ranges', () => {
  for (const id of ['archer', 'lysa', 'cervielBow'] as const) {
    const labels = describeHeroMoveList(id).flatMap(move => move.intents.filter(intent => intent.kind === 'range'));
    assert.ok(labels.length > 0 && labels.every(intent => intent.label.startsWith('Arrow Damage ')), id);
  }
  for (const id of ['townCrossbowman', 'dwarfCrossbow', 'dwarfMusketeer', 'dwarfCannon', 'ballista'] as const) {
    const labels = describeHeroMoveList(id, undefined, 4).flatMap(move => move.intents.filter(intent => intent.kind === 'range'));
    assert.ok(labels.length > 0 && labels.every(intent => intent.label.startsWith('Bolt Damage ')), id);
  }
});

void test('crossbows have one bolt and range 2, longbows fire volleys from horizon', () => {
  const crossbow = getCatalogHero('townCrossbowman').moves[0]!.effects[0]!;
  const longbow = getCatalogHero('elfArcher').moves[0]!.effects[0]!;
  assert.ok(crossbow.kind === 'attack' && crossbow.hits === 1 && crossbow.maxRange === 2);
  assert.ok(longbow.kind === 'attack' && longbow.hits === 3 && longbow.longshot);
});

void test('runs issued before the Gilded Lowlands band change keep the old unit stats', () => {
  const hp = (id: HeroId, legacy: boolean) => createHeroUnit(id, 1, 1, false, false, false, legacy).maxHp;
  assert.deepEqual(['squire', 'archer', 'shieldmaiden', 'holt', 'lysa', 'hedgeWizard'].map(id => hp(id as HeroId, true)), [14, 10, 18, 50, 46, 16]);
  assert.deepEqual(['squire', 'archer', 'shieldmaiden', 'holt', 'lysa', 'hedgeWizard'].map(id => hp(id as HeroId, false)), [24, 14, 20, 78, 54, 22]);
  // Variants built on the Squire inherit its HP, old and new; Town Crossbowman keeps 10 either way.
  assert.deepEqual([hp('frostbornSpearman', true), hp('frostbornSpearman', false)], [14, 24]);
  assert.deepEqual([hp('townCrossbowman', true), hp('townCrossbowman', false)], [10, 10]);
});
