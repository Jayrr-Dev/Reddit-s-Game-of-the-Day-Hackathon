import { CURIO_DECK_WAGERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const RARE_DECK_WAGER_CURIOS: readonly StoryCurio[] = [
  {
    id: 'curio-trade-a-few-words', title: 'Trade a Few Words', rarity: 'Rare',
    since, region: 'Veiled Wilds', art: 'forest',
    description: 'A reed bench stands where the path disappears into the water.',
    speaker: { name: 'Iven Moth', opening: 'You came back. Sit if you like. The reeds don’t mind a little quiet.' },
    choices: [
      { label: 'Sit on the Reed Bench', detail: 'Listen to the water under the reeds.',
        effect: { kind: 'heal', amount: 12 }, outcome: 'Iven makes room. Neither of you says how long you sit there.' },
      { label: 'Wrap the Remedy', detail: 'Choose a card to wrap around the vial.',
        destroyCopies: { count: 1, eligibility: 'nonstarterNonJudgement' }, effect: { kind: 'gold', amount: 55 },
        outcome: 'The wrapping is dark where the vial touches it. Iven sets a purse on the bench.' },
    ],
  },
  {
    id: 'curio-a-deck-for-the-defendant', title: 'A Deck for the Defendant', rarity: 'Rare',
    since, region: 'Threefold Reach', art: 'cathedral',
    description: 'The hearing room has no bench for the accused.',
    speaker: { name: 'Canon Neris Vell', opening: 'If you need a name for the record, use mine.' },
    choices: [
      { label: 'Submit a Card as Evidence', detail: 'Choose one card to enter into the record.',
        destroyCopies: { count: 1, eligibility: 'eligible' }, effect: { kind: 'gold', amount: 60 },
        outcome: 'Neris files the card under her own name. She leaves the witness fee beside the ledger.' },
      { label: 'Hear the Petition', detail: 'Keep your cards and stay for the hearing.',
        effect: { kind: 'heal', amount: 10 }, outcome: 'Neris reads the petition aloud. When she comes to your name, she leaves a silence in its place.' },
    ],
  },
];
