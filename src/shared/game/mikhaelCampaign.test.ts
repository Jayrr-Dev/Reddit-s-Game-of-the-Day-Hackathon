import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurn, endTurnSteps, plannedHeroMove, playCard, removeFallen, startCombat, targetsFor } from './combat.ts';
import { canMove, move } from './movement.ts';
import { MIKHAEL_FINAL_JUDGMENT } from './heroes.ts';
import { crackHalo, TAXIARCH_RECAST, TAXIARCH_SLING, TAXIARCH_STORM, TAXIARCH_STRIDE } from './mikhaelCampaign.ts';
import type { CardId } from './cards.ts';
import type { CombatState, HeroUnit } from './types.ts';

function phase2(campaignRules = true): CombatState {
  const state = startCombat({ campaignRules, hp: 2500, maxHp: 2500, deck: [], heroIds: ['archangelMikhael'], might: 1.3, seed: 1 });
  return removeFallen({ ...state, heroes: state.heroes.map(hero => ({ ...hero, hp: Math.floor(hero.maxHp / 2) })) });
}

function withHero(state: CombatState, transform: (unit: HeroUnit) => HeroUnit): CombatState {
  return { ...state, heroes: [transform(state.heroes[0]!), ...state.heroes.slice(1)] };
}

function play(state: CombatState, cardId: CardId, target = state.heroes[0]!.uid): CombatState {
  return playCard({ ...state, energy: 10, hand: [cardId], handImbues: [[]] }, 0, target);
}

void test('v4 gets a 1,300 HP solo phase and halo while legacy phase stays unchanged', () => {
  const fresh = phase2();
  const legacy = phase2(false);
  assert.equal(fresh.heroes[0]?.maxHp, 1300);
  assert.equal(fresh.heroes[0]?.taxiarch?.rings, 3);
  assert.equal(legacy.heroes[0]?.maxHp, 2600);
  assert.equal(legacy.heroes[0]?.taxiarch, undefined);
  assert.equal(plannedHeroMove(fresh.heroes[0]!, fresh.heroes)?.move.name, TAXIARCH_STRIDE);
  const refused = play(fresh, 'whisperHex');
  assert.equal(refused.heroes[0]?.statuses.hex, 0);
  const magic = play(fresh, 'arcaneBolt');
  assert.equal(fresh.heroes[0]!.hp - magic.heroes[0]!.hp, 3);
});

void test('halo rings give guard, break for two turns, then spend one action recasting', () => {
  let state = withHero(phase2(), unit => crackHalo(crackHalo(crackHalo(unit))));
  assert.equal(state.heroes[0]?.guard, 78);
  assert.equal(state.heroes[0]?.taxiarch?.exposed, 2);
  const hexed = play(state, 'whisperHex');
  assert.equal(hexed.heroes[0]?.statuses.hex, 1);
  state = endTurn(state);
  assert.equal(state.heroes[0]?.taxiarch?.exposed, 1);
  state = endTurn(state);
  assert.equal(state.heroes[0]?.taxiarch?.exposed, 0);
  assert.equal(plannedHeroMove(state.heroes[0]!, state.heroes)?.move.name, TAXIARCH_RECAST);
  const opened = endTurn(state);
  assert.equal(opened.heroes[0]?.taxiarch?.rings, 3);
});

void test('lightning rain emits 12 beats, then side and center charges resolve independently', () => {
  const state = endTurn(phase2());
  assert.equal(plannedHeroMove(state.heroes[0]!, state.heroes)?.move.name, TAXIARCH_STORM);
  const steps = endTurnSteps(state);
  assert.equal(steps.filter(step => step.stormBeat !== undefined).length, 12);
  const ignited = steps.at(-1)!.state;
  assert.equal(ignited.heroes[0]?.taxiarch?.landingCol, 1);
  assert.equal(ignited.player.statuses.shock, 2);
  assert.equal(ignited.player.shockBursts, 7);
  const original = endTurnSteps(ignited);
  assert.deepEqual(original.filter(step => step.skyChargeBeat !== undefined).map(step => step.skyChargeBeat), [-1, 0, 1, 2]);
  assert.equal(original.at(-1)?.state.player.statuses.shock, 0);
  assert.equal(canMove(ignited, 'backStep'), true);
  const stepped = move(ignited, 'backStep');
  assert.equal(stepped.taxiarchLine, 2);
  const away = endTurn({ ...ignited, taxiarchLine: 2 });
  assert.equal(away.player.hp - original.at(-1)!.state.player.hp, 52);
});

