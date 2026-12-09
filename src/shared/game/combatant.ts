// ===================================================================
// COMBATANT RULES
// Pure helpers for damage, guard and statuses. Both the villain and the
// heroes are Combatants, so one set of rules covers both sides.
// ===================================================================

import { YULAEL_BOSS_ID, yulaelLastStandBonus } from './angelknightYulael.ts';
import { DOUBLE_DAMAGE_FACTOR } from '../constants/doubleDamageMomentum.ts';
import { scaleStoryCurioAmount, storyCurioModifierPercent } from './storyCurioTimedModifiers.ts';
import {
  AFTER_ACTION_DIVISOR,
  SHOCK_BURST_FACTOR,
  HEX_BURST_FACTOR,
  WEAKEN_DAMAGE_FACTOR,
  FROST_DAMAGE_PER_STACK,
  FROST_DAMAGE_RECEIVED_PERCENT,
  BANE_AFFLICTIONS,
  ELEMENTAL_AFFLICTIONS,
  MOMENTUM_DAMAGE_FACTOR,
  CHARGE_MOMENTUM_DAMAGE_FACTOR,
  RAMPAGE_MOMENTUM_MULTIPLIER,
  SHARPSHOOTER_DAMAGE_FACTOR,
  PHYSICAL_TYPES,
  PARRY_COST,
  BLEED_BITE_FACTOR,
  LEGACY_BLEED_BITE_FACTOR,
  TIERED_CUT_BY_TIER,
  DIVINE_PROTECTION_TIER,
  DIVINE_PROTECTION_CUT,
  DIVINE_INTERVENTION_TURNS,
  TIERED_MAX_TIER,
  STACKING_BUFF_TURNS,
  empowerPercent,
  STATUS_IS_AFFLICTION,
  isCurseStatus,
  ROUND_BUFFS,
} from './rules.ts';
import { equipmentValue, breakEquipment } from './equipmentCatalog.ts';
import { buildStats, characterBonuses, healingAmount, withBorrowedStats } from './character.ts';
import {
  arcaneFocusPercentOf,
  afflictionResistOf,
  afflictionSkillBonusOf,
  buffPowerBonusOf,
  edgeDamageBonusOf,
  hasHexSixOf,
  stackedBuffTurnsOf,
  virulentStacks,
  momentumSkillBonusOf,
  type SkillPick,
} from './skills.ts';
import { pickOne, type RngState } from './rng.ts';
import type {
  BashLevel,
  BuffId,
  CardType,
  MeleeEdge,
  MagicElement,
  RangedProjectile,
  Combatant,
  CombatState,
  HeroUnit,
  StatusId,
  Statuses,
} from './types.ts';

/** Bash uses the Guard from before payment; legacy cards keep their original capped bonus. */
export function cardDamageWithGuard(amount: number, guard: number, bonus?: { percent: number; max: number }, bash?: BashLevel): number {
  return amount + (bash ? Math.floor(guard * bash / 2) : bonus ? Math.min(bonus.max, Math.floor(guard * bonus.percent / 100)) : 0);
}

// --- CONSTRUCTION ---
export const NO_STATUSES: Statuses = {
  hex: 0,
  poison: 0,
  burn: 0,
  frost: 0,
  shock: 0,
  bleed: 0,
  vex: 0,
  weaken: 0,
  wrath: 0,
  might: 0,
  surge: 0,
  hone: 0,
  reinforce: 0,
  fortify: 0,
  sharpshooter: 0,
  berserker: 0,
  bane: 0,
  instinct: 0,
  empower: 0,
  reflex: 0,
  invincible: 0,
  parry: 0,
  reflect: 0,
  thorns: 0,
  retaliate: 0,
  momentum: 0,
  protection: 0,
  enfeeble: 0,
  malaise: 0,
  hitLimit: 0,
  brace: 0,
  aloft: 0,
  cloak: 0,
  move: 0,
  rush: 0,
  armor: 0,
  pin: 0,
  fatigue: 0,
  strained: 0,
  fatigueAll: 0,
  scramble: 0,
  manaWell: 0,
};

/** Which buff powers up each card type's damage (curses and buffs: none). */
const DAMAGE_BUFF_OF: Partial<Record<CardType, BuffId>> = {
  melee: 'might',
  magic: 'surge',
  range: 'hone',
};

/** Makes a fresh combatant at the given HP. */
export const createCombatant = (hp: number, maxHp: number): Combatant => ({
  hp,
  maxHp,
  guard: 0,
  statuses: NO_STATUSES,
  damageTaken: 0,
});

// --- QUERIES ---
export const isDefeated = (combatant: Combatant): boolean => combatant.hp <= 0;

/** Whether a unit is hidden from direct targeting. Older saves have no Cloak. */
export const isCloaked = (unit: Pick<Combatant, 'statuses'>): boolean =>
  (unit.statuses.cloak ?? 0) > 0;

/** Clears Cloak when the unit commits an attack, even if the attack misses. */
export const revealCloak = <T extends Combatant>(unit: T): T =>
  isCloaked(unit) || unit.cloakUntilAction ? { ...unit, ...(unit.cloakUntilAction && { cloakUntilAction: undefined }), statuses: { ...unit.statuses, cloak: 0 } } : unit;

/** Penumbra ends even on a non-attacking action; ordinary Cloak does not. */
export const revealActionCloak = <T extends Combatant>(unit: T): T =>
  unit.cloakUntilAction ? revealCloak(unit) : unit;

/** Uses one turn of Cloak after the opposing side's targeting window closes. */
export const tickCloak = <T extends Combatant>(unit: T): T =>
  unit.cloakUntilAction ? revealCloak(unit) : isCloaked(unit)
    ? { ...unit, statuses: { ...unit.statuses, cloak: unit.statuses.cloak - 1 } }
    : unit;

/** The buff that powers up a card type's damage, if any. */
export const damageBuffOf = (type?: CardType): BuffId | undefined =>
  type ? DAMAGE_BUFF_OF[type] : undefined;

/** Extra damage per hit a card of `type` gets from the attacker's buffs. */
/**
 * POTENCY (skill tree): what a buff's flat bonus (Wrath, Might, Surge,
 * Hone, Reinforce) is worth for this unit, rounded to whole points.
 */
export const buffedAmount = (unit: Combatant, amount: number): number =>
  Math.round(amount * (1 + buffPowerBonusOf(unit.skillPicks)));

export const typeBonus = (attacker: Combatant, type?: CardType): number => {
  const buff = damageBuffOf(type);
  return buff ? attacker.statuses[buff] : 0;
};

export const usesLegacyArcaneFocus = (attacker?: Combatant): boolean =>
  !!(attacker?.legacyArcaneFocus || attacker?.legacyCombatSkills);

/** Arcane Focus scales the applied stack count, not the damage from an active affliction. */
export const elementalStacks = (amount: number, status: StatusId, attacker?: Combatant): number => {
  const percent = ELEMENTAL_AFFLICTIONS.has(status) && !usesLegacyArcaneFocus(attacker) ? arcaneFocusPercentOf(attacker?.skillPicks) : 0;
  return percent ? Math.round((amount * (100 + percent)) / 100) : amount;
};

/** Only direct Fire, Ice and Lightning hits count as elemental damage. */
export const isDamageElement = (element?: MagicElement): boolean => !!element && element !== 'healing';

/** EMPOWER: +10% per tier to Magic and elemental damage (Sam, 2026-12-05), nothing else. */
const empowerFactorOf = (attacker: Combatant, type?: CardType, element?: MagicElement): number =>
  type === 'magic' || isDamageElement(element) ? (100 + empowerPercent(attacker.statuses.empower)) / 100 : 1;

export const elementalDamageFactor = (attacker: Combatant | undefined, element?: MagicElement): number =>
  isDamageElement(element) ? (usesLegacyArcaneFocus(attacker) ? 1 : (100 + arcaneFocusPercentOf(attacker?.skillPicks)) / 100) *
    (element === 'fire' ? (100 + storyCurioModifierPercent(attacker?.storyCurioFight, 'fireDamage')) / 100 : 1) : 1;

/**
 * How many stacks of `status` land: the base, plus the attacker's Bane
 * and the target's Vex when given (both only boost BANE_AFFLICTIONS).
 */
export const afflictionAmount = (
  base: number,
  attacker: Combatant,
  status: StatusId,
  target?: Combatant
): number => {
  const amount = base + scornBonus(attacker, status);
  if (!BANE_AFFLICTIONS.has(status)) return amount;
  const boosted = amount + attacker.statuses.bane + (target?.statuses.vex ?? 0);
  // VIRULENCE skips Hex: Hex belongs to the Curses line.
  if (status === 'hex') return boosted;
  const stacks = elementalStacks(virulentStacks(boosted, attacker.skillPicks), status, attacker);
  if (status !== 'poison') return stacks;
  const curioPercent = storyCurioModifierPercent(attacker.storyCurioFight, 'poisonApplied');
  return curioPercent ? Math.round(scaleStoryCurioAmount(stacks, curioPercent)) : stacks;
};

