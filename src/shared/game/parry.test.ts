import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHeroUnit } from './combat.ts';
import { addStatus, createCombatant, endOfTurnUpkeep, takeHit } from './combatant.ts';
import { STATUS_INFO, describeParryRule, isCurseKeyword } from './describe.ts';

// --- FIXTURES ---
const villain = (parry: number) => addStatus(createCombatant(50, 50), 'parry', parry);
const hero = (parry: number) => addStatus(createHeroUnit('squire', 1, 1), 'parry', parry);

// --- VILLAIN PARRY ---
void test('Parry blocks a physical hit and costs the villain Fatigue 1', () => {
  const hit = takeHit(villain(2), 12, 'melee');
  assert.equal(hit.hp, 50);
  assert.equal(hit.statuses.parry, 1);
  assert.equal(hit.statuses.fatigue, 1);
  assert.equal(hit.parryBlocks, 1);
  const shot = takeHit(hit, 12, 'range');
  assert.equal(shot.hp, 50);
  assert.equal(shot.statuses.parry, 0);
  assert.equal(shot.statuses.fatigue, 2);
  // Out of stacks: the next blow lands.
  assert.equal(takeHit(shot, 12, 'melee').hp, 38);
});

void test('Parry ignores Magic, Curses and Penetrate', () => {
  assert.equal(takeHit(villain(1), 10, 'magic').statuses.parry, 1);
  assert.equal(takeHit(villain(1), 10, 'curse').statuses.parry, 1);
  const pierced = takeHit(villain(1), 10, 'melee', 'penetrate');
  assert.equal(pierced.hp, 40);
  assert.equal(pierced.statuses.parry, 1);
});

void test('Parry lasts until it is used', () => {
  assert.equal(endOfTurnUpkeep(villain(2)).statuses.parry, 2);
});

// --- HERO PARRY ---
void test('A hero that parries gains Pin 1 instead of Fatigue', () => {
  const unit = hero(1);
  const hit = takeHit(unit, 10, 'melee');
  assert.equal(hit.hp, unit.hp);
  assert.equal(hit.statuses.parry, 0);
  assert.equal(hit.statuses.pin, 1);
  assert.equal(hit.statuses.fatigue, 0);
});

// --- TOOLTIPS ---
void test('Parry tooltip scales with N; Fatigue is a keyword, not a Curse', () => {
  assert.match(describeParryRule('Parry 2')?.description ?? '', /Block \*\*2\*\* Physical Attacks/);
  assert.match(STATUS_INFO.parry.description, /Fatigue/);
  assert.equal(isCurseKeyword('Fatigue 5'), false);
  assert.equal(isCurseKeyword('Fatigue ALL 1'), true);
});
