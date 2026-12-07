import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARMOR_THREE_QUARTERS_CONQUEST_VERSION, buildAreaBattles, conquestStops } from './conquestAreas.ts';
import { heal, takeDamage } from './combatant.ts';
import { actionsOf, dodgeChanceAgainst, playCard, passivesOf, scrambleHero, plannedHeroMove, plannedHeroMoves, startCombat, endTurnSteps } from './combat.ts';
import { YULAEL_ASCENT, YULAEL_BARRIER, YULAEL_BACKSTEP, YULAEL_BOSS_ID, YULAEL_CHARGE, YULAEL_CONQUEST_VERSION, YULAEL_CONCENTRATE, YULAEL_CUT, YULAEL_DIVE, YULAEL_FEINT, YULAEL_FORM, YULAEL_PARRY, YULAEL_RAY, YULAEL_SWEEP, YULAEL_WARD, YULAEL_VERDICT } from './angelknightYulael.ts';
import { describeHeroIntent } from './describe.ts';
import { trainingUnitRegion } from './trainingUnitCatalog.ts';
import { nextFloat } from './rng.ts';
import { drawColumnOf } from './battlefield.ts';
import type { CombatState } from './types.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { unitTypeOf } from './heroes.ts';

void test('fresh Story has a real Yulael boss wave at Starvault; issued v112 stays unchanged', () => {
  const day = 'starvault-boss-regression';
  const stop = 6 * STOPS_PER_REGION - 1;
  const prior = conquestStops(day, stop, 0, ARMOR_THREE_QUARTERS_CONQUEST_VERSION)[0]!.site!;
  assert.equal(prior.name, 'Starvault');
  assert.equal(prior.cityBoss, undefined);
  const site = conquestStops(day, stop, 0, YULAEL_CONQUEST_VERSION)[0]!.site!;
  assert.equal(site.name, 'Starvault');
  assert.equal(site.cityBoss, YULAEL_BOSS_ID);
  assert.deepEqual(buildAreaBattles(site, day, stop, 0, YULAEL_CONQUEST_VERSION).find(b => b.finish === 'location-boss')?.waves.at(-1)?.heroIds, [YULAEL_BOSS_ID]);
  assert.equal(trainingUnitRegion(YULAEL_BOSS_ID), 5);
  assert.equal(unitTypeOf(YULAEL_BOSS_ID), 'angel');
});

const fresh = () => startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 500, maxHp: 500, might: 1, seed: 3 });
const inLane = (state: CombatState, row: 'front' | 'back') =>
  ({ ...state, heroes: [{ ...state.heroes[0]!, row }] });
const execute = (state: CombatState, names: string[]) => {
  const unit = state.heroes[0]!;
  const forecast = plannedHeroMoves(unit, state.heroes).map(step => step.move.name);
  assert.deepEqual(forecast, names);
  const steps = endTurnSteps(state);
  assert.deepEqual(steps.filter(step => step.actorUid === unit.uid).map(step => step.move?.name), names);
  return { steps, next: steps.at(-1)!.state };
};

