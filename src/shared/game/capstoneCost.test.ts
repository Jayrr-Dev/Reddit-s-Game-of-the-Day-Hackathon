import assert from 'node:assert/strict';
import test from 'node:test';
import { createCharacter, restoreCharacter } from './character.ts';
import { CAPSTONE_COST_CONQUEST_VERSION, OVERBURDEN_CONQUEST_VERSION } from './conquestAreas.ts';
import { CAPSTONE_COST_ENDLESS_VERSION, createEndless, FORTIFY_ENDLESS_VERSION, isEndlessBattleVersion } from './endless.ts';
import { defaultBuild, profileBaseRun, replayProfileEdits } from './playerBuild.ts';
import { createRun, type RunAction } from './run.ts';
import { priceNewProfilePurchases } from './skillRespec.ts';
import { buySkill, planSkillPath, skillCost, skillPointsEarned, skillPointsLeft, skillPurchases } from './skills.ts';

const left = { branch: 0, tier: 3, slot: 0 };
const newChar = { ...createCharacter(), level: 40, fivePointCapstones: true as const };
const parents = skillPurchases(newChar, left).steps.slice(0, -1);

void test('both final nodes of every path cost five, but entry and intermediate ranks do not change', () => {
  assert.deepEqual([0, 1, 2, 3].map(tier => skillCost(tier, newChar)), [3, 1, 1, 5]);
  for (let branch = 0; branch < 5; branch++) {
    for (const slot of [0, 1]) {
      const pick = { branch, tier: 3, slot };
      const choices = skillPurchases(newChar, pick);
      assert.equal(choices.message, 'Spend 18 skill points');
      const spent = choices.steps.reduce(buySkill, newChar);
      assert.equal(skillPointsLeft(spent), 22);
      assert.equal(restoreCharacter(spent).skillPicks?.at(-1)?.paidCapstonePrice, 5);
      assert.equal(planSkillPath(spent, pick).message, 'Refund 5 skill points');
    }
  }
  const ready = parents.reduce(buySkill, newChar);
  assert.equal(skillPurchases({ ...ready, level: 17 }, left).message, 'Requires 5 skill points');
  assert.equal(skillPointsLeft(buySkill({ ...ready, level: 18 }, left)), 0);
});

void test('legacy profile ranks stay owned at their original price and new purchases replay at five', () => {
  const profile = profileBaseRun('2026-12-08', { wins: 0, shopRings: [] });
  const start = { ...profile, character: { ...profile.character, level: 40 } };
  const prereqs: RunAction[] = parents.map(pick => ({ type: 'buySkill', pick }));
  const oldBuild = { ...defaultBuild(), character: [...prereqs, { type: 'buySkill', pick: left }] as RunAction[] };
  const old = replayProfileEdits(start, oldBuild.character).character;
  assert.equal(old.skillPicks?.at(-1)?.tier, 3);
  assert.equal(old.skillPicks?.at(-1)?.paidCapstonePrice, undefined);
  assert.equal(skillPointsLeft(old), 6);
  assert.equal(planSkillPath(old, left).message, 'Refund 1 skill point');
  const priced = priceNewProfilePurchases({ ...oldBuild, character: prereqs }, oldBuild);
  const updated = replayProfileEdits(start, priced.character).character;
  assert.equal(updated.skillPicks?.at(-1)?.paidCapstonePrice, 5);
  assert.equal(skillPointsLeft(updated), 2);
  const tampered = priceNewProfilePurchases(priced, oldBuild);
  assert.deepEqual(tampered.character, priced.character, 'an old client cannot remove the recorded price');
});

void test('active story and Endless versions keep their original skill purchase rules', () => {
  const story = (version: typeof CAPSTONE_COST_CONQUEST_VERSION | typeof OVERBURDEN_CONQUEST_VERSION) =>
    createRun('test', undefined, 0, 0, [], undefined, undefined, undefined, false, version).character;
  assert.equal(skillCost(3, story(OVERBURDEN_CONQUEST_VERSION)), 1);
  assert.equal(skillCost(3, story(CAPSTONE_COST_CONQUEST_VERSION)), 5);
  assert.ok([41, 42, 43, 44].every(isEndlessBattleVersion));
  assert.equal(skillCost(3, createEndless('test', undefined, FORTIFY_ENDLESS_VERSION).character), 1);
  assert.equal(skillCost(3, createEndless('test', undefined, CAPSTONE_COST_ENDLESS_VERSION).character), 5);
  assert.equal(skillCost(3, restoreCharacter(undefined, true)), 5);
});

void test('doubling skill point income preserves odd levels by applying the rate before rounding', () => {
  assert.equal(skillPointsEarned({ level: 5, halfSkillPoints: true }), 2);
  assert.equal(skillPointsEarned({ level: 5, halfSkillPoints: true, doubleSkillPoints: true }), 5);
  assert.equal(skillPointsEarned({ level: 5, doubleSkillPoints: true }), 10);
});
