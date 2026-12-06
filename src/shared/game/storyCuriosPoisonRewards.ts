import type { StoryCurio } from './storyCurios.ts';

export const STORY_CURIO_LAST_SEED = {
  id: 'curio-the-last-seed-in-the-box',
  title: 'The Last Seed in the Box',
  region: 'Veiled Wilds',
  rarity: 'Common',
  art: 'forest',
  description: 'The keeper wrapped the empty spaces as carefully as the last seed.',
  choices: [
    {
      label: 'Press the Seed Into Mud', detail: '',
      effect: { kind: 'timedModifier', stat: 'poisonApplied', percent: 10, duration: { kind: 'region' } },
      outcome: 'The mud folds over the seed. A thin green line stays on your thumb.',
    },
    {
      label: 'Open the Smaller Wrapping', detail: '',
      effect: { kind: 'none' },
      outcome: 'It holds nothing but the creases of the folded cloth.',
    },
  ],
} as const satisfies StoryCurio;