void test('Yulael telegraphs Verdict and takes flight even if the player stays close', () => {
  const initial = inLane(fresh(), 'front');
  const unit = initial.heroes[0]!;
  assert.equal(actionsOf(unit), 2);
  const sol = startCombat({ deck: ['retreat'], heroIds: ['holyDragon'], hp: 100, maxHp: 100, might: 1, seed: 3 });
  assert.equal(actionsOf(unit), actionsOf(sol.heroes[0]!));
  assert.ok(passivesOf(unit).includes('vigor'));
  const preview = describeHeroIntent(unit, initial.heroes);
  assert.ok(preview.intents.some(chip => chip.text === '5×2' && chip.label === 'Sharp Damage 5×2'));
  assert.ok(preview.intents.some(chip => chip.label === 'Bleed 4 on every hit'));
  const injured = { ...initial, heroes: [{ ...unit, hp: unit.maxHp - 90 }] };
  const steel = execute(injured, [YULAEL_CUT, YULAEL_BACKSTEP]);
  assert.equal(steel.steps.find(step => step.move?.name === YULAEL_CUT)!.state.player.statuses.bleed, 8);
  assert.equal(steel.next.heroes[0]!.row, 'back');
  assert.equal(steel.next.heroes[0]!.yulaelBackstepSide, 'right');
  assert.ok(steel.next.heroes[0]!.col > unit.col);
  assert.equal(dodgeChanceAgainst(steel.next.heroes[0]!), .15);
  assert.ok(drawColumnOf(steel.next.heroes[0]!, steel.next.heroes) > drawColumnOf(unit, initial.heroes), 'solo visual does not recenter the right bank');
  const stepPreview = describeHeroIntent(injured.heroes[0]!, injured.heroes);
  assert.ok(stepPreview.intents.some(chip => chip.label === 'Moves right as she steps back.'));
  const charged = execute(steel.next, [YULAEL_CHARGE, YULAEL_SWEEP]);
  assert.equal(charged.next.heroes[0]!.row, 'front');
  assert.equal(dodgeChanceAgainst(charged.next.heroes[0]!), 0, 'Starstep expired after the next player window');
  assert.equal(charged.next.heroes[0]!.yulaelBackstepSide, undefined);
  const wardState = inLane(charged.next, 'front');
  const wardIntent = describeHeroIntent(wardState.heroes[0]!, wardState.heroes);
  assert.deepEqual(wardIntent.moves[0]!.intents.map(chip => chip.label), [
    'She strikes up close next turn. Step back to avoid it.',
    'Gains 10 Guard to absorb damage.',
    'Keeps her Guard for one extra turn.',
  ]);
  const oath = execute(wardState, [YULAEL_WARD, YULAEL_FEINT]);
  assert.equal(oath.steps.find(step => step.move?.name === YULAEL_WARD)!.state.heroes[0]!.guard, 10);
  const near = execute(inLane(oath.next, 'front'), [YULAEL_VERDICT, YULAEL_PARRY]);
  assert.ok(near.steps.find(step => step.move?.name === YULAEL_VERDICT)!.state.player.hp < oath.next.player.hp);
  const far = execute(inLane(oath.next, 'back'), [YULAEL_VERDICT, YULAEL_PARRY]);
  assert.equal(far.steps.find(step => step.move?.name === YULAEL_VERDICT)!.state.player.hp, oath.next.player.hp);
  assert.ok(plannedHeroMove(far.next.heroes[0]!, far.next.heroes)?.move.name !== YULAEL_VERDICT);
  assert.equal(near.next.heroes[0]!.hp, injured.heroes[0]!.hp, 'no boss healing');
  const takeoff = execute(inLane(near.next, 'front'), [YULAEL_FORM, YULAEL_ASCENT]);
  const airborne = takeoff.next.heroes[0]!;
  assert.ok(airborne.statuses.aloft > 0, 'Yulael takes flight even in melee range');
  const spells = airborne.yulaelFlank === 'right'
    ? [YULAEL_RAY, YULAEL_DIVE] : [YULAEL_DIVE, YULAEL_RAY];
  const flyby = execute(inLane(takeoff.next, 'front'), spells);
  assert.equal(flyby.next.heroes[0]!.statuses.aloft, 0, 'lands after both spells');
  const backInMelee = inLane(flyby.next, 'front');
  const left = execute({ ...backInMelee, heroes: [{ ...backInMelee.heroes[0]!, col: near.next.heroes[0]!.col }] }, [YULAEL_CUT, YULAEL_BACKSTEP]);
  assert.equal(left.next.heroes[0]!.yulaelBackstepSide, 'left');
  assert.ok(left.next.heroes[0]!.col < near.next.heroes[0]!.col);
  execute(left.next, [YULAEL_CHARGE, YULAEL_FEINT]);
  execute(inLane(far.next, 'back'), [YULAEL_FORM, YULAEL_ASCENT]);
});