/** Resolve live equipment and trait paths together for combat and previews. */
export const combatantBonuses = (unit: Combatant) =>
  withBorrowedStats(buildStats(unit), unit.borrowedStats);



/**
 * DISRUPT HITS: Disrupt N removes N hits from a multi-hit attack (Sam, 2026-12-05),
 * never below one hit; a single-hit attack only loses N damage (see heroOutput).
 */
export const disruptedHitCount = (hits: number, attacker: Combatant & { disruptedOutput?: number }): number => {
  const cursed = hits;
  return cursed <= 1 ? cursed : Math.max(1, cursed - (attacker.disruptedOutput ?? 0));
};

// --- TRAIT STATS (PURE) ---
// Pure versions of the trait rules below, from a stat block alone, so the
// balance tools (playerPower.ts) read traits exactly the way combat does.
type TraitStats = ReturnType<typeof characterBonuses>;

/** Extra stacks for curses, elemental afflictions, or other statuses. */
export const afflictionFlatOf = (stats: TraitStats, status: StatusId, separateElemental = true): number =>
  stats.afflictionFlat + (isCurseStatus(status) ? stats.curseFlat :
    separateElemental && ELEMENTAL_AFFLICTIONS.has(status) ? stats.elementalStackBonus : stats.statusFlat);

/** Affliction damage percent a stat block adds, split the same way. */
export const afflictionPercentOf = (stats: TraitStats, status?: StatusId): number =>
  stats.afflictionDamagePercent + (status && isCurseStatus(status) ? stats.curseDamagePercent : stats.statusDamagePercent);

/** A card type's hit bonus from a stat block: Sharp or Blunt for Melee, Arrow or Bolt for Range. */
export const hitBonusOf = (stats: TraitStats, type?: CardType, edge?: MeleeEdge, projectile?: RangedProjectile) => {
  switch (type) {
    case 'melee':
      return edge === 'blunt'
        ? { percent: stats.meleePercent + stats.bluntPercent, flat: stats.meleeFlat + stats.bluntFlat }
        : { percent: stats.meleePercent + stats.sharpPercent, flat: stats.meleeFlat + stats.sharpFlat };
    case 'range':
      return { percent: stats.rangePercent + (projectile === 'bolt' ? stats.boltPercent : projectile === 'other' ? 0 : stats.arrowPercent),
        flat: stats.rangeFlat + (projectile === 'bolt' ? stats.boltFlat : projectile === 'other' ? 0 : stats.arrowFlat) };
    case 'magic':
      return { percent: stats.magicPercent, flat: stats.magicFlat };
    default:
      return { percent: 0, flat: 0 };
  }
};

/** Current-layout direct-hit bonus: elemental spells use Elemental Damage only; other elemental hits add it. */
export const directHitBonusOf = (stats: TraitStats, type?: CardType, element?: MagicElement, edge?: MeleeEdge, projectile?: RangedProjectile) => {
  if (!isDamageElement(element)) return hitBonusOf(stats, type, edge, projectile);
  const native = type === 'magic' ? { percent: 0, flat: 0 } : hitBonusOf(stats, type, edge, projectile);
  return { percent: native.percent + stats.elementalPercent, flat: native.flat };
};

export const scornBonus = (attacker: Combatant, status: StatusId): number => {
  if (!STATUS_IS_AFFLICTION[status] || !(attacker.traits || attacker.borrowedStats || attacker.equipment)) return 0;
  return afflictionFlatOf(combatantBonuses(attacker), status, !!(attacker.specificArms && attacker.arcaneCharge));
};

export const offensiveBonus = (attacker: Combatant, type?: CardType, edge?: MeleeEdge, projectile?: RangedProjectile) => {
  if (!attacker.traits && !attacker.borrowedStats && !attacker.equipment) return { percent: 0, flat: 0 };
  return hitBonusOf(combatantBonuses(attacker), type, edge, projectile);
};

/** Fire, Ice and Lightning scale with Elemental Damage, never Magic Damage. */
export const directHitBonus = (attacker: Combatant, type?: CardType, element?: MagicElement, edge?: MeleeEdge, projectile?: RangedProjectile) => {
  if (!isDamageElement(element)) return offensiveBonus(attacker, type, edge, projectile);
  if (attacker.legacyTraitLayout) {
    const native = offensiveBonus(attacker, type, edge, projectile);
    if (type === 'magic' || attacker.legacyElementalScaling) return native;
    const magic = offensiveBonus(attacker, 'magic');
    return { percent: native.percent + magic.percent, flat: native.flat + magic.flat };
  }
  if (!attacker.traits && !attacker.borrowedStats && !attacker.equipment) return { percent: 0, flat: 0 };
  return directHitBonusOf(combatantBonuses(attacker), type, element, edge, projectile);
};

export const directHitTraitDamage = (
  base: number,
  attacker: Combatant,
  type: CardType | undefined,
  hits: number,
  element?: MagicElement,
  edge?: MeleeEdge,
  projectile?: RangedProjectile,
) => {
  const { percent, flat } = directHitBonus(attacker, type, element, edge, projectile);
  return (base * (100 + percent)) / 100 + Math.floor(flat / Math.max(1, hits));
};

/** True when a card of `type` is boosted by the attacker's Momentum. */
export const hasMomentumFor = (attacker: Combatant, type?: CardType) =>
  type === 'melee' && attacker.statuses.momentum > 0;

/** True while "Momentum: Double Damage" lasts: every card type's damage is doubled. */
export const hasDoubleDamage = (attacker: Combatant) =>
  attacker.momentumDoubleDamage === true && attacker.statuses.momentum > 0;

/** True when a card of `type` is boosted by the attacker's Sharpshooter. */
export const hasSharpshooterFor = (attacker: Combatant, type?: CardType) =>
  type === 'range' && attacker.statuses.sharpshooter > 0;

/** Momentum's multiplier: doubled bonus on a Rampage card. */
const momentumFactorOf = (attacker: Combatant, isRampage: boolean): number => {
  const upgradedCharge = attacker.statuses.momentum >= 2 && attacker.stackedMomentum === 2;
  const base = upgradedCharge ? CHARGE_MOMENTUM_DAMAGE_FACTOR : MOMENTUM_DAMAGE_FACTOR;
  const bonus = base - 1 + momentumSkillBonusOf(attacker.skillPicks);
  const usual = 1 + bonus * (isRampage ? RAMPAGE_MOMENTUM_MULTIPLIER : 1);
  return attacker.statuses.momentum >= 2 && !upgradedCharge ? Math.max(2, usual) : usual;
};

/** Momentum's damage multiplier on an ordinary Melee card (x1.5, x1.75, x2), for the status chip. */
export const momentumMultiplierOf = (attacker: Combatant): number => momentumFactorOf(attacker, false);

/**
 * The attacker's own boosts for a card type: Momentum (Melee; more on a
 * Rampage card) and Sharpshooter (Range). 1 when none applies.
 */
const boostFactorOf = (
  attacker: Combatant,
  type?: CardType,
  isRampage = false,
  edge?: MeleeEdge
): number =>
  // HEAVY HANDS / KEEN EDGE (skill tree): +% to Blunt or Sharp Melee.
  (type === 'melee' && edge
    ? 1 + edgeDamageBonusOf(attacker.skillPicks, edge) + equipmentValue(attacker.equipment, edge === 'sharp' ? 'sharpPercent' : 'bluntPercent') / 100
    : 1) *
  (hasMomentumFor(attacker, type) ? momentumFactorOf(attacker, isRampage) : 1) *
  (hasDoubleDamage(attacker) ? DOUBLE_DAMAGE_FACTOR : 1) *
  (hasSharpshooterFor(attacker, type) ? SHARPSHOOTER_DAMAGE_FACTOR : 1);

/**
 * The attacker's own damage multiplier for a card type: its boosts
 * (Momentum, Sharpshooter) times Weaken times Enfeeble. 1 when none.
 */
export const damageFactorOf = (
  attacker: Combatant,
  type?: CardType,
  isRampage = false,
  edge?: MeleeEdge,
  debuffBonus = 0,
): number => {
  const boost = boostFactorOf(attacker, type, isRampage, edge);
  // DEBILITATE: the villain's skill adds its share to each cut (additive).
  const weaken =
    attacker.statuses.weaken > 0
      ? Math.max(0, WEAKEN_DAMAGE_FACTOR - debuffBonus)
      : 1;
  const enfeeble =
    attacker.statuses.enfeeble > 0
      ? Math.max(
          0,
          remainingTierPercent(attacker.statuses.enfeeble) / 100 - debuffBonus
        )
      : 1;
  return boost * weaken * enfeeble;
};

/**
 * Damage per hit after the attacker's wrath, type buff, Momentum and
 * weaken. Wrath and the buff (Might, Surge or Hone, by card type) add
 * first, then Momentum (Melee only) and weaken scale, matching the UI.
 */
