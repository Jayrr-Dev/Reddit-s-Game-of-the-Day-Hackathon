import { CURIO_DECK_WAGERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

const since = CURIO_DECK_WAGERS_CONQUEST_VERSION;
const destroyCopies = { count: 1, eligibility: 'nonstarter' } as const;

export const DECK_WAGER_CURIOS: readonly StoryCurio[] = [
  {
    id: 'uncommon-gilded-lowlands-a-rent-for-the-rain', title: 'A Rent for the Rain', rarity: 'uncommon',
    since, region: 'Gilded Lowlands', art: 'ruins',
    description: 'A drop falls past Pella’s nose and lands on the same name. It falls again.',

    speaker: { name: 'Pella', opening: 'Mind that page. The river took their house. I won’t have it take their names.' },
    choices: [
      { label: 'Dry the Ledger', detail: 'Hold the book out of the rain.', effect: { kind: 'heal', amount: 12 },
        outcome: 'There. Let the ink set. Come warm your hands while we wait.' },
      { label: 'Tear Out an Entry', detail: 'Choose a card to tear with it.', destroyCopies, effect: { kind: 'gold', amount: 28 },
        outcome: 'The levy’s gone. Take what the bridge owes, and mind where you spend it.' },
    ],
  },
  {
    id: 'uncommon-gilded-lowlands-one-dry-sleeve', title: 'One Dry Sleeve', rarity: 'uncommon',
    since, region: 'Gilded Lowlands', art: 'roadside',
    description: 'The scarecrow has a coat, a hat, and a boot for one very particular foot.',
    choices: [
      { label: 'Search the Sleeve', detail: 'Feel along the dry seam.', effect: { kind: 'gold', amount: 20 },
        outcome: 'The cuff turns inside out. Something clinks in your palm.' },
      { label: 'Leave a Spare Pattern', detail: 'Choose a card to cut for the patch.', destroyCopies, effect: { kind: 'gold', amount: 30 },
        outcome: 'The cut pieces take to the cloth. Something drops from the other sleeve.' },
    ],
  },
  {
    id: 'uncommon-glacier-march-the-empty-yoke', title: 'The Empty Yoke', rarity: 'uncommon',
    since, region: 'Glacier March', art: 'snow',
    description: 'The sled hasn’t moved. All the tracks walk away from it.',
    choices: [
      { label: 'Search the Harness', detail: 'Work the buckles loose.', effect: { kind: 'gold', amount: 26 },
        outcome: 'The bells are silent. The pouch behind them is not.' },
      { label: 'Feed the Stove', detail: 'Choose a card for the embers.', destroyCopies, effect: { kind: 'heal', amount: 14 },
        outcome: 'The flame takes hold. The feeling returns to your fingers.' },
    ],
  },
];