void test('Yulael banks through two magic attacks, stays Aloft between them, then lands', () => {
  const ascent = execute(inLane(fresh(), 'back'), [YULAEL_FORM, YULAEL_ASCENT]);
  assert.ok(ascent.next.heroes[0]!.statuses.aloft > 0);
  assert.ok(ascent.next.heroes[0]!.col > fresh().heroes[0]!.col, 'takeoff banks right if left is blocked by the field edge');
  const distant = execute(inLane(ascent.next, 'back'), [YULAEL_RAY, YULAEL_DIVE]);
  const midPass = distant.steps.find(step => step.move?.name === YULAEL_RAY)!.state;
  assert.ok(midPass.heroes[0]!.statuses.aloft > 0);
  assert.ok(midPass.heroes[0]!.col < ascent.next.heroes[0]!.col, 'first spell banks into the open opposite column');
  assert.equal(distant.next.heroes[0]!.statuses.aloft, 0);
  assert.ok(distant.next.heroes[0]!.col > midPass.heroes[0]!.col, 'landing banks away from the first spell');
  assert.ok(distant.steps.find(step => step.move?.name === YULAEL_RAY)!.state.player.hp < ascent.next.player.hp);
  const close = execute(inLane(ascent.next, 'front'), [YULAEL_RAY, YULAEL_DIVE]);
  const alternate = { ...ascent.next, heroes: [{ ...ascent.next.heroes[0]!, yulaelFlank: 'left' as const }] };
  execute(alternate, [YULAEL_DIVE, YULAEL_RAY]);
  assert.equal(close.next.heroes[0]!.statuses.aloft, 0);
  const pursuit = execute(inLane(distant.next, 'back'), [YULAEL_CHARGE, YULAEL_FEINT]);
  assert.equal(pursuit.next.heroes[0]!.row, 'front');

  const ground = inLane(ascent.next, 'back');
  const boss = ground.heroes[0]!;
  execute({ ...ground, heroes: [{ ...boss, statuses: { ...boss.statuses, aloft: 0, pin: 1 } }] }, [YULAEL_RAY, YULAEL_FORM]);
  const initial = inLane(fresh(), 'front');
  const protectedPlayer = { ...initial.player, statuses: { ...initial.player.statuses, invincible: 2 } };
  const blocked = execute({ ...initial, player: protectedPlayer }, [YULAEL_CUT, YULAEL_BACKSTEP]);
  assert.equal(blocked.steps.find(step => step.move?.name === YULAEL_CUT)!.state.player.statuses.bleed, 0);
});

void test('explicit Scramble can disrupt the fixed opener without randomizing normal combo selection', () => {
  const initial = inLane(fresh(), 'front');
  const uid = initial.heroes[0]!.uid;
  const scrambled = scrambleHero(initial, uid);
  const unit = scrambled.heroes[0]!;
  assert.equal(unit.yulaelScrambledMove, true);
  const names = plannedHeroMoves(unit, scrambled.heroes).map(beat => beat.move.name);
  assert.notEqual(names[0], YULAEL_CUT);
  const result = execute(scrambled, names);
  assert.equal(result.next.heroes[0]!.yulaelScrambledMove, undefined);
});

void test('Pinned and occupied landing tiles do not prepare a nonexistent flank', () => {
  const state = inLane(fresh(), 'front');
  const unit = state.heroes[0]!;
  const pinned = { ...unit, statuses: { ...unit.statuses, pin: 2 } };
  const held = execute({ ...state, heroes: [pinned] }, [YULAEL_CUT, YULAEL_BACKSTEP]);
  assert.equal(held.next.heroes[0]!.row, 'front');
  assert.equal(held.next.heroes[0]!.yulaelBackstepSide, undefined);
  assert.equal(dodgeChanceAgainst(held.next.heroes[0]!), 0, 'a blocked Starstep grants no Dodge');

  const other = startCombat({ deck: ['retreat'], heroIds: ['squire'], hp: 30, maxHp: 30, might: 1, seed: 3 }).heroes[0]!;
  const blocker = { ...other, uid: 9, row: 'back' as const, col: 2 };
  const occupied = { ...state, heroes: [unit, blocker] };
  const step = plannedHeroMoves(unit, occupied.heroes)[1]!;
  assert.equal(step.move.name, YULAEL_BACKSTEP);
  assert.equal(step.move.yulaelBank, undefined, 'if the diagonal seat is already occupied, backstep straight');
  const recovered = execute(occupied, [YULAEL_CUT, YULAEL_BACKSTEP]).next.heroes.find(foe => foe.uid === unit.uid)!;
  assert.equal(recovered.col, unit.col);
  assert.equal(recovered.yulaelBackstepSide, undefined);
});

