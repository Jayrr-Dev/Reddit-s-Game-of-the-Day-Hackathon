import { FILTERED_CURIO_REWARDS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

// Fixed Event Deckset recovery cards and one separately seeded public offer.
export const EVENT_RECOVERY_UTILITY_CURIOS = [
  {
    id: 'plan-global-the-loose-rivet',
    title: 'The Loose Rivet', rarity: 'Uncommon', art: 'roadside', since, outsideFinale: true,
    description: 'The lip of the box answers a fingernail like a harp string.',
    choices: [
      { label: 'Free the rivet', detail: '', outcome: 'The rivet slips out. Someone wrapped the spare to keep it from rattling.', effect: { kind: 'card', card: 'spareWedge' } },
      { label: 'Work the catch', detail: '', outcome: 'The catch springs back. You fold the one you picked under your coat.', cost: { kind: 'gold', amount: 20 }, effect: { kind: 'revealedCard', group: 'looseRivetOrdinaryCommonToRare', offerCount: 2 } },
    ],
  },
  {
    id: 'plan-global-the-hollow-spool',
    title: 'The Hollow Spool', rarity: 'Uncommon', art: 'roadside', since, outsideFinale: true,
    description: 'A length of thread winds itself out of the gap.',
    choices: [
      { label: 'Wind the thread', detail: '', outcome: 'The spool grows warm in your hand. You tuck in the free end.', effect: { kind: 'card', card: 'woundThread' } },
      { label: 'Unpick the seam', detail: '', outcome: 'The cloth parts. Coins spill into your palm, one at a time.', effect: { kind: 'gold', amount: 26 } },
    ],
  },
  {
    id: 'plan-global-the-peddlers-offcut',
    title: "The Peddler's Offcut", rarity: 'Common', art: 'roadside', since, outsideFinale: true,
    description: 'A roll of waxed cloth catches on a thorn.',
    choices: [
      { label: 'Pull the cloth free', detail: '', outcome: 'The thorn lets go. The inner turn is still clean.', effect: { kind: 'card', card: 'offcutBandage' } },
    ],
  },
] satisfies readonly StoryCurio[];
