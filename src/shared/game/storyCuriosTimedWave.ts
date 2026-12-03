import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';
const nextFight = { kind: 'fights', count: 1 } as const;
const version = STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION;

// --- V52 TIMED CURIO REWARDS ---
export const STORY_CURIO_TIMED_WAVE = [
  {
    id: 'curio-a-glass-tongue',
    title: 'A Glass Tongue',
    region: 'Dawnfire Basin',
    rarity: 'Common',
    art: 'dunes',
    description: 'The shard hums whenever the wind comes from the east.',
    since: version,
    choices: [
      {
        label: 'Turn It into the Wind', detail: '',
        effect: { kind: 'timedModifier', stat: 'outgoingDamage', percent: 15, duration: nextFight },
        outcome: 'The shard stops humming. The note is in your bones now.',
      },
    ],
  },
  {
    id: 'curio-the-ash-jar',
    title: 'The Ash Jar',
    region: 'Dawnfire Basin',
    rarity: 'Common',
    art: 'dunes',
    description: 'Someone banked this fire with enough care to come back to it.',
    since: version,
    choices: [
      {
        label: 'Bank the Coals', detail: '',
        effect: { kind: 'timedModifier', stat: 'guardGained', percent: 15, duration: nextFight },
        outcome: 'The ash settles over the coals. The heat stays against your palms.',
      },
      {
        label: 'Scatter the Ash', detail: '',
        effect: { kind: 'none' },
        outcome: 'A last ember opens, then goes dark in the sand.',
      },
    ],
  },
  {
    id: 'curio-the-peaks-loose-tooth',
    title: "The Peak's Loose Tooth",
    region: 'Twin Eclipse Range',
    rarity: 'Common',
    art: 'summit',
    description: 'A single tooth of basalt has been wedged in the gap to keep it from singing.',
    since: version,
    choices: [
      {
        label: 'Tighten the Wedge', detail: '',
        effect: { kind: 'timedModifier', stat: 'guardGained', percent: 15, duration: nextFight },
        outcome: 'The wedge sits fast. You can feel the peak settle under your feet.',
      },
      {
        label: 'Let It Sing', detail: '',
        effect: { kind: 'none' },
        outcome: 'One low note rolls down the pass. Nothing answers.',
      },
    ],
  },
] as const satisfies readonly StoryCurio[];
