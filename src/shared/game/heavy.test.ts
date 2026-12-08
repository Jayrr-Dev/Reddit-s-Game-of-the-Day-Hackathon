import assert from 'node:assert/strict';
import { test } from 'node:test';
import { heavyOf, pullHero, pushHero } from './battlefield.ts';
import { displaceHero, endTurnSteps, heroAttackOf, startCombat } from './combat.ts';
import { getHero } from './heroes.ts';
import { cleanseOne, consumeAllAfflictions, endOfTurnUpkeep, loseHp, takeDamage } from './combatant.ts';
import { describeHeroIntent } from './describe.ts';
import type { CombatState, HeroUnit } from './types.ts';
import { canMove, move, movementBlockReason } from './movement.ts';

const slothSignatureIndex = () => getHero('sloth').moves.findIndex(move => move.name === 'Adamantium Inertia');

const battle = (id: 'paladin' | 'sloth' | 'archmage' | 'squire' | 'holyKing' | 'kingsHandTyrell') => startCombat({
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
  assert.equal(step.state.player.basaltCageTurns, 3);
  let pinned = step.state.player;
  for (const remaining of [2, 1, 0]) {
    pinned = endOfTurnUpkeep(pinned);
    assert.equal(pinned.statuses.pin, remaining);
    assert.equal(pinned.basaltCageTurns ?? 0, remaining);
  }
  assert.equal(consumeAllAfflictions(step.state.player).basaltCageTurns, undefined);
  assert.equal(cleanseOne(step.state.player, step.state.rng)[0].basaltCageTurns, undefined);
  assert.equal(heavyOf(battle('archmage').heroes[0]!), 0);
});

void test('Sloth resists Knockback but cannot block an unpinned Backstep', () => {
  const current = battle('sloth');
  const sloth = current.heroes[0]!;
  assert.equal(pushHero([sloth], sloth.uid, 1)[0]?.row, 'front');
  assert.equal(canMove(current, 'backStep'), true);
  const stepped = move(current, 'backStep');
  assert.equal(stepped.heroes[0]?.row, 'back');
  const pinned = { ...current, player: { ...current.player, statuses: { ...current.player.statuses, pin: 3 } } };
  assert.equal(canMove(pinned, 'backStep'), false);
  assert.match(movementBlockReason(pinned, 'backStep') ?? '', /Pinned/);
});

void test('Basalt Layer grants half of missing HP plus this turn’s HP loss, and Brace can keep it', () => {
  const current = battle('sloth');
  const full = current.heroes[0]!;
  assert.equal(describeHeroIntent(full, [full]).intents[0]?.text, '0');
  const previouslyWounded = { ...loseHp(full, 61), inertiaDamageStart: 61, inertiaDamageRecord: 61 };
  const blocked = takeDamage({ ...previouslyWounded, guard: 10 }, 10);
  assert.equal(describeHeroIntent(blocked, [blocked]).intents[0]?.text, '30');
  const wounded = { ...loseHp(blocked, 12), guard: 10 };
  const intent = describeHeroIntent(wounded, [wounded]);
  assert.equal(intent.intents[0]?.label, 'Gain 48 Guard for 1 turn.\nGuard equals half his missing HP plus HP lost this turn.');
  assert.equal(intent.intents[1]?.label, 'Brace 3');
  const cast = endTurnSteps({ ...current, heroes: [wounded] }).at(-1)!.state;
  const raised = cast.heroes[0]!;
  assert.deepEqual([raised.guard, raised.basaltLayerGuard, raised.statuses.brace], [64, 48, 3]);
  const hit = takeDamage(raised, 12);
  assert.deepEqual([hit.guard, hit.basaltLayerGuard], [52, 42]);
  const afterCage = endTurnSteps({ ...cast, heroes: [hit] }).at(-1)!.state.heroes[0]!;
  assert.deepEqual([afterCage.guard, afterCage.basaltLayerGuard, afterCage.statuses.brace], [52, 42, 2]);
});

