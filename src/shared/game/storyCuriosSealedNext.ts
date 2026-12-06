import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import { HEX_BOX } from './items.ts';
import type { StoryCurio } from './storyCurios.ts';

export const SEALED_CURIOS: readonly StoryCurio[] = [
  {
    id: 'curio-the-moth-in-the-lock', title: 'The Moth in the Lock', rarity: 'Epic', art: 'ruins', since,
    description: 'Something soft taps from behind the keyhole.',
    choices: [
      { label: 'Let It Out', detail: 'Make sure there is room in your pack.', cost: { kind: 'gold', amount: 80 },
        effect: { kind: 'worldItem', item: HEX_BOX, quantity: 1 },
        outcome: 'The copper token vanishes into the slot. Something hard taps against your palm as the moth escapes.' },
      { label: 'Hold the Lock Shut', detail: 'A dark mark stirs beneath the brass.', curseFamily: 'War', effect: { kind: 'gold', amount: 72 },
        outcome: 'The tapping stops. Coins shake loose from the housing, but the lock leaves its shape on your hand.' },
    ],
  },
  {
    id: 'uncommon-global-a-small-unkindness', title: 'A Small Unkindness', rarity: 'Uncommon', art: 'roadside', since, outsideFinale: true,
    description: 'A second wax seal has been hidden beneath the first.',
    choices: [
      { label: 'Peel the Inner Seal', detail: 'The wax will take what you press into it.', destroyCopies: { count: 1, eligibility: 'eligible' }, effect: { kind: 'none' },
        outcome: 'The seal comes away with the card. For a moment you can see its shape in the wax.' },
      { label: 'Warm the Outer Seal', detail: '', effect: { kind: 'filteredCard', group: 'commonUtility' },
        outcome: 'The wrapping loosens. Someone took time to fold the corners in.' },
    ],
  },
];
