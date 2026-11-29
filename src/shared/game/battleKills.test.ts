import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSandboxWith } from './sandbox.ts';
import { removeFallen } from './combat.ts';
import { visibleBattleKills } from './battleKills.ts';

void test('kill count rises at the lethal beat without repeating on removal', () => {
  const battle = createSandboxWith(19, ['squire', 'squire'], true);
  const first = { ...battle, heroes: battle.heroes.map((unit, i) => i === 0 ? { ...unit, hp: 0 } : unit) };
  assert.equal(visibleBattleKills(battle), 0);
  assert.equal(visibleBattleKills(first), 1);
  const committed = removeFallen(first);
  assert.equal(visibleBattleKills(committed), 1);
  const second = { ...committed, heroes: committed.heroes.map(unit => ({ ...unit, hp: 0 })) };
  assert.equal(visibleBattleKills(second), 2);
  assert.equal(visibleBattleKills(removeFallen(second)), 2);
});

void test('a boss entering phase two does not increase the kill count', () => {
  const battle = createSandboxWith(19, ['cervielSword'], true);
  const downed = { ...battle, heroes: battle.heroes.map(unit => ({ ...unit, hp: 0 })) };
  assert.equal(visibleBattleKills(downed), 0);
  const phaseTwo = removeFallen(downed);
  assert.equal(phaseTwo.heroes[0]?.phase, 2);
  const defeated = { ...phaseTwo, heroes: phaseTwo.heroes.map(unit => ({ ...unit, hp: 0 })) };
  assert.equal(visibleBattleKills(defeated), 1);
});
