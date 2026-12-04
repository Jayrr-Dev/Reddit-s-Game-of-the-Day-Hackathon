import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const LEDGE_RARE_CURIOS: readonly StoryCurio[] = [
  {
    id: 'rare-twin-eclipse-range-the-saddle-below-the-snow', title: 'The Saddle Below the Snow', region: 'Twin Eclipse Range', rarity: 'Rare', art: 'summit', since,
    description: 'The saddle’s still warm. The tracks around it are days old.',
    choices: [
      { label: 'Cinch the Saddle', detail: 'The lip of the ledge is starting to crumble.', cost: { kind: 'hp', amount: 9 }, effect: { kind: 'filteredCard', group: 'epicMovement' },
        outcome: 'The strap tears. As you swing back from the edge, you catch a folded pattern sewn into the lining.' },
      { label: 'Wrap the Leather Around Your Hands', detail: '', effect: { kind: 'openingGuard', amount: 15, fights: 1 },
        outcome: 'The old leather takes the bite out of the wind. You can close your hands without feeling the cold.' },
    ],
  },
  {
    id: 'rare-world-summit-the-light-misses-a-step', title: 'The Light Misses a Step', region: 'World Summit', rarity: 'Rare', art: 'summit', since,
    description: 'Every step is lit except one. The shadow looks deep enough to stand inside.',
    choices: [
      { label: 'Step into the Shadow', detail: '', cost: { kind: 'hp', amount: 8 }, effect: { kind: 'filteredCard', group: 'epicMovementOrGuard' },
        outcome: 'The step cuts your heel. You find something in the gap the light could not reach.' },
      { label: 'Stay in the Beams', detail: '', effect: { kind: 'heal', amount: 13 },
        outcome: 'You stand still until your eyes stop searching the dark. Only then does the warmth reach you.' },
    ],
  },
];
