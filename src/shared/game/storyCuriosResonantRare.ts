import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import { RESPEC_ITEM } from './items.ts';
import type { StoryCurio } from './storyCurios.ts';

export const RESONANT_RARE_CURIOS: readonly StoryCurio[] = [
  {
    id: 'rare-dominion-escarpment-the-fourth-through-fire', title: 'The Fourth Through Fire',
    region: 'Dominion Escarpment', rarity: 'Rare', art: 'highlands', since,
    description: 'Three sets of boots crossed the ash. Four shadows reached the door.',
    choices: [
      { label: 'Reach Through the Draft', detail: 'The draft is hot enough to blister.',
        cost: { kind: 'hp', amount: 10 }, effect: { kind: 'worldItem', item: RESPEC_ITEM, quantity: 1 },
        outcome: 'Something scrapes the threshold. A thumb-worn volume drops into your hand.' },
      { label: 'Seal the Draft', detail: '', effect: { kind: 'gold', amount: 65 },
        outcome: 'With the draft stilled, you can hear a row of coin purses knocking against the crew hooks.' },
    ],
  },
  {
    id: 'rare-world-summit-one-note-lower', title: 'One Note Lower',
    region: 'World Summit', rarity: 'Rare', art: 'summit', since,
    description: 'A breath from the brass shakes the chimes. No one put their lips to it.',
    choices: [
      { label: 'Sound the Low Note', detail: '', cost: { kind: 'gold', amount: 45 },
        effect: { kind: 'timedModifier', stat: 'magicDamage', percent: 15, duration: { kind: 'region' } },
        outcome: 'The tied votive splits. When the brass finally falls silent, the note still answers every breath you take.' },
      { label: 'Mute the Horn', detail: '', effect: { kind: 'gold', amount: 60 },
        outcome: 'The resonator crumbles in your fist. You find the watch station’s salvage deposit behind the mount.' },
    ],
  },
];
