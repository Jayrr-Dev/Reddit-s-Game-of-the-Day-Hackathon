import { CARD_COPY_CURIOS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const CARD_COPY_CURIOS: readonly StoryCurio[] = [
  {
    id: 'curio-the-copper-press', title: 'The Copper Press', rarity: 'Rare',
    since, region: 'Gilded Lowlands', art: 'ruins',
    description: 'A copper press still clacks inside the ruined tollhouse. Its tray is full of blank cards.',
    choices: [
      { label: 'Print a Copy', detail: 'Choose a non-Unique card from your deck. The press copies the card, but not its Imbues.',
        cost: { kind: 'gold', amount: 45 }, effect: { kind: 'copyDeckCard' },
        outcome: 'The press gives one hard clack. You lift two cards from the tray, and only one is warm.' },
    ],
  },
  {
    id: 'curio-the-mirror-under-ice', title: 'The Mirror Under Ice', rarity: 'Rare',
    since, region: 'Glacier March', art: 'snow',
    description: 'Beneath the lake ice, your reflection holds a card you have not drawn.',
    choices: [
      { label: 'Reach Through the Ice', detail: 'Choose a non-Unique card from your deck. Its reflection copies the card, but not its Imbues.',
        cost: { kind: 'hp', amount: 12 }, effect: { kind: 'copyDeckCard' },
        outcome: 'Your fingers come back numb. The second card is dry. Under the ice, your reflection opens an empty hand.' },
    ],
  },
];
