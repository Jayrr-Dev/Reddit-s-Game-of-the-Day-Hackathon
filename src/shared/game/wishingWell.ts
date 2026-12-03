export const WELL_OFFERINGS = [10, 30, 60] as const;
export type WellOffering = typeof WELL_OFFERINGS[number];

// Roll quality first, then a distinct outcome. Every price shares every outcome.
const POOL = [
  ['The ripples fade. Nothing comes back.'],
  ['A corked vial washes up: Healing Balm.', 'A dull ring rises: Iron Ward.',
    'A Common draft card floats to the surface.', 'A small pouch surfaces: 5 Gold.',
    'An oilskin packet washes up: Field Ration.'],
  ['A sealed vial rises from the well: Greater Healing Balm.', 'A Rare draft card drifts into reach.',
    'A Rare run Artifact rests on the rim.', 'A silver purse rises from below: 20 Gold.',
    'A Rare Ring glints beneath the surface.'],
  ['An Epic draft card rises from the dark.', 'An Epic run Artifact floats to the rim.',
    'An Epic Amulet catches the light.', 'A heavy purse rises from the well: 50 Gold.',
    'An Epic Ring surfaces in a swirl of silt.'],
  ['A Legendary draft card floats up without a ripple.', 'A Legendary Amulet rises from the deep.',
    'A Legendary run Artifact appears on the rim.', 'A Legendary Ring surfaces on a thread of light.'],
] as const;

const WEIGHTS: Record<WellOffering, readonly [number, number, number, number, number]> = {
  10: [45, 36, 13, 5, 1],
  30: [33, 32, 21, 11, 3],
  60: [23, 23, 24, 22, 8],
};

export const WELL_FORTUNES = ['The last ripple folds into the dark.', 'Something taps the stone from below.', 'A glint breaks the surface, then holds.', 'The water climbs the stone without spilling.', 'In the black water, a second sky opens.'] as const;
export type WellFortune = { quality: number };
export const isWellOffering = (amount: unknown): amount is WellOffering => WELL_OFFERINGS.some(value => value === amount);

/** Pick quality and a distinct outcome using independent rolls in [0, 1). */
export function rollWishingWell(amount: WellOffering, qualityRoll: number, outcomeRoll: number) {
  const weights = WEIGHTS[amount];
  let threshold = 0;
  const quality = weights.findIndex(weight => (threshold += weight) > qualityRoll * 100);
  const options = POOL[quality] ?? POOL[POOL.length - 1]!;
  const variant = Math.floor(outcomeRoll * options.length);
  return { quality, variant, text: options[variant]! };
}