/**
 * A hit from the attacker's own buffs only (Wrath, its type's buff,
 * Momentum): what a card in hand shows before it is aimed. Debuffs on
 * the attacker (Weaken) and anything about the target apply only once
 * it is aimed (attackDamage, then cardHitOn).
 */
/** A damaging affliction resolves once with its source's Malevolence bonus. */
export const afflictionDamage = (base: number, source?: Combatant, specificPercent = 0, status?: StatusId): number => {
  const stats = source && (source.traits || source.borrowedStats || source.equipment) ? combatantBonuses(source) : undefined;
  const traitPercent = stats ? afflictionPercentOf(stats, status) : 0;
  // MALEDICTION (skill tree) adds its percent on top of the traits'.
  const skillPercent = Math.round(
    afflictionSkillBonusOf(source?.skillPicks) * 100
  );
  return Math.floor(scaleStoryCurioAmount((base * (100 + traitPercent + specificPercent + (status === 'burn' || status === 'poison' || status === 'hex' ? source?.worldCurse?.affliction?.[status] ?? 0 : 0) + skillPercent + (status && ELEMENTAL_AFFLICTIONS.has(status) ? empowerPercent(source?.statuses.empower) : 0) + (source?.lastingAfflictionDamagePercent ?? 0) + (source?.shrineDamagePercent ?? 0))) / 100, storyCurioOutgoingDamagePercent(source) + storyCurioModifierPercent(source?.storyCurioFight, 'afflictionDamage') + (status === 'poison' ? storyCurioModifierPercent(source?.storyCurioFight, 'poisonDamage') : 0)));
};

/**
 * Reap is a Curse card, but its damage still scales like a spell
 * (Intelligence, Surge), as it did when it was a Magic card (Sam).
 */
const REAP_SCALING_TYPE: CardType = 'magic';

/** Sum every harmful status value, excluding buffs and Guard. */
export const totalAfflictionStacks = (target: Combatant): number =>
  (Object.keys(STATUS_IS_AFFLICTION) as StatusId[]).reduce((total, id) =>
    total + (STATUS_IS_AFFLICTION[id] ? Math.max(0, target.statuses[id]) : 0), 0);

/** Reap intentionally converts boosted Hex into a spell hit; ordinary hits never do. */
export const reapDamage = (hex: number, multiplier: number, attacker: Combatant) =>
  Math.floor(scaleStoryCurioAmount(
    Math.floor(directHitTraitDamage(afflictionDamage(hex * multiplier, attacker, 0, 'hex'), attacker, REAP_SCALING_TYPE, 1)) +
      typeBonus(attacker, REAP_SCALING_TYPE),
    storyCurioModifierPercent(attacker.storyCurioFight, 'directAttackDamage'),
  ));

// Match the direct-hit Magic Damage category, not elemental or affliction damage.
const directEquipmentDamageFactor = (attacker: Combatant) =>
  Math.max(0, 1 - equipmentValue(attacker.equipment, 'sunclayDirectDamageReduction') / 100);

function storyCurioOutgoingDamagePercent(attacker?: Combatant): number {
  const fight = attacker?.storyCurioFight;
  return storyCurioModifierPercent(fight, 'outgoingDamage') +
    (attacker?.storyCurioOpeningTurn ? storyCurioModifierPercent(fight, 'openingTurnDamage') : 0);
}

function storyCurioDirectDamagePercent(attacker: Combatant, type?: CardType, element?: MagicElement, edge?: MeleeEdge): number {
  const fight = attacker.storyCurioFight;
  const magic = type === 'magic' && !isDamageElement(element) ? storyCurioModifierPercent(fight, 'magicDamage') : 0;
  const ranged = type === 'range' ? storyCurioModifierPercent(fight, 'rangedDamage') : 0;
  const blunt = type === 'melee' && edge === 'blunt' ? storyCurioModifierPercent(fight, 'bluntDamage') : 0;
  const melee = type === 'melee' ? storyCurioModifierPercent(fight, 'meleeDamage') : 0;
  const movement = type === 'movement' ? storyCurioModifierPercent(fight, 'movementDamage') : 0;
  return storyCurioOutgoingDamagePercent(attacker) + magic + ranged + blunt + melee + movement +
    (element === 'ice' ? storyCurioModifierPercent(fight, 'iceDamage') : 0);
}

export const buffedAttackDamage = (
  base: number,
  attacker: Combatant,
  type?: CardType,
  isRampage = false,
  hits = 1,
  edge?: MeleeEdge,
  element?: MagicElement,
  projectile?: RangedProjectile,
): number => {
  const withBuffs =
    directHitTraitDamage(base, attacker, type, hits, element, edge, projectile) +
    buffedAmount(attacker, attacker.statuses.wrath + (attacker.fieldWrath ?? 0) + equipmentValue(attacker.equipment, 'passiveWrath') + typeBonus(attacker, type));
  const boost = boostFactorOf(attacker, type, isRampage, edge);
  return Math.max(0, Math.floor(scaleStoryCurioAmount(withBuffs * boost * elementalDamageFactor(attacker, element) * empowerFactorOf(attacker, type, element) * directEquipmentDamageFactor(attacker), storyCurioDirectDamagePercent(attacker, type, element, edge))));
};

export const attackDamage = (
  base: number,
  attacker: Combatant,
  type?: CardType,
  isRampage = false,
  hits = 1,
  edge?: MeleeEdge,
  element?: MagicElement,
  debuffBonus = 0,
  projectile?: RangedProjectile,
): number => {
  const withWrath =
    directHitTraitDamage(base, attacker, type, hits, element, edge, projectile) +
    buffedAmount(attacker, attacker.statuses.wrath + (attacker.fieldWrath ?? 0) + equipmentValue(attacker.equipment, 'passiveWrath') + typeBonus(attacker, type));
  const factor = damageFactorOf(attacker, type, isRampage, edge, debuffBonus);
  const scaled = scaleStoryCurioAmount(withWrath * factor * elementalDamageFactor(attacker, element) * empowerFactorOf(attacker, type, element) * directEquipmentDamageFactor(attacker) * (1 + (edge === 'blunt' ? attacker.worldCurse?.bluntPercent ?? 0 : 0) / 100), storyCurioDirectDamagePercent(attacker, type, element, edge) +
    storyCurioModifierPercent(attacker.storyCurioFight, 'directAttackDamage'));
  const factored =
    attacker.statuses.enfeeble > 0 ? ceilHitDamage(scaled) : Math.floor(scaled);
  const frost = attacker.legacyFrostPenalty ? attacker.statuses.frost * FROST_DAMAGE_PER_STACK : 0;
  return Math.max(0, factored - frost);
};

// --- UPDATES (EACH RETURNS A NEW COMBATANT) ---

const DIVINE_INTERVENTION_MARKS = [0.75, 0.5, 0.25] as const;

/** Spend each crossed health gate once. Sword-phase overkill cannot spend the spear-phase gate. */
function interveneAtHealthGate<T extends Combatant>(before: T, after: T): T {
  if (before.hp > 0 && after.hp <= 0 && before.worldCurse?.survive && !before.worldCurseSavedLife) {
    return { ...after, hp: 1, worldCurseSavedLife: true };
  }
  if (before.hp > 0 && after.hp <= 0 && before.equipment && equipmentValue(before.equipment, 'lastBreath')) {
    return { ...after, hp: 1, equipment: breakEquipment(before.equipment, 'vr-a032'), equipmentDrawPending: (after.equipmentDrawPending ?? 0) + 2 };
  }
  if (before.hp > 0 && after.hp <= 0 && before.storyCurioRevive === 'armed' && !before.worldCurse?.survive) {
    return { ...after, hp: Math.max(1, Math.ceil(after.maxHp / 2)), storyCurioRevive: 'spent' };
  }
  if (after.hp >= before.hp || !('heroId' in before)) return after;
  // A Godly Blessing III unit can roll Mikhael's Divine Intervention.
  const isMikhael = before.heroId === 'archangelMikhael';
  const blessedIntervention = 'godlyPassive' in before && before.godlyPassive === 'divineIntervention';
  if (!isMikhael && !blessedIntervention) return after;
  const spearPhase = 'phase' in before && before.phase === 2;
  if ((spearPhase || !isMikhael) && after.hp === 0) return after;
  // Only Mikhael's sword phase holds at 50% HP; a blessed unit uses its real HP.
  const thresholdHp = spearPhase || !isMikhael ? after.hp : Math.max(after.hp, Math.ceil(before.maxHp * 0.5));
  const spent = 'divineInterventionMask' in before && typeof before.divineInterventionMask === 'number'
    ? before.divineInterventionMask : 0;
  const mask = DIVINE_INTERVENTION_MARKS.reduce((bits, fraction, index) => {
    const mark = before.maxHp * fraction;
    return before.hp > mark && thresholdHp <= mark ? bits | (1 << index) : bits;
  }, spent);
  if (mask === spent) return after;
  const warded = castRankedProtection(after, TIERED_MAX_TIER, DIVINE_INTERVENTION_TURNS);
  const extend = warded.statuses.protection === TIERED_MAX_TIER &&
    (warded.cardProtectionTurns ?? 0) < DIVINE_INTERVENTION_TURNS;
  return {
    ...warded,
    divineInterventionMask: mask,
    ...(extend && { protectionCast: true,
      cardProtectionTurns: DIVINE_INTERVENTION_TURNS,
      cardProtectionDuration: DIVINE_INTERVENTION_TURNS }),
  };
}

