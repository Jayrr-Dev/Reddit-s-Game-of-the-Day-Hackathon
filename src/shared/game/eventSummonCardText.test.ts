import assert from 'node:assert/strict';
import test from 'node:test';
import { CARDS, getCard, type CardId } from './cards.ts';
import { describeCard, describeCardSummon } from './describe.ts';
import { createCombatant } from './combatant.ts';
import { FIELD_OBJECTS, fieldObjectDamage, placeEffectOf, type PlaceEffect } from './fieldObjects.ts';

void test('each placement card uses the correct name in its tooltip and keeps the face compact', () => {
  for (const id of Object.keys(CARDS) as CardId[]) {
    const card = getCard(id);
    const placement = placeEffectOf(card);
    if (!placement) continue;
    const stats = describeCardSummon(card);
    if ('onEntry' in FIELD_OBJECTS[placement.object]) {
      assert.equal(stats, undefined);
      assert.match(describeCard(id)[0]!, /^Trap /);
      continue;
    }
    assert.equal(describeCard(id)[0], `Summon ${placement.count}`, id);
    assert.ok(!describeCard(id).some(line => /^(?:HP|Damage|Magic Damage|Blunt Damage) /u.test(line)), id);
    assert.equal(describeCard(id).find(line => line.startsWith('Trigger ')), stats?.description.split('\n').find(line => line.startsWith('Trigger ')), id);
    assert.equal(stats?.label, FIELD_OBJECTS[placement.object].name, id);
    assert.match(stats!.description, /^HP |^Trigger /u, id);
  }
  assert.deepEqual(describeCard('iceGolem'), ['Summon 1', 'Trigger 5', 'Wait 2']);
  assert.deepEqual(describeCard('rimeFamiliar'), ['Summon 1', 'Trigger 3']);
  assert.deepEqual(describeCard('shadeclutch'), ['Summon 1', 'Consume 3/3']);
  assert.deepEqual(describeCard('cinderHound', undefined, undefined, 1), ['Summon 1', 'Trigger 3', 'Consume 2/3']);
});

void test('tooltips preserve real HP, damage, and summon effects', () => {
  const player = { ...createCombatant(60, 60), borrowedStats: { magicPercent: 100, meleePercent: 100 } };
  const attackers = ['brambleFamiliar', 'cinderHound', 'lanternWhelp', 'sedgeSaint', 'colossus', 'shadeclutch', 'rimeFamiliar'] as const satisfies readonly PlaceEffect['object'][];
  for (const id of attackers) {
    const amount = fieldObjectDamage(id, player);
    assert.ok(describeCardSummon(getCard(id), player)?.description.includes(`Damage ${amount} per attack`), id);
  }
  assert.match(describeCardSummon(getCard('colossus'))!.description, /HP 54/);
  assert.match(describeCardSummon(getCard('rimeFamiliar'))!.description, /HP 12\nTrigger 3\nMagic Damage 2 per attack\nFrost 14 per hit/);
  assert.match(describeCardSummon(getCard('shadeclutch'))!.description, /HP 18[\s\S]*Guard 8[\s\S]*Disrupt 1/);
  assert.match(describeCardSummon(getCard('kilnWitness'))!.description, /HP 24[\s\S]*Guard 8[\s\S]*Lasts 3 turns/);
  assert.match(describeCardSummon(getCard('iceWall'))!.description, /Choose 3 open Frontline tiles/);
});
