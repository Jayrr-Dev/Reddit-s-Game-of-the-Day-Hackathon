import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { ChainDefinition } from './storyCurioChains.ts';

const since = STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION;
const entryId = 'plan-world-summit-the-seventh-breath';
const stageId = 'curio-the-seventh-breath-skywalk';

/** World Summit's Mountain Pass Curio leads once to the outer Castle Gates skywalk. */
export const SEVENTH_BREATH_CHAIN: ChainDefinition = {
  id: entryId,
  expireOnRegionExit: true,
  entry: {
    sites: ['Mountain Pass'],
    siteKinds: ['field'],
    event: {
      id: entryId,
      title: 'The Seventh Breath',
      rarity: 'Legendary',
      region: 'World Summit',
      art: 'summit',
      since,
      description: 'The trumpets are silent. Their shadows are not.',
      choices: [{
        label: 'Trace the Hollow Chime',
        detail: 'Follow the seventh shadow to the stair.',
        effect: { kind: 'none' },
        outcome: 'The shadows draw together. Above them, a walk of white stone passes into the cloud.',
      }],
    },
    choices: { 0: { kind: 'pending', stageId } },
  },
  followUps: [{
    sites: ['Castle Gates'],
    siteKinds: ['field', 'city'],
    event: {
      id: stageId,
      title: 'The Seventh Breath',
      rarity: 'Legendary',
      region: 'World Summit',
      art: 'summit',
      since,
      description: 'Far below the skywalk, cloud swallows the stairs. A cold censer swings where a muted bell hangs over the drop.',
      choices: [{
        label: 'Lift the Censer',
        detail: 'Take its weight. Let the shadow take yours.',
        effect: { kind: 'lethalRevive' },
        curseFamily: 'Death',
        outcome: 'The ash goes cold. Something behind your ribs draws a breath that is not yours.',
      }, {
        label: 'Ring the Muted Bell',
        detail: 'Offer two Epic or Legendary cards.',
        destroyCopies: { count: 2, eligibility: 'epicPlus' },
        effect: { kind: 'timedModifier', stat: 'magicDamage', percent: 75, duration: { kind: 'fights', count: 1 } },
        outcome: 'The bell rings without sound. Cold light races across the stone and gathers in your hands.',
      }],
    },
    choices: { 0: { kind: 'end' }, 1: { kind: 'end' } },
  }],
};