/** One-turn Guard is spent before the unit's other Guard. */
function spendTemporaryGuard<T extends Combatant>(target: T, spent: number): T {
  if (spent <= 0 || !(target.basaltLayerGuard || target.adaptiveStoneskinGuard)) return target;
  const stoneskin = target.adaptiveStoneskinGuard ?? 0;
  return {
    ...target,
    adaptiveStoneskinGuard: Math.max(0, stoneskin - spent) || undefined,
    basaltLayerGuard: Math.max(0, (target.basaltLayerGuard ?? 0) - Math.max(0, spent - stoneskin)) || undefined,
  };
}

function settleHpDamage<T extends Combatant>(before: T, after: T, payment = false): T {
  after = spendTemporaryGuard(after, before.guard - after.guard);
  const brokeInertia = !payment && 'inertiaReady' in before && before.inertiaReady &&
    before.guard > 0 && after.guard === 0 && after.hp > 0;
  let resolved = interveneAtHealthGate(before, brokeInertia ? { ...after, stunTurns: 1 } : after);
  // The one-third HP transition is stored on the unit so replay, healing, and UI remounts cannot replay it.
  if (!payment && resolved.hp > 0 && resolved.hp < before.hp &&
      'heroId' in before && before.heroId === YULAEL_BOSS_ID &&
      'yulaelLastStand' in before && before.yulaelLastStand && !('yulaelAwakened' in before && before.yulaelAwakened) &&
      yulaelLastStandBonus(resolved.hp, resolved.maxHp) === 2) {
    resolved = { ...resolved, yulaelAwakened: true, approachedAloft: 0, statuses: { ...resolved.statuses, aloft: 0 } };
  }
  if (payment || before.sunclayGuardSpent || after.hp >= before.hp || resolved.hp <= 0) return resolved;
  const guard = equipmentValue(resolved.equipment, 'sunclayFirstDamageGuard');
  return guard ? addFixedGuard({ ...resolved, sunclayGuardSpent: true }, guard) : resolved;
}

/** Damage consumes Invincible first, then Guard, then HP. */
export const takeDamage = <T extends Combatant>(
  target: T,
  amount: number
): T => {
  if (target.hp > 0 && amount > 0 && target.statuses.invincible > 0) return spendInvincible(target);
  const absorbed = Math.min(target.guard, amount);
  const dealt = amount - absorbed;
  return settleHpDamage(target, {
    ...target,
    guard: target.guard - absorbed,
    hp: target.trainingImmortal ? target.hp : Math.max(0, target.hp - dealt),
    damageTaken: target.damageTaken + dealt,
  });
};

/** Status damage uses Guard but does not trigger another on-hit effect. */
const takeAfflictionDamage = <T extends Combatant>(target: T, amount: number): T => {
  const hurt = takeDamage(target, amount);
  const blocked = (hurt.invincibleBlocks ?? 0) > (target.invincibleBlocks ?? 0);
  const absorbed = blocked ? 0 : Math.min(target.guard, amount);
  return absorbed > 0 ? { ...hurt, afflictionGuardSoaked: (target.afflictionGuardSoaked ?? 0) + absorbed } : hurt;
};

export const armorOf = (target: Combatant): number => Math.max(0, target.statuses.armor - (target.armorWear ?? 0));

export const refreshArmor = <T extends Combatant>(target: T): T => {
  if (!target.armorWear) return target;
  const { armorWear: _wear, ...rest } = target;
  return rest as T;
};

/** A hit after Armor: a physical one is Armor lower, never below 0. */
export const armoredAmount = (target: Combatant, amount: number, type: CardType) =>
  PHYSICAL_TYPES.has(type)
    ? Math.max(0, amount - armorOf(target))
    : amount;

/** A shot at it missed (Out of Range): counted so the view pops "Miss". */
export const missShot = <T extends Combatant>(target: T): T => ({
  ...target,
  missedShots: (target.missedShots ?? 0) + 1,
});

/** Counts a dodged hit or affliction (Instinct), for the "Dodge" pop. */
export const dodge = <T extends Combatant>(target: T): T => ({
  ...target,
  dodgedHits: (target.dodgedHits ?? 0) + 1,
});

// Charge loss alone can be expiration or Dispel; only a registered impact makes a cue.
export const invincibleImpactOf = (before: Combatant | undefined, after: Combatant): 'block' | 'break' | undefined => {
  if (!before) return undefined;
  const hits = (after.invincibleBlocks ?? 0) - (before.invincibleBlocks ?? 0);
  if (hits <= 0) return undefined;
  return after.statuses.invincible === 0 && hits >= before.statuses.invincible ? 'break' : 'block';
};

/** Spend one Invincible stack to prevent a damaging attack or status pulse. */
export const spendInvincible = <T extends Combatant>(target: T): T => ({
  ...target,
  invincibleBlocks: (target.invincibleBlocks ?? 0) + (target.statuses.invincible > 0 ? 1 : 0),
  ...(target.ruthlessSunWardRemaining !== undefined && target.statuses.invincible > 0 &&
    { ruthlessSunWardRemaining: Math.max(0, target.ruthlessSunWardRemaining - 1) }),
  statuses: { ...target.statuses, invincible: Math.max(0, target.statuses.invincible - 1) },
});

// --- PARRY ---
/** Decay is not a block and has no Fatigue or Pin cost. */
export const decayParry = <T extends Combatant>(unit: T): T =>
  unit.statuses.parry > 0 ? { ...unit, statuses: { ...unit.statuses, parry: unit.statuses.parry - 1 } } : unit;

/** Parry turns aside a physical hit: anything but Penetrate, Magic or Curses. */
export const canParry = (target: Combatant, amount: number, type: CardType, bypass: boolean | 'penetrate'): boolean =>
  bypass !== 'penetrate' && amount > 0 && target.hp > 0 && target.statuses.parry > 0 && PHYSICAL_TYPES.has(type);

/**
 * Spend one Parry stack to block a physical hit, and count it for the pop.
 * Each parry has a cost for the parrier (Sam): the villain gains Fatigue 1
 * (draw 1 fewer next turn); a hero, who draws no cards, gains Pin 1 instead.
 */
export const spendParry = <T extends Combatant>(target: T): T => {
  const parried: T = {
    ...target,
    parryBlocks: (target.parryBlocks ?? 0) + 1,
    statuses: { ...target.statuses, parry: target.statuses.parry - 1 },
  };
  return 'heroId' in target ? addStatus(parried, 'pin', PARRY_COST) : applyDrawFatigue(parried, PARRY_COST);
};

/**
 * Takes a hit of a type (a card's, or a hero attack's).
 * A Piercing hit skips the
 * target's damage reductions and Guard (Protection, Armor, Guard).
 * Penetrate also skips Invincible and does not hit another target.
 */
export const takeHit = <T extends Combatant>(
  target: T,
  amount: number,
  type: CardType,
  bypass: boolean | 'penetrate' = false,
  weapon?: 'blunt' | 'gun',
  source?: Combatant,
  countDamageShock?: () => boolean,
): T => {
  // Invincible blocks Piercing, but Penetrate goes through without spending a stack.
  if (bypass !== 'penetrate' && amount > 0 && target.statuses.invincible > 0)
    return spendInvincible(target);
  // PARRY: a physical hit is blocked outright, before Protection, Armor and Guard.
  if (canParry(target, amount, type, bypass)) return spendParry(target);
  const armor = armorOf(target);
  const legacy = target.legacyArmorBreak || source?.legacyArmorBreak;
  const wearsArmor = !source?.legacyPerHitBleed && !target.legacyPerHitBleed && amount > 0 && target.hp > 0 && armor > 0;
  const wear = (hit: T): T => {
    const breaks = armor === 1;
    const stagPlatesBreak = breaks && 'heroId' in target && target.heroId === 'winterfallStag';
    const oldStagBreak = stagPlatesBreak && (legacy || target.legacyStagArmorBreak);
    const oldRecovery = target.legacyHalfArmorRecovery || source?.legacyHalfArmorRecovery;
    const total = hit.statuses.armor;
    const remaining = breaks && !legacy
      ? oldRecovery ? (stagPlatesBreak && !oldStagBreak ? Math.max(0, total - 1) : Math.ceil(total / 2)) : Math.ceil(total * 3 / 4)
      : undefined;
    return { ...hit,
      armorWear: remaining ?? (target.armorWear ?? 0) + 1,
      ...(remaining !== undefined && { statuses: { ...hit.statuses, armor: remaining } }),
      ...(oldStagBreak && { stunTurns: Math.max(1, 'stunTurns' in hit && typeof hit.stunTurns === 'number' ? hit.stunTurns : 0) }),
    };
  };
  // Resolve mitigation with the original Armor. Only real HP or Guard damage wears it in the new rules.
  const landed = (hit: T): T => {
    if (target.hp <= 0 || (hit.damageTaken <= target.damageTaken && hit.guard >= target.guard)) return hit;
    const wornHit = wearsArmor && !legacy ? wear(hit) : hit;
    return wornHit.statuses.shock > 0 && (countDamageShock?.() ?? true) ? countShockEvent(wornHit, source) : wornHit;
  };
  const worn = wearsArmor && legacy ? wear(target) : target;
  // PIERCING: past Protection, Armor and Guard, straight to HP.
  if (bypass) return landed(loseHp(worn, frostDamageReceivedPercent(target) ? protectedAmount(target, amount, true) : amount, false, bypass === 'penetrate'));
  const afterProtection = protectedAmount(target, amount);
  const reduced = armoredAmount(target, afterProtection, type);
  // ARMOR SOAK: counted so the view can show the armor icon on the hit.
  const soaked = afterProtection - reduced;
  const armored = soaked > 0
    ? { ...worn, armorSoaked: (target.armorSoaked ?? 0) + soaked }
    : worn;
  if (weapon === 'gun') return landed(loseHp(armored, reduced));
  if (weapon === 'blunt') {
    const absorbed = Math.min(armored.guard, Math.ceil(reduced * 1.5));
    return landed(loseHp({ ...spendTemporaryGuard(armored, absorbed), guard: armored.guard - absorbed }, Math.max(0, reduced - Math.ceil(absorbed / 1.5))));
  }
  return landed(takeDamage(armored, reduced));
};

