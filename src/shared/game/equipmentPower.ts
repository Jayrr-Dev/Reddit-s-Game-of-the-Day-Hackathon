import { HELL_CURSE_RULES, type HellCurseId } from './hellArtifactRelics.ts';
import { equipmentItem, EQUIPMENT_CATALOG } from './equipmentCatalog.ts';
import { IRON_RING_RESERVE, type EquipmentSlot } from './character.ts';
import { shopAmuletBonus } from './amuletBonuses.ts';
import type { BossEquipment } from './bossEquipment.ts';

export type EquipmentPower = { percent: number; benefit: number; cost: number; unavailable?: true };
type Estimate = { benefit: number; cost: number };
type Modifier = Extract<(typeof EQUIPMENT_CATALOG)[number], { modifier: object }>['modifier']
  | Extract<(typeof EQUIPMENT_CATALOG)[number], { modifiers: readonly unknown[] }>['modifiers'][number];

const DRAW = 2.7, ENERGY = 3.7, RESERVE = 1.15;
const net = (benefit: number, cost = 0): Estimate => ({ benefit, cost });
const FOUR_TURNS = 4;
// Weighted impact per turn in a compatible build. Proc-limited exotic rules include their own expected usage and drawback.
const modifierWeights = {
  melee: 1.5, sharp: 1.45, blunt: 1.3, projectile: 1.55, magic: 1.55,
  burn: 1.1, frost: .98, shock: 1.16, bleed: .92, poison: .9, hex: 2.3,
  guard: .78, heal: .72, brace: 1.75, armor: 1.85, cleanse: 1.36,
  reflect: 1.65, thorns: 1.65, retaliate: 2.15, hone: 1.57, might: 1.62,
  wrath: 2.4, passiveWrath: 2.4, healingReductionPercent: n => net(0, n * .135), reinforce: 1.58, instinct: 2.1, surge: 2.3, empower: 2.15,
  momentum: 2.1, protection: 2.4, knockback: 1.55, push: 1.4, pin: 1.9, piercing: 2.3,
  chargeDamage: .68, rushDamage: .65, crosswind: 2.55, gravehook: 2.1,
  draw: DRAW * .75, energy: ENERGY * .74, wait: 2.1, lasting: 2.65,
  hit: 3.7, target: 3.15, repeatDamage: .71, uses: 1.65, trigger: 2.4, trap: 1.65,
  sightline: 3.2, penitentHook: 2.58, crookedLitany: 2.48, pilgrim: .63,
  maxHp: .16, maxHpPercentBonus: .15, shieldPercent: .16, meleeFlat: 1.5, meleePercent: .16,
  rangeFlat: 1.55, rangePercent: .17, magicFlat: 1.55, magicPercent: .17,
  accuracyPercent: .28, afflictionFlat: 2.65, afflictionDamagePercent: .19,
  shieldFlat: .78, openingEnergy: ENERGY / FOUR_TURNS, fightOpeningReserve: ENERGY / FOUR_TURNS, fightOpeningGuard: n => net(n * .78 / FOUR_TURNS), reserveReduction: n => net(0, n * RESERVE), retainEnergy: RESERVE, maxEnergy: .65,
  healingPercent: .135, restHealPercent: .12, cardOfferBonus: 1.8, rewardRerolls: 1.8, sharpPercent: .157, bluntPercent: .15, dodgePercent: .32,
  openingDraw: DRAW / FOUR_TURNS, cardsPerTurn: DRAW, startingEnergy: ENERGY, thirdDraw: DRAW * .7,
  scatterbell: () => net(4.6 * .7, 1.6 * .7),
  rimebreaker: () => net(6.5 * .65, 2.1 * .65),
  almsblade: () => net(ENERGY * .68, .85 * .68),
  redRequiem: () => net(5.3 * .72, .82 * .72),
  glacierGlass: () => net(0), // No eligible card in the current pool.
  bulwark: () => net(4 * .72, 2 * .78 * .72),
  choir: (n) => net((3.3 + 3.3 * n) * .7, ENERGY * .7),
  frostSacristan: () => net(4.7 * .75, 1.5 * .75),
  stormRosary: () => net(4.1 * .75, 1.1 * .75),
  mercySeat: () => net(6.1 * .75, 1.6 * .75),
  echoFirst: () => net(8.25 * .92, ENERGY),
  bloodToll: () => net((DRAW + ENERGY) * .8, 3 * .7),
  guardCarry: (n: number) => net(n * .37, .73),
  waitReward: () => net((ENERGY + DRAW) * .68, DRAW / FOUR_TURNS),
  firstPoisonStacks: n => net(n * 1.35 / FOUR_TURNS), guardReductionPercent: n => net(0, n * .14), sunclayFirstDamageGuard: n => net(n * .78 * .9 / FOUR_TURNS),
  eclipseShellGraze: n => net(n * .5 * .16 / FOUR_TURNS),
  sunclayDirectDamageReduction: n => net(0, n * .16),
  crucibleFirstBluntGuard: n => net(n * .78 * .72 / FOUR_TURNS), combatHealingReductionPercent: n => net(0, n * .07),
  lastBreath: () => net(5.35), // Includes one-use lifetime and the chance to actually prevent a loss.
  detonate: () => net(7.5 * .72, 2.35 * .72),
} satisfies Record<Modifier['kind'], number | ((value: number) => Estimate)>;

