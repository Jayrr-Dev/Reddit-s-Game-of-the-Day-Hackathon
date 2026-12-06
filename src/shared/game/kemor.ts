import type { HeroEffect, HeroMove, HeroUnit } from './types.ts';

export const KEMOR_NAME = 'K̴̮̇emor̶';
export const KEMOR_TITLE = 'Prince of the Corruption';
export const KEMOR_INTRO_POSE = 'Point to the Eclipse';
export const KEMOR_DEMON_BARRIER = 'Demon Barrier';
export const HELLS_DOMAIN = "Hell's Domain";
export const HELLS_DOMAIN_START_BURN = 1;
export const nextHellsDomainBurn = (lastBurn?: number): number =>
  lastBurn === undefined ? HELLS_DOMAIN_START_BURN : lastBurn + 1;
export const KEMOR_MOVES = {
  swipe: 'Raking Claw',
  kick: 'Hellstep',
  soar: 'Black Wings',
  barrier: KEMOR_DEMON_BARRIER,
  land: 'Ashfall',
  palm: 'Ember Palm',
} as const;
export const ASHFALL_DAMAGE_PER_LANE = 5;
export const KEMOR_ASHFALL_LAND_MS = 297;
// The final slot is Ruthless Sun, skipped until the first signature throw.
export const KEMOR_ROTATION_LENGTH = Object.keys(KEMOR_MOVES).length + 1;

export type KemorIdleStance = 'battleReady' | 'armsCrossed';

/** Cosmetic recovery stances after the swipe and the dive. */
export function kemorIdleStance(moveIndex: number): KemorIdleStance | undefined {
  if (moveIndex <= 0) return undefined;
  const previous = Object.values(KEMOR_MOVES)[(moveIndex - 1) % KEMOR_ROTATION_LENGTH];
  return previous === KEMOR_MOVES.swipe ? 'battleReady' : previous === KEMOR_MOVES.land ? 'armsCrossed' : undefined;
}

export const RUTHLESS_SUN = 'Ruthless Sun';
export const RUTHLESS_SUN_HP = .5;
export const RUTHLESS_SUN_EARLY_HP = .2;

/** Queue the low-HP release for the next enemy turn, never for a hit in the player phase. */
export const queuesEarlyRuthlessSun = (unit: HeroUnit): boolean => unit.heroId === 'kemor' &&
  unit.hp > 0 && unit.hp <= unit.maxHp * RUTHLESS_SUN_EARLY_HP &&
  (unit.ruthlessSun === undefined || unit.ruthlessSun < 3);
export type RuthlessSunPower = 1 | 2 | 3;
export const ruthlessSunBurn = (power: RuthlessSunPower): number => 6 * 2 ** (power - 1);
export const RUTHLESS_SUN_HOLD_TURNS = 3;
export const RUTHLESS_SUN_WARD_START = 4;
export const ruthlessSunWard = (lastSize: number | undefined, remaining: number): number =>
  lastSize === undefined ? RUTHLESS_SUN_WARD_START : Math.max(0, lastSize - (remaining === 0 ? 1 : 0));
// Backward compatibility for a save from before ward charges were tracked separately.
export const sunWardRemaining = (unit: HeroUnit): number =>
  Math.min(unit.statuses.invincible, unit.ruthlessSunWardRemaining ?? unit.ruthlessSunWardSize ?? 0);
export const ruthlessSunPower = (holdTurn: number): RuthlessSunPower =>
  holdTurn >= 3 ? 3 : holdTurn === 2 ? 2 : 1;
export const RUTHLESS_SUN_HOVER_EVASION = .25;
// Let the red orb reach full size and settle before starting the throw.
export const RUTHLESS_SUN_REVEAL_MS = 1050;
export const RUTHLESS_SUN_THROW_POSE_MS = 630;
export const RUTHLESS_SUN_FLIGHT_MS = 820;
export const RUTHLESS_SUN_WINDUP_MS = RUTHLESS_SUN_THROW_POSE_MS + RUTHLESS_SUN_FLIGHT_MS;
export const ruthlessSunThrowMs = (power: RuthlessSunPower): number =>
  RUTHLESS_SUN_THROW_POSE_MS + (power === 3 ? RUTHLESS_SUN_REVEAL_MS : 0);

/** 1/2: hovering (actual turn in ruthlessSunTurns); 3: released; 4: spent. */
export type RuthlessSunPhase = 1 | 2 | 3 | 4;
export const hasKemorReleasedSun = (unit: { ruthlessSun?: RuthlessSunPhase }): boolean =>
  unit.ruthlessSun === 3 || unit.ruthlessSun === 4;
export const isKemorHovering = (unit: { ruthlessSun?: RuthlessSunPhase }): boolean =>
  unit.ruthlessSun === 1 || unit.ruthlessSun === 2;

export const ruthlessSunMove = (stage: RuthlessSunPower, power: RuthlessSunPower = stage, holdTurn?: number, ward?: number): HeroMove => {
  const effects: HeroEffect[] = [{ kind: 'ruthlessSun', stage, power, ...(holdTurn !== undefined && { holdTurn }), ...(ward !== undefined && { ward }) }];
  if (stage === 3) effects.push({ kind: 'burn', amount: ruthlessSunBurn(power) });
  return { name: RUTHLESS_SUN, element: 'fire', effects, ...(stage === 3 && { isSignature: true }) };
};