void test('Stone Sleep recalculates Guard from 10% of current HP on cast and the next two Sloth turns', () => {
  const base = battle('sloth');
  const moves = getHero('sloth').moves;
  const sleep = moves.findIndex(move => move.name === 'Stone Sleep');
  const cage = moves.findIndex(move => move.name === 'Basalt Cage');
  const sloth = { ...base.heroes[0]!, hp: 150, maxHp: 300, moveIndex: sleep };
  const state = { ...base, heroes: [sloth] };
  const intent = describeHeroIntent(sloth, [sloth]);
  assert.match(intent.intents[0]!.label, /15 Guard.*10% of Current HP/);
  assert.match(intent.intents[0]!.label, /Lasting 3/);
  const initial = endTurnSteps(state).find(step => step.move?.name === 'Stone Sleep')!;
  assert.equal(initial.state.heroes[0]?.guard, 15);
  assert.equal(initial.state.heroes[0]?.stoneSleep?.remaining, 2);
  assert.equal(initial.state.heroes[0]?.statuses.protection, 0);

  let current = endTurnSteps(state).at(-1)!.state;
  for (const [hp, expected, remaining] of [[120, 12, 1], [90, 9, undefined], [60, 0, undefined]] as const) {
    const actor = { ...takeDamage(current.heroes[0]!, current.heroes[0]!.guard), hp, moveIndex: cage };
    const steps = endTurnSteps({ ...current, heroes: [actor] });
    const pulse = steps.find(step => step.move?.name === 'Basalt Cage')!.state.heroes[0]!;
    assert.equal(pulse.guard, expected);
    assert.equal(pulse.stoneSleep?.remaining, remaining);
    current = steps.at(-1)!.state;
  }
});

void test('Absorb Pain grants twice the HP lost this turn immediately plus Brace 2', () => {
  const initial = battle('sloth');
  const moves = getHero('sloth').moves;
  const absorb = moves.findIndex(move => move.name === 'Absorb Pain');
  const cage = moves.findIndex(move => move.name === 'Basalt Cage');
  const old = { ...loseHp(initial.heroes[0]!, 9), inertiaDamageStart: 9, moveIndex: absorb };
  for (const lost of [0, 19]) {
    const actor = takeDamage({ ...old, guard: 4 }, 4 + lost);
    const intent = describeHeroIntent(actor, [actor]).intents[0]!;
    assert.equal(intent.text, String(2 * lost));
    assert.match(intent.label, /twice the HP lost this turn/);
    const steps = endTurnSteps({ ...initial, heroes: [actor] });
    const cast = steps.find(step => step.move?.name === 'Absorb Pain')!.state.heroes[0]!;
    assert.equal(cast.guard, 2 * lost);
    assert.equal(cast.statuses.brace, 2);
    const after = steps.at(-1)!.state;
    const next = takeDamage(after.heroes[0]!, after.heroes[0]!.guard + 5);
    const again = endTurnSteps({ ...after, heroes: [{ ...next, moveIndex: cage }] }).at(-1)!.state;
    assert.equal(again.heroes[0]?.guard, 2, 'only Adaptive Stoneskin applies on the following turn');
  }
});

