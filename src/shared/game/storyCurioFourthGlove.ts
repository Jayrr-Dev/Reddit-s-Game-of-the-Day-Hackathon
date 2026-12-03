import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import { CRUCIBLE_MITT } from './equipmentCatalog.ts';
import type { StoryCurio } from './storyCurios.ts';

export const FOURTH_GLOVE_CURIO = {
  id: 'plan-dominion-escarpment-the-fourth-glove',
  title: 'The Fourth Glove', region: 'Dominion Escarpment', rarity: 'Epic', art: 'highlands', since,
  description: 'Three pairs hang on the rail. The fourth handprint has not cooled.',
  choices: [
    { label: 'Take the Hot Glove', detail: '', outcome: 'The glove leaves the rail. The last handprint stays lit.', curseFamily: 'War', effect: { kind: 'fixedEquipment', id: CRUCIBLE_MITT } },
    { label: 'Put Out the Brazier', detail: '', outcome: 'The coals go black. The warmth stays under your skin.', effect: { kind: 'timedModifier', stat: 'guardGained', percent: 20, duration: { kind: 'run' } } },
  ],
} satisfies StoryCurio;
