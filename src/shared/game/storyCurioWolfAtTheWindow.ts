import { FILTERED_CURIO_REWARDS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const WOLF_AT_THE_WINDOW_CURIO = {
  id: 'uncommon-glacier-march-wolf-at-the-window',
  title: 'Wolf at the Window', region: 'Glacier March', rarity: 'Uncommon', art: 'snow', since,
  description: 'The claw marks stop at the sill. There is frost only on the inside.',
  choices: [
    { label: 'Seal the Window', detail: '', outcome: 'The boards close over the frost. At last, the little shelter holds its warmth.', effect: { kind: 'heal', amount: 12 } },
    { label: 'Salvage the Snare', detail: '', outcome: 'The coins settle in the shelter box. You unhook the bundle from the sill.', cost: { kind: 'gold', amount: 18 }, effect: { kind: 'filteredCard', group: 'wolfShelterTrap' } },
  ],
} satisfies StoryCurio;
