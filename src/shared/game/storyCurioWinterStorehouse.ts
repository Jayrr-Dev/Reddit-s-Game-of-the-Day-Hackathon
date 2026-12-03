import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { ChainDefinition } from './storyCurioChains.ts';

const since = STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION;
const entryId = 'plan-glacier-march-the-winter-storehouse';
const thawedId = 'curio-the-winter-storehouse-thawed';
const unstableId = 'curio-the-winter-storehouse-unstable';
const presentation = { title: 'The Winter Storehouse', rarity: 'Legendary', region: 'Glacier March', art: 'snow', since } as const;

export const WINTER_STOREHOUSE_CHAIN: ChainDefinition = {
  id: entryId,
  expireOnRegionExit: true,
  entry: {
    sites: ['Snowfield', 'Birch Grove'],
    siteKinds: ['field'],
    regionStep: 2,
    event: {
      id: entryId,
      ...presentation,
      description: 'The lock is warm. The hinges are not.',
      choices: [{
        label: 'Bleed the Frost',
        detail: 'Hold your hand to the brass valve.',
        cost: { kind: 'hp', amount: 20 },
        effect: { kind: 'none' },
        outcome: 'A dark thread winds into the ice. Water knocks softly on the far side of the wall.',
      }, {
        label: 'Bar the Vent',
        detail: 'Shut the winter in.',
        effect: { kind: 'none' },
        outcome: 'The bar takes the full weight of the storm. Follow the iron pipe before it gives.',
      }],
    },
    choices: { 0: { kind: 'pending', stageId: thawedId }, 1: { kind: 'pending', stageId: unstableId } },
  },
  followUps: [{
    event: {
      id: thawedId,
      ...presentation,
      description: 'Steam lifts from a cobalt cistern. Someone pulled the benches out of the wind.',
      choices: [{
        label: 'Unshutter the Cistern',
        detail: 'Open the water to the pale light.',
        effect: { kind: 'healFull' },
        outcome: 'The last of the ice sighs against the sluice. You can feel the ends of your fingers again.',
      }],
    },
    choices: { 0: { kind: 'end' } },
  }, {
    event: {
      id: unstableId,
      ...presentation,
      description: 'The valve has split. Frost crosses the gantry in white sheets and goes on cutting through the iron.',
      choices: [{
        label: 'Pull the Winter Pin',
        detail: 'Stand where the shield used to be.',
        cost: { kind: 'hp', amount: 40, lethal: true },
        effect: { kind: 'card', card: 'hoarfrostFlask' },
        outcome: 'Winter breaks through the seam. The flask strikes the gantry once, cold enough to ring.',
      }],
    },
    choices: { 0: { kind: 'end' } },
  }],
};