const dodgeSeed = (min: number, max: number): number => {
  const seed = Array.from({ length: 1200 }, (_, i) => i + 1).find(i => {
    const [roll] = nextFloat(i);
    return roll >= min && roll < max;
  });
  assert.ok(seed);
  return seed;
};

void test('Angel Parry is telegraphed, grants three complete player windows, and cannot refresh', () => {
  const fight = inLane(fresh(), 'front');
  const unit = { ...fight.heroes[0]!, yulaelCombo: { recent: 'oath', followUp: 'verdict' } as const };
  const state = { ...fight, heroes: [unit] };
  assert.ok(describeHeroIntent(unit, state.heroes).intents.some(chip => chip.label.includes('If she dodges your attack, you take its damage instead.')));
  const equipped = execute(state, [YULAEL_VERDICT, YULAEL_PARRY]);
  let turn = equipped.next;
  for (const turns of [3, 2, 1]) {
    assert.equal(turn.heroes[0]!.yulaelParryTurns, turns);
    assert.ok(dodgeChanceAgainst(turn.heroes[0]!) >= .20);
    turn = endTurnSteps(turn).at(-1)!.state;
  }
  assert.equal(turn.heroes[0]!.yulaelParryTurns, undefined);
  const after = inLane(turn, 'front');
  const once = { ...after.heroes[0]!, yulaelCombo: { recent: 'oath', followUp: 'verdict' } as const };
  assert.equal(once.yulaelParryUsed, true);
  execute({ ...after, heroes: [once] }, [YULAEL_VERDICT, YULAEL_FORM]);
});

void test('Angel Parry reflects the full scaled hit only after a complete dodge', () => {
  const fight = startCombat({ deck: ['backhand'], heroIds: [YULAEL_BOSS_ID], hp: 100, maxHp: 100, might: 1, seed: 3 });
  const unit = { ...fight.heroes[0]!, row: 'front' as const, yulaelParryTurns: 3 };
  const card = fight.hand.indexOf('backhand');
  const cast = (seed: number, boss = unit, player = fight.player) =>
    playCard({ ...fight, rng: seed, heroes: [boss], player }, card, unit.uid);
  const dodging = dodgeSeed(0, .1);
  const scaledPlayer = { ...fight.player, statuses: { ...fight.player.statuses, momentum: 1 } };
  const scaled = cast(dodging, unit, scaledPlayer);
  assert.equal(scaled.heroes[0]!.dodgedHits, 1);
  assert.equal(scaled.heroes[0]!.hp, unit.hp);
  assert.equal(fight.player.hp - scaled.player.hp, 12, 'Bash with Momentum is reflected before Yulael Armor');

  const grazing = cast(dodgeSeed(.16, .19));
  assert.equal(grazing.heroes[0]!.grazesTaken, 1);
  assert.equal(grazing.player.hp, fight.player.hp);
  const guarded = cast(dodgeSeed(.4, .7), { ...unit, guard: 30 });
  assert.equal(guarded.player.hp, fight.player.hp);
  assert.ok(guarded.heroes[0]!.guard < 30);
  const invincible = cast(dodgeSeed(.4, .7), { ...unit, statuses: { ...unit.statuses, invincible: 1 } });
  assert.equal(invincible.player.hp, fight.player.hp);
  assert.equal(invincible.heroes[0]!.hp, unit.hp);

  const stepOnly = cast(dodging, { ...unit, yulaelParryTurns: 0, yulaelStepDodgeTurns: 1 });
  assert.equal(stepOnly.heroes[0]!.dodgedHits, 1);
  assert.equal(stepOnly.player.hp, fight.player.hp);
  const guardOnSource = cast(dodging, unit, { ...fight.player, guard: 9 });
  assert.equal(guardOnSource.player.hp, fight.player.hp);
  assert.equal(guardOnSource.player.guard, 3, 'returned damage respects the attacker’s Guard');
});

