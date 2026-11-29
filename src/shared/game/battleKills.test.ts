import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSandboxWith } from './sandbox.ts';
import { removeFallen, startPlayerTurn } from './combat.ts';
import { visibleTurnKills } from './battleKills.ts';

void test('kill count rises at the lethal beat without repeating on removal', () => {
  const battle = createSandboxWith(19, ['squire', 'squire'], true);
  const first = { ...battle, heroes: battle.heroes.map((unit, i) => i === 0 ? { ...unit, hp: 0 } : unit) };
  assert.equal(visibleTurnKills(battle), 0);
  assert.equal(visibleTurnKills(first), 1);
  const committed = removeFallen(first);
  assert.equal(visibleTurnKills(committed), 1);
  const second = { ...committed, heroes: committed.heroes.map(unit => ({ ...unit, hp: 0 })) };
  assert.equal(visibleTurnKills(second), 2);
  assert.equal(visibleTurnKills(removeFallen(second)), 2);
});

void test('a boss entering phase two does not increase the kill count', () => {
  const battle = createSandboxWith(19, ['cervielSword'], true);
  const downed = { ...battle, heroes: battle.heroes.map(unit => ({ ...unit, hp: 0 })) };
  assert.equal(visibleTurnKills(downed), 0);
  const phaseTwo = removeFallen(downed);
  assert.equal(phaseTwo.heroes[0]?.phase, 2);
  const defeated = { ...phaseTwo, heroes: phaseTwo.heroes.map(unit => ({ ...unit, hp: 0 })) };
  assert.equal(visibleTurnKills(defeated), 1);
});

void test('turn kills reset even though the battle total carries forward', () => {
  const battle = createSandboxWith(19, ['squire', 'squire'], true);
  const first = removeFallen({
    ...battle,
    heroes: battle.heroes.map((unit, index) => index === 0 ? { ...unit, hp: 0 } : unit),
  });
  assert.equal(visibleTurnKills(first), 1);
  const nextTurn = startPlayerTurn(first);
  assert.equal(nextTurn.slain, 1);
  assert.equal(visibleTurnKills(nextTurn), 0);
  const nextKill = { ...nextTurn, heroes: nextTurn.heroes.map(unit => ({ ...unit, hp: 0 })) };
  assert.equal(visibleTurnKills(nextKill), 1);
  assert.equal(removeFallen(nextKill).slain, 2);
});
