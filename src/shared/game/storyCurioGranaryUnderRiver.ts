import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { ChainDefinition } from './storyCurioChains.ts';

const since = STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION;
const entryId = 'plan-gilded-lowlands-the-granary-under-the-river';
const bridgeId = 'curio-the-granary-under-the-river-bridge';
const scene = { title: 'The Granary Under the River', rarity: 'Legendary', region: 'Gilded Lowlands', art: 'ruins', since } as const;

export const GRANARY_UNDER_RIVER_CHAIN: ChainDefinition = {
  id: entryId,
  expireOnRegionExit: true,
  entry: {
    sites: ['Village Green', "King's Road"],
    siteKinds: ['field'],
    regionStep: 0,
    event: {
      id: entryId,
      ...scene,
      description: 'The mill wheel turns. The river does not.',
      choices: [{
        label: 'Carry the Sluice Marker',
        detail: 'Follow the notch carved in the brass.',
        effect: { kind: 'none' },
        outcome: 'The marker fits in your hand. Its notch points along the bank toward the bridge.',
      }],
    },
    choices: { 0: { kind: 'pending', stageId: bridgeId } },
  },
  followUps: [{
    sites: ['River Bridge'],
    event: {
      id: bridgeId,
      ...scene,
      description: 'Two chains run from the sluice. One reaches toward the mill hamlet; the other vanishes into deep water.',
      choices: [{
        label: 'Lift the Village Gate',
        detail: 'Pay the millhands to open the sluice.',
        cost: { kind: 'gold', amount: 225 },
        effect: { kind: 'openingGuard', amount: 50, fights: 3, revive: true },
        outcome: 'The millhands lean on the rollers. As the river runs toward the cottages, their shadows rise and stand beside yours.',
      }, {
        label: 'Flood the Private Vault',
        detail: 'Stake the gold on an old lock giving way.',
        cost: { kind: 'gold', amount: 200 },
        effect: { kind: 'goldWager', chance: 50, gross: 450, miss: 'The chain slips. The lock holds. The river keeps what it was owed.' },
        outcome: 'The lock bursts against the current. Gold spills against the grate and stays there long enough for you to reach it.',
      }],
    },
    choices: { 0: { kind: 'end' }, 1: { kind: 'end' } },
  }],
};