void test('Adaptive Stoneskin grants half of actual HP lost as Guard for one player turn without using a move', () => {
  const current = battle('sloth');
  const index = getHero('sloth').moves.findIndex(move => move.name === 'Heavy Drag');
  const original = { ...current.heroes[0]!, moveIndex: index, guard: 10 };
  assert.ok(getHero('sloth').passives?.includes('adaptiveStoneskin'));
  const hurt = takeDamage(takeDamage(original, 15), 14);
  const steps = endTurnSteps({ ...current, heroes: [hurt] });
  assert.deepEqual(steps.filter(step => step.actorUid === original.uid).map(step => step.move?.name), ['Heavy Drag']);
  assert.equal(steps.find(step => step.actorUid === original.uid)?.state.heroes[0]?.guard, 0);
  const next = steps.at(-1)!.state;
  const guarded = next.heroes[0]!;
  assert.equal(guarded.adaptiveStoneskinGuard, 9);
  assert.equal(guarded.guard, 9);
  const protectedUnit = takeDamage({ ...guarded, guard: 15, moveIndex: index - 1 }, 4);
  assert.equal(protectedUnit.hp, guarded.hp);
  assert.equal(protectedUnit.adaptiveStoneskinGuard, 5);
  const after = endTurnSteps({ ...next, heroes: [protectedUnit] }).at(-1)!.state.heroes[0]!;
  assert.equal(after.adaptiveStoneskinGuard, undefined);
  assert.equal(after.guard, 6, 'only the unspent Stoneskin Guard expires');
});

void test('Heavy Drag pulls one lane before the Blunt hit', () => {
  const current = battle('sloth');
  const index = getHero('sloth').moves.findIndex(move => move.name === 'Heavy Drag');
  const actor: HeroUnit = { ...current.heroes[0]!, row: 'back', moveIndex: index };
  const intent = describeHeroIntent(actor, [actor]);
  assert.equal(intent.intents[0]?.kind, 'pullPlayer');
  assert.equal(intent.intents[0]?.text, '1');
  const next = endTurnSteps({ ...current, heroes: [actor] }).find(step => step.move?.name === 'Heavy Drag')!.state;
  assert.equal(next.forcedMovement?.distance, 1);
  assert.equal(next.heroes[0]?.row, 'front');
  assert.ok(next.player.hp < current.player.hp);
  assert.equal(next.player.statuses.weaken, 0);
});

void test('Heavy Drag no longer gets bonus damage from Guard', () => {
  const current = battle('sloth');
  const sloth = current.heroes[0]!;
  const moves = getHero('sloth').moves;
  const index = moves.findIndex(move => move.name === 'Heavy Drag');
  const hit = moves[index]!.effects.find(effect => effect.kind === 'attack')!;
  assert.equal(hit.weapon, 'blunt');
  assert.ok(moves.flatMap(move => move.effects).every(effect => effect.kind !== 'attack' || effect.weapon === 'blunt'));
  const base = heroAttackOf(sloth, hit).perHit;
  for (const guard of [0, 19, 20, 8]) {
    const actor = { ...sloth, guard, moveIndex: index };
    assert.equal(heroAttackOf(actor, hit).perHit, base);
    const step = endTurnSteps({ ...current, heroes: [actor] }).find(step => step.move?.name === 'Heavy Drag');
    assert.ok(step);
    assert.equal(current.player.hp - step.state.player.hp, base);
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
    const afterHits = takeDamage(banked, spent === 0 ? 0 : spent + banked.adaptiveStoneskinGuard!);
    if (spent === 98) {
      assert.equal(afterHits.stunTurns, 1);
      const preview = describeHeroIntent(afterHits, [afterHits]);
      assert.deepEqual([preview.name, preview.intents[0]?.kind, preview.intents[0]?.text], ['Stunned', 'stun', '1']);
      const steps = endTurnSteps({ ...turn, heroes: [afterHits] });
      assert.ok(steps.some(step => step.move?.name === 'Stunned'));
      assert.ok(!steps.some(step => step.move?.name === 'Adamantium Inertia: Shatter'));
      const resumed = steps.at(-1)!.state;
      assert.equal(resumed.player.hp, turn.player.hp);
      assert.equal(resumed.player.statuses.burn, 0);
      assert.equal(resumed.heroes[0]?.stunTurns, undefined);
      assert.equal(resumed.heroes[0]?.inertiaReady, undefined);
      assert.ok(!endTurnSteps(resumed).some(step => step.move?.name === 'Stunned'));
      continue;
    }
    assert.equal(afterHits.stunTurns, undefined);
    const preview = describeHeroIntent(afterHits, [afterHits]);
    assert.equal(preview.name, 'Adamantium Inertia: Shatter');
    assert.equal(preview.intents[0]?.text, String(expected));
    const burn = spent === 8 ? 9 : 10;
    assert.equal(preview.intents[0]?.label, 'Deal ' + expected + ' Fire damage (twice remaining Guard, halved per lane back).\nBurn ' + burn + ' (10% of Guard spent).\nKnockback 2\nSpend all Guard.');
    const burst = endTurnSteps({ ...turn, heroes: [afterHits] }).find(step => step.move?.name === 'Adamantium Inertia: Shatter');
    assert.ok(burst);
    assert.equal(turn.player.hp - burst.state.player.hp, expected + burn);
    assert.equal(burst.state.player.statuses.burn, burn);
    assert.equal(burst.state.forcedMovement?.move, 'backStep');
    assert.equal(burst.state.forcedMovement?.distance, 2);
    assert.equal(burst.state.heroes[0]?.guard, 0);
    assert.equal(burst.state.heroes[0]?.statuses.armor, 5);
    assert.equal(burst.state.heroes[0]?.inertiaReady, undefined);
  }
});

