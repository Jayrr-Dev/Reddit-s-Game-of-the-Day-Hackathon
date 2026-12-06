import type { StoryCurio } from './storyCurios.ts';
import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';

// Exact Event Deckset rewards. The common story encounter supplies Leave.
export const EVENT_TARGETED_UTILITY_CURIOS = [
  {
    id: 'plan-glacier-march-the-white-reservoir',
    title: 'The White Reservoir', region: 'Glacier March', rarity: 'Epic', art: 'snow', since,
    description: "The ranger's latch is warm. The door is white.",
    choices: [
      { label: 'Borrow the Hail', detail: '', outcome: 'Something hard and cold rolls into your palm. The latch eases shut.', destroyCopies: { count: 2, eligibility: 'eligible' }, effect: { kind: 'card', card: 'hailkeepersKnuckle' } },
      { label: 'Shut the Latch', detail: '', outcome: 'The last thread of hail breaks. Warmth creeps back into your fingers.', effect: { kind: 'heal', amount: 20 } },
    ],
  },
  {
    id: 'uncommon-veiled-wilds-do-not-drink-this',
    title: 'Do Not Drink This', region: 'Veiled Wilds', rarity: 'Uncommon', art: 'forest', since,
    description: 'Iven glances toward the road.',
    speaker: { name: 'Iven Moth', opening: 'Poison. Terrible stuff.' },
    choices: [
      { label: 'Ask for the Poison', detail: '', outcome: 'Iven pours without looking down. The bitterness passes before you reach the road.', effect: { kind: 'heal', amount: 14 } },
      { label: 'Buy the Wrapped Bundle', detail: '', outcome: 'He wraps the label inward. The bottle is still warm when he presses it into your hand.', cost: { kind: 'gold', amount: 20 }, effect: { kind: 'card', card: 'marshCounterdose' } },
    ],
  },
  {
    id: 'plan-astral-highlands-the-flock-of-one-star',
    title: 'The Flock of One Star', region: 'Astral Highlands', rarity: 'Epic', art: 'highlands', since,
    description: 'The sheep bells answer one another. Then they all answer the sky.',
    choices: [
      { label: 'Return the Bell to the Flock', detail: '', outcome: 'The repaired bell rings low. One by one, the flock turns toward home.', cost: { kind: 'gold', amount: 65 }, effect: { kind: 'openingGuard', amount: 50, fights: 3 } },
      { label: 'Frame the Light', detail: '', outcome: 'You fold the last glint between two edges. It still rings when you turn it over.', destroyCopies: { count: 1, eligibility: 'eligible' }, effect: { kind: 'card', card: 'foldStar' } },
    ],
  },
] satisfies readonly StoryCurio[];
