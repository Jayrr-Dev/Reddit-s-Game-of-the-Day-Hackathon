import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const GILL_ALTAR_CURIO: StoryCurio = {
  id: 'plan-veiled-wilds-the-gill-altar', title: 'The Gill Altar', region: 'Veiled Wilds',
  rarity: 'Epic', art: 'forest', since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION,
  description: 'The carved fish opens its stone mouth as the marsh rises.',
  choices: [
    { label: 'Wash the Blade', detail: '', destroyCopies: { count: 1, eligibility: 'rareWeaponAttack' },
      effect: { kind: 'equipmentSalvage', pool: 'poisonEquipment' },
      outcome: 'The stone teeth close on your offering. Something hard knocks against the steps.' },
    { label: 'Hold Your Breath', detail: '', cost: { kind: 'hp', amount: 10 },
      effect: { kind: 'timedModifier', stat: 'poisonDamage', percent: 25, duration: { kind: 'run' } },
      outcome: 'The water drains before you gasp. The bitter taste stays.' },
  ],
};