void test('Adamantium Inertia keeps its rotation on a light damage turn and uses the record HP loss', () => {
  const current = battle('sloth');
  const sloth = current.heroes[0]!;
  const hit = loseHp(sloth, 20);
  const early = endTurnSteps({ ...current, heroes: [hit] });
  assert.ok(early.some(step => step.move?.name === 'Basalt Layer'));
  assert.ok(!early.some(step => step.move?.name === 'Adamantium Inertia'));
  const next = early.at(-1)!.state;
  assert.equal(next.heroes[0]?.inertiaDamageRecord, 20);
  for (const [loss, guard] of [[0, 40], [10, 40], [20, 40], [65, 130]] as const) {
    const actor: HeroUnit = loseHp({ ...next.heroes[0]!, guard: 0, moveIndex: slothSignatureIndex() }, loss);
    const intent = describeHeroIntent(actor, [actor]);
    assert.equal(intent.name, 'Adamantium Inertia');
    assert.deepEqual([intent.intents[0]?.text, intent.intents[0]?.label], [String(guard), 'Gain ' + guard + ' Guard (twice the most HP lost in one player turn).\nShatter next turn.']);
    const cast = endTurnSteps({ ...next, heroes: [actor] }).find(step => step.move?.name === 'Adamantium Inertia');
    assert.equal(cast?.state.heroes[0]?.guard, guard);
  }
});

void test('Sloth chooses Inertia on his turn after taking substantial record HP damage', () => {
  const current = battle('sloth');
  const sloth = current.heroes[0]!;
  const blocked = takeDamage({ ...sloth, guard: 60 }, 60);
  assert.equal(describeHeroIntent(blocked, [blocked]).name, 'Basalt Layer');

  const burst = loseHp(loseHp(sloth, 17), 13);
  assert.equal(describeHeroIntent(burst, [burst]).name, 'Adamantium Inertia');
  const first = endTurnSteps({ ...current, heroes: [burst] });
  const bossMoves = first.filter(step => step.actorUid === sloth.uid);
  assert.deepEqual(bossMoves.map(step => step.move?.name), ['Adamantium Inertia']);
  assert.equal(bossMoves[0]?.state.heroes[0]?.guard, 60);
  const second = endTurnSteps(first.at(-1)!.state);
  assert.ok(second.some(step => step.move?.name === 'Adamantium Inertia: Shatter'));
  // The Shatter knocks you back 2, so Sloth follows up with his Charge 2 Bowling Strike.
  const shattered = second.at(-1)!.state;
  assert.equal(shattered.heroes[0]?.row, 'horizon');
  assert.equal(describeHeroIntent(shattered.heroes[0]!, shattered.heroes).name, 'Bowling Strike');
  const third = endTurnSteps(shattered);
  assert.deepEqual(third.filter(step => step.actorUid === sloth.uid && step.move).map(step => step.move?.name), ['Bowling Strike']);
  const next = third.at(-1)!.state.heroes[0]!;
  assert.equal(next.row, 'front');
  const repeat = loseHp(next, 30);
  assert.equal(describeHeroIntent(repeat, [repeat]).name, 'Absorb Pain');
  const newRecord = loseHp(next, 31);
  assert.equal(describeHeroIntent(newRecord, [newRecord]).name, 'Adamantium Inertia');
});

