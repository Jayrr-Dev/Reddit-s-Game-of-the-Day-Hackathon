import { CURIO_DECK_WAGERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { ChainDefinition } from './storyCurioChains.ts';

const entryId = 'curio-the-blank-docket';
const stairId = entryId + '-service-stair';

export const BLANK_DOCKET_CHAIN: ChainDefinition = {
  id: entryId, expireOnRegionExit: true,
  entry: {
    event: {
      id: entryId, title: 'The Blank Docket', rarity: 'Epic', since, region: 'World Summit', art: 'cathedral',
      description: 'Istra rests a blank docket on the sill. She has turned it away from the light.',
      speaker: { name: 'Istra Vale', opening: 'If anyone asks, this sheet has nothing to say. Keep it that way until we reach the stairs.' },
      choices: [{
        label: 'Accept the Blank Docket', detail: 'Carry it without marking the page.',
        effect: { kind: 'none' }, outcome: 'Istra folds the blank page inward and sets it in your hand.',
      }],
    },
    choices: { 0: { kind: 'pending', stageId: stairId } },
  },
  followUps: [{
    event: {
      id: stairId, title: 'The Blank Docket', rarity: 'Epic', since, region: 'World Summit', art: 'cathedral',
      description: 'Istra is waiting at the foot of the service stair.',
      speaker: { name: 'Istra Vale', opening: 'One page can go up with the docket. Or you can hand it back, and we never had this talk.' },
      choices: [
        { label: 'Take the Service Stair', detail: 'Choose one card to go with the docket.',
          cost: { kind: 'gold', amount: 85 }, effect: { kind: 'albumTransfer' },
          outcome: 'Istra closes the docket over your card. You hear her steps until they fall out of earshot.' },
        { label: 'Hand Back the Docket', detail: 'Leave the page as you found it.',
          effect: { kind: 'heal', amount: 24 }, outcome: 'Istra takes the docket and gives you time to sit by the stair.' },
      ],
    },
    choices: { 0: { kind: 'end' }, 1: { kind: 'end' } },
  }],
};
