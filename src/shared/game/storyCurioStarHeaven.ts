import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { ChainDefinition } from './storyCurioChains.ts';

const entryId = 'plan-astral-highlands-the-star-heaven-miscounted';
const exposureId = 'curio-the-star-heaven-miscounted-exposure';
const scene = { title: 'The Star Heaven Miscounted', rarity: 'Legendary', region: 'Astral Highlands', art: 'starfall',
  since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } as const;

export const STAR_HEAVEN_CHAIN: ChainDefinition = {
  id: entryId,
  expireOnRegionExit: true,
  entry: {
    sites: ['Ancient Ruins', 'Old Aqueduct'],
    siteKinds: ['depths', 'field'],
    regionStep: 2,
    event: {
      id: entryId,
      ...scene,
      description: 'One star moves when the glass is still. One moves when you look away.',
      speaker: { name: 'Sera Vane', opening: 'Welcome to the Old Observatory. Heaven sent these charts back. Yours came back empty.' },
      choices: [{
        label: 'Focus the Broken Lens',
        detail: 'Bring the wandering star into the fracture.',
        effect: { kind: 'none' },
        outcome: 'Hold that. Good. We need higher ground before I can see where it goes.',
      }],
    },
    choices: { 0: { kind: 'pending', stageId: exposureId } },
  },
  followUps: [{
    sites: ['Starvault', 'The High Observatory', 'High Crown', 'Ashkeep'],
    siteKinds: ['city', 'capital'],
    event: {
      id: exposureId,
      ...scene,
      description: 'The ink has gone still. The reflection has not.',
      speaker: { name: 'Sera Vane', opening: 'Count again. I want to hear where you stop.' },
      choices: [{
        label: 'Follow the Uncounted Star',
        detail: 'Fund Sera’s rejected chart and carry the mark it points to.',
        cost: { kind: 'gold', amount: 250 },
        curseFamily: 'War',
        effect: { kind: 'runRelic', relic: 'falseNorth' },
        outcome: 'Keep the needle. If someone asks whose sky that is, say you never learned to count.',
      }, {
        label: 'Darken the Lens',
        detail: 'Feed two cards that are not bound to a quest into the darkened glass.',
        destroyCopies: { count: 2, eligibility: 'eligible' },
        effect: { kind: 'timedModifier', stat: 'magicDamage', percent: 25, duration: { kind: 'run' } },
        outcome: 'One light for each page. Then she turns the glass over so you can see what your shadow has been reading.',
      }],
    },
    choices: { 0: { kind: 'end' }, 1: { kind: 'end' } },
  }],
};