void test('Angel Parry distinguishes a true flight dodge from an ordinary range miss', () => {
  const fight = startCombat({ deck: ['arrowShot'], heroIds: [YULAEL_BOSS_ID], hp: 100, maxHp: 100, might: 1, seed: 3 });
  const unit = { ...fight.heroes[0]!, row: 'horizon' as const, yulaelParryTurns: 3 };
  const card = fight.hand.indexOf('arrowShot');
  const airborne = { ...unit, statuses: { ...unit.statuses, aloft: 3 } };
  const flight = playCard({ ...fight, rng: dodgeSeed(.85, .96), heroes: [airborne] }, card, unit.uid);
  assert.ok(flight.heroes[0]!.dodgedHits);
  assert.ok(flight.player.hp < fight.player.hp);
  const legacy = { ...fight.player, legacyRangeRules: true as const };
  const range = playCard({ ...fight, rng: dodgeSeed(.94, .99), player: legacy, heroes: [unit] }, card, unit.uid);
  assert.ok(range.heroes[0]!.missedShots);
  assert.equal(range.heroes[0]!.dodgedHits, undefined);
  assert.equal(range.player.hp, fight.player.hp);
});

void test('Yulael’s light strikes telegraph small fixed damage and Bleed, even at Story might', () => {
  const freshKit = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 500, maxHp: 500, might: 1.6, seed: 3, yulaelBleedKit: true });
  const protectedPlayer = { ...freshKit.player, guard: 20,
    statuses: { ...freshKit.player.statuses, armor: 7, protection: 8, invincible: 3, parry: 2 } };
  const state = inLane({ ...freshKit, player: protectedPlayer }, 'front');
  const actor = state.heroes[0]!;
  const check = (fight: CombatState, name: string, damage: number, bleed: number) => {
    const unit = fight.heroes[0]!;
    const announced = describeHeroIntent(unit, fight.heroes, undefined, fight.player);
    assert.ok(announced?.intents.some(intent => intent.text === String(damage) && intent.label.includes('Penetrate')));
    assert.ok(announced?.intents.some(intent => intent.kind === 'bleed' && intent.text === String(bleed)));
    const after = endTurnSteps(fight).find(step => step.actorUid === unit.uid && step.move?.name === name)!.state.player;
    assert.equal(after.hp, fight.player.hp - damage);
    assert.equal(after.guard, fight.player.guard);
    assert.equal(after.statuses.parry, protectedPlayer.statuses.parry);
    assert.equal(after.statuses.invincible, protectedPlayer.statuses.invincible);
    assert.equal(after.statuses.bleed, bleed);
  };
  check({ ...state, heroes: [{ ...actor, yulaelCombo: { recent: 'oath', followUp: 'feint' } }] }, YULAEL_FEINT, 1, 6);
  check({ ...state, heroes: [{ ...actor, yulaelCombo: { recent: 'sky', followUp: 'airRay' } }] }, YULAEL_RAY, 2, 2);
  check({ ...state, heroes: [{ ...actor, yulaelCombo: { recent: 'sky', followUp: 'airNeedle' } }] }, YULAEL_DIVE, 3, 4);
  const regular = endTurnSteps(state).find(step => step.move?.name === YULAEL_CUT)!.state.player;
  assert.equal(regular.hp, protectedPlayer.hp);
  assert.equal(regular.statuses.invincible, 2, 'Starsteel Cut remains blockable');
});

void test('without the new kit an existing Yulael encounter keeps the original Feint', () => {
  const state = inLane(fresh(), 'front');
  const unit = { ...state.heroes[0]!, yulaelCombo: { recent: 'oath', followUp: 'feint' } as const };
  const attack = plannedHeroMove(unit, [unit])?.move.effects.find(effect => effect.kind === 'attack');
  assert.equal(attack?.amount, 4);
  assert.equal(attack?.penetrates, undefined);
});