void test('Pin Set backs Sloth up and Bowling Strike charges on the next turn for twice current Guard plus 15% of current HP', () => {
  const current = battle('sloth');
  const index = getHero('sloth').moves.findIndex(move => move.name === 'Pin Set');
  const actor = { ...current.heroes[0]!, moveIndex: index, guard: 30, hp: 200 };
  const steps = endTurnSteps({ ...current, heroes: [actor] });
  assert.deepEqual(steps.filter(step => step.actorUid === actor.uid).map(step => step.move?.name), ['Pin Set']);
  const next = steps.at(-1)!.state;
  const set = next.heroes[0]!;
  assert.equal(set.row, 'horizon');
  assert.equal(set.bowlingReady, true);
  assert.equal(next.player.statuses.pin, 1);
  assert.equal(next.player.basaltCageTurns, 1);
  const pinned = { ...current.player, statuses: { ...current.player.statuses, pin: 3 }, basaltCageTurns: 3 };
  const stacked = endTurnSteps({ ...current, player: pinned, heroes: [actor] }).at(-1)!.state;
  assert.equal(stacked.player.statuses.pin, 3, 'add Pin 1 to the two turns left after upkeep');
  assert.equal(stacked.player.basaltCageTurns, 3);
  assert.equal(canMove(next, 'charge'), false);
  const [cleansed] = cleanseOne(next.player, next.rng);
  const advanced = move({ ...next, player: cleansed }, 'charge');
  assert.equal(advanced.heroes[0]?.row, 'back');
  assert.notEqual(describeHeroIntent(advanced.heroes[0]!, advanced.heroes).name, 'Bowling Strike');
  assert.ok(!endTurnSteps(advanced).some(step => step.move?.name === 'Bowling Strike'));

  const reduced = takeDamage(set, 10);
  const noGuard = { ...actor, guard: 0 };
  const zeroSteps = endTurnSteps({ ...current, heroes: [noGuard] });
  assert.ok(zeroSteps.some(step => step.move?.name === 'Pin Set'));
  const zeroNext = zeroSteps.at(-1)!.state;
  const ready = zeroNext.heroes[0]!;
  assert.equal(ready.guard, 0);
  assert.equal(describeHeroIntent(ready, [ready]).name, 'Bowling Strike');
  const zeroStrike = endTurnSteps(zeroNext).find(step => step.move?.name === 'Bowling Strike')!;
  assert.equal(zeroNext.player.hp - zeroStrike.state.player.hp, 30);
  const drained = takeDamage(set, set.guard);
  assert.ok(endTurnSteps({ ...next, heroes: [drained] }).some(step => step.move?.name === 'Bowling Strike'));
  const intent = describeHeroIntent(reduced, [reduced]);
  assert.equal(intent.name, 'Bowling Strike');
  assert.match(intent.intents[1]!.label, /Blunt Damage 70/);
  assert.match(intent.intents[1]!.label, /15% of his current HP/);
  assert.equal(describeHeroIntent({ ...reduced, hp: 100 }, [reduced]).intents[1]?.text, '55');
  const bowling = endTurnSteps({ ...next, heroes: [reduced] });
  const strike = bowling.find(step => step.move?.name === 'Bowling Strike')!;
  assert.deepEqual(bowling.flatMap(step => step.bowlingRollBeat ? [step.bowlingRollBeat] : []), ['tuck', 'roll', 'impact']);
  assert.equal(bowling.find(step => step.bowlingRollBeat === 'roll')?.state.player.hp, next.player.hp);
  assert.equal(bowling.find(step => step.bowlingRollBeat === 'roll')?.state.heroes[0]?.row, 'front');
  assert.equal(strike.state.heroes[0]?.row, 'front');
  assert.equal(next.player.hp - strike.state.player.hp, 70);
  assert.equal(strike.state.heroes[0]?.bowlingReady, undefined);
});

