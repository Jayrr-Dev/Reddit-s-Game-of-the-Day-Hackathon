import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARMOR_THREE_QUARTERS_CONQUEST_VERSION, buildAreaBattles, conquestStops } from './conquestAreas.ts';
import { actionsOf, plannedHeroMove, plannedHeroMoves, startCombat, endTurnSteps } from './combat.ts';
import { YULAEL_ASCENT, YULAEL_BOSS_ID, YULAEL_CONQUEST_VERSION, YULAEL_HEAL, YULAEL_WARD, YULAEL_VERDICT } from './angelknightYulael.ts';
import { describeHeroIntent } from './describe.ts';
import { trainingUnitRegion } from './trainingUnitCatalog.ts';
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
  const ward = { ...unit, moveIndex: 1 };
  const wardIntent = describeHeroIntent(ward, [ward]);
  assert.ok(wardIntent.name.startsWith(YULAEL_WARD));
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



void test('Yulael forecasts three actions; Ascent starts two later pulses and the strikes drain and Bleed', () => {
  const initial = startCombat({ deck: ['retreat'], heroIds: [YULAEL_BOSS_ID], hp: 500, maxHp: 500, might: 1.6, seed: 3 });
  const first = initial.heroes[0]!;
  const injured = { ...first, hp: first.maxHp - 90, row: 'front' as const };
  const state = { ...initial, heroes: [injured] };
  const names = (steps: ReturnType<typeof endTurnSteps>) => steps.filter(step => step.actorUid === first.uid).map(step => step.move?.name);
  assert.equal(actionsOf(injured), 3);
  const firstNames = ['Starsteel Cut', YULAEL_WARD, YULAEL_ASCENT];
  assert.deepEqual(plannedHeroMoves(injured, [injured]).map(step => step.move.name), firstNames);
  const opener = endTurnSteps(state);
  assert.deepEqual(names(opener), firstNames);
  const cut = opener.find(s => s.move?.name === 'Starsteel Cut')!.state;
  assert.ok(cut.player.hp < state.player.hp);
  assert.ok(cut.player.statuses.bleed > 0);
  assert.equal(cut.heroes[0]!.hp, injured.hp + 3);
  const airborne = opener.at(-1)!.state;
  const ascended = airborne.heroes[0]!;
  assert.equal(ascended.hp, cut.heroes[0]!.hp, 'ascent gives no immediate heal');
  assert.ok(ascended.statuses.aloft > 0);
  assert.deepEqual(ascended.regeneration, { amount: 10, remaining: 2 });
  const secondNames = [YULAEL_HEAL, YULAEL_VERDICT, 'Silver Needle'];
  assert.deepEqual(plannedHeroMoves(ascended, [ascended]).map(step => step.move.name), secondNames);
  const next = endTurnSteps(airborne);
  assert.deepEqual(names(next), secondNames);
  const mercy = next.find(s => s.move?.name === YULAEL_HEAL)!.state;
  assert.equal(mercy.heroes[0]!.statuses.aloft, 0);
  assert.equal(mercy.heroes[0]!.hp, ascended.hp + 10 + 6, 'regen pulse then 6 drain');
  assert.deepEqual(mercy.heroes[0]!.regeneration, { amount: 10, remaining: 1 });
  const needle = next.find(s => s.move?.name === 'Silver Needle')!.state;
  assert.ok(needle.player.statuses.bleed > cut.player.statuses.bleed, 'later strikes add Bleed');
  const subsequent = endTurnSteps(next.at(-1)!.state);
  const nextCut = subsequent.find(s => s.move?.name === 'Starsteel Cut')!.state.heroes[0]!;
  assert.equal(nextCut.regeneration, undefined, 'second pulse expires before new ascent');
  assert.ok(nextCut.hp >= needle.heroes[0]!.hp + 10);

  const untouchable = { ...state, player: { ...state.player, statuses: { ...state.player.statuses, invincible: 3 } } };
  const blocked = endTurnSteps(untouchable).find(s => s.move?.name === 'Starsteel Cut')!.state;
  assert.equal(blocked.player.hp, untouchable.player.hp);
  assert.equal(blocked.player.statuses.bleed, 0);
  assert.equal(blocked.heroes[0]!.hp, injured.hp);

  const guarded = { ...state, player: { ...state.player, guard: 100 } };
  const guardedHit = endTurnSteps(guarded).find(s => s.move?.name === 'Starsteel Cut')!.state;
  assert.equal(guardedHit.player.hp, guarded.player.hp);
  assert.ok(guardedHit.player.guard < guarded.player.guard);
  assert.equal(guardedHit.heroes[0]!.hp, injured.hp, 'Guard damage cannot heal Yulael');
});
