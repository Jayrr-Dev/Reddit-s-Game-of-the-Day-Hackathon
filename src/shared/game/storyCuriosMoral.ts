import { MORAL_CURIOS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

// --- REGIONAL MORAL CURIOS (STORY V47+) ---
export const MORAL_CURIOS = [
  {
    id: 'curio-the-stone-brake', title: 'The Stone Brake', rarity: 'Common',
    art: 'ruins', region: 'Dominion Escarpment', since: MORAL_CURIOS_CONQUEST_VERSION,
    description: 'The empty sled is picking up speed. Below, a hauler is humming.',
    choices: [
      { label: 'Wedge the Runner', detail: 'The brake stone is within reach.',
        effect: { kind: 'none' }, outcome: 'Stone bites iron. The hauler climbs clear without looking up.' },
      { label: 'Cut the Salvage Loose', detail: 'The sled will reach the hauler before you can brake.',
        effect: { kind: 'gold', amount: 12 }, outcome: 'The coins catch in your sleeve. Below, the hauler crawls away from the track.' },
    ],
  },
  {
    id: 'curio-bread-for-tomorrow', title: 'Bread for Tomorrow', rarity: 'Rare',
    art: 'roadside', region: 'Gilded Lowlands', since: MORAL_CURIOS_CONQUEST_VERSION,
    description: 'The millers set one loaf aside for strangers. The winter sacks are sealed.',
    choices: [
      { label: 'Share the Common Loaf', detail: 'The winter stores can stay shut.',
        effect: { kind: 'heal', amount: 14 }, outcome: 'You break off a heel and leave the rest where the next traveler will find it.' },
      { label: 'Break the Wax Seals', detail: 'The village needs these stores. The wax pulses at your touch.',
        curseFamily: 'Famine', effect: { kind: 'gold', amount: 90 },
        outcome: 'The miller\'s reserve spills into your palm. The wax clings like a second skin.' },
    ],
  },
] satisfies readonly StoryCurio[];
