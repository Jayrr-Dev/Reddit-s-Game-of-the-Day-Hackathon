import type { StoryCurio } from './storyCurios.ts';

const nextFight = { kind: 'fights', count: 1 } as const;

export const STORY_CURIO_RANGED_ACCURACY_REWARDS = [
  {
    id: 'curio-the-roadward-bell',
    title: 'The Roadward Bell',
    region: 'Threefold Reach',
    rarity: 'Uncommon',
    art: 'cathedral',
    description: "The bell is turned towards the road, so the court doesn't have to hear it.",
    choices: [
      { label: 'Ring the Roadward Bell', detail: '', effect: { kind: 'timedModifier', stat: 'rangedDamage', percent: 10, duration: nextFight }, outcome: 'The note goes straight down the road. Not even the crosswind can bend it.' },
      { label: 'Open the Warden’s Drawer', detail: '', effect: { kind: 'gold', amount: 24 }, outcome: 'The drawer sticks on a small leather purse.' },
    ],
  },
  {
    id: 'curio-one-star-missing',
    title: 'One Star Missing',
    region: 'Astral Highlands',
    rarity: 'Rare',
    art: 'starfall',
    description: 'They let me keep the chart once I crossed out the thing I’d seen.',
    speaker: { name: 'Sera Vane' },
    choices: [
      { label: 'Redraw the Gap', detail: '', cost: { kind: 'hp', amount: 9 }, effect: { kind: 'timedModifier', stat: 'magicAccuracy', percent: 10, duration: { kind: 'region' } }, outcome: 'The new mark dries before you lift your finger. Sera checks the sky and puts the chart away.' },
      { label: 'Let the Gap Stand', detail: '', effect: { kind: 'gold', amount: 55 }, outcome: 'Sera slots the chart back among the others and pays you for keeping it whole.' },
    ],
  },
  {
    id: 'curio-scree-bowl',
    title: 'Scree Bowl',
    region: 'Twin Eclipse Range',
    rarity: 'Uncommon',
    art: 'summit',
    description: 'There is one kind of silence a mountain never makes. This is it.',
    choices: [
      { label: 'Roll a Scale Downhill', detail: '', effect: { kind: 'gold', amount: 26 }, outcome: 'The scree slows. A shallow pocket brims with old coins.' },
      { label: 'Breathe Out With the Slope', detail: '', effect: { kind: 'timedModifier', stat: 'rangedDamage', percent: 10, duration: nextFight }, outcome: 'You watch a stone fall all the way to the bottom without losing sight of it.' },
    ],
  },
] as const satisfies readonly StoryCurio[];
