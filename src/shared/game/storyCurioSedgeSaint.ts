import { FILTERED_CURIO_REWARDS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const ROOT_THAT_BORROWED_BONES = {
  id: 'curio-veiled-wilds-the-root-that-borrowed-bones',
  title: 'The Root That Borrowed Bones',
  region: 'Veiled Wilds',
  rarity: 'Epic',
  art: 'forest',
  description: 'The alder lifts one root. The others curl away.',
  since: FILTERED_CURIO_REWARDS_CONQUEST_VERSION,
  choices: [
    { label: 'Feed the Root', detail: 'Two hollows wait beneath the alder.',
      destroyCopies: { count: 2, eligibility: 'commonPlusNonBound' },
      effect: { kind: 'card', card: 'sedgeSaint' },
      outcome: 'The roots close over the offering. Something stands up in the reeds.' },
    { label: 'Cut the Straws', detail: 'The reeds are taut against the bark.',
      effect: { kind: 'heal', amount: 20 },
      outcome: 'The straws snap. Cool sap runs over your knuckles.' },
  ],
} satisfies StoryCurio;
