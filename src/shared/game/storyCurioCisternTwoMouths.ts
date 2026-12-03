import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import { SUNCLAY_RING } from './equipmentCatalog.ts';
import type { ChainDefinition } from './storyCurioChains.ts';

const since = STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION;
const entryId = 'plan-dawnfire-basin-the-cistern-has-two-mouths';
const stageId = 'curio-the-cistern-has-two-mouths-sluice';
const scene = { title: 'The Cistern Has Two Mouths', rarity: 'Legendary', region: 'Dawnfire Basin', art: 'dunes', since } as const;

/** The late Dawn Dominion cistern leads to the dry Dune Sea waystation. */
export const CISTERN_TWO_MOUTHS_CHAIN: ChainDefinition = {
  id: entryId,
  expireOnRegionExit: true,
  entry: {
    sites: ['Desert Palace'],
    siteKinds: ['field'],
    regionStep: 2,
    event: {
      id: entryId,
      ...scene,
      description: 'One pipe rings. From the other, you hear bowls being laid out.',
      speaker: { name: 'Najet Sunclay', opening: 'One pipe rings. From the other, you hear bowls being laid out.' },
      choices: [{
        label: 'Open the Inspection Gate',
        detail: 'See where the two pipes part.',
        effect: { kind: 'none' },
        outcome: 'Najet lifts the latch. The dry pipe goes on beneath the road to the waystation.',
      }],
    },
    choices: { 0: { kind: 'pending', stageId } },
  },
  followUps: [{
    sites: ['Dune Sea'],
    siteKinds: ['field', 'city'],
    event: {
      id: stageId,
      ...scene,
      description: 'Dry bowls wait in a row beneath the public pipe.',
      speaker: { name: 'Najet Sunclay', opening: 'Hear them setting down the bowls? They still expect something to come.' },
      choices: [{
        label: 'Send Water Downhill',
        detail: 'Pay to reopen the public pipes.',
        cost: { kind: 'gold', amount: 250 },
        effect: { kind: 'fixedEquipment', id: SUNCLAY_RING },
        outcome: 'The dry pipe bellows, then runs clear. Najet presses a baked clay ring into your palm while the bowls fill.',
      }, {
        label: 'Shatter the Old Pipe',
        detail: 'The bowls are not your concern.',
        effect: { kind: 'healFull' },
        curseFamily: 'Famine',
        outcome: 'Water pours through the break. It runs over your wounds and sinks into the sand before reaching the first bowl.',
      }],
    },
    choices: { 0: { kind: 'end' }, 1: { kind: 'end' } },
  }],
};

