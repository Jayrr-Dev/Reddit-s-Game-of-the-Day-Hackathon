import { RESPEC_ITEM } from './items.ts';
import type { ChainDefinition } from './storyCurioChains.ts';

export const FOURTH_SHADOW_ID = 'curio-dominion-escarpment-the-fourth-shadow';
export const FOURTH_SHADOW_LIFT_ID = FOURTH_SHADOW_ID + '-service-lift';
export const FORGE_LIFT_ROOM = 932;
export const FORGE_LIFT_NAME = 'Deep Forge Service Lift';

export const FOURTH_SHADOW_CHAIN = {
  id: FOURTH_SHADOW_ID,
  expireOnRegionExit: true,
  entry: {
    sites: ['Deep Forge', 'Dwarf Forge Hall'], siteKinds: ['depths'],
    event: {
      id: FOURTH_SHADOW_ID, title: 'The Fourth Shadow', region: 'Dominion Escarpment', rarity: 'Legendary',
      art: 'highlands', since: 53,
      description: 'Three workers leave the iron throat. Four shadows leave the wall.',
      speaker: { name: 'Dorr Flintvein' },
      choices: [{
        label: 'Lower the Empty Cage', detail: 'Dorr holds the brake while the others pass.',
        outcome: 'Dorr slips a hoist token into your palm. The empty cage sinks without a creak.',
        effect: { kind: 'none' },
      }],
    },
    choices: { 0: { kind: 'pending', stageId: FOURTH_SHADOW_LIFT_ID, stops: 0 } },
  },
  followUps: [{
    sites: [FORGE_LIFT_NAME], siteKinds: ['depths'],
    event: {
      id: FOURTH_SHADOW_LIFT_ID, title: 'The Fourth Shadow', region: 'Dominion Escarpment', rarity: 'Legendary',
      art: 'highlands', since: 53,
      description: 'The service lift scrapes past the ledge. A shadow runs ahead of it.',
      speaker: { name: 'Dorr Flintvein' },
      choices: [
        { label: 'Cut the Counterweight', detail: 'The iron shell has begun to split.',
          destroyCopies: { count: 2, eligibility: 'epicPlus' },
          effect: { kind: 'worldItem', item: RESPEC_ITEM, quantity: 3 },
          outcome: 'The counterweight cracks on the slate. Three dry volumes tumble from the hollow iron.' },
        { label: 'Enter the Furnace', detail: 'The brick door burns blue around the edges.',
          cost: { kind: 'hp', amount: 30 }, effect: { kind: 'card', card: 'kilnWitness' },
          outcome: 'Something pale walks out of the furnace at your side. Dorr counts the shadows again.' },
      ],
    },
    choices: { 0: { kind: 'end' }, 1: { kind: 'end' } },
  }],
} satisfies ChainDefinition;