void test('Range deflects a sealed star, does not count a kill, and rubble breaks a ring on impact', () => {
  const ready = withHero(phase2(), unit => ({ ...unit, moveIndex: 3 }));
  const launched = endTurn(ready);
  const boss = launched.heroes[0]!;
  assert.equal(plannedHeroMove(ready.heroes[0]!, ready.heroes)?.move.name, TAXIARCH_SLING);
  const target = launched.heroes.find(unit => unit.taxiarchStar)!;
  assert.ok(target);
  assert.ok(targetsFor(launched, 'arrowShot').some(unit => unit.uid === target.uid));
  assert.ok(!targetsFor(launched, 'arcaneBolt').some(unit => unit.uid === target.uid));
  const deflected = play(launched, 'arrowShot', target.uid);
  assert.equal(deflected.slain, launched.slain);
  assert.equal(deflected.heroes.length, 1);
  assert.equal(deflected.heroes[0]?.taxiarch?.rubbleCol, boss.col);
  const aiming = withHero(deflected, unit => unit.taxiarch
    ? { ...unit, moveIndex: 2, taxiarch: { ...unit.taxiarch, landingCol: boss.col } } : unit);
  const effects = endTurnSteps(aiming);
  const dive = effects.find(step => step.skyChargeBeat === 2)!.state;
  assert.equal(dive.heroes[0]?.taxiarch?.rings, 2);
  assert.equal(dive.heroes[0]?.taxiarch?.stun, true);
  assert.equal(dive.heroes[0]?.hp, boss.hp - 130);
});

void test('a real physical hit cracks a ring; Wings evade one entire card per turn', () => {
  const fresh = withHero(phase2(), unit => ({ ...unit, row: 'front' }));
  const cracked = play(fresh, 'decimate');
  assert.equal(cracked.heroes[0]?.taxiarch?.rings, 2);
  assert.equal(cracked.heroes[0]?.guard, 26);
  const winged = withHero(fresh, unit => unit.taxiarch ? { ...unit, taxiarch: { ...unit.taxiarch, wings: 2 } } : unit);
  const missed = play(winged, 'decimate');
  assert.equal(missed.heroes[0]?.hp, winged.heroes[0]?.hp);
  assert.equal(missed.heroes[0]?.taxiarch?.evadedTurn, missed.turn);
  assert.equal(play(missed, 'decimate').heroes[0]?.taxiarch?.rings, 2);
});

void test('a missed star burns only the marked player line for two enemy turns', () => {
  const ready = withHero(phase2(), unit => ({ ...unit, moveIndex: 3 }));
  const launched = endTurn(ready);
  const fallout = endTurnSteps({ ...launched, taxiarchLine: 2 });
  const star = fallout.find(step => step.move?.name === 'Falling Star')!;
  assert.equal(star.state.player.hp, launched.player.hp);
  assert.equal(star.state.heroes[0]?.taxiarch?.scorched?.row, 0);
  assert.ok(!star.state.heroes.some(unit => unit.taxiarchStar));
  const returning = endTurnSteps({ ...fallout.at(-1)!.state, taxiarchLine: 0 });
  const scorch = returning.find(step => step.move?.name === 'Burning Ground')!;
  assert.equal(scorch.state.player.statuses.burn, 4);
});

void test('original Heaven’s Rapture still winds up and fires in the campaign phase', () => {
  const state = withHero(phase2(), unit => ({ ...unit, hp: 160 }));
  assert.equal(plannedHeroMove(state.heroes[0]!, state.heroes)?.move.name, MIKHAEL_FINAL_JUDGMENT);
  const ready = endTurn(state);
  assert.equal(ready.heroes[0]?.raptureReady, true);
  const fired = endTurnSteps(ready);
  assert.ok(fired.some(step => step.judgmentBeat === 0));
  assert.equal(fired.at(-1)?.state.heroes[0]?.finalJudgmentCast, true);
});
