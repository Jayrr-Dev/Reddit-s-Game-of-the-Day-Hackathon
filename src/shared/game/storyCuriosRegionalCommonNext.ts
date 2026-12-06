import type { StoryCurio } from './storyCurios.ts';

// New content is gated so it cannot change existing seeded Curio draws.
const NEXT_REGIONAL_VERSION = 50;

export const REGIONAL_COMMON_NEXT_CURIOS = [
  {
    id: 'curio-the-lock-tenders-supper',
    title: 'The Lock Tenders’ Supper',
    region: 'Gilded Lowlands',
    rarity: 'Common',
    art: 'roadside',
    description: 'The meal is cold, but the two bowls have been set close together.',
    since: NEXT_REGIONAL_VERSION,
    choices: [
      { label: 'Warm the Broth', detail: '', effect: { kind: 'heal', amount: 11 }, outcome: 'The broth takes the chill out of your fingers.' },
      { label: 'Turn Out the Apron', detail: '', effect: { kind: 'gold', amount: 13 }, outcome: 'A few bright coins rattle against the bench.' },
    ],
  },
  {
    id: 'curio-the-mittens-are-fighting',
    title: 'The Mittens Are Fighting',
    region: 'Glacier March',
    rarity: 'Common',
    art: 'snow',
    description: 'Someone’s left hand has a grudge against their right.',
    since: NEXT_REGIONAL_VERSION,
    choices: [
      { label: 'Separate the Mittens', detail: '', effect: { kind: 'heal', amount: 8 }, outcome: 'Both mittens let go at once. Their warmth stays in your fingers.' },
    ],
  },
  {
    id: 'curio-the-eels-trial',
    title: 'The Eel’s Trial',
    region: 'Veiled Wilds',
    rarity: 'Common',
    art: 'forest',
    description: 'The accused refuses to answer. The spoon is wet.',
    since: NEXT_REGIONAL_VERSION,
    choices: [
      { label: 'Return the Stolen Spoon', detail: '', effect: { kind: 'gold', amount: 13 }, outcome: 'The eel slides off the cushion. The basket washes up in its place.' },
    ],
  },
] as const satisfies readonly (Omit<StoryCurio, 'since'> & { since: typeof NEXT_REGIONAL_VERSION })[];
