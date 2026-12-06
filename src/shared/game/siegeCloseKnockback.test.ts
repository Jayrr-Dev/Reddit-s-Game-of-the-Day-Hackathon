import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceHeroBy, isAnchored, pullHero, pushHero } from './battlefield.ts';
import { endTurn, endTurnSteps, plannedHeroMove, startCombat } from './combat.ts';
import { CITY_OBSTACLES_CONQUEST_VERSION, SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION, isConquestVersion } from './conquestAreas.ts';
import { describeHeroIntent, describeHeroMoveList } from './describe.ts';
import type { HeroId } from './heroes.ts';
import { createSandboxWith } from './sandbox.ts';
import type { HeroRow } from './types.ts';

const cases = [
  { heroId: 'ballista', moveIndex: 2, attack: 'Fire Bolt', after: 'Reload' },
  { heroId: 'dwarfCannon', moveIndex: 2, attack: 'Grapeshot', after: 'Reload' },
] as const;

function fight(heroId: HeroId, moveIndex = 2, row: HeroRow = 'front', siegeCloseKnockback = true) {
  const state = startCombat({
    hp: 800, maxHp: 800, deck: ['backhand'], heroIds: [heroId], seed: 9, might: 1,
    boltReloads: true, siegeCloseKnockback,
  });
  return { ...state, heroes: [{ ...state.heroes[0]!, row, col: 1, moveIndex }] };
}

const intentOf = (state: ReturnType<typeof fight>) =>
  describeHeroIntent(state.heroes[0]!, state.heroes, 0, state.player);
const shoves = (state: ReturnType<typeof fight>) => intentOf(state).intents.filter(part => part.kind === 'knockBack');

for (const { heroId, moveIndex, attack, after } of cases) {
  void test(heroId + ' has a telegraphed one-line shove on its marked attack, only at Frontline', () => {
    for (const row of ['front', 'back', 'horizon'] as const) {
      const ready = fight(heroId, moveIndex, row);
      const before = intentOf(ready);
      assert.equal(before.name, attack);
      assert.deepEqual(shoves(ready).map(part => part.text), row === 'front' ? ['1'] : []);
      assert.equal(ready.forcedMovement, undefined);
      const resolved = endTurn(ready);
      assert.equal(resolved.forcedMovement?.distance, row === 'front' ? 1 : undefined, row);
      assert.equal(resolved.heroes[0]!.row, row === 'front' ? 'back' : row);
      assert.equal(resolved.heroes[0]!.col, ready.heroes[0]!.col);
      assert.equal(plannedHeroMove(resolved.heroes[0]!, resolved.heroes)?.move.name, after);
      const reloaded = endTurn(resolved);
      assert.equal(reloaded.forcedMovement?.count, resolved.forcedMovement?.count);
      assert.ok(endTurnSteps(resolved).some(step => step.move?.name === 'Reload' && step.attackType === null));
    }
  });

  void test(heroId + ' keeps normal defenses, Anchored and the old signed-turn attack', () => {
    const ready = fight(heroId, moveIndex);
    const hidden = { ...ready, player: {
      ...ready.player, statuses: { ...ready.player.statuses, cloak: 2 },
    } };
    assert.equal(endTurn(hidden).forcedMovement, undefined);
    assert.equal(endTurn(hidden).player.hp, ready.player.hp);
    const warded = { ...ready, player: {
      ...ready.player, statuses: { ...ready.player.statuses, invincible: 8 },
    } };
    assert.equal(endTurn(warded).forcedMovement, undefined);
    assert.equal(endTurn(warded).player.hp, ready.player.hp);
    const frozen = { ...ready, heroes: [{ ...ready.heroes[0]!, frozenTurns: 1 }] };
    assert.equal(endTurn(frozen).forcedMovement, undefined);
    const bracket = ready.heroes[0]!;
    assert.ok(isAnchored(bracket));
    const distant = fight(heroId, moveIndex, 'back');
    assert.equal(advanceHeroBy(distant.heroes, distant.heroes[0]!, 1)[0], distant.heroes[0]);
    assert.equal(pullHero(distant.heroes, distant.heroes[0]!.uid, 1)[0], distant.heroes[0]);
    assert.equal(pullHero(ready.heroes, bracket.uid, 1)[0], bracket);
    assert.equal(pushHero(ready.heroes, bracket.uid, 1)[0], bracket);
    const older = fight(heroId, moveIndex, 'front', false);
    assert.equal(intentOf(older).name, attack);
    assert.equal(shoves(older).length, 0);
    assert.equal(endTurn(older).forcedMovement, undefined);
  });
}

void test('authored knockback, support actions and nonsiege attacks are unchanged', () => {
  assert.deepEqual(shoves(fight('ballista', 0, 'back')).map(part => part.text), ['1']);
  assert.deepEqual(shoves(fight('dwarfCannon', 0, 'front')).map(part => part.text), ['2']);
  assert.deepEqual(shoves(fight('ballista', 3)), []);
  assert.equal(intentOf(fight('ballista', 3)).name, 'Winch Back');
  assert.equal(intentOf(fight('dwarfCannon', 1)).name, 'Reload');
  assert.deepEqual(shoves(fight('archer', 0)), []);
  assert.deepEqual(shoves(fight('dwarfMusketeer', 0)), []);
});

void test('the Training entry point opts in and move inspection names the range requirement', () => {
  for (const { heroId, attack } of cases) {
    const training = createSandboxWith(9, [heroId]);
    assert.equal(training.heroes[0]?.siegeCloseKnockback, true);
    const move = describeHeroMoveList(heroId).find(candidate => candidate.name === attack);
    assert.match(move?.intents.find(part => part.kind === 'knockBack')?.label ?? '', /Frontline/);
  }
  assert.ok(isConquestVersion(CITY_OBSTACLES_CONQUEST_VERSION));
  assert.ok(isConquestVersion(SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION));
});
