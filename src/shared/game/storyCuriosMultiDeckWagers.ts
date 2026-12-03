import { CURIO_DECK_WAGERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import { RESPEC_ITEM } from './items.ts';
import type { StoryCurio } from './storyCurios.ts';

export const MULTI_DECK_WAGER_CURIOS: readonly StoryCurio[] = [
  {
    id: 'curio-wet-mortar-verdict', title: 'Wet Mortar Verdict', rarity: 'Epic',
    since, region: 'Threefold Reach', art: 'cathedral',
    description: 'The mortar is still wet. Your mark is older than the wall.',
    choices: [
      { label: 'Scrape Off the Verdict', detail: 'Work chosen cards into the wet mortar.',
        destroyCopies: { minimum: 1, count: 3, eligibility: 'runOnly' },
        effect: { kind: 'none' }, outcome: 'The cards soften into the mortar. The old mark lifts with them.' },
      { label: 'Press the Seal', detail: 'Your hand knows where it fits.',
        curseFamily: 'War', effect: { kind: 'gold', amount: 72 },
        outcome: 'The wall takes your mark. Beyond it, something drags a chain over stone.' },
    ],
  },
  {
    id: 'curio-the-unfiled-footprint', title: 'The Unfiled Footprint', rarity: 'Rare',
    since, region: 'World Summit', art: 'cathedral',
    description: 'Istra keeps a hand on the closed docket.',
    speaker: { name: 'Istra Vale', opening: 'Ordinary people take the steps. The record only accounts for wings.' },
    choices: [
      { label: 'Press the Blank Docket', detail: 'Choose one card to go between the pages.',
        destroyCopies: { count: 1, eligibility: 'nonstarter' },
        effect: { kind: 'none' }, outcome: 'The docket snaps shut. When Istra opens it, the card is gone.' },
      { label: 'Leave Your Print', detail: 'Hold your hand still against the page.',
        curseFamily: 'War', effect: { kind: 'worldItem', item: RESPEC_ITEM, quantity: 1 },
        outcome: 'Istra blots the print, then slides a book across the sill. “Mind the steps.”' },
    ],
  },
];
