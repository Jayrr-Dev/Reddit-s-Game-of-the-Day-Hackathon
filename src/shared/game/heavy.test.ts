import assert from 'node:assert/strict';
import { test } from 'node:test';
import { heavyOf, pullHero, pushHero } from './battlefield.ts';
import { displaceHero, endTurnSteps, heroAttackOf, startCombat } from './combat.ts';
import { getHero } from './heroes.ts';
import { loseHp, takeDamage } from './combatant.ts';
import { describeHeroIntent } from './describe.ts';
import type { CombatState, HeroUnit } from './types.ts';
import { canMove, move, movementBlockReason } from './movement.ts';

const slothSignatureIndex = () => getHero('sloth').moves.findIndex(move => move.name === 'Adamantium Inertia');

const battle = (id: 'paladin' | 'sloth' | 'archmage' | 'squire') => startCombat({
  hp: 250, maxHp: 250, deck: ['backhand'], heroIds: [id], might: 1, seed: 19, formation: 'furthest',
});

void test('Heavy 1 reduces forced movement once per effect without affecting lighter units', () => {
  const heavy = { ...battle('paladin').heroes[0]!, row: 'front' as const, col: 0 };
  const light = { ...battle('squire').heroes[0]!, row: 'front' as const, col: 0 };
  assert.equal(heavyOf(heavy), 1);
  assert.equal(heavyOf(light), 0);
  assert.equal(pushHero([light], light.uid, 1)[0]?.row, 'back');
  assert.equal(pushHero([heavy], heavy.uid, 1)[0]?.row, 'front');
  assert.equal(pushHero([heavy], heavy.uid, 2)[0]?.row, 'back');
  const rear = { ...heavy, row: 'horizon' as const };
  assert.equal(pullHero([rear], rear.uid, 2)[0]?.row, 'back');
  const current = { ...battle('paladin'), heroes: [heavy] };
  assert.equal(displaceHero(current, heavy.uid), current);
  assert.notEqual(displaceHero(current, heavy.uid, 2), current);
});

void test('Sloth starts on the Frontline with Heavy 2 and Armor 5, and casts Basalt Cage for Pin 3', () => {
  const current = battle('sloth');
  const sloth = current.heroes[0]!;
  assert.equal(sloth.row, 'front');
  assert.equal(heavyOf(sloth), 2);
  assert.equal(getHero('sloth').armor, 5);
  assert.equal(pushHero([sloth], sloth.uid, 2)[0]?.row, 'front');
  assert.equal(pushHero([sloth], sloth.uid, 3)[0]?.row, 'back');
  const cageIndex = getHero('sloth').moves.findIndex(move => move.name === 'Basalt Cage');
  assert.ok(cageIndex >= 0);
  const step = endTurnSteps({ ...current, heroes: [{ ...sloth, moveIndex: cageIndex }] }).find(step => step.move?.name === 'Basalt Cage');
  assert.ok(step);
  assert.equal(step.state.player.statuses.pin, 3);
  assert.equal(heavyOf(battle('archmage').heroes[0]!), 0);
});

void test('Sloth resists Knockback but cannot block an unpinned Backstep', () => {
  const current = battle('sloth');
  const sloth = current.heroes[0]!;
  assert.equal(pushHero([sloth], sloth.uid, 1)[0]?.row, 'front');
  assert.equal(canMove(current, 'backStep'), true);
  const stepped = move(current, 'backStep');
  assert.equal(stepped.heroes[0]?.row, 'back');
  assert.equal(stepped.player.statuses.reflex, 1);
  const pinned = { ...current, player: { ...current.player, statuses: { ...current.player.statuses, pin: 3 } } };
  assert.equal(canMove(pinned, 'backStep'), false);
  assert.match(movementBlockReason(pinned, 'backStep') ?? '', /Pinned/);
});

void test('Heavy Hitting previews and deals 25% of remaining Guard as bonus damage', () => {
  const current = battle('sloth');
  const sloth = current.heroes[0]!;
  const moves = getHero('sloth').moves;
  const index = moves.findIndex(move => move.name === 'Heavy Drag');
  const hit = moves[index]!.effects.find(effect => effect.kind === 'attack')!;
  const base = heroAttackOf(sloth, hit).perHit;
  for (const [guard, expected] of [[0, 0], [19, 4], [20, 5], [8, 2]] as const) {
    const actor = { ...sloth, guard, moveIndex: index };
    assert.equal(heroAttackOf(actor, hit).perHit, base + expected);
    const step = endTurnSteps({ ...current, heroes: [actor] }).find(step => step.move?.name === 'Heavy Drag');
    assert.ok(step);
    assert.equal(current.player.hp - step.state.player.hp, base + expected);
    assert.equal(step.state.heroes[0]?.guard, 0);
  }
});

