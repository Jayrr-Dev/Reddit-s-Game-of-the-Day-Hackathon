import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARMOR_THREE_QUARTERS_CONQUEST_VERSION, buildAreaBattles, conquestStops } from './conquestAreas.ts';
import { actionsOf, passivesOf, scrambleHero, plannedHeroMove, plannedHeroMoves, startCombat, endTurnSteps } from './combat.ts';
import { YULAEL_ASCENT, YULAEL_BACKSTEP, YULAEL_BOSS_ID, YULAEL_CHARGE, YULAEL_CONQUEST_VERSION, YULAEL_CUT, YULAEL_DIVE, YULAEL_FEINT, YULAEL_FORM, YULAEL_RAY, YULAEL_SWEEP, YULAEL_WARD, YULAEL_VERDICT } from './angelknightYulael.ts';
import { describeHeroIntent } from './describe.ts';
import { trainingUnitRegion } from './trainingUnitCatalog.ts';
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

void test('Yulael alternates two grounded pairings and preserves his telegraphed Verdict if you evade', () => {
  const initial = inLane(fresh(), 'front');
  const unit = initial.heroes[0]!;
  assert.equal(actionsOf(unit), 2);
  const sol = startCombat({ deck: ['retreat'], heroIds: ['holyDragon'], hp: 100, maxHp: 100, might: 1, seed: 3 });
  assert.equal(actionsOf(unit), actionsOf(sol.heroes[0]!));
  assert.ok(passivesOf(unit).includes('vigor'));
  const preview = describeHeroIntent(unit, initial.heroes);
  assert.ok(preview.intents.some(chip => chip.text === '5×2' && chip.label === 'Sharp Damage 5×2'));
  assert.ok(preview.intents.some(chip => chip.label === 'Bleed 1 on every hit'));
  const injured = { ...initial, heroes: [{ ...unit, hp: unit.maxHp - 90 }] };
  const steel = execute(injured, [YULAEL_CUT, YULAEL_BACKSTEP]);
  assert.equal(steel.steps.find(step => step.move?.name === YULAEL_CUT)!.state.player.statuses.bleed, 2);
  assert.equal(steel.next.heroes[0]!.row, 'back');
  assert.equal(steel.next.heroes[0]!.yulaelBackstepSide, 'right');
  assert.ok(steel.next.heroes[0]!.col > unit.col);
  assert.ok(drawColumnOf(steel.next.heroes[0]!, steel.next.heroes) > drawColumnOf(unit, initial.heroes), 'solo visual does not recenter the right bank');
  const stepPreview = describeHeroIntent(injured.heroes[0]!, injured.heroes);
  assert.ok(stepPreview.intents.some(chip => chip.label.includes('Backsteps right') && chip.label.includes(YULAEL_SWEEP)));
  const charged = execute(steel.next, [YULAEL_CHARGE, YULAEL_SWEEP]);
  assert.equal(charged.next.heroes[0]!.row, 'front');
  assert.equal(charged.next.heroes[0]!.yulaelBackstepSide, undefined);
  const wardState = inLane(charged.next, 'front');
  const wardIntent = describeHeroIntent(wardState.heroes[0]!, wardState.heroes);
  assert.ok(wardIntent.intents.some(chip => chip.label.includes('Starfall Verdict is next turn')));
  const oath = execute(wardState, [YULAEL_WARD, YULAEL_FEINT]);
  assert.equal(oath.steps.find(step => step.move?.name === YULAEL_WARD)!.state.heroes[0]!.guard, 10);
  const near = execute(inLane(oath.next, 'front'), [YULAEL_VERDICT, YULAEL_FORM]);
  assert.ok(near.steps.find(step => step.move?.name === YULAEL_VERDICT)!.state.player.hp < oath.next.player.hp);
  const far = execute(inLane(oath.next, 'back'), [YULAEL_VERDICT, YULAEL_FORM]);
  assert.equal(far.steps.find(step => step.move?.name === YULAEL_VERDICT)!.state.player.hp, oath.next.player.hp);
  assert.ok(plannedHeroMove(far.next.heroes[0]!, far.next.heroes)?.move.name !== YULAEL_VERDICT);
  assert.equal(near.next.heroes[0]!.hp, injured.heroes[0]!.hp, 'no boss healing');
  const left = execute(inLane(near.next, 'front'), [YULAEL_CUT, YULAEL_BACKSTEP]);
  assert.equal(left.next.heroes[0]!.yulaelBackstepSide, 'left');
  assert.ok(left.next.heroes[0]!.col < near.next.heroes[0]!.col);
  execute(left.next, [YULAEL_CHARGE, YULAEL_FEINT]);
});

void test('Yulael responds to distance and Aloft, with a ranged turn between consecutive pursuits', () => {
  const ascent = execute(inLane(fresh(), 'back'), [YULAEL_FORM, YULAEL_ASCENT]);
  assert.ok(ascent.next.heroes[0]!.statuses.aloft > 0);
  assert.ok(ascent.next.heroes[0]!.col > fresh().heroes[0]!.col, 'takeoff banks right if left is blocked by the field edge');
  const distant = execute(inLane(ascent.next, 'back'), [YULAEL_DIVE, YULAEL_RAY]);
  assert.equal(distant.next.heroes[0]!.statuses.aloft, 0);
  assert.ok(distant.next.heroes[0]!.col < ascent.next.heroes[0]!.col, 'landing banks to the other free column');
  assert.ok(distant.steps.find(step => step.move?.name === YULAEL_RAY)!.state.player.hp < ascent.next.player.hp);
  const close = execute(inLane(ascent.next, 'front'), [YULAEL_DIVE, YULAEL_SWEEP]);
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
