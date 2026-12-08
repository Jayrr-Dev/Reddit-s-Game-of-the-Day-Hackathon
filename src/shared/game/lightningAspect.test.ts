import assert from 'node:assert/strict';
import test from 'node:test';
import { createCombatant } from './combatant.ts';
import { endTurn, endTurnSteps, passivesOf, playCard, startCombat } from './combat.ts';
import { isConquestVersion } from './conquestAreas.ts';
import { isEndlessBattleVersion } from './endless.ts';
import { LIGHTNING_ASPECT_CONQUEST_VERSION, LIGHTNING_ASPECT_ENDLESS_VERSION, hasLightningAspect, lightningAspectGuard } from './lightningAspect.ts';
import { createSandboxWith } from './sandbox.ts';

const setup = (lightningAspect = true, moveIndex = 4) => {
  const fight = startCombat({ hp: 500, maxHp: 500, seed: 3, deck: ['backhand'], heroIds: ['grandGriffon'], might: 1, lightningAspect, rioAirKit: true });
  return { ...fight, heroes: [{ ...fight.heroes[0]!, moveIndex }] };
};

void test('Smite returns half the actual Shock HP damage rounded down after mitigation', () => {
  const before = setup();
  const smite = { ...before, player: { ...before.player, guard: 1, statuses: { ...before.player.statuses, brace: 2, shock: 5 } } };
  const settled = endTurn(smite);
  assert.equal(smite.player.hp - settled.player.hp, 9);
  assert.equal(settled.heroes[0]?.guard, 4);
  const invincible = endTurn({ ...smite, player: { ...smite.player, statuses: { ...smite.player.statuses, invincible: 1 } } });
  assert.equal(invincible.player.hp, smite.player.hp);
  assert.equal(invincible.heroes[0]?.guard, 0);
  const whollyGuarded = endTurn({ ...smite, player: { ...smite.player, guard: 20 } });
  assert.equal(whollyGuarded.player.hp, smite.player.hp);
  assert.equal(whollyGuarded.heroes[0]?.guard, 0);
  const old = endTurn({ ...smite, heroes: setup(false).heroes });
  assert.equal(old.player.hp, settled.player.hp);
  assert.equal(old.heroes[0]?.guard, 0);
});

void test('plain physical damage and a non-damaging Shock application grant no extra Guard', () => {
  const melee = setup(true, 0);
  const swiped = endTurn(melee);
  assert.ok(melee.player.hp > swiped.player.hp);
  assert.equal(swiped.heroes[0]?.guard, 0);
  const wings = endTurn(setup(true, 5));
  assert.equal(wings.player.statuses.shock, 4);
  assert.equal(wings.heroes[0]?.guard, 18);
});

void test('a Twin Lightning bolt only grants Guard if its Shock application bursts', () => {
  const initial = setup(true, 2);
  const ranged = { ...initial, heroes: [{ ...initial.heroes[0]!, statuses: { ...initial.heroes[0]!.statuses, aloft: 3 },
    rioTwinLightning: { turns: 2, castTurn: 0 } }] };
  const quiet = endTurnSteps(ranged).find(step => step.rioAirCue?.kind === 'bolt')!;
  assert.equal(quiet.state.heroes[0]?.guard, 0);
  const twoHits = { ...ranged, heroes: [{ ...ranged.heroes[0]!, hp: 40 }] };
  const bolts = endTurnSteps(twoHits).filter(step => step.rioAirCue?.kind === 'bolt');
  assert.deepEqual(bolts.map(step => step.state.player.shockDamageTaken ?? 0), [0, 16]);
  assert.deepEqual(bolts.map(step => step.state.heroes[0]?.guard), [0, 8]);
});

void test('the player setting off Shock on Rio never grants him Guard', () => {
  const fight = setup();
  const [rio] = fight.heroes;
  const primed = { ...fight, energy: 9, hand: ['staticCharge'] as const,
    heroes: [{ ...rio!, shockHits: 2, statuses: { ...rio!.statuses, shock: 2 } }] };
  const cast = playCard({ ...primed, hand: [...primed.hand] }, 0, rio!.uid).heroes[0]!;
  assert.equal(cast.shockBursts, 1);
  assert.ok((cast.shockDamageTaken ?? 0) > 0);
  assert.equal(cast.guard, 0);
});

void test('direct Lightning counts as actual HP damage, not all damage sources or overkill', () => {
  const before = createCombatant(21, 50);
  const nick = { ...before, hp: 14, damageTaken: 7 };
  assert.equal(lightningAspectGuard(before, nick, true), 3);
  assert.equal(lightningAspectGuard(before, nick), 0);
  assert.equal(lightningAspectGuard(before, { ...before, hp: 0, damageTaken: 150 }, true), 10);
});

void test('Training shows the inspectable passive; older signed versions and the issued Daily do not gain it', () => {
  assert.ok(passivesOf(createSandboxWith(5, ['grandGriffon']).heroes[0]!).includes('lightningAspect'));
  assert.ok(!passivesOf(setup(false).heroes[0]!).includes('lightningAspect'));
  assert.ok(isConquestVersion(LIGHTNING_ASPECT_CONQUEST_VERSION - 1));
  assert.ok(isConquestVersion(LIGHTNING_ASPECT_CONQUEST_VERSION));
  assert.ok(isEndlessBattleVersion(LIGHTNING_ASPECT_ENDLESS_VERSION - 1));
  assert.ok(isEndlessBattleVersion(LIGHTNING_ASPECT_ENDLESS_VERSION));
  assert.equal(hasLightningAspect({ dailyKey: '2026-12-08', conquestVersion: LIGHTNING_ASPECT_CONQUEST_VERSION, rankedDaily: true }), false);
  assert.equal(hasLightningAspect({ dailyKey: '2026-12-09', conquestVersion: LIGHTNING_ASPECT_CONQUEST_VERSION, rankedDaily: true }), true);
});