void test('Bowling Strike counts braced Guard and spends only one Brace for the turn', () => {
  const initial = battle('sloth');
  const index = getHero('sloth').moves.findIndex(move => move.name === 'Bowling Strike');
  const actor: HeroUnit = { ...initial.heroes[0]!, row: 'horizon', moveIndex: index, bowlingReady: true,
    hp: 165, guard: 40, basaltLayerGuard: 25, adaptiveStoneskinGuard: 15,
    statuses: { ...initial.heroes[0]!.statuses, brace: 1 } };
  for (const [brace, damage] of [[0, 25], [1, 105], [2, 105]] as const) {
    const unit = { ...actor, statuses: { ...actor.statuses, brace } };
    assert.equal(describeHeroIntent(unit, [unit]).intents[1]?.text, String(damage));
    const steps = endTurnSteps({ ...initial, heroes: [unit] });
    const strike = steps.find(step => step.move?.name === 'Bowling Strike')!;
    assert.equal(initial.player.hp - strike.state.player.hp, damage);
    assert.equal(strike.state.heroes[0]?.guard, brace ? 40 : 0);
    assert.equal(strike.state.heroes[0]?.statuses.brace, Math.max(0, brace - 1));
    assert.equal(steps.at(-1)?.state.heroes[0]?.bracedTemporaryGuard, undefined);
  }
});

void test('Adamantium Inertia halves Shatter damage per row after the windup', () => {
  const current = battle('sloth');
  const damaged = loseHp({ ...current.heroes[0]!, moveIndex: slothSignatureIndex() }, 50);
  const turn = endTurnSteps({ ...current, heroes: [damaged] }).at(-1)!.state;
  const sloth = turn.heroes[0]!;
  assert.equal(sloth.guard, 125);
  assert.equal(sloth.adaptiveStoneskinGuard, 25);
  const retreated = move(turn, 'backStep');
  assert.equal(retreated.heroes[0]?.row, 'back');
  const cases: [CombatState, number][] = [[turn, 200], [retreated, 100],
    [{ ...turn, heroes: [{ ...sloth, row: 'horizon' }] }, 50]];
  for (const [state, expected] of cases) {
    const actor = state.heroes[0]!;
    assert.equal(describeHeroIntent(actor, [actor]).intents[0]?.text, String(expected));
    const shatter = endTurnSteps(state).find(step => step.move?.name === 'Adamantium Inertia: Shatter');
    assert.ok(shatter);
    assert.equal(state.player.hp - shatter.state.player.hp, expected + 10);
    assert.equal(shatter.state.player.statuses.burn, 10);
    assert.equal(shatter.state.heroes[0]?.guard, 0);
  }
});

void test('Artus has Heavy 2 and Tyrell has Heavy 1 as innate passives', () => {
  for (const [id, weight, passive] of [['holyKing', 2, 'heavy2'], ['kingsHandTyrell', 1, 'heavy']] as const) {
    const unit = { ...battle(id).heroes[0]!, row: 'front' as const, col: 0 };
    assert.ok(getHero(id).passives?.includes(passive));
    assert.equal(heavyOf(unit), weight);
    assert.equal(pushHero([unit], unit.uid, weight)[0]?.row, 'front');
    assert.equal(pushHero([unit], unit.uid, weight + 1)[0]?.row, 'back');
  }
});
