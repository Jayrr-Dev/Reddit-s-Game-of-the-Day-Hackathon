import type { HeroUnit } from '../../shared/game/types';
import type { HeroAction } from './heroLooks';
import { RIO_THUNDER_TALONS_HOLDS } from './rioThunderTalons.ts';

export const RIO_POSES = {
  attack: [35, 125, 42, 70, 180],
  talons: RIO_THUNDER_TALONS_HOLDS,
  charge: [40, 105, 45, 75, 210],
  takeoff: [50, 80, 75, 85, 90, 160],
  smite: [45, 85, 95, 50, 80, 180],
} as const;
export type RioPose = keyof typeof RIO_POSES;

export function rioPoseOf(action?: Pick<HeroAction, 'moveName' | 'isCharging' | 'rioCharge'> | null): RioPose | undefined {
  if (action?.rioCharge) return undefined; // Twin Skies has its own directional cels.
  switch (action?.moveName) {
    case 'Thunder Talons': return 'talons';
    case 'Triple Slice':
    case 'Crossed Talon': return 'attack';
    case 'Heavenly Drive': return action.isCharging ? undefined : 'takeoff';
    case 'Heavenly Dive': return action.isCharging ? undefined : 'charge';
    case 'Smite': return 'smite';
  }
}

/** Midline is Rio’s rendered battle row, not the player’s cumulative movement. */
export function rioShouldHover(unit: Pick<HeroUnit, 'heroId' | 'row' | 'statuses'>, staging = false): boolean {
  return unit.heroId === 'grandGriffon' && unit.row === 'back' && unit.statuses.aloft <= 0 && !staging;
}
