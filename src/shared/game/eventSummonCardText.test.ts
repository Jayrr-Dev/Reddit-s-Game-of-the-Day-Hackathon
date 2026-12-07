import assert from 'node:assert/strict';
import test from 'node:test';
import { describeCard } from './describe.ts';
import { createCombatant } from './combatant.ts';
import { fieldObjectDamage, type PlaceEffect } from './fieldObjects.ts';

const textBySummon = {
  brambleFamiliar: ['Place 1', 'Trigger 6', 'Damage 8', 'Heal 10%/hit', 'Consume 3/3'],
  chapelSentinel: ['Place 1', 'Trigger 3', 'Guard 7/Trigger', 'Consume 3/3'],
  cinderHound: ['Place 1', 'Trigger 3', 'Damage 13', 'Burn 2', 'Consume 3/3'],
  kilnWitness: ['Place 1', 'HP 24', 'Guard 8/turn', 'Lasting 3', 'Consume 3/3'],
  lanternWhelp: ['Place 1', 'Trigger 3', 'Damage 9', 'Burn 3', 'Consume 3/3'],
  sedgeSaint: ['Place 1', 'HP 18', 'Damage 6', 'Poison 5 first hit', 'Consume 3/3'],
  colossus: ['Place 1', 'Trigger 5', 'Blunt Damage 13', 'Consume 3/3'],
} as const;

test('the seven Event summons show five compact rows or fewer, matching their current stats', () => {
  for (const card of Object.keys(textBySummon) as (keyof typeof textBySummon)[]) {
    const lines = describeCard(card);
    assert.deepEqual(lines, textBySummon[card], card);
    assert.ok(lines.length <= 5);
    assert.equal(describeCard(card, undefined, undefined, 1).at(-1), 'Consume 2/3');
  }
  assert.deepEqual(describeCard('iceGolem'), ['Place 1', 'Trigger 5', 'Frost 16', 'Wait 2']);
  assert.equal(describeCard('shadeclutch')[0], 'Summon Shadeclutch');
});

test('the compact text still reports live scaled damage for each attacking summon', () => {
  const player = { ...createCombatant(60, 60), borrowedStats: { magicPercent: 100, meleePercent: 100 } };
  const attackers = ['brambleFamiliar', 'cinderHound', 'lanternWhelp', 'sedgeSaint', 'colossus'] as const satisfies readonly PlaceEffect['object'][];
  for (const id of attackers) {
    const amount = fieldObjectDamage(id, player);
    assert.ok(describeCard(id, player).includes(`${id === 'colossus' ? 'Blunt ' : ''}Damage ${amount}`), id);
  }
});