void test('Concentrate Power retreats twice, grants standard Parry, then gives four actions exactly once', () => {
  const fight = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 500, maxHp: 500, might: 1, seed: 3,
    yulaelBleedKit: true, yulaelConcentrateKit: true });
  const state = inLane(fight, 'front');
  const unit = { ...state.heroes[0]!, yulaelCombo: { recent: 'oath', followUp: 'verdict' } as const };
  const ready = { ...state, heroes: [unit] };
  const intent = describeHeroIntent(unit, [unit]);
  assert.ok(intent.moves.find(move => move.name === YULAEL_CONCENTRATE)?.intents.some(chip => chip.label.includes('Next turn: Cleanse 3 first, then +2 actions')));
  const focused = execute(ready, [YULAEL_VERDICT, YULAEL_CONCENTRATE]).next;
  const boss = focused.heroes[0]!;
  assert.equal(boss.row, 'horizon');
  assert.equal(boss.statuses.parry, 3);
  assert.equal(boss.yulaelParryTurns, undefined);
  assert.equal(boss.yulaelStepDodgeTurns, undefined);
  assert.equal(dodgeChanceAgainst(boss, 0), dodgeChanceAgainst(unit, 0));
  assert.equal(actionsOf(boss), 4);
  const followup = execute(focused, [YULAEL_CHARGE, YULAEL_FEINT, YULAEL_FORM, YULAEL_ASCENT]).next;
  const after = followup.heroes[0]!;
  assert.equal(after.yulaelFocusTurns, undefined);
  assert.equal(actionsOf(after), 2);
  assert.equal(after.statuses.parry, 3);
  const once = { ...after, row: 'front' as const, statuses: { ...after.statuses, aloft: 0 }, yulaelCombo: { recent: 'oath', followUp: 'verdict' } as const };
  execute({ ...followup, heroes: [once] }, [YULAEL_VERDICT, YULAEL_FORM]);
});

void test('Concentrate Power still grants Parry if pinned and queues no extra turns after a stun', () => {
  const fight = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 500, maxHp: 500, might: 1, seed: 3, yulaelConcentrateKit: true });
  const state = inLane(fight, 'front');
  const boss = { ...state.heroes[0]!, yulaelCombo: { recent: 'oath', followUp: 'verdict' } as const, statuses: { ...state.heroes[0]!.statuses, pin: 2 } };
  const focused = execute({ ...state, heroes: [boss] }, [YULAEL_VERDICT, YULAEL_CONCENTRATE]).next;
  assert.equal(focused.heroes[0]!.row, 'front');
  assert.equal(focused.heroes[0]!.statuses.parry, 3);
  const stunned = { ...focused.heroes[0]!, stunTurns: 1 };
  const next = endTurnSteps({ ...focused, heroes: [stunned] }).at(-1)!.state;
  assert.equal(actionsOf(next.heroes[0]!), 2);
  assert.ok(!next.heroes[0]!.yulaelCombo?.followUp?.startsWith('focus'));
});

void test('Concentrate Power cleanses three afflictions first on the bonus turn, not on cast', () => {
  const fight = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 500, maxHp: 500, might: 1, seed: 3, yulaelConcentrateKit: true });
  const state = inLane(fight, 'front');
  const actor = state.heroes[0]!;
  const boss = { ...actor, yulaelCombo: { recent: 'oath', followUp: 'parry' } as const,
    statuses: { ...actor.statuses, hex: 4, weaken: 3, vex: 3 } };
  const intent = describeHeroIntent(boss, [boss]);
  assert.ok(intent.intents.some(chip => chip.label.includes('Next turn: Cleanse 3 first')));
  const charged = execute({ ...state, heroes: [boss] }, [YULAEL_CONCENTRATE]).next;
  const after = charged.heroes[0]!;
  assert.ok(after.statuses.hex && after.statuses.weaken && after.statuses.vex);
  assert.equal(after.row, 'horizon');
  assert.equal(after.yulaelFocusTurns, 2);
  const steps = execute(charged, [YULAEL_CHARGE, YULAEL_FEINT, YULAEL_FORM, YULAEL_ASCENT]).steps;
  const cleanseIndex = steps.findIndex(step => step.move?.name === 'Concentrate Power: Cleanse 3');
  assert.ok(cleanseIndex >= 0 && cleanseIndex < steps.findIndex(step => step.actorUid === boss.uid));
  const cleaned = steps[cleanseIndex]!.state.heroes[0]!.statuses;
  assert.deepEqual([cleaned.hex, cleaned.weaken, cleaned.vex], [0, 0, 0]);
});

