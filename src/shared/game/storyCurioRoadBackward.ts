import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const ROAD_BACKWARD_CURIO = {
  id: 'plan-global-a-road-backward',
  title: 'A Road Backward', rarity: 'Epic', art: 'roadside', since,
  description: 'Every scratch on the milestone points the other way.',
  choices: [
    { label: 'Turn Back Here', detail: '', outcome: 'The road folds quietly behind you.', effect: { kind: 'retreatForStash' } },
    { label: 'Keep the Milestone at Your Back', detail: '', outcome: 'Your shadow leans ahead of your feet.', effect: { kind: 'timedModifier', stat: 'directAttackDamage', percent: 50, duration: { kind: 'fights', count: 1 } } },
  ],
} satisfies StoryCurio;
