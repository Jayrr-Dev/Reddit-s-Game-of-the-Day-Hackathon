import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const FALLING_STAR_CURIO = {
  id: 'plan-astral-highlands-under-the-falling-star',
  title: 'Under the Falling Star',
  rarity: 'Legendary',
  region: 'Astral Highlands',
  siteName: 'Starfall Plateau',
  art: 'starfall',
  since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION,
  description: 'The grass bends before there is wind.',
  choices: [{
    label: 'Brace in the Impact',
    detail: 'Hold your ground beneath the white fire.',
    cost: { kind: 'hp', amount: 30, lethal: true },
    effect: { kind: 'timedModifier', stat: 'magicDamage', percent: 35, duration: { kind: 'run' } },
    outcome: 'The hillside drops away. When the light dims, a sliver of it still runs beneath your skin.',
  }, {
    label: 'Catch the Ember',
    detail: 'Close your hand before it touches the earth.',
    effect: { kind: 'card', card: 'starhook' },
    curseFamily: 'Death',
    outcome: 'The ember draws a pale thread across your palm. For a moment your shadow stretches toward it.',
  }, {
    label: 'Bury the Bright Shard',
    detail: 'Bury an Epic or Legendary card with it.',
    destroyCopies: { count: 1, eligibility: 'epicPlus' },
    effect: { kind: 'worldItem', item: 'tome-of-regret', quantity: 3 },
    outcome: 'You press down the sod. Three damp books push up beside your hand, as if something below made room.',
  }],
} as const satisfies StoryCurio;

