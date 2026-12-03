import { FILTERED_CURIO_REWARDS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const FILTERED_LOWLANDS_CURIOS = [
  {
    id: 'uncommon-gilded-lowlands-a-dry-square-of-earth',
    title: 'A Dry Square of Earth',
    region: 'Gilded Lowlands',
    rarity: 'Uncommon',
    art: 'roadside',
    description: 'The roof sags on three sides. On the fourth, whoever slept here never finished the wall.',
    since: FILTERED_CURIO_REWARDS_CONQUEST_VERSION,
    choices: [
      { label: 'Wall Up the Gap', detail: '', effect: { kind: 'heal', amount: 13 }, outcome: 'The last stone steadies the roof. Even the rain sounds farther away.' },
      { label: 'Search the Bedding', detail: '', effect: { kind: 'utilityCard', rarity: 'common' }, outcome: 'Something small falls out of the dry reeds.' },
    ],
  },
  {
    id: 'uncommon-gilded-lowlands-the-unmoored-toll',
    title: 'The Unmoored Toll',
    region: 'Gilded Lowlands',
    rarity: 'Uncommon',
    art: 'roadside',
    description: 'The lock still holds. The post it was fixed to has gone downstream.',
    since: FILTERED_CURIO_REWARDS_CONQUEST_VERSION,
    choices: [
      { label: 'Fish Out the Toll', detail: '', effect: { kind: 'gold', amount: 23 }, outcome: 'The current keeps the chain. You keep what was in the mud.' },
      { label: 'Break the Rust Seal', detail: '', cost: { kind: 'gold', amount: 16 }, effect: { kind: 'utilityCard', rarity: 'common' }, outcome: 'You leave enough for a new latch. The old seal comes away in rust flakes.' },
    ],
  },
  {
    id: 'uncommon-gilded-lowlands-the-barge-oven',
    title: 'The Barge Oven',
    region: 'Gilded Lowlands',
    rarity: 'Uncommon',
    art: 'roadside',
    description: 'Even with its nose in the mud, the bakery hasn’t missed dawn.',
    since: FILTERED_CURIO_REWARDS_CONQUEST_VERSION,
    choices: [
      { label: 'Warm Your Hands', detail: '', effect: { kind: 'heal', amount: 11 }, outcome: 'Your fingers loosen in the heat. The oven ticks as the bricks cool.' },
      { label: 'Buy the Sealed Parcel', detail: '', cost: { kind: 'gold', amount: 20 }, effect: { kind: 'utilityCard', rarity: 'uncommon' }, outcome: 'The twine pulls free. The cloth smells faintly of the oven.' },
    ],
  },
] satisfies readonly StoryCurio[];

// Both authored paths are available in the shared v52 build.
export const SEDGE_UNDER_GLASS = {
  id: 'uncommon-gilded-lowlands-sedge-under-glass',
  title: 'Sedge Under Glass',
  region: 'Gilded Lowlands',
  rarity: 'Uncommon',
  art: 'roadside',
  description: 'Someone kept one blade of summer pressed flat against the flood.',
  since: FILTERED_CURIO_REWARDS_CONQUEST_VERSION,
  choices: [
    { label: 'Hold It to the Sun', detail: '', effect: { kind: 'timedModifier', stat: 'healingReceived', percent: 10, duration: { kind: 'fights', count: 1 } }, outcome: 'Sunlight passes through a single blade. You feel the warmth after lowering the glass.' },
    { label: 'Open the Frame', detail: '', cost: { kind: 'gold', amount: 18 }, effect: { kind: 'utilityCard', rarity: 'uncommon' }, outcome: 'The coins weigh down the hook. A folded piece of cloth lies inside the frame.' },
  ],
} as const;