/** Bleed rounds up, so even one stack contributes one damage. */
export const bleedBiteOf = (bleed: number, legacy = false): number =>
  bleed > 0 ? Math.ceil(bleed * (legacy ? LEGACY_BLEED_BITE_FACTOR : BLEED_BITE_FACTOR) - 1e-9) : 0;

export const bleedBonusDamage = (target: Combatant, priorBleed: number, source?: Combatant): number =>
  incomingAfflictionDamage(
    target,
    scaleStoryCurioAmount(bleedBiteOf(priorBleed, target.legacyPerHitBleed || source?.legacyPerHitBleed), storyCurioModifierPercent(source?.storyCurioFight, 'bleedDamage')),
    source,
    source?.borrowedStats?.bleedDamagePercent
  );

/** After a landed physical attack, bite once per target using pre-attack stacks, then lose one stack. */
export const bleedOnAttack = <T extends Combatant>(
  target: T,
  priorBleed: number,
  source?: Combatant,
  landedHits = 1
): T => {
  const { bleed } = target.statuses;
  if (priorBleed <= 0 || bleed <= 0 || landedHits <= 0) return target;
  const bite = bleedBonusDamage(target, priorBleed, source) *
    (target.legacyPerHitBleed || source?.legacyPerHitBleed ? landedHits : 1);
  const bled = target.legacyPerHitBleed || source?.legacyPerHitBleed ? loseHp(target, bite) : takeAfflictionDamage(target, bite);
  return {
    ...bled,
    bleedTaken: (target.bleedTaken ?? 0) + bled.damageTaken - target.damageTaken,
    statuses: { ...bled.statuses, bleed: bleed - 1 },
  };
};

/**
 * Shock goes off: SHOCK_BURST_FACTOR times its stacks, absorbed by Guard first,
 * then its stacks halve (rounding down). Smite can still force a burst.
 */
export const burstShock = <T extends Combatant>(
  target: T,
  source?: Combatant
): T => {
  const { shock } = target.statuses;
  if (shock <= 0) return target;
  // Shock is Lightning damage, so Empower counts (passed in: Shock carries no status-specific trait bonus).
  const damage = incomingAfflictionDamage(
    target,
    shock * SHOCK_BURST_FACTOR,
    source,
    empowerPercent(source?.statuses.empower)
  );
  const hit = takeAfflictionDamage(target, damage);
  return {
    ...hit,
    shockHits: 0,
    shockBursts: (target.shockBursts ?? 0) + 1,
    shockDamageTaken: (target.shockDamageTaken ?? 0) + hit.damageTaken - target.damageTaken,
    statuses: { ...hit.statuses, shock: Math.floor(shock / 2) },
  };
};

/** Count one Shock application or qualifying attack event, regardless of the amount. */
const countShockEvent = <T extends Combatant>(target: T, source?: Combatant): T => {
  if (target.statuses.shock <= 0) return target;
  const count = (target.shockHits ?? 0) + 1;
  return count >= 3 ? burstShock(target, source) : { ...target, shockHits: count };
};

// --- SHOCK CHAIN ---
/** True when this unit's Shock went off between two looks (a fade is no burst). */
export const didShockBurst = (before: Combatant, after: Combatant): boolean =>
  (after.shockBursts ?? 0) > (before.shockBursts ?? 0);

type CriticalHitLook = Pick<Combatant, 'criticalHitsTaken'>;

/** True when a critical roll landed since the last combat beat. */
export const didTakeCriticalHit = (before: CriticalHitLook, after: CriticalHitLook): boolean =>
  (after.criticalHitsTaken ?? 0) > (before.criticalHitsTaken ?? 0);

/**
 * SHOCK CHAIN (Sam, 2026-11-26): once one unit's Shock goes off, every
 * other standing unit on its side that still holds Shock goes off too,
 * one at a time in field order. Returns the side after each chained
 * burst (empty when nothing went off), so the view can show each bolt
 * on its own beat. Only Shock primed before the attack can join the chain,
 * and each unit goes off at most once.
 */
export const shockChain = <T extends Combatant & { uid: number }>(
  before: readonly T[],
  after: readonly T[],
  eligible: ReadonlySet<number>,
  source?: Combatant
): T[][] => {
  const isTriggered = after.some((unit) => {
    const old = before.find((prior) => prior.uid === unit.uid);
    return old !== undefined && didShockBurst(old, unit);
  });
  if (!isTriggered) return [];
  const charged = after.filter(unit => {
    const old = before.find(prior => prior.uid === unit.uid);
    return unit.hp > 0 && unit.statuses.shock > 0 && eligible.has(unit.uid) && (!old || !didShockBurst(old, unit));
  });
  // Imperative on purpose: each step builds on the side the last burst left.
  const steps: T[][] = [];
  let side: T[] = [...after];
  for (const { uid } of charged) {
    side = side.map((unit) => (unit.uid === uid ? burstShock(unit, source) : unit));
    steps.push(side);
  }
  return steps;
};

// --- TIERED STATUSES (Protection, Enfeeble; see TIERED_CUT_BY_TIER) ---
/** The share of damage a tier cuts (0 for no tier). */
export const tierCut = (tier: number): number =>
  TIERED_CUT_BY_TIER[Math.min(tier, TIERED_MAX_TIER)] ?? 0;

export const protectionCut = (tier: number): number =>
  tier === DIVINE_PROTECTION_TIER ? DIVINE_PROTECTION_CUT : tierCut(tier);

const remainingTierPercent = (tier: number): number =>
  100 - Math.round(tierCut(tier) * 100);

/** Ignore floating-point noise near integers, e.g. Tier IV leaving 1 of 20. */
const ceilHitDamage = (amount: number): number =>
  Math.max(
    0,
    Math.ceil(amount - Math.max(1, Math.abs(amount)) * Number.EPSILON * 4)
  );

/** One tier up, capped at TIERED_MAX_TIER. */
const raiseTier = (tier: number): number => Math.min(TIERED_MAX_TIER, tier + 1);

/** A tier at its renewal check: kept when renewed, else it lapses. */
const renewedTier = (tier: number, isRenewed: boolean): number =>
  isRenewed ? tier : 0;

/**
 * Damage after Protection: its tier's share is stopped. Remaining hit
 * or affliction damage rounds up to the next whole.
 */
export const frostDamageReceivedPercent = (target: Combatant): number =>
  target.legacyFrostPenalty ? 0 : target.statuses.frost * FROST_DAMAGE_RECEIVED_PERCENT;

export function protectedAmount(target: Combatant, amount: number, ignoresProtection = false): number {
  const vulnerableDamage = amount * (100 + frostDamageReceivedPercent(target)) / 100;
  if (!ignoresProtection && target.statuses.protection > 0)
    return ceilHitDamage((vulnerableDamage * (100 - Math.round(protectionCut(target.statuses.protection) * 100))) / 100);
  return Math.round(vulnerableDamage);
}

/** Scale affliction damage before the caller applies its status-specific defense rules. */
export const incomingAfflictionDamage = (
  target: Combatant,
  amount: number,
  source?: Combatant,
  specificPercent = 0,
  status?: StatusId
): number =>
  protectedAmount(
    target,
    // TOLERANCE: the target's own skill cuts what reaches it.
    Math.round(
      afflictionDamage(amount, source, specificPercent, status) *
        (1 - afflictionResistOf(target.skillPicks))
    )
  );

