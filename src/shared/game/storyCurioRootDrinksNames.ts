import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import { UNNAMED_RING } from './equipmentCatalog.ts';
import type { ChainDefinition } from './storyCurioChains.ts';

const entryId = 'plan-veiled-wilds-the-root-that-drinks-names';
const cisternId = 'curio-root-that-drinks-names-cistern';
const scene = { title: 'The Root That Drinks Names', rarity: 'Legendary', region: 'Veiled Wilds', art: 'forest',
  since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } as const;

export const ROOT_DRINKS_NAMES_CHAIN: ChainDefinition = {
  id: entryId,
  expireOnRegionExit: true,
  entry: {
    sites: ['Elven Forest', 'Deep Forest'],
    siteKinds: ['field'],
    regionStep: 0,
    event: {
      id: entryId,
      ...scene,
      description: 'The roots curl around each other. They leave one space empty.',
      choices: [{
        label: 'Touch the Empty Knot',
        detail: 'Follow the thin root where it slips below the path.',
        effect: { kind: 'none' },
        outcome: 'The pale root tightens under your fingers. Farther down the path, you hear water rise.',
      }],
    },
    choices: { 0: { kind: 'pending', stageId: cisternId } },
  },
  followUps: [{
    sites: ['Elven Forest', 'Deep Forest', 'Birch Grove', 'Marsh'],
    siteKinds: ['field'],
    event: {
      id: cisternId,
      ...scene,
      description: 'Two names are scratched into the cistern wall. A third keeps appearing beneath the water.',
      choices: [{
        label: 'Give It a Name',
        detail: 'Surrender two Epic or Legendary cards. Neither returns.',
        destroyCopies: { count: 2, eligibility: 'epicPlus' },
        effect: { kind: 'fixedEquipment', id: UNNAMED_RING },
        outcome: 'The root draws both names into the water. It leaves a ring on the stone, blank where a seal should be.',
      }, {
        label: 'Let It Drink',
        detail: 'Lower your hand to the water.',
        curseFamily: 'Famine',
        effect: { kind: 'timedModifier', stat: 'afflictionDamage', percent: 30, duration: { kind: 'run' } },
        outcome: 'The cistern drinks the shadow of your hand. The letters below stop moving.',
      }],
    },
    choices: { 0: { kind: 'end' }, 1: { kind: 'end' } },
  }],
};