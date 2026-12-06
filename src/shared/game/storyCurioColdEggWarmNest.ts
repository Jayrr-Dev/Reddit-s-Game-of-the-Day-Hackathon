import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const COLD_EGG_WARM_NEST: StoryCurio = {
  id: 'plan-twin-eclipse-range-cold-egg-warm-nest', title: 'Cold Egg, Warm Nest',
  region: 'Twin Eclipse Range', rarity: 'Epic', art: 'summit', since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION,
  description: 'The egg keeps rolling toward the side that’s colder.',
  choices: [
    { label: 'Warm the Nest', detail: '', destroyCopies: { count: 1, eligibility: 'expendableUtility' },
      effect: { kind: 'card', card: 'shadeclutch' }, outcome: 'The reeds give way. A little shadow leans into your palm.' },
    { label: 'Carry It Into Shadow', detail: '', cost: { kind: 'gold', amount: 55 },
      effect: { kind: 'timedModifier', stat: 'summonDamage', percent: 20, duration: { kind: 'run' } },
      outcome: 'The keeper takes your offering without lifting the cloth. Something stirs under the other nests.' },
  ],
};