void test('Angel Barrier comes after the flyby, stacks Invincible and retreats to the right once', () => {
  const fight = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 500, maxHp: 500, might: 1, seed: 3,
    yulaelBleedKit: true, yulaelConcentrateKit: true });
  const launched = execute(inLane(fight, 'back'), [YULAEL_FORM, YULAEL_ASCENT]).next;
  const flying = launched.heroes[0]!;
  const flyby = execute(launched, flying.yulaelFlank === 'right' ? [YULAEL_RAY, YULAEL_DIVE] : [YULAEL_DIVE, YULAEL_RAY]).next;
  assert.equal(flyby.heroes[0]!.yulaelCombo?.followUp, 'barrier');
  const boss = { ...flyby.heroes[0]!, row: 'front' as const, col: 0,
    statuses: { ...flyby.heroes[0]!.statuses, invincible: 1 } };
  const state = { ...flyby, heroes: [boss] };
  const announced = plannedHeroMove(boss, [boss]);
  assert.equal(announced?.move.name, YULAEL_BARRIER);
  assert.equal(announced?.move.yulaelBank, 'right');
  const aftermath = execute(state, [YULAEL_BARRIER]).next;
  const actual = aftermath.heroes[0]!;
  assert.equal(actual.row, 'back');
  assert.equal(actual.col, 1);
  assert.equal(actual.statuses.invincible, 3);
  assert.equal(actual.yulaelStepDodgeTurns, undefined);
  const used = { ...actual, yulaelCombo: { recent: 'sky', followUp: 'barrier' } as const };
  assert.equal(plannedHeroMove(used, [used])?.move.name, YULAEL_FORM);
  const edge = { ...boss, col: 2 };
  assert.notEqual(plannedHeroMove(edge, [edge])?.move.yulaelBank, 'left');
});

void test('Oathblade Feint telegraphs three Penetrate hits for 1 each and Bleed 2 per landed hit', () => {
  const fight = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 500, maxHp: 500, might: 1.6, seed: 3,
    yulaelBleedKit: true, yulaelConcentrateKit: true, yulaelStrikeTuning: true });
  const state = inLane(fight, 'front');
  const unit = { ...state.heroes[0]!, yulaelCombo: { recent: 'charge', followUp: 'focusStrike' } as const };
  const player = { ...state.player, guard: 20, statuses: { ...state.player.statuses, invincible: 2 } };
  const move = describeHeroIntent(unit, [unit], 0, player).moves[0]!;
  assert.equal(move.name, YULAEL_FEINT);
  assert.ok(move.intents.some(chip => chip.text === '1×3' && chip.label.includes('Penetrate')));
  assert.ok(move.intents.some(chip => chip.kind === 'bleed' && chip.text === '2×3' && chip.label === 'Bleed 2 on every hit'));
  const after = endTurnSteps({ ...state, player, heroes: [unit] }).find(step => step.move?.name === YULAEL_FEINT)!.state.player;
  assert.equal(after.hp, player.hp - 3);
  assert.equal(after.statuses.bleed, 6);
  assert.equal(after.guard, 20);
  assert.equal(after.statuses.invincible, 2);
});

void test('Yulael’s magic hits apply Frost 10 and no Bleed under the new strike rules', () => {
  const fight = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 500, maxHp: 500, might: 1.6, seed: 3,
    yulaelBleedKit: true, yulaelConcentrateKit: true, yulaelStrikeTuning: true });
  const state = inLane(fight, 'back');
  for (const [followUp, name, damage] of [['airNeedle', YULAEL_DIVE, 3], ['airRay', YULAEL_RAY, 2]] as const) {
    const actor = { ...state.heroes[0]!, yulaelCombo: { recent: 'sky', followUp } as const };
    const move = describeHeroIntent(actor, [actor]).moves[0]!;
    assert.equal(move.name, name);
    assert.ok(move.intents.some(chip => chip.kind === 'frost' && chip.text === '10'));
    assert.ok(!move.intents.some(chip => chip.kind === 'bleed'));
    const after = endTurnSteps({ ...state, heroes: [actor] }).find(step => step.move?.name === name)!.state.player;
    assert.equal(after.hp, state.player.hp - damage);
    assert.equal(after.statuses.frost, 10);
    assert.equal(after.statuses.bleed, 0);
  }
});