const procRate: Record<BossEquipment['trigger'], number> = {
  multi: .72, multiMagic: .61, range: .88, sharp: .83, guard: .83, heal: .62, knockback: .66, wait: .63,
  hex: .71, summon: .61, charge: .66, fire: .82, frost: .8, shock: .81, trinity: .27, protection: .64, poison: .73, bleed: .68, kill: .55,
};
const boonValue: Record<BossEquipment['boon'], (amount: number) => number> = {
  guard: n => n * .65, protection: n => n * 3.25, frost: n => n * 1.17, shock: n => n * 1.25,
  pin: n => n * 2.6, cleanse: n => n * 3, armor: n => n * 2, draw: n => n * DRAW,
  hex: n => n * 1.69, sharpBuff: n => n * 2.2, energy: n => n * ENERGY, burn: n => n * 1.15,
  guardEnergy: n => n * .65 + ENERGY, ward: n => n * .65 + 3, brace: n => n * 2.45,
  poisonHeal: n => n * 1.04 + 4 * .74, bleed: n => n,
  heal: n => n * .74, guardHeal: n => n * .65 + 5 * .74, wrath: n => n * 2.4,
};
const tradeValue: Record<NonNullable<BossEquipment['trade']>[0], number> = {
  hpPercent: .8 * .64, maxHpPercent: .12, guard: .65, targetHex: 1.45, targetShock: 1.12,
  selfPin: 1.4, selfPoison: .77, selfWeaken: 1.8, selfBurn: .68, selfHex: 1.2, selfShock: 1.06,
  drawPerTurn: DRAW, fatigue: DRAW, noReserve: RESERVE, gold: .041, dropOdds: .09, summonTrigger: 2.35, once: 0,
};

const evaluateModifier = (modifier: Modifier): Estimate => {
  const weight = modifierWeights[modifier.kind];
  return typeof weight === 'number' ? net(weight * modifier.value) : weight(modifier.value);
};

function evaluateBoss(item: BossEquipment): Estimate {
  const { trade } = item;
  const turnRate = procRate[item.trigger] * (['pin','frost','shock','hex','burn','bleed','poisonHeal'].includes(item.boon) ? .85 : 1);
  const rate = trade?.[0] === 'once' ? (1 - (1 - turnRate) ** FOUR_TURNS) / FOUR_TURNS : turnRate;
  const key = trade?.[0];
  const costRate = key === 'drawPerTurn' || key === 'maxHpPercent' || key === 'gold' || key === 'dropOdds' ? 1 : rate;
  return net(boonValue[item.boon](item.amount) * rate, trade ? tradeValue[trade[0]] * trade[1] * costRate : 0);
}

function evaluateItem(id: string): (Estimate & { slot: EquipmentSlot; unavailable?: true }) | undefined {
  const item = equipmentItem(id);
  if (item && 'boss' in item) return { ...evaluateBoss(item), slot: item.slot };
  if (item) {
    if ('availability' in item) return { ...net(0), slot: item.slot, unavailable: true };
    const modifiers = 'modifiers' in item ? item.modifiers : [item.modifier];
    const totals = modifiers.map(evaluateModifier).reduce((sum, val) => net(sum.benefit + val.benefit, sum.cost + val.cost), net(0));
    return { ...totals, slot: item.slot };
  }
  if (id === 'iron-ring') return { ...net(IRON_RING_RESERVE * RESERVE), slot: 'ring' };
  const legacy = shopAmuletBonus(id);
  return legacy && { ...net(legacy.reserve * RESERVE + legacy.draw * DRAW), slot: 'amulet' };
}

export function equipmentPowerMedian(values: readonly number[]) {
  const sorted = values.toSorted((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length ? (sorted[mid]! + sorted[Math.floor((sorted.length - 1) / 2)]!) / 2 : 0;
}

const baselineFor = (slot: EquipmentSlot) => equipmentPowerMedian(
  EQUIPMENT_CATALOG.flatMap(item => {
    if (item.slot !== slot || item.rarity !== 'Common') return [];
    const estimate = evaluateItem(item.id);
    return estimate && !estimate.unavailable ? [estimate.benefit - estimate.cost] : [];
  })
);
const baseline = { ring: baselineFor('ring'), amulet: baselineFor('amulet') };

export function equipmentPowerOf(id: string): EquipmentPower | undefined {
  const value = evaluateItem(id);
  if (!value) return undefined;
  const { slot, unavailable, ...estimate } = value;
  const percent = Math.round((estimate.benefit - estimate.cost) * 100 / baseline[slot]);
  return { ...estimate, percent, ...(unavailable && { unavailable }) };
}

type CurseTerm = (typeof HELL_CURSE_RULES)[HellCurseId]['benefit' | 'drawback'];
const curseWeights = {
  afflictionDamagePercent: modifierWeights.afflictionDamagePercent,
  bleedDamagePercent: .16, // A single affliction in a compatible build, not every affliction.
  meleePercent: modifierWeights.meleePercent,
  shieldPercent: modifierWeights.shieldPercent,
  healingPercent: modifierWeights.healingPercent,
  accuracyPercent: modifierWeights.accuracyPercent,
  rangePercent: modifierWeights.rangePercent,
  magicPercent: modifierWeights.magicPercent,
  shieldFlat: modifierWeights.shieldFlat,
  startingEnergy: modifierWeights.startingEnergy,
  battleGoldPercent: tradeValue.gold,
} satisfies Record<CurseTerm['stat'], number>;

/** Use the equipment calculator's compatible-build weights for both sides of a run curse. */
export function hellCursePowerOf(id: HellCurseId): EquipmentPower {
  const rule = HELL_CURSE_RULES[id];
  const benefit = rule.benefit.amount * curseWeights[rule.benefit.stat];
  const cost = -rule.drawback.amount * curseWeights[rule.drawback.stat];
  return { benefit, cost, percent: Math.round((benefit - cost) * 100 / baseline.amulet) };
}
