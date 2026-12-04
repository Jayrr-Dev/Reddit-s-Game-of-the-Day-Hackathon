import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const STRUCK_ONCE_TOO_OFTEN_CURIO = {
  id: 'plan-dominion-escarpment-struck-once-too-often',
  title: 'Struck Once Too Often', region: 'Dominion Escarpment', rarity: 'Epic', art: 'highlands', since,
  description: 'Dorr holds his hammer a finger above the seam.',
  speaker: { name: 'Dorr Flintvein', opening: "It'll take one last blow. The trick is knowing which piece should take it." },
  choices: [{
    label: 'Strike the Seam', detail: '', cost: { kind: 'gold', amount: 75 },
    outcome: 'The old piece breaks under the hammer. The mark comes up clean on the other.',
    effect: { kind: 'imbueTransfer' },
  }],
} satisfies StoryCurio;
