import { HEX_BOX } from './items.ts';
import type { ChainDefinition } from './storyCurioChains.ts';

export const FALLEN_MERIDIAN_ID = 'curio-astral-highlands-the-fallen-meridian';
export const MERIDIAN_EXPOSURE_ID = FALLEN_MERIDIAN_ID + '-exposure';

export const FALLEN_MERIDIAN_CHAIN = {
  id: FALLEN_MERIDIAN_ID, expireOnRegionExit: true,
  entry: {
    event: {
      id: FALLEN_MERIDIAN_ID, title: 'The Fallen Meridian', region: 'Astral Highlands', rarity: 'Epic',
      art: 'starfall', since: 52,
      description: 'The brass line hangs in the air. One end is still falling.',
      choices: [{
        label: 'Mount the Shard', detail: 'This takes the next Curio you find in the Astral Highlands.',
        outcome: 'You lodge the shard in the brass frame. It holds a thread of light toward the observatory.',
        effect: { kind: 'none' },
      }],
    },
    choices: { 0: { kind: 'pending', stageId: MERIDIAN_EXPOSURE_ID, stops: 0 } },
  },
  followUps: [{
    event: {
      id: MERIDIAN_EXPOSURE_ID, title: 'The Fallen Meridian', region: 'Astral Highlands', rarity: 'Epic',
      art: 'ruins', since: 52,
      description: 'A sliver of light crosses the dark observatory and stops at the edge of the frame.',
      choices: [
        { label: 'Catch the Falling End', detail: '',
          destroyCopies: { count: 1, eligibility: 'skillNonBound' },
          effect: { kind: 'timedModifier', stat: 'magicDamage', percent: 25, duration: { kind: 'run' } },
          outcome: 'The card disappears in the light. The falling line holds steady, burning in its place.' },
        { label: 'Sight Along the Shard', detail: '', cost: { kind: 'gold', amount: 45 },
          effect: { kind: 'worldItem', item: HEX_BOX, quantity: 1 },
          outcome: 'Where the ray meets the floor, a sealed box sits in a shallow cut in the stone.' },
      ],
    },
    choices: { 0: { kind: 'end' }, 1: { kind: 'end' } },
  }],
} satisfies ChainDefinition;
