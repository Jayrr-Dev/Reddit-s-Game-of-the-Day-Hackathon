import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARMOR_THREE_QUARTERS_CONQUEST_VERSION, buildAreaBattles, conquestStops } from './conquestAreas.ts';
import { actionsOf, passivesOf, plannedHeroMove, plannedHeroMoves, startCombat, endTurnSteps } from './combat.ts';
import { YULAEL_ASCENT, YULAEL_BOSS_ID, YULAEL_CONQUEST_VERSION, YULAEL_CUT, YULAEL_DIVE, YULAEL_FEINT, YULAEL_FORM, YULAEL_SWEEP, YULAEL_WARD, YULAEL_VERDICT } from './angelknightYulael.ts';
import { describeHeroIntent } from './describe.ts';
import { trainingUnitRegion } from './trainingUnitCatalog.ts';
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

void test('Yulael telegraphs the Verdict and keeps that beat if you evade it', () => {
  const initial = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 200, maxHp: 200, might: 1, seed: 3 });
  const unit = initial.heroes[0]!;
  const ward = { ...unit, moveIndex: 2 };
  const wardIntent = describeHeroIntent(ward, [ward]);
  assert.ok(wardIntent.moves?.some(move => move.name === YULAEL_WARD));
  assert.ok(wardIntent.intents.some(chip => chip.label.includes('Starfall Verdict next turn')));
  const front = { ...unit, moveIndex: 4, row: 'front' as const };
  const hit = endTurnSteps({ ...initial, heroes: [front] }).find(step => step.move?.name === YULAEL_VERDICT);
  assert.ok(hit && hit.state.player.hp < initial.player.hp);
  const distant = { ...front, row: 'back' as const };
  assert.equal(plannedHeroMove(distant, [distant])?.move.name, YULAEL_VERDICT);
  const whiff = endTurnSteps({ ...initial, heroes: [distant] }).find(step => step.move?.name === YULAEL_VERDICT);
  assert.ok(whiff);
  assert.equal(whiff.state.player.hp, initial.player.hp);
});

void test('Yulael plays at most two actions each turn, with Bleed and Aloft but no healing', () => {
  const initial = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 500, maxHp: 500, might: 1.6, seed: 3 });
  const first = initial.heroes[0]!;
  const injured = { ...first, hp: first.maxHp - 90, row: 'front' as const };
  let current: CombatState = { ...initial, heroes: [injured] };
  const beats = [[YULAEL_CUT, YULAEL_FORM], [YULAEL_WARD, YULAEL_FEINT], [YULAEL_VERDICT, YULAEL_ASCENT], [YULAEL_DIVE, YULAEL_SWEEP]];
  assert.equal(actionsOf(injured), 2);
  const sol = startCombat({ deck: ['retreat'], heroIds: ['holyDragon'], hp: 100, maxHp: 100, might: 1, seed: 3 });
  assert.equal(actionsOf(injured), actionsOf(sol.heroes[0]!));
  assert.ok(passivesOf(injured).includes('vigor'));
  const base = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 100, maxHp: 100, might: 1, seed: 3 });
  const preview = describeHeroIntent(base.heroes[0]!, base.heroes);
  assert.ok(preview.intents.some(chip => chip.text === '5×2' && chip.label === 'Sharp Damage 5×2'));
  assert.ok(preview.intents.some(chip => chip.label === 'Bleed 1 on every hit'));
  for (const [turn, names] of beats.entries()) {
    const unit = current.heroes[0]!;
    assert.deepEqual(plannedHeroMoves(unit, [unit]).map(step => step.move.name), names);
    const steps = endTurnSteps(current);
    assert.deepEqual(steps.filter(step => step.actorUid === first.uid).map(step => step.move?.name), names);
    assert.ok(steps.every(step => step.state.heroes[0]?.hp === injured.hp));
    current = steps.at(-1)!.state;
    if (turn === 0) assert.ok(current.player.statuses.bleed >= 2);
    if (turn === 2) assert.ok(current.heroes[0]!.statuses.aloft > 0);
    if (turn === 3) assert.equal(current.heroes[0]!.statuses.aloft, 0);
  }
  assert.deepEqual(plannedHeroMoves(current.heroes[0]!, current.heroes).map(step => step.move.name), beats[0]);
});
