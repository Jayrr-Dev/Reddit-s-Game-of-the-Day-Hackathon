import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceHeroBy, isAnchored, pullHero, pushHero } from './battlefield.ts';
import { endTurn, endTurnSteps, plannedHeroMove, startCombat } from './combat.ts';
import { CITY_OBSTACLES_CONQUEST_VERSION, SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION, isConquestVersion } from './conquestAreas.ts';
import { describeHeroIntent, describeHeroMoveList } from './describe.ts';
import { getHero, type HeroId } from './heroes.ts';
import { createSandboxWith } from './sandbox.ts';
import type { HeroRow } from './types.ts';

const indexOf = (heroId: HeroId, name: string) => {
  const index = getHero(heroId).moves.findIndex(move => move.name === name);
  assert.ok(index >= 0, name);
  return index;
};
const grapeshot = indexOf('dwarfCannon', 'Grapeshot');

function fight(heroId: HeroId, moveIndex = grapeshot, row: HeroRow = 'front', siegeCloseKnockback = true) {
  const state = startCombat({
    hp: 800, maxHp: 800, deck: ['backhand'], heroIds: [heroId], seed: 9, might: 1,
    boltReloads: true, siegeCloseKnockback,
  });
  return { ...state, heroes: [{ ...state.heroes[0]!, row, col: 1, moveIndex }] };
}

const intentOf = (state: ReturnType<typeof fight>) =>
  describeHeroIntent(state.heroes[0]!, state.heroes, 0, state.player);
const shoves = (state: ReturnType<typeof fight>) => intentOf(state).intents.filter(part => part.kind === 'knockBack');

void test('Dwarf Cannon telegraphs Repel, a standalone two-line shove only at Frontline', () => {
  const ready = fight('dwarfCannon');
  const intent = intentOf(ready);
  assert.equal(intent.name, 'Repel');
  assert.deepEqual(intent.intents.map(part => [part.kind, part.text]), [['knockBack', '2']]);
  assert.equal(ready.forcedMovement, undefined);
  const steps = endTurnSteps(ready);
  const ownMoves = steps.filter(step => step.actorUid === ready.heroes[0]!.uid && step.move);
  assert.deepEqual(ownMoves.map(step => step.move?.name), ['Repel']);
  assert.equal(ownMoves[0]?.attackType, null);
  const resolved = steps.at(-1)!.state;
  assert.equal(resolved.player.hp, ready.player.hp);
  assert.equal(resolved.forcedMovement?.distance, 2);
  assert.equal(resolved.heroes[0]!.row, 'horizon');
  assert.equal(resolved.heroes[0]!.col, ready.heroes[0]!.col);
  assert.equal(plannedHeroMove(resolved.heroes[0]!, resolved.heroes)?.move.name, 'Reload');
  assert.ok(endTurnSteps(resolved).some(step => step.move?.name === 'Reload' && step.attackType === null));
  const reloaded = endTurn(resolved);
  assert.equal(reloaded.forcedMovement?.count, resolved.forcedMovement?.count);
  assert.equal(intentOf(reloaded).name, 'Cannon Fire');

  for (const row of ['back', 'horizon'] as const) {
    const ranged = fight('dwarfCannon', grapeshot, row);
    assert.equal(intentOf(ranged).name, 'Grapeshot');
    assert.deepEqual(shoves(ranged), []);
    const sprayed = endTurn(ranged);
    assert.ok(sprayed.player.hp < ranged.player.hp);
    assert.equal(sprayed.forcedMovement, undefined);
  }
});

void test('Repel preserves targeting, Frozen, Anchored and the old Cannon rotation', () => {
  const ready = fight('dwarfCannon');
  const hidden = { ...ready, player: {
    ...ready.player, statuses: { ...ready.player.statuses, cloak: 2 },
  } };
  assert.equal(endTurn(hidden).forcedMovement, undefined);
  const frozen = { ...ready, heroes: [{ ...ready.heroes[0]!, frozenTurns: 1 }] };
  assert.equal(endTurn(frozen).forcedMovement, undefined);

  const bracket = ready.heroes[0]!;
  assert.ok(isAnchored(bracket));
  const distant = fight('dwarfCannon', grapeshot, 'back');
  assert.equal(advanceHeroBy(distant.heroes, distant.heroes[0]!, 1)[0], distant.heroes[0]);
  assert.equal(pullHero(distant.heroes, distant.heroes[0]!.uid, 1)[0], distant.heroes[0]);
  assert.equal(pushHero(ready.heroes, bracket.uid, 1)[0], bracket);

  const older = fight('dwarfCannon', grapeshot, 'front', false);
  assert.equal(intentOf(older).name, 'Grapeshot');
  assert.equal(shoves(older).length, 0);
  assert.equal(endTurn(older).forcedMovement, undefined);
  assert.equal(intentOf(fight('dwarfCannon', 1)).name, 'Reload');
  assert.deepEqual(shoves(fight('dwarfCannon', 0, 'front')).map(part => part.text), ['2']);
});

void test('Ballista keeps Siege Bolt Knockback 2 and Heavy Bolt Knockback 1 and Piercing Bolt Penetrate with Knockback 2', () => {
  for (const enabled of [true, false]) {
    const siege = fight('ballista', indexOf('ballista', 'Siege Bolt'), 'front', enabled);
    assert.equal(intentOf(siege).name, 'Siege Bolt');
    assert.deepEqual(shoves(siege).map(part => part.text), ['2']);
    assert.equal(endTurn(siege).forcedMovement?.distance, 2);

    const heavy = fight('ballista', indexOf('ballista', 'Heavy Bolt'), 'back', enabled);
    assert.equal(intentOf(heavy).name, 'Heavy Bolt');
    assert.deepEqual(shoves(heavy).map(part => part.text), ['1']);
    assert.equal(endTurn(heavy).forcedMovement?.distance, 1);

    const piercing = fight('ballista', indexOf('ballista', 'Piercing Bolt'), 'front', enabled);
    assert.equal(intentOf(piercing).name, 'Piercing Bolt');
    assert.deepEqual(shoves(piercing).map(part => part.text), ['2']);
    const armored = { ...piercing, player: { ...piercing.player, statuses: { ...piercing.player.statuses, armor: 20 } } };
    const hit = endTurn(armored);
    assert.ok(hit.player.hp < armored.player.hp, 'Penetrate ignores Armor');
    assert.equal(hit.forcedMovement?.distance, 2);
  }
  const list = describeHeroMoveList('ballista');
  assert.ok(!list.some(move => move.name === 'Fire Bolt'));
  assert.ok(!list.some(move => move.name === 'Repel'));
  assert.equal(intentOf(fight('ballista', 3)).name, 'Winch Back');
  assert.deepEqual(shoves(fight('archer', 0)), []);
  assert.deepEqual(shoves(fight('dwarfMusketeer', 0)), []);
});

void test('the Training entry point opts in and move inspection names the range requirement', () => {
  const train = createSandboxWith(9, ['dwarfCannon']);
  assert.equal(train.heroes[0]?.siegeCloseKnockback, true);
  const moves = describeHeroMoveList('dwarfCannon');
  const repel = moves.find(move => move.name === 'Repel');
  assert.match(repel?.intents[0]?.label ?? '', /Frontline only.*Grapeshot.*2 lines/);
  assert.ok(!moves.find(move => move.name === 'Grapeshot')?.intents.some(part => part.kind === 'knockBack'));
  assert.ok(isConquestVersion(CITY_OBSTACLES_CONQUEST_VERSION));
  assert.ok(isConquestVersion(SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION));
});