/**
 * Casts Protection from a hero move: one tier higher (up to IV),
 * expiring when that hero's next turn starts.
 */
export const castProtection = <T extends Combatant>(target: T): T =>
  target.statuses.protection >= TIERED_MAX_TIER ? target : {
    ...target,
    protectionCast: true,
    statuses: {
      ...target.statuses,
      protection: raiseTier(target.statuses.protection),
    },
  };

/** Gains a Protection tier and resets its timer, unless already at IV. */
export const castTimedProtection = <T extends Combatant>(target: T, turns: number): T =>
  target.statuses.protection >= TIERED_MAX_TIER ? target : {
    ...castProtection(target),
    cardProtectionTurns: turns,
    cardProtectionDuration: turns,
  };

/** Apply a named Protection tier without refreshing or downgrading a stronger ward. */
export const castRankedProtection = <T extends Combatant>(target: T, tier: number, turns: number): T =>
  target.statuses.protection >= tier ? target : {
    ...target,
    protectionCast: true,
    statuses: { ...target.statuses, protection: tier },
    cardProtectionTurns: turns,
    cardProtectionDuration: turns,
  };

/** Spend one opposing turn of timed Protection. */
export const tickProtection = <T extends Combatant>(target: T): T => {
  const turns = target.cardProtectionTurns;
  if (!turns) return target;
  return {
    ...target,
    cardProtectionTurns: turns - 1,
    ...(turns === 1 ? { statuses: { ...target.statuses, protection: 0 } } : {}),
  };
};

/** Bulwark raises Protection and refreshes its duration. Traits can supply extra turns. */
export const castCardProtection = <T extends Combatant>(
  target: T,
  extraTurns = 0,
  tier?: number,
  baseTurns = STACKING_BUFF_TURNS,
): T => {
  // EVERLASTING (skill tree) adds its turn on top of any trait turns.
  const duration =
    baseTurns +
    Math.max(0, Math.trunc(extraTurns)) +
    stackedBuffTurnsOf(target.skillPicks);
  const warded = tier === undefined ? castTimedProtection(target, duration)
    : target.statuses.protection === tier && (target.cardProtectionTurns ?? 0) < duration
      ? { ...target, protectionCast: true, cardProtectionTurns: duration, cardProtectionDuration: duration }
      : castRankedProtection(target, tier, duration);
  // A turn can spend and refresh the timer before it reaches the UI.
  return warded === target ? target : { ...warded, cardProtectionCasts: (target.cardProtectionCasts ?? 0) + 1 };
};

/**
 * Your turn starts: last round's buffs are spent, except for
 * Stacked Buffs from cards that still have time left.
 */
const retaliationExpires = (mod: NonNullable<Combatant['retaliateModifiers']>[number]) => mod.untilNextTurn || (mod.turnsLeft !== undefined && mod.turnsLeft <= 1);

export const dropRoundBuffs = <T extends Combatant>(target: T): T => ({
  ...target,
  retaliateModifiers: target.retaliateModifiers?.filter(mod => !retaliationExpires(mod))
    .map(mod => mod.turnsLeft === undefined ? mod : { ...mod, turnsLeft: mod.turnsLeft - 1 }),
  statuses: {
    ...target.statuses,
    retaliate: Math.max(0, target.statuses.retaliate - (target.retaliateModifiers ?? []).reduce((sum, mod) => sum + (retaliationExpires(mod) ? mod.amount : 0), 0)),
    ...Object.fromEntries(
      ROUND_BUFFS.filter(
        (id) =>
          (id !== 'protection' || !target.cardProtectionTurns) &&
          (id !== 'instinct' || !target.instinctTurns)
      ).map((id) => [id, 0])
    ),
  },
});

/**
 * Enfeebles a unit: add a tier and refresh the duration.
 */
export const enfeeble = <T extends Combatant>(
  target: T,
  extraTurns = 0
): T => ({
  ...target,
  // EVERLASTING (caster's skill) passes extraTurns to make it linger.
  enfeebleTurns: STACKING_BUFF_TURNS + extraTurns,
  statuses: {
    ...target.statuses,
    enfeeble: raiseTier(target.statuses.enfeeble),
  },
});

/** Enfeeble cast `times` times in a row (Sap: Enfeeble ×3). */
export const enfeebleTimes = <T extends Combatant>(
  target: T,
  times: number,
  extraTurns = 0
): T =>
  Array.from({ length: times }).reduce<T>(
    (unit) => enfeeble(unit, extraTurns),
    target
  );

/** True only on natural expiry, not when a status is cleansed or its target falls. */
export const tierIVExpires = (target: Combatant, countProtection = true): boolean =>
  (countProtection && target.cardProtectionTurns === 1 &&
    target.statuses.protection === TIERED_MAX_TIER) ||
  (target.instinctTurns === 1 &&
    target.statuses.instinct === TIERED_MAX_TIER) ||
  (target.enfeebleTurns === 1 && target.statuses.enfeeble === TIERED_MAX_TIER) ||
  (target.empowerTurns === 1 && target.statuses.empower === TIERED_MAX_TIER);

/** Spend a turn only after the enemies had a turn (not on wave arrival). */
export const tickStackingBuffs = <T extends Combatant>(target: T, countProtection = true): T => {
  const protectedTarget = countProtection ? tickProtection(target) : target;
  const { enfeebleTurns, instinctTurns, empowerTurns } = protectedTarget;
  if (!enfeebleTurns && !instinctTurns && !empowerTurns) return protectedTarget;
  return {
    ...protectedTarget,
    ...(enfeebleTurns ? { enfeebleTurns: enfeebleTurns - 1 } : {}),
    ...(instinctTurns ? { instinctTurns: instinctTurns - 1 } : {}),
    ...(empowerTurns ? { empowerTurns: empowerTurns - 1 } : {}),
    statuses: {
      ...protectedTarget.statuses,
      ...(enfeebleTurns === 1 ? { enfeeble: 0 } : {}),
      ...(instinctTurns === 1 ? { instinct: 0 } : {}),
      ...(empowerTurns === 1 ? { empower: 0 } : {}),
    },
  };
};

/** Fatigue reduces future draws; it never removes cards already held. */
export const applyDrawFatigue = <T extends Combatant>(target: T, amount: number, thisTurn = false): T =>
  amount <= 0 ? target : thisTurn ? { ...target, fatigueDrawLoss: (target.fatigueDrawLoss ?? 0) + amount }
    : addStatus(target, 'fatigue', amount);

/**
 * Cleanse: removes one affliction (STATUS_IS_AFFLICTION) the target
 * carries, picked at random from the fight's rng so replays repeat it.
 * Returns the target and the next rng; with no affliction, both as they
 * were.
 */
export const cleanseOne = <T extends Combatant>(
  target: T,
  rng: RngState
): readonly [T, RngState] => {
  const carried = (Object.keys(STATUS_IS_AFFLICTION) as StatusId[]).filter(
    (id) => STATUS_IS_AFFLICTION[id] && (target.statuses[id] > 0 || (id === 'fatigue' && (target.fatigueDrawLoss ?? 0) > 0))
  );
  if (carried.length === 0) return [target, rng];
  const [removed, next] = pickOne(rng, carried);
  const cleansed = {
    ...target,
    statuses: { ...target.statuses, [removed]: 0 },
    ...(removed === 'shock' ? { shockHits: 0 } : {}),
    ...(removed === 'pin' && target.basaltCageTurns ? { basaltCageTurns: undefined } : {}),
    ...(removed === 'fatigue' ? { fatigueDrawLoss: 0 } : {}),
  };
  return [cleansed, next];
};

/** When Retaliate is weakened, trim converted stacks first so they cannot outlive the buff. */
function trimRetaliateModifiers(unit: Combatant, value: number) {
  let remove = Math.max(0, unit.statuses.retaliate - value);
  return unit.retaliateModifiers?.flatMap(mod => {
    const used = Math.min(mod.amount, remove);
    remove -= used;
    return mod.amount > used ? [{ ...mod, amount: mod.amount - used }] : [];
  });
}

/** Keep duration or progress counters only while their associated status still exists. */
const clearSpentStatus = <T extends Combatant>(
  unit: T,
  id: StatusId,
  value: number
): T => ({
  ...unit,
  statuses: { ...unit.statuses, [id]: value },
  ...(id === 'invincible' && unit.ruthlessSunWardRemaining !== undefined &&
    { ruthlessSunWardRemaining: Math.max(0, unit.ruthlessSunWardRemaining - (unit.statuses.invincible - value)) }),
  ...(!value && id === 'protection'
    ? {
        cardProtectionTurns: 0,
        cardProtectionDuration: 0,
        protectionCast: false,
      }
    : {}),
  ...(!value && id === 'momentum' && unit.stackedMomentum ? { stackedMomentum: undefined } : {}),
  ...(!value && id === 'momentum' && unit.momentumDoubleDamage ? { momentumDoubleDamage: undefined } : {}),
  ...(!value && id === 'instinct' ? { instinctTurns: 0 } : {}),
  ...(!value && id === 'empower' ? { empowerTurns: 0 } : {}),
  ...(!value && id === 'enfeeble' ? { enfeebleTurns: 0 } : {}),
  ...(!value && id === 'shock' ? { shockHits: 0 } : {}),
  ...(!value && id === 'pin' && unit.basaltCageTurns ? { basaltCageTurns: undefined } : {}),
  ...(!value && id === 'thorns' && unit.bleedingThorns ? { bleedingThorns: false } : {}),
  ...(id === 'retaliate' ? { retaliateModifiers: trimRetaliateModifiers(unit, value) } : {}),
});

