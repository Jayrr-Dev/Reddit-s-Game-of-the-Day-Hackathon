import { isDailyKey } from '../utils/dailyKey.ts';
import type { HeroDef, HeroEffect, HeroMove, HeroUnit } from './types.ts';

export const TYRELL_SWORDSMAN_CONQUEST_VERSION = 196;
export const TYRELL_SWORDSMAN_ENDLESS_VERSION = 58;
export const TYRELL_SWORDSMAN_PERIOD = 3;
export const hasTyrellSwordsman = (run: { dailyKey: string; conquestVersion?: number | undefined; rankedDaily?: unknown; currentEndlessTyrellSwordsman?: true }): boolean =>
  (run.currentEndlessTyrellSwordsman === true || (run.conquestVersion ?? 0) >= TYRELL_SWORDSMAN_CONQUEST_VERSION) &&
    (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-09'));

export const TYRELL_ID = 'kingsHandTyrell';
export const TYRELL_MOVES = {
  leftSwing: 'Left Swing',
  riposte: 'Riposte',
  jumpAttack: 'Jump Attack',
  block: 'Block',
  doubleSwing: 'Double Swing',
  measuredRetreat: 'Measured Retreat',
  guardbreakerRush: 'Guardbreaker Rush',
  chargingAttack: 'Charging Attack',
} as const;

const parry = (amount: number): HeroEffect => ({ kind: 'parry', amount });
const blade = (amount: number, hits = 1): HeroEffect => ({ kind: 'attack', type: 'melee', amount, hits });

export const TYRELL_LEGACY_RIGHT_SWING = 'Right Swing';
const legacyRightSwing: HeroMove = { name: TYRELL_LEGACY_RIGHT_SWING, effects: [blade(11)] };

export const tyrellMovesFor = (unit: HeroUnit, moves: readonly HeroMove[]): readonly HeroMove[] =>
  unit.heroId === TYRELL_ID && !unit.tyrellSwordsman
    ? moves.map(move => move.name === TYRELL_MOVES.riposte ? legacyRightSwing : move) : moves;

export const TYRELL: HeroDef = {
  name: "Tyrell, the King's Hand", tier: 'officer', unitType: 'human', archetype: 'fighter', weapon: 'sharp',
  maxHp: 96, hue: 25, speed: 5, row: 'front', size: 1, passives: ['heavy'],
  moves: [
    { name: TYRELL_MOVES.leftSwing, effects: [blade(9)] },
    { name: TYRELL_MOVES.riposte, effects: [blade(8), parry(1)] },
    { name: TYRELL_MOVES.jumpAttack, effects: [{ kind: 'advanceSelf', lines: 1 }, blade(15)] },
    { name: TYRELL_MOVES.block, effects: [{ kind: 'guard', who: 'self', amount: 17 }] },
    { name: TYRELL_MOVES.doubleSwing, effects: [blade(7, 2)] },
    { name: TYRELL_MOVES.measuredRetreat, effects: [{ kind: 'retreatSelf', lines: 1, fullDistance: true }, parry(2)] },
    { name: TYRELL_MOVES.guardbreakerRush, effects: [{ kind: 'advanceSelf', lines: 1 }, blade(11)] },
    { name: TYRELL_MOVES.chargingAttack, effects: [{ kind: 'advanceSelf', lines: 2 }, blade(17)] },
  ],
};

export const isTyrellClosingAttack = (heroId: string, moveName?: string): boolean => heroId === TYRELL_ID &&
  (moveName === TYRELL_MOVES.jumpAttack || moveName === TYRELL_MOVES.guardbreakerRush || moveName === TYRELL_MOVES.chargingAttack);