void test('Adamantium Inertia doubles a record turn’s HP loss and shatters remaining Guard', () => {
  const current = battle('sloth');
  const sloth = current.heroes[0]!;
  const damaged = loseHp(loseHp(sloth, 30), 19);
  const blocked = takeDamage({ ...damaged, guard: 4 }, 4);
  assert.equal(blocked.damageTaken, 49, 'fully blocked damage adds nothing to the total');
  const actor = { ...blocked, moveIndex: slothSignatureIndex() };
  const seeded = { ...current, heroes: [actor] };
  assert.equal(describeHeroIntent(actor, [actor]).intents[0]?.text, '98');
  const gathered = endTurnSteps(seeded);
  const cast = gathered.find(step => step.move?.name === 'Adamantium Inertia');
  assert.equal(cast?.state.heroes[0]?.guard, 98);
  assert.equal(cast?.state.player.hp, current.player.hp);
  assert.ok(!gathered.some(step => step.move?.name === 'Adamantium Inertia: Shatter'));

  const turn = gathered.at(-1)!.state;
  const banked = turn.heroes[0]!;
  assert.equal(banked.inertiaDamageRecord, 49);
  assert.equal(banked.inertiaDamageStart, 49);
  assert.equal(banked.inertiaDamageLocked, undefined);
  for (const [spent, expected] of [[0, 196], [8, 180], [98, 0]] as const) {
    const afterHits = takeDamage(banked, spent);
    if (spent === 98) {
      assert.equal(afterHits.stunTurns, 1);
      const preview = describeHeroIntent(afterHits, [afterHits]);
      assert.deepEqual([preview.name, preview.intents[0]?.kind, preview.intents[0]?.text], ['Stunned', 'stun', '1']);
      const steps = endTurnSteps({ ...turn, heroes: [afterHits] });
      assert.ok(steps.some(step => step.move?.name === 'Stunned'));
      assert.ok(!steps.some(step => step.move?.name === 'Adamantium Inertia: Shatter'));
      const resumed = steps.at(-1)!.state;
      assert.equal(resumed.player.hp, turn.player.hp);
      assert.equal(resumed.heroes[0]?.stunTurns, undefined);
      assert.equal(resumed.heroes[0]?.inertiaReady, undefined);
      assert.ok(!endTurnSteps(resumed).some(step => step.move?.name === 'Stunned'));
      continue;
    }
    assert.equal(afterHits.stunTurns, undefined);
    const preview = describeHeroIntent(afterHits, [afterHits]);
    assert.equal(preview.name, 'Adamantium Inertia: Shatter');
    assert.equal(preview.intents[0]?.text, String(expected));
    const burst = endTurnSteps({ ...turn, heroes: [afterHits] }).find(step => step.move?.name === 'Adamantium Inertia: Shatter');
    assert.ok(burst);
    assert.equal(turn.player.hp - burst.state.player.hp, expected);
    assert.equal(burst.state.heroes[0]?.guard, 0);
    assert.equal(burst.state.heroes[0]?.statuses.armor, 5);
    assert.equal(burst.state.heroes[0]?.inertiaReady, undefined);
  }
});

void test('Adamantium Inertia waits for its rotation slot and uses the highest single-turn HP loss so far', () => {
  const current = battle('sloth');
  const sloth = current.heroes[0]!;
  const hit = loseHp(sloth, 60);
  const early = endTurnSteps({ ...current, heroes: [hit] });
  assert.ok(early.some(step => step.move?.name === 'Basalt Layer'));
  assert.ok(!early.some(step => step.move?.name === 'Adamantium Inertia'));
  const next = early.at(-1)!.state;
  assert.equal(next.heroes[0]?.inertiaDamageRecord, 60);
  for (const [loss, guard] of [[0, 120], [40, 120], [60, 120], [65, 130]] as const) {
    const actor: HeroUnit = loseHp({ ...next.heroes[0]!, guard: 0, moveIndex: slothSignatureIndex() }, loss);
    const intent = describeHeroIntent(actor, [actor]);
    assert.equal(intent.name, 'Adamantium Inertia');
    assert.deepEqual([intent.intents[0]?.text, intent.intents[0]?.label], [String(guard), 'Guard']);
    const cast = endTurnSteps({ ...next, heroes: [actor] }).find(step => step.move?.name === 'Adamantium Inertia');
    assert.equal(cast?.state.heroes[0]?.guard, guard);
  }
});

void test('Adamantium Inertia halves Shatter damage per row after the windup', () => {
  const current = battle('sloth');
  const damaged = loseHp({ ...current.heroes[0]!, moveIndex: slothSignatureIndex() }, 50);
  const turn = endTurnSteps({ ...current, heroes: [damaged] }).at(-1)!.state;
  const sloth = turn.heroes[0]!;
  assert.equal(sloth.guard, 100);
  const retreated = move(turn, 'backStep');
  assert.equal(retreated.heroes[0]?.row, 'back');
  const cases: [CombatState, number][] = [[turn, 200], [retreated, 100],
    [{ ...turn, heroes: [{ ...sloth, row: 'horizon' }] }, 50]];
  for (const [state, expected] of cases) {
    const actor = state.heroes[0]!;
    assert.equal(describeHeroIntent(actor, [actor]).intents[0]?.text, String(expected));
    const shatter = endTurnSteps(state).find(step => step.move?.name === 'Adamantium Inertia: Shatter');
    assert.ok(shatter);
    assert.equal(state.player.hp - shatter.state.player.hp, expected);
    assert.equal(shatter.state.heroes[0]?.guard, 0);
  }
});
