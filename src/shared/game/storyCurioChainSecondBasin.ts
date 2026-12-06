import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as version } from './conquestAreas.ts';
import { RESPEC_ITEM } from './items.ts';
import type { StoryCurio } from './storyCurios.ts';

const region = 'Dawnfire Basin';
const title = 'The Second Basin';
const entry = 'plan-dawnfire-basin-the-second-basin';
const filled = 'plan-dawnfire-basin-the-second-basin-filled';
const partial = 'plan-dawnfire-basin-the-second-basin-partial';

/** Najet's choice changes what the player can do at the next eligible Curio, without rerolling its state. */
export const SECOND_BASIN_CHAIN = {
  id: entry,
  expireOnRegionExit: true,
  entry: {
    event: {
      id: entry, title, region, rarity: 'Rare', art: 'dunes', since: version,
      description: '"The small basin is for the road," Najet says. "The deep one is for the people who never get to leave."',
      speaker: {
        name: 'Najet Sunclay',
        opening: 'The small basin is for the road. The deep one is for the people who never get to leave.',
      },
      choices: [
        {
          label: 'Fill the Deep Basin', detail: '',
          cost: { kind: 'gold', amount: 25 }, effect: { kind: 'none' },
          outcome: 'Najet opens the public sluice. Water fills the deep basin and spills into the empty jars.',
        },
        {
          label: 'Open a Narrow Channel', detail: '',
          cost: { kind: 'hp', amount: 7 }, effect: { kind: 'none' },
          outcome: 'You brace the cracked sluice with your bare hands. A narrow stream makes it through.',
        },
      ],
    } satisfies StoryCurio,
    choices: { 0: { kind: 'pending', stageId: filled }, 1: { kind: 'pending', stageId: partial } },
  },
  followUps: [
    {
      event: {
        id: filled, title, region, rarity: 'Rare', art: 'dunes', since: version,
        description: 'Najet lifts a bowl from the brimming cistern.',
        speaker: { name: 'Najet Sunclay', opening: 'The jars are full. Now sit. There’s enough for you, too.' },
        choices: [
          {
            label: 'Drink with the Wellkeeper', detail: '',
            effect: { kind: 'heal', amount: 15 },
            outcome: 'The water is cold enough to ache. Najet waits for you to finish before she takes the bowl.',
          },
          {
            label: 'Accept the Spare Volume', detail: '',
            effect: { kind: 'worldItem', item: RESPEC_ITEM, quantity: 1 },
            outcome: 'Najet unwraps a little book, dry under three layers of cloth. A ring of salt marks its cover.',
          },
        ],
      } satisfies StoryCurio,
      choices: { 0: { kind: 'end' }, 1: { kind: 'end' } },
    },
    {
      event: {
        id: partial, title, region, rarity: 'Rare', art: 'dunes', since: version,
        description: 'Najet fills a clay bowl from the shallow cistern.',
        speaker: { name: 'Najet Sunclay', opening: 'We can make a little go a long way. Don’t spill this.' },
        choices: [
          {
            label: 'Drink with the Wellkeeper', detail: '',
            effect: { kind: 'heal', amount: 10 },
            outcome: 'She tips the last finger of water into your bowl, then sets the jug aside.',
          },
        ],
      } satisfies StoryCurio,
      choices: { 0: { kind: 'end' } },
    },
  ],
} as const;
