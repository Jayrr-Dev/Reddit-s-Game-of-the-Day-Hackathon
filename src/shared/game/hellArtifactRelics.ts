import type { BorrowedStat } from './borrowedPowers.ts';

/** Standalone rules for relics that used to grant equipment. The old IDs are replay-only. */
export const HELL_RELIC_RULES = {
  'pride-edge-medal': { kind: 'sharpPercent', value: 15, legacyEquipment: 'vr-a017' },
  'pride-cleareye': { kind: 'accuracyPercent', value: 5, legacyEquipment: 'vr-a007' },
  'pride-longshot': { kind: 'projectile', value: 2, legacyEquipment: 'vr-r047' },
  'greed-hoard-ember': { kind: 'retainEnergy', value: 1, legacyEquipment: 'vr-a014' },
  'greed-open-scripture': { kind: 'openingDraw', value: 1, legacyEquipment: 'vr-a020' },
  'greed-fateweaver': { kind: 'cardOfferBonus', value: 1, legacyEquipment: 'vr-a035' },
  'lust-blood-band': { kind: 'bleed', value: 2, legacyEquipment: 'vr-r009' },
  'lust-scarlet-vow': { kind: 'bleed', value: 3, legacyEquipment: 'vr-r053' },
  'lust-blood-toll': { kind: 'bloodToll', value: 1, legacyEquipment: 'vr-a029' },
  'envy-venom-ring': { kind: 'poison', value: 2, legacyEquipment: 'vr-r010' },
  'envy-malice-bead': { kind: 'afflictionFlat', value: 1, legacyEquipment: 'vr-a010' },
  'envy-black-censer': { kind: 'afflictionDamagePercent', value: 15, legacyEquipment: 'vr-a011' },
  'gluttony-heartstone': { kind: 'maxHp', value: 10, legacyEquipment: 'vr-a001' },
  'gluttony-black-censer': { kind: 'afflictionDamagePercent', value: 15, legacyEquipment: 'vr-a011' },
  'gluttony-mercy': { kind: 'healingPercent', value: 20, legacyEquipment: 'vr-a026' },
  'sloth-shieldseal': { kind: 'shieldPercent', value: 10, legacyEquipment: 'vr-a002' },
  'sloth-stone': { kind: 'shieldFlat', value: 2, legacyEquipment: 'vr-a012' },
  'sloth-oath': { kind: 'guardCarry', value: 12, legacyEquipment: 'vr-a030' },
} as const;

export type HellRelicId = keyof typeof HELL_RELIC_RULES;
export type HellRelicRule = Pick<(typeof HELL_RELIC_RULES)[HellRelicId], 'kind' | 'value'>;

type Curse = {
  name: string;
  benefit: { stat: BorrowedStat | 'battleGoldPercent'; amount: number };
  drawback: { stat: BorrowedStat; amount: number };
  detail: string;
};

/** New runs get one true tradeoff offer per host. Legacy runs use their original terms. */
export const HELL_CURSE_RULES = {
  'pride-champion': { name: "Champion's Bearing", benefit: { stat: 'meleePercent', amount: 25 },
    drawback: { stat: 'shieldPercent', amount: -20 }, detail: '+25% Melee damage. -20% Guard gained.' },
  'greed-credit': { name: 'Gilded Debt', benefit: { stat: 'battleGoldPercent', amount: 50 },
    drawback: { stat: 'accuracyPercent', amount: -5 }, detail: 'Earn 50% more Gold from battle victories. -5 percentage points of Accuracy.' },
  'lust-pulse': { name: 'Scarlet Pulse', benefit: { stat: 'afflictionDamagePercent', amount: 25 },
    drawback: { stat: 'healingPercent', amount: -30 }, detail: '+25% Affliction damage. -30% Healing in battle.' },
  'envy-jealousy': { name: 'Venomous Jealousy', benefit: { stat: 'afflictionDamagePercent', amount: 25 },
    drawback: { stat: 'accuracyPercent', amount: -15 }, detail: '+25% Affliction damage. -15 percentage points of Accuracy.' },
  'gluttony-appetite': { name: 'The Ravenous Curse', benefit: { stat: 'afflictionDamagePercent', amount: 25 },
    drawback: { stat: 'shieldPercent', amount: -25 }, detail: '+25% Affliction damage. -25% Guard gained.' },
  'sloth-stillness': { name: 'Stillstone Skin', benefit: { stat: 'shieldPercent', amount: 35 },
    drawback: { stat: 'meleePercent', amount: -30 }, detail: '+35% Guard gained. -30% Melee damage.' },
  'pride-ivory-arrogance': { name: "Ivory Arrogance", benefit: { stat: 'magicPercent', amount: 25 },
    drawback: { stat: 'meleePercent', amount: -22 }, detail: "+25% Magic damage. -22% Melee damage." },
  'greed-borrowed-fortune': { name: "Borrowed Fortune", benefit: { stat: 'startingEnergy', amount: 1 },
    drawback: { stat: 'shieldPercent', amount: -19 }, detail: "+1 Energy per turn. -19% Guard gained." },
  'lust-crimson-fixation': { name: "Crimson Fixation", benefit: { stat: 'meleePercent', amount: 25 },
    drawback: { stat: 'healingPercent', amount: -24 }, detail: "+25% Melee damage. -24% Healing in battle." },
  'lust-crimson-fixation-bleed': { name: 'Crimson Fixation', benefit: { stat: 'bleedDamagePercent', amount: 25 },
    drawback: { stat: 'healingPercent', amount: -24 }, detail: '+25% Bleed damage. -24% Healing in battle.' },
  'envy-pilfered-sight': { name: "Pilfered Sight", benefit: { stat: 'accuracyPercent', amount: 15 },
    drawback: { stat: 'shieldPercent', amount: -22 }, detail: "+15 percentage points of Accuracy. -22% Guard gained." },
  'gluttony-hollow-feast': { name: "Hollow Feast", benefit: { stat: 'healingPercent', amount: 30 },
    drawback: { stat: 'rangePercent', amount: -20 }, detail: "+30% Healing in battle. -20% Ranged damage." },
  'sloth-stone-sleep': { name: "Stone Sleep", benefit: { stat: 'shieldFlat', amount: 5 },
    drawback: { stat: 'healingPercent', amount: -24 }, detail: "Guard +5 on cards. -24% Healing in battle." },
} as const satisfies Record<string, Curse>;

export type HellCurseId = keyof typeof HELL_CURSE_RULES;
export const hellCurseRule = (id: string): Curse | undefined =>
  Object.hasOwn(HELL_CURSE_RULES, id) ? HELL_CURSE_RULES[id as HellCurseId] : undefined;
