import { CURIO_DECK_WAGERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { ChainDefinition } from './storyCurioChains.ts';

const id = 'curio-court-of-empty-chairs';
const ribbons = ['Ash', 'Flax'] as const;
const region = 'Threefold Reach' as const;

export const COURT_EMPTY_CHAIRS_CHAIN: ChainDefinition = {
  id, expireOnRegionExit: true,
  entry: {
    sites: ['Cathedral Way', 'Cathedral Nave', 'The Reliquary'],
    event: {
      id, title: 'Court of Empty Chairs', rarity: 'Legendary', since, region, art: 'cathedral',
      description: 'Nine chairs face the bench. The tenth faces the door.',
      speaker: { name: 'Canon Neris Vell', opening: 'Every ribbon once had a witness. Carry a petition, if you mean to answer for one.' },
      choices: [
        { label: 'Carry the Ash Ribbon', detail: 'Take the petition tied with ash-grey cloth.',
          effect: { kind: 'none' }, outcome: 'Neris folds the petition once. The ash-grey ribbon is left loose enough to undo.' },
        { label: 'Carry the Flax Ribbon', detail: 'Take the petition tied with bleached flax.',
          effect: { kind: 'none' }, outcome: 'The old flax catches on your knuckle. Neris tells you where to meet her.' },
      ],
    },
    choices: { 0: { kind: 'pending', stageId: id + '-ash' }, 1: { kind: 'pending', stageId: id + '-flax' } },
  },
  followUps: ribbons.map(ribbon => ({
    event: {
      id: id + '-' + ribbon.toLowerCase(), title: 'Court of Empty Chairs', rarity: 'Legendary', since, region, art: 'cathedral',
      description: 'The empty chairs are already in session.',
      speaker: { name: 'Canon Neris Vell', opening: ribbon + ' ribbon, as you brought it. The clerk is ready to strike one name and write another.' },
      choices: [
        { label: 'Strike the Charge', detail: 'Choose three cards to give the clerk.',
          effect: { kind: 'albumTransfer', count: 3 }, outcome: 'Three places in the record are filled. The charge no longer has a name.' },
        { label: 'Name Yourself Defendant', detail: 'Enter your name in the vacant line.',
          curseFamily: 'Death', effect: { kind: 'card', card: 'objection' },
          outcome: 'The clerk writes your name. Neris leaves the black quill where you can reach it.' },
      ],
    },
    choices: { 0: { kind: 'end' }, 1: { kind: 'end' } },
  })),
};
