import type { HeroAction } from './heroLooks';

export const RIO_POSES = {
  attack: [35, 125, 42, 70, 180],
  charge: [40, 105, 45, 75, 210],
  takeoff: [50, 80, 75, 85, 90, 160],
  smite: [45, 85, 95, 50, 80, 180],
} as const;
export type RioPose = keyof typeof RIO_POSES;

export function rioPoseOf(action?: Pick<HeroAction, 'moveName' | 'isCharging' | 'rioCharge'> | null): RioPose | undefined {
  if (action?.rioCharge) return undefined; // Twin Skies has its own directional cels.
  switch (action?.moveName) {
    case 'Triple Slice':
    case 'Thunder Talons':
    case 'Crossed Talon': return 'attack';
    case 'Heavenly Drive': return action.isCharging ? undefined : 'takeoff';
    case 'Heavenly Dive': return action.isCharging ? undefined : 'charge';
    case 'Smite': return 'smite';
  }
}