/** Voluntary movement sheds one stack without triggering a Shock event. */
export const shedShockOnMovement = (unit: Combatant): Combatant =>
  unit.shockShedOnMove && unit.statuses.shock > 0 ? clearSpentStatus(unit, 'shock', unit.statuses.shock - 1) : unit;

/** Clear all active Afflictions, leaving boons and Guard untouched. */
export const consumeAllAfflictions = <T extends Combatant>(unit: T): T =>
  (Object.keys(STATUS_IS_AFFLICTION) as StatusId[]).reduce((current, id) =>
    STATUS_IS_AFFLICTION[id] && current.statuses[id] > 0 ? clearSpentStatus(current, id, 0) : current, unit);

/** Unravel lowers a random buff or affliction, excluding Guard, innate armor and Aloft. */
export const disruptStatus = <T extends Combatant>(
  target: T,
  amount: number,
  rng: RngState,
  innateArmor = 0,
): readonly [T, RngState, StatusId | undefined] => {
  if (amount < 1) return [target, rng, undefined];
  const statuses = (Object.keys(STATUS_IS_AFFLICTION) as StatusId[]).filter(
    (id) =>
      id !== 'aloft' &&
      target.statuses[id] > (id === 'armor' ? innateArmor : 0)
  );
  if (!statuses.length) return [target, rng, undefined];
  const [id, next] = pickOne(rng, statuses);
  const value = Math.max(
    id === 'armor' ? innateArmor : 0,
    target.statuses[id] - Math.floor(amount)
  );
  return [clearSpentStatus(target, id, value), next, id];
};

/** Only active boons are removed: not Guard, afflictions, innate Armor or flight. */
export const dispellableBuffsOf = (target: Combatant, innateArmor = 0): StatusId[] =>
  (Object.keys(STATUS_IS_AFFLICTION) as StatusId[]).filter(id =>
    id !== 'aloft' && !STATUS_IS_AFFLICTION[id] && target.statuses[id] > (id === 'armor' ? innateArmor : 0)
  );

export const dispelBuffs = <T extends Combatant>(
  target: T,
  count: number,
  rng: RngState,
  innateArmor = 0
): readonly [T, RngState, readonly StatusId[]] => {
  const buffIds = dispellableBuffsOf(target, innateArmor);
  const removed: StatusId[] = [];
  let unit = target;
  let next = rng;
  while (removed.length < count && buffIds.length) {
    const [id, after] = pickOne(next, buffIds);
    next = after;
    buffIds.splice(buffIds.indexOf(id), 1);
    removed.push(id);
    unit = clearSpentStatus(unit, id, id === 'armor' ? innateArmor : 0);
  }
  return [unit, next, removed];
};

/** Direct damage skips Guard, but only HP payments and Penetrate skip Invincible. */
export const loseHp = <T extends Combatant>(target: T, amount: number, payment = false, penetrates = false): T => {
  if (!payment && !penetrates && target.hp > 0 && amount > 0 && target.statuses.invincible > 0)
    return spendInvincible(target);
  return settleHpDamage(target, {
    ...target,
    hp: target.trainingImmortal ? target.hp : Math.max(0, target.hp - amount),
    damageTaken: target.damageTaken + amount,
  }, payment);
};

/** Restores HP up to max. */
export const heal = <T extends Combatant>(target: T, amount: number): T => ({
  ...target,
  hp: Math.min(target.maxHp, target.hp + healingAmount(amount, target)),
});

/** Vigor scales printed Guard. Endurance is shared by this card's Guard applications. */
export const guardAmount = (
  base: number,
  owner: Combatant,
  applications = 1
): number => {
  const { shieldPercent, shieldFlat } = combatantBonuses(owner);
  const ordinary = Math.max(0, Math.floor((base * (100 + shieldPercent)) / 100) +
    Math.floor(shieldFlat / applications) + buffedAmount(owner, owner.statuses.reinforce));
  return scaleGuardGain(owner, ordinary);
};

/** The run curse scales all positive gains after ordinary Guard bonuses. */
const scaleGuardGain = (target: Combatant, amount: number): number => {
  const percent = target.borrowedStats?.shieldPercent ?? 0;
  if (amount <= 0) return amount;
  const curseScaled = percent ? amount * Math.max(0, 100 + percent) / 100 : amount;
  const curioPercent = storyCurioModifierPercent(target.storyCurioFight, 'guardGained');
  const reduced = restrictGuardReceived(target, scaleStoryCurioAmount(curseScaled, curioPercent));
  return percent || curioPercent ? Math.floor(reduced) : reduced;
};

const restrictGuardReceived = (target: Combatant, amount: number): number => {
  const reduction = equipmentValue(target.equipment, 'guardReductionPercent');
  return reduction && amount > 0 ? Math.floor(amount * Math.max(0, 100 - reduction) / 100) : amount;
};

/** Fixed awards bypass bonuses, but still obey the ring's Guard-received drawback. */
export const addFixedGuard = <T extends Combatant>(target: T, amount: number): T =>
  addResolvedGuard(target, restrictGuardReceived(target, amount));

/** Fortify ranks are a single charge, with the strongest pending rank winning. */
export const fortifyMultiplier = (rank: number): number => rank >= 3 ? 2 : rank === 2 ? 1.75 : rank === 1 ? 1.5 : 1;

export const fortifiedGuardAmount = (target: Combatant, amount: number): number =>
  amount > 0 && target.statuses.fortify > 0 ? Math.floor(amount * fortifyMultiplier(target.statuses.fortify)) : amount;

/** Apply resolved Guard, spending Fortify only for a positive gain. */
export const addResolvedGuard = <T extends Combatant>(target: T, amount: number): T => ({
  ...target,
  guard: target.guard + fortifiedGuardAmount(target, amount),
  ...(amount > 0 && target.statuses.fortify > 0 && { statuses: { ...target.statuses, fortify: 0 } }),
});

/** Grant a non-card amount without replaying ordinary Guard bonuses. */
export const addGuard = <T extends Combatant>(target: T, amount: number): T =>
  addResolvedGuard(target, scaleGuardGain(target, amount));

/** Adds stacks of a status. */
export const addStatus = <T extends Combatant>(
  target: T,
  status: StatusId,
  amount: number,
  source?: Combatant,
): T => {
  const stacked: T = {
  ...target,
  ...((status === 'instinct' || status === 'empower') && amount > 0
    ? { [`${status}Turns`]: STACKING_BUFF_TURNS + stackedBuffTurnsOf(target.skillPicks) }
    : {}),
  statuses: {
    ...target.statuses,
    [status]:
      status === 'fortify'
        ? Math.min(3, Math.max(target.statuses.fortify ?? 0, Math.floor(amount)))
        : status === 'instinct' || status === 'empower'
        ? Math.min(TIERED_MAX_TIER, (target.statuses[status] ?? 0) + amount)
        : status === 'reflex' && amount > 0
          ? 1
          : status === 'malaise' || status === 'hitLimit' || status === 'cloak' || status === 'scramble'
            ? Math.max(target.statuses[status] ?? 0, amount)
            : (target.statuses[status] ?? 0) + amount,
  },
  };
  return status === 'shock' && amount > 0 && target.hp > 0 ? countShockEvent(stacked, source) : stacked;
};

/**
 * Guard expires at the start of its owner's turn unless Brace keeps it
 * and spends one stack.
 */
export const expireGuard = <T extends Combatant>(target: T): T => {
  const { brace } = target.statuses;
  if (brace <= 0 || target.guard <= 0) return { ...spendTemporaryGuard(target, target.guard), guard: 0 };
  return { ...target, statuses: { ...target.statuses, brace: brace - 1 } };
};

/** Who laid a Hex: their skill tree can amplify a burst. */
type HexSource = { skillPicks?: readonly SkillPick[] };

/** Raw Hex damage when the target is triggered. Sixfold doubles one burst, not the trigger count. */
export const hexBurnAmount = (hex: number, source?: HexSource): number =>
  Math.max(0, hex) * HEX_BURST_FACTOR * (hex > 0 && hex % 6 === 0 && hasHexSixOf(source?.skillPicks) ? 2 : 1);

/** Apply normal mitigation; retain Sixfold's existing per-burst scaling. */
export const hexBurstDamage = (target: Combatant, hex: number, source?: Combatant): number => {
  if (hex <= 0) return 0;
  const baseDamage = hex * HEX_BURST_FACTOR;
  return (hexBurnAmount(hex, source) / baseDamage) * incomingAfflictionDamage(target, baseDamage, source, 0, 'hex');
};

