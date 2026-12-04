import type { StoryCurio } from './storyCurios.ts';

type CurioDraft = Omit<StoryCurio, 'since'>;
export const STORY_CURIO_OPENING_TURN: readonly CurioDraft[] = [
  {
    id: 'curio-coal-in-the-winged-bowl', title: 'Coal in the Winged Bowl', region: 'World Summit',
    rarity: 'Epic', art: 'summit', description: 'The coal throws a shadow where there is no fire.',
    choices: [
      {
        label: 'Bear the Coal', detail: '', destroyCopies: { count: 1, eligibility: 'eligible' },
        cost: { kind: 'hp', amount: 10 },
        effect: { kind: 'timedModifier', stat: 'magicDamage', percent: 30, duration: { kind: 'run' } },
        outcome: 'The ember settles beneath your mark. Its shadow goes with you.',
      },
      {
        label: 'Turn the Bowl Over', detail: '',
        effect: { kind: 'timedModifier', stat: 'openingTurnDamage', percent: 50, duration: { kind: 'fights', count: 1 } },
        outcome: 'The bowl goes cold. A single spark follows your hand.',
      },
    ],
  },
  {
    id: 'curio-the-basalt-splice', title: 'The Basalt Splice', region: 'Dominion Escarpment',
    rarity: 'Rare', art: 'ruins', description: 'A loop of chain hangs where a bridge ought to be. Someone has laid flowers underneath.',
    choices: [
      {
        label: 'Tie a Card Into the Chain', detail: '', destroyCopies: { count: 1, eligibility: 'runOnly' },
        effect: { kind: 'timedModifier', stat: 'openingTurnDamage', percent: 25, duration: { kind: 'fights', count: 1 } },
        outcome: 'The last link pulls taut. For a moment, you can feel the weight of the old bridge.',
      },
      {
        label: 'Gather the Tolls', detail: '', effect: { kind: 'gold', amount: 55 },
        outcome: 'No one has emptied the dry toll pot in a long time.',
      },
    ],
  },
  {
    id: 'curio-a-shadow-with-teeth', title: 'A Shadow With Teeth', region: 'Twin Eclipse Range',
    rarity: 'Epic', art: 'summit', description: 'The far shadow moves before the mountain does.',
    choices: [
      {
        label: 'Hold Your Ground', detail: '', curseFamily: 'Conquest', hideWithoutCurse: true,
        effect: { kind: 'heal', amount: 18 },
        outcome: 'The shadow passes through you. The cold it leaves is almost a comfort.',
      },
      {
        label: 'Follow the Sunline', detail: '',
        effect: { kind: 'timedModifier', stat: 'chargeAttackDamage', percent: 50, duration: { kind: 'fights', count: 1 } },
        outcome: 'A thin line of sun catches the cliff. You follow it before the shadow can turn.',
      },
    ],
  },
];