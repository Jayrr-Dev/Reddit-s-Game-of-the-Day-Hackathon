import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHeroUnit, endTurnSteps, openPlayerRound, startCombat } from './combat.ts';
import { addStatus, createCombatant, endOfTurnUpkeep, takeHit } from './combatant.ts';
import { isConquestVersion } from './conquestAreas.ts';
import { isEndlessBattleVersion } from './endless.ts';
import { hasParryDecay } from './parryDecay.ts';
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
  assert.doesNotMatch(STATUS_INFO.parry.description, /enemy gains|Pin/i);
  assert.equal(isCurseKeyword('Fatigue 5'), false);
  assert.equal(isCurseKeyword('Fatigue ALL 1'), true);
});

const parryFight = (parryDecay: boolean) =>
  startCombat({ hp: 999, maxHp: 999, deck: ['backhand', 'seerLance', 'cleave', 'weakeningGaze'],
    heroIds: ['grandGriffon'], might: 1, seed: 4, parryDecay });

void test('player Parry is available during enemy attacks, then loses one unused stack', () => {
  const fight = parryFight(true);
  const input = { ...fight, player: addStatus(fight.player, 'parry', 10) };
  const steps = endTurnSteps(input);
  const strike = steps.find(step => step.actorUid === fight.heroes[0]!.uid)!;
  assert.ok(strike.state.player.parryBlocks);
  assert.equal(strike.state.player.statuses.parry, 10 - strike.state.player.parryBlocks!);
  const round = steps.at(-1)!.state;
  assert.equal(round.player.statuses.parry, 9 - round.player.parryBlocks!);
  assert.equal(round.player.parryBlocks, strike.state.player.parryBlocks);
  assert.equal(openPlayerRound(fight).player.statuses.parry, 0);
});

void test('enemy Parry loses one after player actions without incurring Pin; older fights retain it', () => {
  for (const modern of [true, false]) {
    const fight = parryFight(modern);
    const enemy = addStatus(fight.heroes[0]!, 'parry', 3);
    const input = { ...fight, heroes: [enemy] };
    const end = endTurnSteps(input).at(-1)!.state.heroes[0]!;
    assert.equal(end.statuses.parry, modern ? 2 : 3);
    assert.equal(end.statuses.pin, 0);
    assert.equal(end.parryBlocks, undefined);
  }
});

void test('Parry decay stays out of older and already-issued ranked runs', () => {
  assert.ok(isConquestVersion(202) && isConquestVersion(203));
  assert.ok(isEndlessBattleVersion(62) && isEndlessBattleVersion(63));
  assert.equal(hasParryDecay({ dailyKey: '2026-12-10', conquestVersion: 202 }), false);
  assert.equal(hasParryDecay({ dailyKey: '2026-12-09', conquestVersion: 203, rankedDaily: true }), false);
  assert.equal(hasParryDecay({ dailyKey: '2026-12-10', conquestVersion: 203, rankedDaily: true }), true);
  assert.equal(hasParryDecay({ dailyKey: 'endless', currentEndlessParryDecay: true }), true);
  assert.match(STATUS_INFO.parry.description, /Lose \*\*1\*\* unused Parry/);
});
