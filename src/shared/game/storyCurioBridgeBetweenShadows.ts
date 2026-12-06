import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const BRIDGE_BETWEEN_SHADOWS_CURIO = {
  id: 'plan-twin-eclipse-range-bridge-between-shadows',
  title: 'Bridge Between Shadows',
  rarity: 'Legendary',
  region: 'Twin Eclipse Range',
  siteName: 'Paired Ridges',
  approach: { map: 'Mountain Pass', regionStep: 2 },
  art: 'bridge',
  since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION,
  description: 'The far shadow touches the bridge before the near one.',
  choices: [{
    label: 'Walk the Far Shadow',
    detail: 'Step where the boards have gone dark.',
    curseFamily: 'Conquest',
    effect: { kind: 'card', card: 'penumbra' },
    outcome: 'You reach the far ridge. Your shadow is still in the middle of the bridge.',
  }, {
    label: 'Drop the Counterweight',
    detail: 'Stake the purse. A fall costs 35% of your max HP and can kill you.',
    cost: { kind: 'gold', amount: 225 },
    effect: { kind: 'curioRisk', outcomes: [
      { weight: 50, narration: 'Your purse comes up in the cradle beside a matching one, both hanging from the bell rope.', result: { kind: 'gold', amount: 450 } },
      { weight: 50, narration: 'The far bell rings once. There is no bridge beneath your foot.', result: { kind: 'loseHp', maxHpPercent: 35 } },
    ] },
    outcome: 'The weight goes over. You wait for the bell.',
  }, {
    label: 'Count the Bells',
    detail: 'Give the wind an Epic or Legendary card to ring the last bell.',
    destroyCopies: { count: 1, eligibility: 'epicPlus' },
    effect: { kind: 'timedModifier', stat: 'movementDamage', percent: 30, duration: { kind: 'run' } },
    outcome: 'The last bell rings only while you move.',
  }],
} as const satisfies StoryCurio;