/** Resolve exactly one triggered burst without consuming Hex. */
export const hexBurst = <T extends Combatant>(target: T, source?: Combatant): T => {
  const hex = target.statuses.hex;
  if (target.hp <= 0 || hex <= 0) return target;
  const damage = hexBurstDamage(target, hex, source);
  const hit = takeAfflictionDamage(target, damage);
  return {
    ...hit,
    hexDamageTaken: (target.hexDamageTaken ?? 0) + hit.damageTaken - target.damageTaken,
  };
};

/** Vex triggers existing Hex once without consuming or adding Hex stacks. */
export const applyVex = <T extends Combatant>(target: T, amount: number, source?: Combatant): T =>
  amount > 0 && target.hp > 0 ? hexBurst(addStatus(target, 'vex', amount), source) : target;

export const hexBurn = hexBurst;

export const frostShatterDamage = (stacks: number, source?: Combatant, bonusPercent = 0, knockback = 1): number =>
  Math.floor(scaleStoryCurioAmount(stacks * knockback * (100 + empowerPercent(source?.statuses.empower) + equipmentValue(source?.equipment, 'frostSacristan') * 20 + bonusPercent + (source?.lastingAfflictionDamagePercent ?? 0)) / 100, storyCurioModifierPercent(source?.storyCurioFight, 'afflictionDamage')));

/** A landed Knockback consumes Frost and scales Shatter by its strength, even when movement is blocked. */
export const shatterFrost = <T extends Combatant>(target: T, source?: Combatant, bonusPercent = 0, knockback = 1): T => {
  const frost = target.statuses.frost;
  if (target.hp <= 0 || frost <= 0 || knockback <= 0) return target;
  // Shatter uses its own stack damage, not the damage-received multiplier.
  const damage = frostShatterDamage(frost, source, bonusPercent, knockback);
  const hit = takeAfflictionDamage(target, damage);
  return { ...hit, frostShatterDamageTaken: (target.frostShatterDamageTaken ?? 0) + hit.damageTaken - target.damageTaken,
    statuses: { ...hit.statuses, frost: 0 } };
}

/** A first cast only primes Hex; applying more bursts at the new total. */
export const applyHex = <T extends Combatant>(target: T, amount: number, source?: Combatant): T => {
  if (amount <= 0 || target.hp <= 0) return target;
  const applied = addStatus(target, 'hex', amount);
  return target.statuses.hex > 0 && applied.statuses.hex > target.statuses.hex ? hexBurst(applied, source) : applied;
};

/**
 * What an after-action status (Burn, Frost) drops to: divided by
 * AFTER_ACTION_DIVISOR to the nearest whole, an exact half rounding
 * DOWN (3 -> 1, 1 -> 0), so it always runs out instead of sticking at 1.
 */
export const afterActionLeft = (stacks: number): number =>
  Math.ceil(stacks / AFTER_ACTION_DIVISOR - 0.5);

/** Guard absorbs Burn without treating it as a direct hit. */
export const hurtByBurn = <T extends Combatant>(target: T, amount: number, source?: Combatant): T => {
  const damage = Math.min(target.hp + target.guard, incomingAfflictionDamage(target, amount, source, 0, 'burn'));
  const hit = takeAfflictionDamage(target, damage);
  return { ...hit, burnDamageTaken: (target.burnDamageTaken ?? 0) + hit.damageTaken - target.damageTaken };
};

/** Burn available to Wraith's Flamelance from enemies still on the board. */
export const flamelanceBurnTotal = (enemies: readonly HeroUnit[]): number =>
  enemies.reduce((sum, unit) => unit.hp > 0 && !unit.inReserve ? sum + unit.statuses.burn : sum, 0);

/** New Burn deals its value immediately and keeps all stacks for later ticks. */
export const applyBurn = <T extends Combatant>(target: T, amount: number, source?: Combatant): T => {
  if (target.hp <= 0 || amount <= 0) return target;
  return addStatus(hurtByBurn(target, amount, source), 'burn', amount);
};

/** Resolve one periodic Burn tick, then halve its stacks. */
export const burnTick = <T extends Combatant>(
  target: T,
  source?: Combatant
): T => {
  const { burn } = target.statuses;
  if (burn <= 0) return target;
  if (target.hp <= 0) return target;
  const burned = hurtByBurn(target, burn, source);
  const left = afterActionLeft(burn);
  return { ...burned, statuses: { ...burned.statuses, burn: left } };
};

/** Frost loses one stack after its bearer acts. */
export const frostThaw = <T extends Combatant>(target: T): T => {
  const { frost } = target.statuses;
  if (frost <= 0) return target;
  const left = Math.max(0, frost - 1);
  return { ...target, statuses: { ...target.statuses, frost: left } };
};

/** Player actions thaw already-frosted units once, after the action resolves. */
export const thawAfterPlayerAction = (before: CombatState, after: CombatState): CombatState => {
  const frozen = new Set(before.heroes.filter(unit => unit.statuses.frost > 0).map(unit => unit.uid));
  return {
    ...after,
    player: before.player.statuses.frost > 0 && !after.heroes.some(unit => unit.heroId === 'ragnaFrostmantle' && unit.hp > 0 && !unit.inReserve)
      ? frostThaw(after.player) : after.player,
    heroes: frozen.size ? after.heroes.map(unit => frozen.has(unit.uid) ? frostThaw(unit) : unit) : after.heroes,
  };
};

/**
 * Everything that runs right after an enemy action: Frost. Shock no longer
 * fades (Sam, 2026-12-05): only a burst halves it.
 * Burn ticks once at the start of the enemy's turn instead (Sam,
 * 2026-11-29), so a many-action enemy doesn't burn on every move.
 * The player thaws Frost after each card or move instead. (Bleed
 * goes off on attacks landed instead: see bleedOnAttack.)
 */
export const afterAction = <T extends Combatant>(target: T): T =>
  frostThaw(target);

/** The player's turn-end ticks don't consume another Frost stack (periodic Burn is handled separately). */
export const afterPlayerTurnAfflictions = <T extends Combatant>(target: T): T =>
  target;

/** Poison loses one stack per tick and expires at zero. */
export const poisonAfterTick = (stacks: number): number => Math.max(0, stacks - 1);

/**
 * Poison deals its current value before each enemy action or at player turn
 * start, then loses one stack.
 */
export const poisonTick = <T extends Combatant>(
  target: T,
  source?: Combatant
): T => {
  const { poison } = target.statuses;
  if (poison <= 0 || target.hp <= 0) return target;
  const damage = Math.min(target.hp + target.guard, incomingAfflictionDamage(target, poison, source, 0, 'poison'));
  const poisoned = takeAfflictionDamage(target, damage);
  return {
    ...poisoned,
    poisonDamageTaken: (target.poisonDamageTaken ?? 0) + poisoned.damageTaken - target.damageTaken,
    statuses: { ...poisoned.statuses, poison: poisonAfterTick(poison) },
  };
};

/**
 * End-of-turn upkeep: weaken wears off by 1 (Poison ticks at turn start)
 * and unused Momentum is lost. Wrath and buffs are
 * permanent for the fight. Hex is unaffected by turn upkeep.
 */
export const endOfTurnUpkeep = <T extends Combatant>(target: T, legacyRushNightshade = target.legacyRushNightshade ?? false): T => {
  const { weaken, vex } = target.statuses;
  return {
    ...target,
    ...(target.basaltCageTurns && { basaltCageTurns: target.basaltCageTurns > 1 ? target.basaltCageTurns - 1 : undefined }),
    ...(target.stackedMomentum && { stackedMomentum: undefined }),
    ...(target.momentumDoubleDamage && { momentumDoubleDamage: undefined }),
    statuses: {
      ...target.statuses,
      weaken: Math.max(0, weaken - 1),
      vex: Math.max(0, vex - 1),
      // SHARPSHOOTER N lasts N turns: one comes off as each turn ends.
      sharpshooter: Math.max(0, target.statuses.sharpshooter - 1),
      malaise: Math.max(0, (target.statuses.malaise ?? 0) - 1),
      hitLimit: Math.max(0, (target.statuses.hitLimit ?? 0) - 1),
      // PIN N holds its bearer for N of its own turns.
      pin: Math.max(0, (target.statuses.pin ?? 0) - 1),
      // SCRAMBLE N lasts N of its bearer's turns.
      scramble: Math.max(0, (target.statuses.scramble ?? 0) - 1),
      momentum: 0,
      rush: legacyRushNightshade ? 0 : Math.max(0, target.statuses.rush - 1),
      // Card Protection has a separate countdown through the enemy turns.
      protection: renewedTier(
        target.statuses.protection,
        target.protectionCast === true || (target.cardProtectionTurns ?? 0) > 0
      ),
    },
    protectionCast: false,
    ...(target.fatigueDrawLoss ? { fatigueDrawLoss: 0 } : {}),
    // Shock's hits must all land within one turn.
    shockHits: 0,
  };
};
