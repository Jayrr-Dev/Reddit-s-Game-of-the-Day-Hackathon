/** Visual thresholds only; do not affect Burn's damage or decay. */
export const burnVisualTier = (stacks: number) => stacks < 10 ? 0 : stacks < 20 ? 1 : stacks < 30 ? 2 : 3;
export const BURN_RIM = [
  { spread: 1.1, distortion: 2.5, flame: .26, core: .28, blur: .85 },
  { spread: 2.65, distortion: 7, flame: .45, core: .47, blur: 1.2 },
  { spread: 5, distortion: 13, flame: .61, core: .66, blur: 1.7 },
  { spread: 8, distortion: 20, flame: .74, core: .85, blur: 2.2 },
] as const;