void test('Vault Charge closes the gap, follows through, and knocks the player back two rows on a hit', () => {
  const fight = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 500, maxHp: 500, might: 1, seed: 3,
    yulaelBleedKit: true, yulaelConcentrateKit: true, yulaelStrikeTuning: true });
  const state = inLane(fight, 'back');
  const unit = { ...state.heroes[0]!, yulaelCombo: { recent: 'oath', followUp: 'focusApproach' } as const };
  const intent = describeHeroIntent(unit, [unit]).moves[0]!;
  assert.equal(intent.name, YULAEL_CHARGE);
  assert.ok(intent.intents.some(chip => chip.kind === 'knockBack' && chip.text === '2'));
  const result = execute({ ...state, heroes: [unit] }, [YULAEL_CHARGE, YULAEL_FEINT]);
  const hit = result.steps.find(step => step.move?.name === YULAEL_CHARGE)!.state;
  assert.equal(hit.player.hp, fight.player.hp - 3);
  assert.equal(hit.forcedMovement?.distance, 2);
  assert.equal(hit.heroes[0]!.row, 'front');
  const protectedPlayer = { ...state.player, statuses: { ...state.player.statuses, invincible: 1 } };
  const blocked = endTurnSteps({ ...state, player: protectedPlayer, heroes: [unit] }).find(step => step.move?.name === YULAEL_CHARGE)!.state;
  assert.equal(blocked.player.hp, protectedPlayer.hp);
  assert.equal(blocked.forcedMovement, undefined);
});

void test('Heroic Last Stand replaces Vigor and adds a move at each exact HP threshold', () => {
  const fight = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 500, maxHp: 500, might: 1, seed: 3,
    yulaelBleedKit: true, yulaelConcentrateKit: true, yulaelStrikeTuning: true, yulaelLastStand: true });
  const state = inLane(fight, 'back');
  const original = { ...state.heroes[0]!, yulaelCombo: { recent: 'oath', followUp: 'focusApproach' } as const };
  assert.ok(passivesOf(original).includes('heroicLastStand'));
  assert.ok(passivesOf(original).includes('heavy2'));
  assert.ok(!passivesOf(original).includes('vigor'));
  assert.equal(actionsOf(fresh().heroes[0]!), 2, 'older Story replays retain Vigor');
  for (const [hp, count] of [[300, 1], [201, 1], [200, 2], [101, 2], [100, 3], [1, 3]]) {
    const boss = { ...original, hp: hp!, maxHp: 300 };
    const expected = [YULAEL_CHARGE, YULAEL_FEINT, YULAEL_FORM].slice(0, count);
    assert.equal(actionsOf(boss), count);
    execute({ ...state, heroes: [boss] }, expected);
  }
  assert.equal(actionsOf({ ...original, hp: 167, maxHp: 250 }), 1);
  assert.equal(actionsOf({ ...original, hp: 166, maxHp: 250 }), 2);
  assert.equal(actionsOf({ ...original, hp: 83, maxHp: 250 }), 3);

  const focused = { ...original, hp: 100, maxHp: 300, yulaelFocusTurns: 2 as const };
  const forecast = plannedHeroMoves(focused, [focused]).map(step => step.move.name);
  assert.equal(forecast.length, 5);
  assert.deepEqual(forecast.slice(0, 4), [YULAEL_CHARGE, YULAEL_FEINT, YULAEL_FORM, YULAEL_ASCENT]);
  assert.ok([YULAEL_DIVE, YULAEL_RAY].some(name => name === forecast[4]));
  const after = execute({ ...state, heroes: [focused] }, forecast).next.heroes[0]!;
  assert.equal(actionsOf(after), 3, 'the two Concentrate actions do not persist another turn');
});

void test('living Yulael grounds and permanently awakens on crossing one-third HP', () => {
  const state = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 500, maxHp: 500, might: 1, seed: 3, yulaelLastStand: true });
  const unit = { ...state.heroes[0]!, hp: 102, maxHp: 300, approachedAloft: 2,
    statuses: { ...state.heroes[0]!.statuses, aloft: 2 } };
  assert.equal(takeDamage(unit, 1).yulaelAwakened, undefined);
  const awakened = takeDamage(unit, 2);
  assert.equal(awakened.hp, 100);
  assert.equal(awakened.statuses.aloft, 0);
  assert.equal(awakened.approachedAloft, 0);
  assert.equal(awakened.yulaelAwakened, true);
  assert.equal(heal(awakened, 99).yulaelAwakened, true);
  assert.equal(takeDamage(unit, 102).yulaelAwakened, undefined, 'a lethal hit does not queue an awakening');
  assert.equal(takeDamage({ ...unit, statuses: { ...unit.statuses, invincible: 1 } }, 5).yulaelAwakened, undefined);
});
