import { ARTUS_EXECUTION, ARTUS_EXECUTION_WINDUP, ARTUS_BACK_STEP, ARTUS_RETURN_CHARGE, ARTUS_CALL, ARTUS_CALL_PRIEST, ARTUS_CLOSE, ARTUS_PRIEST_NAME, ARTUS_ORDERS, ARTUS_SOLO_DEFEND, ARTUS_TAKEOVER, artusRecoveryHeal } from './artusSupport.ts';
import { RIO_THUNDERCRY, RIO_THUNDERCRY_MOVE } from './rioThundercry.ts';
import { RIO_LIGHTNING_LINGER_TURNS, RIO_LIGHTNING_SHOCK, RIO_LIGHTNING_TURNS, RIO_TWIN_SKIES, rioMidlineLightning, rioTwinSkies } from './rioAir.ts';
import { newRosterTraitNote } from './newRosterComboEffects.ts';
import { approvedRosterWindup, isApprovedRosterReload } from './approvedRoster.ts';
import { documentedSignatureMoves } from './existingSignatureCombos.ts';
import { IRON_MIGHT_NAME, IRON_MIGHT_PER_ARMOR } from './winterfallStag.ts';
import { YULAEL_ASCENT, YULAEL_BACKSTEP, YULAEL_BOSS_ID, YULAEL_CHARGE, YULAEL_DIVE, YULAEL_CONCENTRATE_ACTIONS, YULAEL_CONCENTRATE_CLEANSE, YULAEL_CONCENTRATE_PARRY, YULAEL_PARRY_DODGE, YULAEL_PARRY_TURNS, YULAEL_RAY, YULAEL_STARSTEP_DODGE, YULAEL_LAST_STAND, YULAEL_WARD, YULAEL_VERDICT } from './angelknightYulael.ts';
import { stagIronAvalancheMove, stagLockMove, STAG_CLAMP, stagClampMove, STAG_IRON_AVALANCHE, STAG_LOCK, STAG_SLAM, STAG_SWEEP, STAG_WINDUP, WINTERFALL_BOSS_ID } from './winterfallStag.ts';
import { HELLS_DOMAIN, HELLS_DOMAIN_START_BURN, RUTHLESS_SUN, ruthlessSunBurn } from './kemor.ts';
import { tunedMoves, tunedRegionFor } from './regionalEncounterBalance.ts';
import { aloftHeightOf, assignRangedHome, battleDistanceOf, canHoldBackline, clampAloftHeight, isAloft, isPinned, maxAloftDistanceOf } from './battlefield.ts';
import { TYRELL_ID } from './tyrell.ts';
import { movesForHeroPhase, spendsBolt } from './heroPhases.ts';
import { equipmentPrintedEffects } from './equipmentRules.ts';
import { equipmentValue } from './equipmentCatalog.ts';
import { placedBombOf } from './bombCards.ts';
import { FIELD_OBJECTS, placeEffectOf, type FieldObject, fieldObjectDamage, fieldFrostOnHit, frostSummonUsesMagic, frostSummonMaxHp, summonStartingTrigger, fieldTriggeredGuard } from './fieldObjects.ts';
// ===================================================================
// DESCRIPTIONS
// Turns game data into words and numbers for the screen. Card text and
// hero intents are generated from the same effects the engine runs, so
// the UI can never disagree with the rules.
// ===================================================================

import { disruptBonusOf, LIGHT_FEET_PER_RANK } from './skills.ts';
import { taxiarchMagicFactor } from './mikhaelCampaign.ts';
import { healingAmount } from './character.ts';
import { combatRowOf, preferredRow, targetRuleOf, usesHybridFormation } from './battlefield.ts';
import { bonusUsesOf, volleyHitsOf } from './skills.ts';
import { cardForCombat, usesFightKillDiscount, getCard, hitsPerPlay, isKeywordOn, type CardId } from './cards.ts';
import {
  afflictionAmount,
  elementalStacks,
  disruptedHitCount,
  scornBonus,
  attackDamage,
  buffedAttackDamage,
  guardAmount,
  fortifiedGuardAmount,
  fortifyMultiplier,
  protectionCut,
  tierCut,
  protectedAmount,
  armoredAmount,
  armorOf,
  dispellableBuffsOf,
  reapDamage,
  totalAfflictionStacks,
  cardDamageWithGuard,
} from './combatant.ts';
import { foldPerHitAfflictions, getHero, OBSTACLE_IDLE_NAME, heroWeaponOf, rangedProjectileOf, type HeroId } from './heroes.ts';
import { APOSTLES_GATE_COUNT, APOSTLES_GATE_VOLLEYS, APOSTLES_SPEARS_PER_VOLLEY, APOSTLES_SPEAR_DAMAGE, HEAVEN_GATES_BURN_PER_HIT, HEAVEN_GATES_SIGIL_COUNT, HEAVEN_GATES_PROJECTILE_COUNT, HEAVEN_GATES_DELAY, HEAVEN_GATES_MAX_DAMAGE, HEAVEN_GATES_MIN_DAMAGE } from './heavenGates.ts';
import { cardHasKeyword, foldImbuedDamage, guardApplications, imbuedEffects, imbueDamageTrade, imbuedDirectDamage, piercingCountOf } from './imbue.ts';
import {
  cardElementOnHit,
  BUFF_KEYWORDS,
  ON_OFF_BUFFS,
  OUT_OF_RANGE_HIT_CHANCE,
  OUT_OF_RANGE_DAMAGE_FACTOR,
  WEAKEN_DAMAGE_FACTOR,
  CLOSE_QUARTERS_RANGE_DAMAGE_FACTOR,
  ALOFT_EVASION,
  ALOFT_HORIZON_LEVEL,
  SHARPSHOOTER_ACCURACY_BONUS,
  CARD_ACCURACY_BONUS,
  LONGRANGE_DAMAGE_BONUS,
  DEFAULT_PIERCE_COUNT,
  SHARPSHOOTER_DAMAGE_FACTOR,
  OUT_OF_RANGE_ROW,
  ROW_LABEL,
  SHOCK_BURST_FACTOR,
  STATUS_IS_AFFLICTION,
  isCurseStatus,
  BANE_AFFLICTIONS,
  ELEMENTAL_AFFLICTIONS,
  UNIT_ONLY_STATUSES,
  TIERED_MAX_TIER,
  DIVINE_PROTECTION_TIER,
  STACKING_BUFF_TURNS,
  empowerPercent,
  DIVINE_INTERVENTION_TURNS,
  MALAISE_TURNS,
  CHANNEL_GROWTH_LABEL,
  WAIT_SKIP_ENERGY_PER_TURN,
  CHARGE_COST,
  BACK_STEP_COST,
  MOVEMENT_STREAK_COST,
  MOMENTUM_DAMAGE_FACTOR,
  CHARGE_MOMENTUM_DAMAGE_FACTOR,
} from './rules.ts';
import { hasLimitedUses, hasRunUses, isFightUse, usesOf } from './uses.ts';
import {
  cardHitOn,
  playerRangeFactor,
  createHeroUnit,
  heroAttackOf,
  inertiaGuardGain, settleTemporaryGuard,
  inertiaShatterDamage,
  inertiaShatterBurn,
  heroAttackHitChance,
  hasLongRangePassive,
  isOutOfRangeShot,
  plannedHeroMoves,
  SIEGE_REPEL,
  heroSupportOutput,
  heroOutput,
  heroProcOutput,
} from './combat.ts';
import type {
  BuffId,
  HeroRow,
  CardDef,
  CardEffect,
  CardKeyword,
  Duration,
  Imbue,
  ImbueGift,
  Combatant,
  HeroAttackType,
  HeroEffect,
  CardType,
  HeroMove,
  HeroUnit,
  PassiveId,
  StatusId,
} from './types.ts';

// --- LONGRANGE (ONE DEFINITION) ---
/** The keyword's one name, on cards, enemy passives and enemy intents alike. */
export const LONGRANGE_LABEL = 'Longrange';
/** "+25% Damage and +50% Accuracy", from the rule numbers (bold for rich text). */
export const longRangeBonus = (bold: boolean): string => {
  const mark = (text: string) => bold ? '**' + text + '**' : text;
  return mark('+' + Math.round(LONGRANGE_DAMAGE_BONUS * 100) + '%') + ' Damage and ' + mark('+' + Math.round(CARD_ACCURACY_BONUS * 100) + '%') + ' Accuracy';
};
/**
 * Longrange's rule text. Your cards earn it against a hero in the Backline;
 * an enemy earns it shooting from the Backline (your villain never stands in one).
 */
export const longRangeRule = (side: 'player' | 'enemy', bold: boolean): string =>
  (side === 'player' ? 'Against a hero in the ' : 'Shooting from the ') + (bold ? '**Backline**' : 'Backline') + ': ' + longRangeBonus(bold) + '.';

// --- STATUS GLOSSARY ---
/**
 * A glossary entry. `description` is tiny markup for its tooltip: one
 * bullet per line ("\n"), and **bold** for key words and numbers (a
 * bold glossary word also shows its icon, see Tooltip).
 */
/** A status's name, its rules (a line per bullet) and optional muted italic flavour text. */
export type StatusInfo = { label: string; description: string; flavor?: string };

/** Sharpshooter's Range boost as a percentage ("+20%"). */
export const SHARPSHOOTER_BONUS_TEXT = `+${Math.round((SHARPSHOOTER_DAMAGE_FACTOR - 1) * 100)}%`;

/** The Sharpshooter effect as stats instead of a keyword. */
export const sharpshooterLines = (turns?: number): string[] => [
  `Accuracy +${Math.round(SHARPSHOOTER_ACCURACY_BONUS * 100)}%`,
  `Projectile Damage ${SHARPSHOOTER_BONUS_TEXT}`,
  ...(turns === undefined ? [] : [`Turn ${turns}`]),
];

/** The common keyword on all direct damage rules. */
export const DAMAGE_INFO: StatusInfo = {
  label: 'Damage',
  description: 'The number shows how much damage the hit deals.',
};

/** Explains the visible damage amount without making the player decode its icon. */
export function describeDamageLine(line: string, type = ''): string {
  const amount = /^Damage\s+(\+?\d+(?:\.\d+)?%?)(?=\s|$)/.exec(line)?.[1];
  const typed = type ? type.toLowerCase() + ' damage' : 'damage';
  if (amount?.startsWith('+')) return 'Increases ' + typed + ' by ' + amount.slice(1) + '.';
  if (amount) return 'Deals ' + amount + ' ' + typed + '.';
  return type ? 'Deals ' + typed + '. See the card for the amount.' : DAMAGE_INFO.description;
}

/** Duration in turns, on both printed cards and active effects. */
export const TURN_INFO: StatusInfo = {
  label: 'Turn',
  description: 'On a card, how many turns the effect lasts. On an active effect, how many turns remain.',
};

/** The number of separate hits dealt by one attack. */
const hitDescription = (count: string): string => 'Damage **' + count + (count === '1' ? ' time' : ' times') + '** in one attack';
export const HIT_INFO: StatusInfo = {
  label: 'Hit',
  description: hitDescription('N'),
};

/** Use the hit count printed on the card ("Hit 3") rather than N. */
export function describeHitRule(line: string): StatusInfo | undefined {
  const count = /\bHit (\d+)\b/.exec(line)?.[1];
  if (count === undefined) return;
  return { ...HIT_INFO, description: hitDescription(count) };
}

/** Number of targets to pick before playing a card. */
export const TARGET_INFO: StatusInfo = {
  label: 'Target',
  description: 'The number of target picks. Choose them unless the card targets automatically.',
};

const TIER_NUMERALS = ['', 'I', 'II', 'III', 'IV'] as const;
export const tierNumeral = (tier: number): string => TIER_NUMERALS[Math.min(tier, TIERED_MAX_TIER)] ?? '';

type StackedStatus = 'protection' | 'enfeeble' | 'instinct' | 'empower';

const STACKED_STATUS_NAMES = { protection: 'Protection', enfeeble: 'Enfeeble', instinct: 'Instinct', empower: 'Empower' } as const;

/** Describe just this rank; active chips show time left, not the initial duration. */
export function describeStackedStatus(id: StackedStatus, tier = 1, turns = STACKING_BUFF_TURNS, active = false): StatusInfo {
  const divine = id === 'protection' && tier === DIVINE_PROTECTION_TIER;
  const capped = tier >= TIERED_MAX_TIER;
  const rank = divine ? 'VI' : tierNumeral(tier);
  const percent = Math.round(protectionCut(tier) * 100);
  const effect = id === 'protection' ? 'Reduce damage taken by ' + percent + '%'
    : id === 'enfeeble' ? 'Reduce attack damage dealt by ' + percent + '%'
    : id === 'empower' ? '+' + empowerPercent(tier) + '% Magic and elemental damage'
    : '+' + percent + '% dodge (except Hex)';
  const duration = turns + (turns === 1 ? ' turn' : ' turns');
  const stacking = !capped ? 'Stack ' + STACKED_STATUS_NAMES[id] + ' to upgrade'
    : id === 'protection' ? 'Cannot stack or refresh' : 'Max tier. Recast to refresh';
  return {
    label: STACKED_STATUS_NAMES[id] + ' ' + rank,
    description: [effect, active ? duration + ' left' : 'Lasts ' + duration, stacking,
      ...(id === 'enfeeble' ? ['Triggers existing Hex when applied'] : []),
      ...(capped && !divine ? ['Applies Malaise ' + MALAISE_TURNS + ' when it expires'] : []),
    ].join('\n'),
  };
}

const protectionIntentLabel = (tier: number, turns: number): string => {
  const { label, description } = describeStackedStatus('protection', tier, turns);
  return label + '\n' + description;
};

/** Use the actual rank printed on a card (which may change while aiming). */
export function describeStackedCardRule(line: string, turns = STACKING_BUFF_TURNS): StatusInfo | undefined {
  const match = /^(Protection|Enfeeble|Instinct|Empower) (IV|III|II|I)\b/.exec(line);
  if (!match) return undefined;
  const id = match[1]!.toLowerCase() as StackedStatus;
  const rank = TIER_NUMERALS.findIndex(numeral => numeral === match[2]);
  return describeStackedStatus(id, rank, turns);
}

/** One rule per line, shared by the glossary, move intent, and active status. */
export const untargetableDescription = (turns?: number): string => [
  `Cannot be targeted for **${turns ?? 'N'}** enemy ${turns === 1 ? 'turn' : 'turns'}.`,
  'Ends when this unit attacks.',
  'Area effects and existing afflictions still apply.',
].join('\n');

// BURN COPY
/**
 * Burn rules in the order they happen: the hit on apply first, then the
 * once-per-turn tick. Pass the live tick damage for a chip; omit it for the glossary.
 */
export const burnDescription = (tickDamage?: number, beforeEnemyAction = false): string => [
  'When applied: deals its stacks as damage.',
  '**Guard** absorbs Burn damage first.',
  `${beforeEnemyAction ? 'Before its first action' : 'At the start of its turn'}: deals ${tickDamage ?? 'its stacks as'} damage, then halves (round down).`,
  'Ticks at turn end if it hasn\'t ticked yet.',
].join('\n');

/** Might copy for an amount; the glossary passes the placeholder N. Melee only (Hone covers Range). */
function mightDescription(amount: string): string {
  return 'Deal **' + amount + '** extra Melee damage (Blunt, Sharp)';
}

/** Use the Might amount printed on the card ("Might 2") rather than N. */
export function describeMightRule(line: string): StatusInfo | undefined {
  const amount = /\bMight\b\D*?(\d+)\b/.exec(line)?.[1];
  if (amount === undefined) return;
  return { label: 'Might', description: mightDescription(amount) };
}

/** Piercing copy for a chain length; the glossary passes the placeholder N. */
function piercingDescription(count: string): string {
  return 'Hits up to **' + count + '** ' + (count === '1' ? 'enemy' : 'enemies') + ' behind the target\nIgnores **Armor**, **Protection** and **Guard**\nApplies on-hit afflictions to every enemy hit';
}

/** Use the Piercing count printed on the card ("Piercing 2") rather than N. */
export function describePiercingRule(line: string): StatusInfo | undefined {
  const count = /\bPiercing (\d+)\b/.exec(line)?.[1];
  if (count === undefined) return;
  return { label: 'Piercing', description: piercingDescription(count) };
}

/** Reinforce copy for an amount; the glossary passes the placeholder N. */
function reinforceDescription(amount: string): string {
  return 'Add **+' + amount + '** to all **Guard** cards';
}

/** Use the Reinforce amount printed on the card ("Reinforce 2") rather than N. */
export function describeReinforceRule(line: string): StatusInfo | undefined {
  const amount = /\bReinforce\b\D*?(\d+)\b/.exec(line)?.[1];
  if (amount === undefined) return;
  return { label: 'Reinforce', description: reinforceDescription(amount) };
}

/** Strained copy for an amount; the glossary passes the placeholder N. */
function strainedDescription(amount: string): string {
  return 'Lose **' + amount + '** **Energy** next turn';
}

/** Use the Strained amount printed on the card ("Strained 2") rather than N. */
export function describeStrainedRule(line: string): StatusInfo | undefined {
  const amount = /\bStrained\b\D*?(\d+)\b/.exec(line)?.[1];
  if (amount === undefined) return;
  return { label: 'Strained', description: strainedDescription(amount) };
}

/** Fatigue copy for an amount; the glossary passes the placeholder N. */
function fatigueDescription(amount: string): string {
  return 'Draw **' + amount + '** fewer ' + (amount === '1' ? 'card' : 'cards') + ' next turn';
}

/** Use the Fatigue amount printed on the card ("Fatigue 3") rather than N. */
export function describeFatigueRule(line: string): StatusInfo | undefined {
  const amount = /\bFatigue\b\D*?(\d+)\b/.exec(line)?.[1];
  if (amount === undefined) return;
  return { label: 'Fatigue', description: fatigueDescription(amount) };
}

// --- PARRY ---
/** Parry copy for an amount (Sam's wording); the glossary passes the placeholder N. */
export function parryDescription(amount: string, decays = true): string {
  const attacks = amount === '1' ? 'Physical Attack' : 'Physical Attacks';
  return 'Block **' + amount + '** ' + attacks + ' (Melee or Range).\nAdd **1** **Fatigue** per attack blocked.' + (decays ? '\nLose **1** unused Parry after the opposing side acts.' : '');
}

/** Use the Parry amount printed on the card ("Parry 2") rather than N. */
export function describeFortifyRule(line: string): StatusInfo | undefined {
  const match = /^Fortify ([123])$/.exec(line);
  if (!match) return undefined;
  const rank = Number(match[1]);
  return { label: 'Fortify ' + rank, description: 'Your next Guard gain is **' + fortifyMultiplier(rank) + '×** as large, rounded down. Then Fortify is spent.' };
}

export function describeParryRule(line: string): StatusInfo | undefined {
  const amount = /\bParry\b\D*?(\d+)\b/.exec(line)?.[1];
  if (amount === undefined) return;
  return { label: 'Parry', description: parryDescription(amount) };
}

/** Burn as a card applies it: the opening hit, the stacks, then the tick. */
const burnCardDescription = (stacks: string): string => [
  'Deal **' + stacks + '** initial Burn damage',
  'Add **' + stacks + '** Burn ' + (stacks === '1' ? 'stack' : 'stacks'),
  'Deal damage equal to the Burn stacks at the start of the turn',
  'On trigger, halve the stacks',
].join('\n');

/** Use the Burn amount printed on the card ("Burn 3") rather than N. */
export function describeBurnRule(line: string): StatusInfo | undefined {
  const stacks = /\bBurn (\d+)\b/.exec(line)?.[1];
  if (stacks === undefined) return;
  return { label: 'Burn', description: burnCardDescription(stacks) };
}

/** Pin copy for a turn count; the glossary passes the placeholder N. */
function pinDescription(turns: string): string {
  return "Can't cast movement for **" + turns + (turns === '1' ? ' turn' : ' turns') + '**\nAdditional **Pin** stacks turns';
}

/** Use the Pin turns printed on the card ("Pin 1") rather than N. */
export function describePinRule(line: string): StatusInfo | undefined {
  const turns = /\bPin\b\D*?(\d+)\b/.exec(line)?.[1];
  if (turns === undefined) return;
  return { label: 'Pin', description: pinDescription(turns) };
}

// --- DISTANCE KEYWORD ---
/** Distance N copy (Sam: "Increased move distance by N"); the glossary passes N. */
const distanceDescription = (distance: string): string =>
  'Increased **move** distance by **' + distance + '**';

export const STATUS_INFO: Record<StatusId | 'guard', StatusInfo> = {
  guard: {
    label: 'Guard',
    description: 'Block damage until the next turn.',
  },
  hex: {
    label: 'Hex',
    description: [
      'Deals damage equal to its stacks.',
      'Burst on repeat curses (**Hex**, **Vex**, **Enfeeble**, **Disrupt**).',
      'Burst on forced movement.',
    ].join('\n'),
  },
  burn: {
    label: 'Burn',
    description: burnCardDescription('N'),
  },
  frost: {
    label: 'Frost',
    description: [
      'Take **1%** more damage per **Frost** stack.',
      'Loses **1** stack after your actions or the affected enemy’s actions.',
      '**Knockback** shatters all stacks. Deals **1** damage per Frost stack per point of **Knockback**.',
    ].join('\n'),
  },
  bleed: {
    label: 'Bleed',
    description: 'Each **Physical Attack** that lands deals half the **Bleed** stacks as bonus damage (round up)\nThen **Bleed** loses **1** stack',
  },
  shock: {
    label: 'Shock',
    description: `Deals **${SHOCK_BURST_FACTOR}×** damage of its stacks\nBursts after **3** landed attacks or **Shock** applications in a turn\nOn burst, removes half its stacks\nOn burst, sets off all other **Shocks**`,
  },
  poison: {
    label: 'Poison',
    description:
      'Deal damage equal to the **Poison** stacks at the start of the unit\'s turn\nLose **1** stack after activating',
  },
  weaken: {
    label: 'Weaken',
    description: 'Deals **25%** less damage. Loses 1 stack per turn.',
  },
  wrath: { label: 'Wrath', description: 'Every hit deals this much more' },
  might: {
    label: 'Might',
    description: mightDescription('N'),
  },
  surge: {
    label: 'Surge',
    description: 'Every **Magic** hit deals this much more',
  },
  hone: {
    label: 'Hone',
    description: 'Every **Range** hit deals this much more\nA Ranger’s **Snare** Hones itself for the rest of the fight',
  },
  momentum: {
    label: 'Momentum',
    description: '**+50%** **Melee** damage to your next attack.\nUpgradable by stacking Momentum up to **x2**.',
    flavor: 'Never stop moving. The faster you come, the harder they fall.',
  },
  protection: {
    label: 'Protection',
    description: describeStackedStatus('protection').description,
  },
  enfeeble: {
    label: 'Enfeeble',
    description: describeStackedStatus('enfeeble').description,
  },
  hitLimit: { label: 'Hit Limit', description: 'Each attack hits at most once.' },
  malaise: {
    label: 'Malaise',
    description: 'Blocks buffs for **N** turns. Cleanse can remove it.',
  },
  cloak: {
    label: 'Untargetable',
    description: untargetableDescription(),
  },
  brace: {
    label: 'Brace',
    description:
      "Keeps Guard for an extra turn per stack.",
  },
  fortify: {
    label: 'Fortify',
    description: 'Multiply your next Guard gain: **1.5×** at rank 1, **1.75×** at rank 2, or **2×** at rank 3. Rounded down. Keeps only the highest rank, then expires on use.',
  },
  reinforce: {
    label: 'Reinforce',
    description: reinforceDescription('N'),
  },
  vex: {
    label: 'Vex',
    description:
      'Adds this many stacks to incoming afflictions. Triggers existing **Hex** when applied. Loses 1 stack per turn.',
  },
  reflect: {
    label: 'Reflect',
    description: 'Returns **50%** of the damage a landed attack deals to your HP and Guard. Uses one charge for the entire attack, including multi-hit attacks.',
  },
  retaliate: {
    label: 'Retaliate',
    description: 'Deal this much damage to the attacker per attempted hit, even if it misses or is blocked. Lasts **2 turns**. A listed modifier replaces the damage with that many affliction stacks.',
  },
  thorns: {
    label: 'Thorns',
    description: 'Deals this much damage back to the attacker per hit that damages your HP or Guard, or that you Parry. Lasts for the fight and does not spend stacks.',
  },
  invincible: {
    label: 'Invincible',
    description:
      'Blocks damage except Penetrate. Uses 1 stack per blocked attack or affliction pulse. Your Invincible loses 1 stack each turn.',
  },
  parry: {
    label: 'Parry',
    description: parryDescription('N'),
  },
  reflex: {
    label: 'Reflex',
    description: `From Light Feet: a Backstep gives +${Math.round(LIGHT_FEET_PER_RANK * 100)}% dodge per rank until your next turn. Does not stack with itself.`,
  },
  instinct: {
    label: 'Instinct',
    description: describeStackedStatus('instinct').description,
  },
  empower: {
    label: 'Empower',
    description: 'Magic and elemental damage: +10% / +20% / +30% / +40% at tiers I–IV.\nLasts 2 turns. Recast to stack and refresh.\nApplies Malaise ' + MALAISE_TURNS + ' when tier IV expires.',
  },
  bane: {
    label: 'Bane',
    description:
      'Your cards add this many extra stacks of damaging afflictions and elemental stacks.',
  },
  sharpshooter: {
    label: 'Sharpshooter',
    description: sharpshooterLines().join('\n'),
  },
  berserker: {
    label: 'Berserker',
    description:
      'Every Melee card gains **Rampage**.',
  },
  aloft: {
    label: 'Aloft',
    description: `Starts at **Horizon ${ALOFT_HORIZON_LEVEL}**. Each **Pull** lowers it by 1.\nAt 0, it lands.\n**Melee** can't reach it in the air.\nEvades **${Math.round(ALOFT_EVASION * 100)}%** of **Range** and **Magic** hits.`,
  },
  armor: {
    label: 'Armor',
    description:
      'Each point blocks 1 damage from **Melee** and **Range** hits.\nHits that damage HP or Guard wear off 1 Armor. Armor refreshes next turn. If it breaks, only three quarters of the stored Armor returns (rounded up).',
  },
  move: { label: 'Distance', description: distanceDescription('N') },
  pin: {
    label: 'Pin',
    description: pinDescription('N'),
  },
  strained: {
    label: 'Strained',
    description: strainedDescription('N'),
  },
  fatigue: {
    label: 'Fatigue',
    description: fatigueDescription('N'),
  },
  manaWell: {
    label: 'Mana Well',
    description: 'For the rest of the fight: end your turn with **0** Energy and gain this much extra Energy next turn.',
  },
  scramble: {
    label: 'Scramble',
    description:
      'Lasts this many turns.\nOn an enemy: its next move becomes a **random** one from its moveset.\nOn you: a random playable card in your hand plays itself at the start of your turn.',
  },
  fatigueAll: {
    label: 'Fatigue ALL',
    description:
      'Next turn, **every** card in your hand costs this much more energy. **Fatigue ALL Movement** raises only Movement cards, **Charge** and **Backstep**. Then it clears.',
  },
  rush: {
    label: 'Rush',
    description:
      'Spend a stack to make a paid **Movement** card, **Charge**, or **Backstep** free. Lose 1 stack at the end of your turn.',
  },
};

// --- CURSE KEYWORDS ---
/**
 * Keywords that are Curses (harmful, but not the five elemental
 * statuses): every curse status's name, plus Disrupt, a curse effect
 * with no status of its own. Tooltips tag these "Curse" (Sam, 2026-12-05).
 */
/**
 * A drawback you put on yourself, not a Curse an enemy lays on you: Strained
 * (Sam, 2026-12-06) and Fatigue, which reads as a plain keyword (Sam, 2026-12-07;
 * Parry and Channel spells cost it). Fatigue ALL stays a Curse.
 */
const SELF_DRAWBACK_STATUSES: ReadonlySet<StatusId> = new Set(['strained', 'fatigue']);
const CURSE_KEYWORDS: ReadonlySet<string> = new Set([
  ...(Object.keys(STATUS_IS_AFFLICTION) as StatusId[])
    .filter((id) => isCurseStatus(id) && !SELF_DRAWBACK_STATUSES.has(id)).map((id) => STATUS_INFO[id].label),
  'Disrupt',
]);

/** True for a curse effect, not the standalone card-type label "Curse". */
export const isCurseKeyword = (title: string): boolean =>
  /^Curse \d+$/.test(title) ||
  [...CURSE_KEYWORDS].some((label) => title === label || title.startsWith(label + ' '));

/** What each boss passive is called and does (always on). */
export const PASSIVE_INFO: Record<PassiveId, StatusInfo> = {
  masterSwordsman: { label: 'Master Swordsman', description: 'Gain **Parry 1** after every 3 attacks. A multi-hit move counts as one attack.', flavor: 'Almost as good as a sword saint' },
  lightningAspect: { label: 'Lightning Aspect', description: 'Rio gains **Guard** equal to half the Lightning damage he deals to your HP, rounded down.' },
  reveredSovereign: {
    label: 'Revered Sovereign',
    description: 'Every **3rd turn**, the King’s allies act **twice** while he lives.',
    flavor: 'Great Leaders can command people to act.',
  },
  heroicLastStand: { label: YULAEL_LAST_STAND, description: 'At **⅔ HP**, she takes **1 extra move** per turn. At **⅓ HP**, she takes **1 more**.' },
  winterHolds: { label: 'Winter Holds', description: 'Your Frost does not thaw while the Chief lives.' },
  ironMight: { label: IRON_MIGHT_NAME, description: `Deals **+${IRON_MIGHT_PER_ARMOR}% attack damage** per point of current Armor.` },
  hellsDomain: { label: HELLS_DOMAIN, description: `At the start of Kemor's turn, you gain **Burn ${HELLS_DOMAIN_START_BURN}**. The amount goes up by **1** each turn.` },
  adaptiveStoneskin: { label: 'Adaptive Stoneskin', description: 'Next turn, gain **Guard** equal to **50%** of HP lost this turn.' },
  heavy: { label: 'Heavy 1', description: 'Moves **1** fewer steps when displaced, pulled, or knocked back.' },
  heavy2: { label: 'Heavy 2', description: 'Moves **2** fewer steps when displaced, pulled, or knocked back.' },
  divineIntervention: {
    label: 'Divine Intervention',
    description: `The first time his HP falls to **75%**, **50%**, or **25%**, gains **Protection IV** for **${DIVINE_INTERVENTION_TURNS} turns**.`,
  },
  vigor: {
    label: 'Vigor',
    description: 'Takes **two** moves per turn.',
  },
  swift: {
    label: 'Swift',
    description: 'Takes **+1** move per turn. Rangers have it.',
  },
  longRange: {
    label: LONGRANGE_LABEL,
    description: longRangeRule('enemy', true),
  },
  anchored: {
    label: 'Anchored',
    description: 'Cannot be Moved',
  },
  obstacle: {
    label: 'Obstacle',
    description: 'Never acts. **Melee** and **Range** cannot target the units behind it.',
  },
  intercept: {
    label: 'Intercept',
    description: 'Takes the **Range** hits aimed at the units behind it. Does not stop Magic.',
  },
  passable: {
    label: 'Gate',
    description: 'The unit right behind it can **Melee** through it, as if it stood in the Frontline.',
  },
};

// --- CARD TEXT ---

/** Who a card effect lands on: one, all, or a random hero per hit. */
type AimTarget = 'one' | 'all' | 'random';

/**
 * " ALL" after an area effect's name ("Damage ALL 14", "Hex ALL 4").
 * A melee sweep only reaches the front, so it reads "to Frontline" after
 * the number instead (see areaSuffix).
 */
const areaWord = (target: AimTarget, isMelee = false): string =>
  target === 'all' && !isMelee ? ' ALL' : '';

/** " to Frontline" after a melee sweep's number; nothing otherwise. */
const areaSuffix = (target: AimTarget, isMelee = false): string => {
  if (target === 'random') return ` ${RANDOMLY_INFO.label}`;
  return target === 'all' && isMelee ? ` to ${rowLabel('front')}` : '';
};

/**
 * One line of card text. When `attacker` is given, numbers are a live
 * preview: damage after the villain's wrath, type buff and weaken, and
 * Guard with Reinforce added. When `target` is given too (the hero
 * the card is aimed at), single-target numbers are for that hero: a
 * Range card's long-range bonus, and Reap's damage from its Hex.
 * `cardDef` gives the type and reach; `isRampage` doubles Momentum's bonus.
 */
export const describeCardEffect = (
  effect: CardEffect,
  cardDef: CardDef,
  attacker?: Combatant,
  target?: HeroUnit,
  isRampage = false,
  guardRepeats = guardApplications(cardDef, []),
  ignoresProtection = false,
  directDamagePercent = 100,
): string => {
  const isMelee = !cardDef.reach;
  switch (effect.kind) {
    case 'killLowerHp': return 'Kill if foe HP is below yours.';
    case 'damage': {
      // In hand (no target) only the villain's own buffs count; Weaken
      // and the target's own modifiers join once the card is aimed.
      if (effect.fromAfflictions && !target) return 'Damage X';
      const damageOf: typeof buffedAttackDamage = target ? (base, source, type, rampage, hits, edge, element, projectile) => attackDamage(base, source, type, rampage, hits, edge, element, 0, projectile) : buffedAttackDamage;
      const base = effect.amount + (effect.fromAfflictions && target ? totalAfflictionStacks(target) : 0);
      const perHit = imbuedDirectDamage(attacker
        ? damageOf(cardDamageWithGuard(base, attacker.guard, effect.guardBonus, effect.bash), attacker, cardDef.type, isRampage, hitsPerPlay(cardDef), cardDef.edge, cardDef.element, cardDef.projectile)
        : base, directDamagePercent);
      const isAimed = target !== undefined && effect.target === 'one';
      const raw = isAimed ? Math.round(cardHitOn(target, perHit, cardDef, attacker?.skillPicks, attacker?.legacyCombatSkills, attacker?.legacyRangeRules, attacker?.defensiveManeuvers) * taxiarchMagicFactor(target, cardDef.type)) : perHit;
      const afterProtection = isAimed ? protectedAmount(target, raw, ignoresProtection) : raw;
      // A multi-hit preview keeps its per-hit base because Armor can wear between hits.
      const amount = isAimed && !ignoresProtection && effect.hits === 1 && hitsPerPlay(cardDef) === 1
        ? armoredAmount(target, afterProtection, cardDef.type) : afterProtection;
      return effect.allRandomly ? `Damage ${amount}` : `Damage${areaWord(effect.target, isMelee)} ${amount}${areaSuffix(effect.target, isMelee)}`;
    }
    case 'hex':
    case 'poison':
    case 'burn':
    case 'bleed':
    case 'shock':
    case 'vex':
    case 'weaken':
      return describeStatusLine(effect, attacker, target);
    case 'consumeHex':
      return 'Devour: Hex';
    case 'turnAccuracy':
      return 'Accuracy +' + effect.amount + '% this turn';
    case 'removePoison':
      return 'Remove up to ' + effect.amount + ' Poison from yourself';
    case 'frost':
      return effect.fieldWide ? `Frost ${elementalStacks(effect.amount, 'frost', attacker)} to every unit` : describeStatusLine(effect, attacker, target);
    case 'malaise':
      return `Malaise ${effect.amount}${areaWord(effect.target)}`;
    case 'pin':
      return `Pin ${effect.amount}${areaWord(effect.target)}`;
    case 'cloak':
      if (effect.untilNextAction) return 'Cloak until action';
      return `${STATUS_INFO.cloak.label} ${effect.amount}`;
    case 'enfeeble':
      return `Enfeeble ${tierNumeral((target?.statuses.enfeeble ?? 0) + (effect.times ?? 1) + (attacker ? scornBonus(attacker, 'enfeeble') : 0))}${areaWord(effect.target)}`;
    case 'reap': {
      // Unaimed, the damage is unknown: the hint line says what it scales with.
      if (effect.consumeBleed) {
        if (!target) return 'Devour Bleed';
        const base = target.statuses.bleed * effect.multiplier;
        const damage = attacker && base > 0 ? attackDamage(base, attacker, cardDef.type, false, 1, cardDef.edge, cardDef.element, 0, cardDef.projectile) : base;
        const raw = cardHitOn(target, damage, cardDef, attacker?.skillPicks, attacker?.legacyCombatSkills, attacker?.legacyRangeRules, attacker?.defensiveManeuvers);
        return 'Damage ' + protectedAmount(target, raw);
      }
      if (!target) return 'Damage ?';
      const amount = attacker ? reapDamage(target.statuses.hex, effect.multiplier, attacker) : target.statuses.hex * effect.multiplier;
      return `Damage ${protectedAmount(target, amount)}`;
    }
    case 'guard': {
      const amount = attacker
        ? fortifiedGuardAmount(attacker, guardAmount(effect.amount, attacker, guardRepeats))
        : effect.amount;
      return `Guard ${amount}`;
    }
    case 'wrath':
      return `Wrath ${effect.amount}`;
    case 'move':
    case 'brace':
    case 'rush':
    case 'armor':
      return `${STATUS_INFO[effect.kind].label} ${effect.amount}`;
    case 'charge':
      return effect.rows === undefined ? 'Charge' : 'Charge ' + effect.rows;
    case 'backStep':
      return effect.rows === undefined ? 'Backstep' : 'Backstep ' + effect.rows;
    case 'momentum':
      return effect.doubleDamage ? 'Momentum: Double Damage' : STATUS_INFO.momentum.label;
    case 'cleanse':
      return cleanseRule(effect.amount);
    case 'dispel':
      return `Dispel ${effect.amount}${areaWord(effect.target)}`;
    case 'disrupt':
      return `Disrupt ${effect.amount + (attacker?.legacyCombatSkills ? 0 : disruptBonusOf(attacker?.skillPicks))}${areaWord(effect.target)}` + (effect.drawIfIntent ? `\nDraw ${effect.drawIfIntent} if target had Intent` : '');
    case 'protect':
      return `Protection ${tierNumeral(effect.tier ?? (attacker?.statuses.protection ?? 0) + 1)}`;
    case 'buff':
      if (effect.perActiveChannel) return `${STATUS_INFO[effect.buff].label} X\n↳ Per Active Channel`;
      return (
        buffImbueText(effect.buff, cardDef.keywords.includes('enchant')) ??
        `${STATUS_INFO[effect.buff].label}${buffAmountText(effect, attacker?.statuses[effect.buff])}${durationSuffix(effect.duration)}`
      );
    case 'place':
      return `${SUMMON_INFO.label} ${effect.count}`;
    case 'repair':
      return `Repair ${effect.amount}`;
    case 'randomCurses':
      return 'Curse ' + effect.amount;
    case 'random':
      return `Random ${effect.amount}`;
    case 'draw':
      return `Draw ${effect.amount}`;
    case 'fatigue':
      return `Fatigue ${effect.amount}${durationSuffix(effect.thisTurn ? 'turn' : undefined)}`;
    case 'strained':
      return effect.turns
        ? `Strained${effect.amount === 1 ? '' : ' ' + effect.amount}: ${effect.turns} ${effect.turns === 1 ? 'Turn' : 'Turns'}`
        : `Strained ${effect.amount}`;
    case 'energy':
      if (effect.perActiveChannel) return 'Energy X\n↳ Per Active Channel';
      return effect.whenEmpty ? `At 0 Energy: Energy ${effect.amount}` : `Energy ${effect.amount}`;
    case 'manaWell':
      return `Mana Well ${effect.amount}`;
    case 'accelerate':
      return `Haste ${effect.amount}`;
    case 'heal':
      return effect.percentMaxHp ? `Heal ${effect.amount}% HP` : `Heal ${healingAmount(effect.amount, attacker)}`;
    case 'shuffle':
      return effect.target === 'all' ? SHUFFLE_ALL_INFO.label : SHUFFLE_INFO.label;
    case 'displacement':
      return `Displacement ${effect.amount}`;
    case 'pull':
      // A melee Pull to ALL reaches every row, not just the swing's
      // Frontline, so it reads "Pull ALL N" (shown as "↳ All Units").
      return isMelee && effect.target === 'all' ? `${PULL_INFO.label} ALL ${effect.rows}`
        : `${PULL_INFO.label} ${effect.rows}${areaWord(effect.target ?? 'one', isMelee)}`;
    case 'push':
      return `${(effect.noImpactDamage ? PUSH_INFO : KNOCKBACK_INFO).label}${areaWord(effect.target ?? 'one', isMelee)} ${effect.rows}`;
    case 'amplify':
      return amplifyLabel(effect.factor, STATUS_INFO[effect.status].label) + areaWord(effect.target, isMelee);
    case 'imbue':
      return effect.gift.kind === 'keyword' && (effect.gift.keyword === 'remove' || effect.gift.keyword === 'opening') && cardDef.type === 'imbue'
        ? 'Imbue: ' + KEYWORD_LABEL(effect.gift.keyword) : imbueTag(effect.gift);
  }
};

/** "Double Shock" for ×2, else "Shock ×N" (Overcharge's line). */
const amplifyLabel = (factor: number, label: string): string =>
  factor === 2 ? `Double ${label}` : `${label} ×${factor}`;


// --- IMBUE TEXT ---
/** Each keyword's name and what it does (its badge's tooltip). */
const ON_DEATH_INFO: StatusInfo = { label: 'On Death', description: 'Activates when this unit is defeated or this object is destroyed.' };
const INTERCEPT_INFO: StatusInfo = { label: 'Intercept', description: 'Takes ranged hits aimed at you when it is in the shot’s path. Does not stop Magic.' };
const TRIGGER_INFO: StatusInfo = { label: 'Trigger', description: 'Loses 1 per landed hit and 1 at the end of your turn. Activates at 0.' };
const RETURN_INFO: StatusInfo = { label: 'Return', description: 'Comes back to your hand after it resolves.' };
const TRAP_INFO: StatusInfo = {
  label: 'Trap',
  description: [
    'Place on an open **Frontline** or **Midline** tile.',
    'A **grounded enemy** passing through triggers it and spends **1 charge**.',
    'Charges last between turns.',
    'A **Frontline** trap blocks your **Charge** until moved or disarmed.',
  ].join('\n'),
};
const REPAIR_INFO: StatusInfo = { label: 'Repair', description: 'Add the listed number of Triggers to a targeted allied summon.' };
const SUMMON_INFO: StatusInfo = { label: 'Summon', description: 'Choose an open Frontline tile for each summon.' };

const WAIT_TOOLTIP_END = 'Stays in hand while counting down.\nHaste with Energy';
// CHANNEL TOOLTIP: three bullets (Sam, 2026-12-05): when it casts, how it scales, how Haste works.
const CHANNEL_SCALE_LINE = 'Scale damage **' + CHANNEL_GROWTH_LABEL + '** per **turn** channeled';
const CHANNEL_HASTE_LINE = 'Haste with **' + WAIT_SKIP_ENERGY_PER_TURN + '** Energy per turn left to cast earlier with the current **Channel** bonus';
const channelCastLine = (turns?: number) => turns === undefined ? 'Cast the card after the listed turns'
  : 'Cast the card in **' + turns + '** ' + (turns === 1 ? 'turn' : 'turns');
const channelTooltip = (turns?: number) => [channelCastLine(turns), CHANNEL_SCALE_LINE, CHANNEL_HASTE_LINE].join('\n');

// --- BACKSTEP COPY ---
/** Sam's short Backstep line: just how far you move back. */
const backstepDescription = (rows: number | string): string => `Move back **${rows}**`;

export const KEYWORD_INFO: Record<CardKeyword, StatusInfo> = {
  opening: { label: 'Opening', description: 'Starts in your hand on **turn one**. Uses a normal opening draw slot.' },
  hold: {
    label: 'Hold',
    description: 'Stays in your hand at the end of the turn',
  },
  lasting: {
    label: 'Lasting',
    description: 'Stays sealed in your hand until it expires. Activates on play and at the start of your turns.',
  },
  wait: {
    label: 'Wait',
    description: 'Activates after the listed turns.\n' + WAIT_TOOLTIP_END,
  },
  channel: {
    label: 'Channel',
    description: channelTooltip(),
  },
  enchant: {
    label: 'Enchant',
    description: 'The granted effect lasts for this battle.',
  },
  penetrate: {
    label: 'Penetrate',
    description: 'Ignores **Armor**, **Guard**, **Protection** and **Invincible** without spending an Invincible stack.'
  },
  line: { label: 'Line', description: 'Applies to every grounded enemy in the chosen row.' },
  extraHit: {
    label: 'Extra Hit',
    description: 'Adds 1 hit to a card that already hits multiple times.',
  },
  randomAim: {
    label: 'Random Aim',
    description: 'Chooses one eligible enemy at random.',
  },
  allEnemyAim: {
    label: 'All Enemy Aim',
    description: 'Targets every eligible enemy.',
  },
  piercing: {
    label: 'Piercing',
    description: piercingDescription('N'),
  },
  remove: {
    label: 'Remove',
    description: "Once played, it's out for the rest of the fight",
  },
  exhaust: {
    label: 'Consume',
    description: 'Limited plays per run\nThe final use **DESTROYS** this copy for **the run**.'
  },
  fightUse: {
    label: 'Use',
    description: '**Remove** after **N** plays from your deck\nOnly for the current battle'
  },
  charge: {
    label: 'Charge',
    description: 'If there’s room, move forward before attacking. Gain **Momentum** for this attack.',
  },
  rampage: {
    label: 'Rampage',
    description: '**Charge** forward 1 after killing all units in a line\n**Momentum** bonuses are doubled',
  },
  distance: {
    label: 'Backstep',
    description: backstepDescription(1),
  },
  longRange: {
    label: LONGRANGE_LABEL,
    description: longRangeRule('player', true),
  },
  unique: {
    label: 'Unique',
    description: 'Only one copy can be in your deck',
  },
};

/** Explain the exact delay on a specific card, not a placeholder rank. */
export const describeCardWait = (turns: number): StatusInfo => ({
  ...KEYWORD_INFO.wait,
  description: 'Activates after **' + turns + '** ' + (turns === 1 ? 'turn' : 'turns') + '.\n' + WAIT_TOOLTIP_END,
});

/** Channel on a specific card: its delay and the full bonus if left to finish. */
export const describeCardChannel = (turns: number): StatusInfo => ({
  ...KEYWORD_INFO.channel,
  description: channelTooltip(turns),
});

// --- DURATIONS ---
/**
 * How each duration reads on a card (in italics, after its gift) and
 * what it means (a badge's tooltip).
 */
export const DURATION_INFO: Record<Duration, StatusInfo> = {
  action: {
    label: 'this action',
    description: 'Until the next card is played',
  },
  turn: { label: 'this turn', description: 'Until the end of the turn' },
  battle: {
    label: 'this battle',
    description: 'For the whole fight',
  },
};

/**
 * A buff that grants a keyword (BUFF_KEYWORDS) reads as the imbue it
 * is: "Imbue all Melee: Rampage". Null for any other buff.
 */
const buffImbueText = (buff: BuffId, enchanted: boolean): string | null => {
  const grant = BUFF_KEYWORDS.find((entry) => entry.buff === buff);
  if (!grant) return null;
  const typeLabel = grant.type.charAt(0).toUpperCase() + grant.type.slice(1);
  return `${enchanted ? KEYWORD_INFO.enchant.label : IMBUE_INFO.label} all ${typeLabel}: ${KEYWORD_LABEL(grant.keyword)}`;
};

/** A buff's stacks as card text (" 3"), or nothing for an on/off buff. */
const buffAmountText = (
  effect: Extract<CardEffect, { kind: 'buff' }>,
  activeStacks = 0
): string => ON_OFF_BUFFS.has(effect.buff) ? '' : (effect.buff === 'instinct' || effect.buff === 'empower')
  ? ` ${tierNumeral(activeStacks + effect.amount)}`
  : ` ${effect.amount}`;

/** " this turn" after a timed gift; nothing for a lasting one. */
const durationSuffix = (duration: Duration | undefined): string =>
  duration ? ` ${DURATION_INFO[duration].label}` : '';
/** What Imbue means, wherever it shows. */
export const IMBUE_INFO: StatusInfo = {
  label: 'Imbue',
  description:
    'Upgrades a card in your hand for this run.\nEach gift takes **1 slot**.\n**Legendary / Epic**: 1 · **Rare**: 2 · **Other**: 3.\nThen **Destroy** this Imbue card.',
};
/** Random forced movement across the field. */
export const DISPLACEMENT_INFO: StatusInfo = {
  label: 'Displacement',
  description: 'Move the target to a random open spot N times. Each move triggers Hex.',
};

export const SHUFFLE_INFO: StatusInfo = {
  label: 'Shuffle',
  description: 'Choose 2 enemies to swap their positions. With only 1 enemy, move it to a random open tile instead. Anchored units cannot move.',
};

export const SHUFFLE_ALL_INFO: StatusInfo = {
  label: 'Shuffle All',
  description: 'Randomly rearrange movable enemies, even on a full board. A lone enemy moves to a random open tile instead.',
};

/** What Pull N and Knockback N mean, wherever they show. */
/** Pull copy for a distance; the glossary passes the placeholder N. */
const pullDescription = (distance: string): string =>
  'Move target forward **' + distance + (distance === '1' ? ' line' : ' lines') + '**\nBlocked if the line is full';
export const PULL_INFO: StatusInfo = {
  label: 'Pull',
  description: pullDescription('N'),
};
/** Knockback copy for a distance; the glossary passes the placeholder N. */
const knockbackDescription = (distance: string): string =>
  'Knocks the target **' + distance + (distance === '1' ? ' line' : ' lines') + '** back\nAdds **25% of the damage dealt** for each line moved';
export const KNOCKBACK_INFO: StatusInfo = {
  label: 'Knockback',
  description: knockbackDescription('N'),
};
export const PUSH_INFO: StatusInfo = {
  label: 'Push',
  description: 'Push targets by **N lines**.',
};

/** Use the distance printed on the card rather than the glossary placeholder. */
export function describePushRule(line: string): StatusInfo | undefined {
  const distance = /\bPush(?: ALL)? (\d+)\b/.exec(line)?.[1];
  if (distance === undefined) return;
  return { ...PUSH_INFO, description: 'Push targets by **' + distance + (distance === '1' ? ' line**.' : ' lines**.') };
}

/** Use the Knockback distance printed on the card rather than N. */
export function describeKnockbackRule(line: string): StatusInfo | undefined {
  const distance = /\bKnockback\b\D*?(\d+)\b/.exec(line)?.[1];
  if (distance === undefined) return;
  return { ...KNOCKBACK_INFO, description: knockbackDescription(distance) };
}

/** Use the Backstep distance printed on the card; a bare "Backstep" moves 1. */
export function describeBackstepRule(line: string): StatusInfo | undefined {
  const match = /\bBackstep\b(?:\s+(\d+))?/.exec(line);
  if (!match) return;
  return { label: 'Backstep', description: backstepDescription(match[1] ?? 1) };
}

/** Use the Distance printed on the card rather than N. */
export function describeDistanceRule(line: string): StatusInfo | undefined {
  const distance = /\bDistance (\d+)\b/.exec(line)?.[1];
  if (distance === undefined) return;
  return { ...STATUS_INFO.move, description: distanceDescription(distance) };
}

/** Use the Pull distance printed on the card rather than N. */
export function describePullRule(line: string): StatusInfo | undefined {
  const distance = /\bPull\b\D*?(\d+)\b/.exec(line)?.[1];
  if (distance === undefined) return;
  return { ...PULL_INFO, description: pullDescription(distance) };
}

/** Curse N applies independently rolled curses to the chosen enemy. */
const randomCurseCopy = (count: string) =>
  'Apply **' + count + '** random ' + (count === '1' ? 'curse' : 'curses') + ' to one enemy. Rolls can repeat.';

export const CURSE_ROLL_INFO: StatusInfo = { label: 'Curse', description: randomCurseCopy('N') };

export function describeCurseRule(line: string): StatusInfo | undefined {
  const count = /^Curse (\d+)$/.exec(line)?.[1];
  return count ? { label: line, description: randomCurseCopy(count) } : undefined;
}

/** Random N rolls the effect, not just its target. */
export const RANDOM_INFO: StatusInfo = {
  label: 'Random',
  description: 'Each hit rolls a combat effect at strength N. Hostile effects use the aimed enemy, or pick an eligible enemy if the card has no aim. Buffs, Guard and Draw help you. Does not roll card modifiers like Wait.',
};

/** What random targeting means. */
export const RANDOMLY_INFO: StatusInfo = {
  label: 'Randomly',
  description: 'No aim: each hit lands on a random hero it can reach',
};
/** Bash adds damage based on current Guard. */
export const BASH_INFO: StatusInfo = {
  label: 'Bash',
  description: 'Adds **50%**, **100%**, or **150%** of current **Guard** as damage at levels I, II, or III. Then spends half your Guard once, rounded down.',
};
const BASH_NUMERALS = ['I', 'II', 'III'] as const;
export function describeBashRule(line: string): StatusInfo | undefined {
  const level = BASH_NUMERALS.findIndex(rank => line === 'Bash ' + rank);
  return level < 0 ? undefined : { label: line, description: 'Adds **' + (level + 1) * 50 + '%** of current **Guard** as damage. Then spends half your Guard once, rounded down.' };
}
export const ALL_RANDOMLY_INFO: StatusInfo = {
  label: 'All Randomly',
  description: 'Each strike picks any eligible enemy at random. An enemy can be hit repeatedly or skipped altogether. On-hit effects apply only when a strike lands.',
};
export const ALL_TARGETS_INFO: StatusInfo = {
  label: 'ALL units',
  description: 'The targeted effects apply to every valid unit.'
};

/** One wording for every Frontline target line ("Frontline Units", "All Frontline Units"). */
const FRONTLINE_TARGET_COPY = 'Targets and hits all units in the frontline.';

const ALL_FRONTLINE_INFO: StatusInfo = {
  label: 'All Frontline',
  description: FRONTLINE_TARGET_COPY,
};

export const ALL_MELEE_INFO: StatusInfo = {
  label: 'All Melee',
  description: 'Applies to all your Melee cards.',
};

export const THIS_TURN_INFO: StatusInfo = {
  label: 'This Turn',
  description: 'The rule above only counts actions or events from the current turn.',
};

export const COST_PER_KILL_INFO: StatusInfo = {
  label: 'Cost per Kill',
  description: 'This card costs less for each enemy you defeated this turn, to a minimum of 0 energy.',
};

const FIGHT_COST_PER_KILL_INFO: StatusInfo = {
  label: 'Cost per Kill',
  description: 'This card costs 1 less for each enemy you defeat in this fight, to a minimum of 0 energy.',
};

export const cardConditionOf = (line: string): StatusInfo | undefined =>
  /^-\d+ cost per kill$/.test(line) ? COST_PER_KILL_INFO : /^-\d+ cost per kill this fight$/.test(line) ? FIGHT_COST_PER_KILL_INFO : undefined;

export const ALOFT_TARGET_LABEL = 'Aloft';
export const BACKLINE_ALOFT_LABEL = `${ROW_LABEL.horizon}, ${ALOFT_TARGET_LABEL}`;

/** Targeting and timing modifiers print separately at the bottom of the card. */
export const isCardModifier = (line: string): boolean =>
  line === KEYWORD_INFO.line.label || line === ON_DEATH_INFO.label || line === ALL_TARGETS_INFO.label || line === 'All units' || line === RANDOMLY_INFO.label || line === ALL_RANDOMLY_INFO.label ||
  line === ROW_LABEL.front || line === ROW_LABEL.horizon || line === ALOFT_TARGET_LABEL || line === BACKLINE_ALOFT_LABEL || line === ALL_FRONTLINE_INFO.label || line === THIS_TURN_INFO.label || line === ALL_MELEE_INFO.label;

export const HOMING_INFO: StatusInfo = {
  label: 'Homing',
  description: "Its hits can't be dodged",
};
/** What Dispel N means, wherever it shows. */
function dispelDescription(count: string): string {
  return 'Remove **' + count + '** random ' + (count === '1' ? 'buff' : 'buffs') + ' from the target\nExcludes **Guard** and Boss Passives';
}
export const DISPEL_INFO: StatusInfo = {
  label: 'Dispel',
  description: dispelDescription('N'),
};

/** Use the Dispel count printed on the card ("Dispel 1") rather than N. */
export function describeDispelRule(line: string): StatusInfo | undefined {
  const count = /\bDispel\b\D*?(\d+)\b/.exec(line)?.[1];
  if (count === undefined) return;
  return { ...DISPEL_INFO, description: dispelDescription(count) };
}

/** What Haste N means: Channels finish sooner, without the skipped turns' growth. */
export const ACCELERATE_INFO: StatusInfo = {
  label: 'Haste',
  description: 'Haste N speeds up your active **Channels** by **N** turns, without scaling. They still wait until at least next turn.',
};

/** Disrupt copy for an amount; the glossary passes the placeholder N. */
const disruptDescription = (amount: string): string => 'Remove **' + amount + '** stacks from all actions';

export const DISRUPT_INFO: StatusInfo = {
  label: 'Disrupt',
  description: disruptDescription('N'),
};

/** Use the Disrupt amount printed on the card ("Disrupt 5") rather than N. */
export function describeDisruptRule(line: string): StatusInfo | undefined {
  const amount = /\bDisrupt (\d+)\b/.exec(line)?.[1];
  if (amount === undefined) return;
  return { ...DISRUPT_INFO, description: disruptDescription(amount) };
}

// --- RELOAD ---
/** One plain sentence: the card comes back after you play it, N more times this fight. */
const reloadDescription = (amount: string): string =>
  'Returns to the same slot in your hand **' + amount + '** more ' + (amount === '1' ? 'time' : 'times') + ' this fight. Pay its cost again to replay it.';

export const RELOAD_INFO: StatusInfo = {
  label: 'Reload',
  description: reloadDescription('N'),
};

/** Use the reloads left on the card ("Reload 1") rather than N. */
export function describeReloadRule(line: string): StatusInfo | undefined {
  const amount = /\bReload (\d+)\b/.exec(line)?.[1];
  if (amount === undefined) return;
  return { ...RELOAD_INFO, description: reloadDescription(amount) };
}

// --- CONSUME ---
/** Devour (engine id: consume*) Hex / Bleed / Burn: the stacks are spent to power the card. */
export const CONSUME_INFO: StatusInfo = {
  label: 'Devour',
  description: 'Removes **all** of that status from the target and uses it up to power the card',
};

export const CLEANSE_INFO: StatusInfo = {
  label: 'Cleanse',
  description: 'Removes **1** random affliction from you',
};

/** Cards and Imbues currently remove exactly one affliction. */
// CLEANSE RULE: printed count, 1 when the card gives no amount
const cleanseRule = (amount = 1) => CLEANSE_INFO.label + ' ' + amount;

/**
 * THE GLOSSARY: every word with a meaning of its own (statuses,
 * keywords, Imbue, Cleanse), by the name it is printed with.
 * Card text bolds these and explains them on hover or long press, and
 * badges and chips read the same entries, so a definition lives here
 * only.
 */
/**
 * What players call each row (the Frontline is nearest the villain) and what
 * it means. The engine's names (front, back, horizon) never show.
 */
const rangePenalty = (factor: number) => Math.round((1 - factor) * 100);

export const ROW_INFO: Record<HeroRow, StatusInfo> = {
  front: {
    label: ROW_LABEL.front,
    description: 'The nearest row\n**Melee** reaches only here\n**Range** deals **50% less damage** here (**Close Quarters**)',
  },
  back: {
    label: ROW_LABEL.back,
    description: `The middle row\nArchers and healers keep here\n**Range** deals normal damage`,
  },
  horizon: {
    label: ROW_LABEL.horizon,
    description:
      'The farthest row\nNew heroes march in from here\nYour **Range** attacks take no distance penalty here\nEnemy **Range** attacks from here deal **25% less damage** (**Out of Range**)',
  },
};

export const IDEAL_RANGE_INFO: StatusInfo = {
  label: 'Ideal Range',
  description: 'Range attacks to or from **Midline** have no distance penalty.',
};

export const CLOSE_QUARTERS_INFO: StatusInfo = {
  label: 'Close Quarters',
  description: `**Range** attacks to or from **Frontline** deal **${rangePenalty(CLOSE_QUARTERS_RANGE_DAMAGE_FACTOR)}% less damage**.`,
};

/** A row's player-facing name (see ROW_LABEL in rules.ts). */
export const rowLabel = (row: HeroRow): string => ROW_INFO[row].label;

/**
 * The line a hero prefers to fight from, e.g. "Midline": its catalog
 * row, fitted to the rows in play (preferredRow).
 */
export const preferredPositionLabel = (heroId: HeroId, region?: number): string => {
  if (heroId === 'holyKing') return 'Backline';
  if (usesHybridFormation({ heroId })) return 'Hybrid (Frontline / Midline)';
  if (region !== undefined && canHoldBackline(heroId, region)) return 'Midline / Backline';
  const unit = assignRangedHome({ ...createHeroUnit(heroId, 0, 1), trainingSniper: true,
    ...(region !== undefined && { regionalMoveRegion: region }) }, 0);
  return rowLabel(preferredRow(unit));
};

/** Current rules: distance reduces Range damage only. */
export const OUT_OF_RANGE_INFO: StatusInfo = {
  label: 'Out of Range',
  description: `Enemy **Range** attacks from **${rowLabel(OUT_OF_RANGE_ROW)}** deal **${rangePenalty(OUT_OF_RANGE_DAMAGE_FACTOR)}% less damage**.\n**${LONGRANGE_LABEL}** shots from there instead get ${longRangeBonus(true)}.`,
};

export const LEGACY_OUT_OF_RANGE_DESCRIPTION = `**Range** and **Magic** attacks to or from **Backline** have **${OUT_OF_RANGE_HIT_CHANCE * 100}%** base hit chance in this run.`;

// --- FATIGUE ---
/** How each card type reads after "Fatigue 1 ALL" ("Movement"). */
const CARD_TYPE_WORD: Readonly<Record<CardType, string>> = {
  melee: 'Melee', range: 'Range', magic: 'Magic', defend: 'Defend', buff: 'Buff',
  imbue: 'Imbue', curse: 'Curse', utility: 'Utility', movement: 'Movement',
};

/** A Fatigue effect's name: "Fatigue 1", "Fatigue 1 ALL", "Fatigue 1 ALL Movement". */
export const fatigueName = (effect: { amount: number; all?: true; cardType?: CardType }): string =>
  `Fatigue ${effect.amount}${effect.all ? ' ALL' : ''}${effect.all && effect.cardType ? ` ${CARD_TYPE_WORD[effect.cardType]}` : ''}`;

// --- GLOSSARY CATEGORIES ---
/**
 * Which Mechanics library tab a glossary word belongs to: a keyword
 * printed on cards (Hold, Charge, Pull...), a status a unit carries
 * (Bleed, Armor, Aloft...), or another rules term (rows, Out of Range).
 */
export type GlossaryCategory = 'keyword' | 'condition' | 'modifier' | 'status' | 'term';

/**
 * How the Statuses tab splits: helpful buffs, debuffs that weaken
 * (Weaken, Vex...), and afflictions that stack up and deal damage
 * (Hex, Poison, Bleed...), elemental ones (Burn, Frost, Shock), plus what only enemy units use (Aloft, Fatigue, passives).
 */
export type StatusGroup = 'buff' | 'debuff' | 'affliction' | 'elemental' | 'unit';

/** Group order and headings in the Mechanics library. */
export const STATUS_GROUPS: readonly StatusGroup[] = ['buff', 'debuff', 'affliction', 'elemental', 'unit'];
export const STATUS_GROUP_LABEL: Readonly<Record<StatusGroup, string>> = {
  buff: 'Buffs',
  debuff: 'Debuffs',
  affliction: 'Afflictions',
  elemental: 'Elemental',
  unit: 'Unit Statuses',
};

/**
 * A status's group, read from the rules tables so it never drifts:
 * elemental afflictions (ELEMENTAL_AFFLICTIONS), stacking damage
 * afflictions (BANE_AFFLICTIONS), other afflictions
 * (STATUS_IS_AFFLICTION), unit-only ones (UNIT_ONLY_STATUSES), and everything else is a buff (Guard too).
 */
const statusGroupOf = (id: StatusId | 'guard'): StatusGroup => {
  if (id !== 'guard' && UNIT_ONLY_STATUSES.has(id)) return 'unit';
  if (id === 'guard' || !STATUS_IS_AFFLICTION[id]) return 'buff';
  if (ELEMENTAL_AFFLICTIONS.has(id)) return 'elemental';
  return BANE_AFFLICTIONS.has(id) ? 'affliction' : 'debuff';
};

/** Footer group for actual status terms, including the ranked titles on cards and intents. */
const STATUS_FOOTER_ENTRIES = (Object.entries(STATUS_INFO) as [StatusId | 'guard', StatusInfo][])
  .sort(([, left], [, right]) => right.label.length - left.label.length);

export type StatusTooltipCategory = 'Stacking Buff' | 'Elemental' | 'Status Effect' | 'Curse';
export function statusTooltipCategory(title: string): StatusTooltipCategory | undefined {
  const status = STATUS_FOOTER_ENTRIES.find(([, { label }]) =>
    title === label || title.startsWith(label + ' ') || title.startsWith(label + ':'));
  if (isCurseKeyword(title)) return 'Curse';
  if (!status) return undefined;
  const [id] = status;
  const group = statusGroupOf(id);
  if (group === 'elemental') return 'Elemental';
  if (group === 'buff' && Object.hasOwn(STACKED_STATUS_NAMES, id)) return 'Stacking Buff';
  return group === 'affliction' ? 'Status Effect' : undefined;
}

/** A glossary entry tagged with its library tab (statuses: their group). */
export type GlossaryEntry = StatusInfo & {
  category: GlossaryCategory;
  group?: StatusGroup;
};

/** Tags a list of entries with one category. */
const inCategory = (
  category: GlossaryCategory,
  infos: readonly StatusInfo[]
): GlossaryEntry[] => infos.map((info) => ({ ...info, category }));

export const HEAL_INFO: StatusInfo = { label: 'Heal', description: 'Restore this much HP, up to the target’s maximum.' };
export const DRAW_INFO: StatusInfo = { label: 'Draw', description: 'Draw cards.' };

export function describeDrawRule(line: string): StatusInfo | undefined {
  const count = /\bDraw (\d+)\b/.exec(line)?.[1];
  if (count === undefined) return;
  return { ...DRAW_INFO, description: 'Add ' + count + (count === '1' ? ' card' : ' cards') + ' to your hand' };
}

/** Use the Heal amount printed on the card ("Heal 12" or "Heal 25% HP") in its tooltip. */
export function describeHealRule(line: string): StatusInfo | undefined {
  const match = /\bHeal (\d+)(%)?/.exec(line);
  if (!match) return;
  const [, amount, percent = ''] = match;
  return { ...HEAL_INFO, description: 'Heal **' + amount + percent + '** HP, up to the target’s maximum.' };
}

/** Use the Guard amount printed on the card ("Guard 5") in its tooltip. */
export function describeGuardRule(line: string): StatusInfo | undefined {
  const amount = /\bGuard (\d+)\b/.exec(line)?.[1];
  if (amount === undefined) return;
  return { label: 'Guard', description: 'Block **' + amount + '** damage until the next turn' };
}

const CARD_USE_INFO = KEYWORD_INFO.exhaust;
export const STUN_INFO: StatusInfo = { label: 'Stun', description: 'Skips its next **N** turns.' };

const DESTROY_INFO: StatusInfo = { label: 'Destroy', description: 'Permanently leaves your deck for the rest of the run.' };

// --- MOVE BUTTONS ---
/** What the Charge and Backstep buttons cost: a base price that rises with each move in a row. */
const MOVE_BUTTON_COST_COPY =
  `**Charge** (**${CHARGE_COST}** Energy) and **Backstep** (**${BACK_STEP_COST}** Energy) cost **+${MOVEMENT_STREAK_COST}** more for each move in a row. A full turn without moving resets it.`;

/** Momentum's Melee bonus as a whole percent: 1.5 -> 50. */
const momentumBonusPercent = (factor: number): number => Math.round((factor - 1) * 100);

/**
 * The Charge move copy for a distance: step forward when clear and gain Momentum.
 * Charge 2+ names its stacks and shows the stacked bonus (+75%), per Sam.
 */
const chargeMoveDescription = (distance: string): string => {
  const isStacked = Number(distance) >= 2;
  const momentum = isStacked
    ? '**Momentum** ' + distance + ' (+' + momentumBonusPercent(CHARGE_MOMENTUM_DAMAGE_FACTOR) + '%'
    : '**Momentum** (+' + momentumBonusPercent(MOMENTUM_DAMAGE_FACTOR) + '%';
  const distanceNote = isStacked ? '\nMomentum depends on distance reached' : '';
  return 'Move forward ' + distance + ' if clear\nGain stacking ' + momentum + ' **Melee** Damage up to 2x)' + distanceNote;
};
/** A bare Charge (the button, or a card without a number) moves one line. */
const CHARGE_MOVE_COPY = chargeMoveDescription('1');

/** Use the Charge distance printed on the card ("Charge 2") rather than 1. */
export function describeChargeRule(line: string): StatusInfo | undefined {
  const distance = /\bCharge (\d+)\b/.exec(line)?.[1];
  if (distance === undefined) return;
  return { label: 'Charge', description: chargeMoveDescription(distance) };
}

export const GLOSSARY: Readonly<Record<string, GlossaryEntry>> =
  // Later entries win a shared label: the movement Charge replaces the
  // keyword Charge, as before.
  Object.fromEntries(
    [
      // Boss passives (Vigor, Anchored) sit with Unit Statuses. Listed
      // first, so a keyword of the same name (Longrange) wins its label.
      ...Object.values(PASSIVE_INFO).map(
        (info): GlossaryEntry => ({ ...info, category: 'status', group: 'unit' })
      ),
      ...(Object.keys(STATUS_INFO) as (StatusId | 'guard')[]).filter(id => id !== 'scramble').map(
        (id): GlossaryEntry => ({
          ...STATUS_INFO[id],
          category: 'status',
          group: statusGroupOf(id),
        })
      ),
      ...inCategory('keyword', [
        ...Object.values(KEYWORD_INFO),
        DESTROY_INFO,
        STUN_INFO,
        DAMAGE_INFO,
        HEAL_INFO,
        DRAW_INFO,
        TURN_INFO,
        HIT_INFO,
        RANDOM_INFO,
        CURSE_ROLL_INFO,
        TARGET_INFO,
        { label: 'Charge', description: CHARGE_MOVE_COPY },
        { label: 'Movement', description: 'Movement cards, and the basic Charge and Backstep actions.\n' + MOVE_BUTTON_COST_COPY },
        { label: 'Forward', description: 'Move this many lines closer.' },
        // DOUBLE DAMAGE (Sam, 2026-12-07): lasts as long as the Momentum it rides on.
        { label: 'Double Damage', description: 'Doubles **all** damage you deal while this **Momentum** lasts, on top of Momentum\'s **Melee** bonus.\nEnds when a **Melee** card spends Momentum or your turn ends.' },
        { label: 'Back', description: 'Move this many lines farther away.' },
        { label: 'Energy', description: 'Gain this much energy immediately to spend on cards or movement.' },
        IMBUE_INFO,
        SUMMON_INFO,
        TRIGGER_INFO,
        REPAIR_INFO,
        TRAP_INFO,
        { label: 'Keen', description: 'The imbued card deals this much more **Damage** per hit.' },
        RETURN_INFO,
        RELOAD_INFO,
        CONSUME_INFO,
        INTERCEPT_INFO,
        CLEANSE_INFO,
        DISPEL_INFO,
        ACCELERATE_INFO,
        DISRUPT_INFO,
        DISPLACEMENT_INFO,
        SHUFFLE_INFO,
        SHUFFLE_ALL_INFO,
        PULL_INFO,
        KNOCKBACK_INFO,
        PUSH_INFO,
        HOMING_INFO,
      ]),
      ...inCategory('condition', [COST_PER_KILL_INFO]),
      ...inCategory('modifier', [
        ON_DEATH_INFO,
        THIS_TURN_INFO,
        RANDOMLY_INFO,
        BASH_INFO,
        ALL_RANDOMLY_INFO,
        ALL_TARGETS_INFO,
        ALL_FRONTLINE_INFO,
        ALL_MELEE_INFO,
        { label: ROW_LABEL.front, description: FRONTLINE_TARGET_COPY },
      ]),
      ...inCategory('term', [ROW_INFO.back, ROW_INFO.horizon, IDEAL_RANGE_INFO, CLOSE_QUARTERS_INFO, OUT_OF_RANGE_INFO]),
    ].map((entry) => [entry.label, entry])
  );

/** How each keyword reads on a card. */
const KEYWORD_LABEL = (keyword: CardKeyword, pierceCount = DEFAULT_PIERCE_COUNT, channelTurns = 1): string =>
  keyword === 'extraHit' ? 'Hit +1'
    : keyword === 'piercing' ? `Piercing ${pierceCount}`
    : keyword === 'channel' ? `Channel ${channelTurns}`
    : keyword === 'randomAim' ? 'Randomly'
    : keyword === 'allEnemyAim' ? 'All Units'
    : KEYWORD_INFO[keyword].label;

/** Limited uses including any bonus granted by the player's traits. */
export const usesForCard = (cardId: CardId, attacker?: Pick<Combatant, 'skillPicks' | 'equipmentUsesCard' | 'equipmentBonusUses' | 'legacyAngelHeart'>) =>
  usesOf(cardId, bonusUsesOf(getCard(cardId).type, attacker?.skillPicks), attacker?.equipmentUsesCard === cardId || (attacker?.equipmentBonusUses?.[cardId] ?? 0) > 0 ? 1 : 0, attacker?.legacyAngelHeart);

const useLabel = (id: CardId): string => isFightUse(id) ? KEYWORD_INFO.fightUse.label : CARD_USE_INFO.label;

const remainingUses = (uses: number, usesSpent: number): number => Math.max(0, uses - usesSpent);

const useCountLabel = (cardId: CardId, usesSpent: number, attacker?: Combatant): string => {
  const uses = usesForCard(cardId, attacker);
  return uses === null ? '' : `${useLabel(cardId)} ${remainingUses(uses, usesSpent)}/${uses}`;
};

/** Explains the live remaining plays on this copy, including skill bonuses. */
export const describeCardUse = (
  cardId: CardId,
  usesSpent = 0,
  attacker?: Pick<Combatant, 'skillPicks' | 'legacyCombatSkills' | 'equipmentUsesCard' | 'equipmentBonusUses' | 'legacyStoryPolish' | 'runWideUses' | 'legacyAngelHeart'>
): StatusInfo | null => {
  const uses = usesForCard(cardId, attacker);
  if (uses === null) return null;
  const left = remainingUses(uses, usesSpent);
  // No live combatant (deck views, card inspection) means today's rule: Uses last the whole run.
  const runLimited = hasRunUses(cardId, attacker?.legacyStoryPolish, attacker ? attacker.runWideUses : true) || (attacker?.legacyCombatSkills && !getCard(cardId).fixedUses);
  return {
    label: useLabel(cardId),
    description: isFightUse(cardId)
      ? `**Remove** after **${left}** ${left === 1 ? 'play' : 'plays'} from your deck\nOnly for the current battle`
      : runLimited
      ? `**${left}** ${left === 1 ? 'play' : 'plays'} left this run\nThe final use **DESTROYS** this copy for **the run**.`
      : `**${left}** ${left === 1 ? 'play' : 'plays'} left this fight\nThe final use **DESTROYS** this copy for the fight.`,
  };
};

/**
 * What an imbue grants, as card text: "Hold" or "Poison 3". An effect
 * imbued on a card that hits more than once lands on every hit, so it
 * says so: "Poison 3 per hit".
 */
export const describeImbueGift = (
  gift: ImbueGift,
  cardDef: CardDef
): string => {
  if (gift.kind === 'keyword') return KEYWORD_LABEL(gift.keyword, gift.pierceCount, gift.channelTurns);
  if (gift.kind === 'damageTrade') return `Energy Cost -${gift.costReduction}\nDirect Damage -${100 - gift.damagePercent}%`;
  const gives = describeCardEffect(gift.effect, cardDef);
  if (gift.effect.kind === 'buff' && gift.effect.buff === 'retaliate' && gift.effect.retaliateWith)
    return gives + ' ↳ ' + STATUS_INFO[gift.effect.retaliateWith].label;
  if (gift.effect.kind === 'fatigue' || gift.effect.kind === 'strained' || (gift.effect.kind === 'energy' && gift.effect.amount >= 3)) return gives;
  return hitsPerPlay(cardDef) > 1 ? `${gives} per hit` : gives;
};

/**
 * A short tag for an imbue, small enough for the badge on a card in
 * hand: "Hold", "Poison 3", "Cleanse 1", "+2 dmg".
 */
export const imbueTag = (gift: ImbueGift): string => {
  if (gift.kind === 'keyword') return KEYWORD_LABEL(gift.keyword, gift.pierceCount, gift.channelTurns);
  if (gift.kind === 'damageTrade') return `Energy Cost -${gift.costReduction}`;
  const { effect } = gift;
  switch (effect.kind) {
    case 'damage':
      return `+${effect.amount} dmg`;
    case 'hex':
    case 'poison':
    case 'burn':
    case 'frost':
    case 'bleed':
    case 'shock':
    case 'vex':
    case 'weaken':
    case 'guard':
    case 'wrath':
      return `${STATUS_INFO[effect.kind].label} ${effect.amount}`;
    case 'buff':
      return `${STATUS_INFO[effect.buff].label}${buffAmountText(effect)}${effect.buff === 'retaliate' && effect.retaliateWith ? ': ' + STATUS_INFO[effect.retaliateWith].label : ''}`;
    case 'malaise':
      return `Malaise ${effect.amount}`;
    case 'pin':
      return `Pin ${effect.amount}`;
    case 'cloak':
      return `${STATUS_INFO.cloak.label} ${effect.amount}`;
    case 'enfeeble':
      return `Enfeeble ${tierNumeral(effect.times ?? 1)}`;
    case 'move':
    case 'brace':
    case 'rush':
    case 'armor':
      return `${STATUS_INFO[effect.kind].label} ${effect.amount}`;
    case 'reap':
      return 'Reap';
    case 'cleanse':
      return cleanseRule();
    case 'dispel':
      return `Dispel ${effect.amount}`;
    case 'disrupt':
      return `Unravel ${effect.amount}`;
    case 'protect':
      return `Protection ${tierNumeral(effect.tier ?? 1)}`;
    case 'draw':
      return `Draw ${effect.amount}`;
    case 'fatigue':
      return `Fatigue ${effect.amount}${durationSuffix(effect.thisTurn ? 'turn' : undefined)}`;
    case 'strained':
      return `Strained ${effect.amount}`;
    case 'energy':
      return effect.whenEmpty ? `+${effect.amount} energy at 0 energy` : `+${effect.amount} energy`;
    case 'manaWell':
      return `Mana Well ${effect.amount}`;
    case 'heal':
      return `Heal ${effect.amount}${effect.percentMaxHp ? '% HP' : ''}`;
  }
};


// --- STATUS LINES ---
/** Card effects that lay a status on heroes. */
type AppliedStatus = Extract<
  CardEffect,
  {
    kind:
      | 'hex'
      | 'poison'
      | 'burn'
      | 'frost'
      | 'shock'
      | 'bleed'
      | 'vex'
      | 'weaken';
  }
>;

/** A status laid on heroes, as its name and number: "Hex 2", "Hex ALL 4". */
const describeStatusLine = (
  effect: AppliedStatus,
  attacker?: Combatant,
  target?: HeroUnit
): string => {
  const amount = attacker
    ? effect.kind === 'burn' && effect.self ? elementalStacks(effect.amount, 'burn', attacker)
      : afflictionAmount(effect.amount, attacker, effect.kind, target)
    : effect.amount;
  return `${STATUS_INFO[effect.kind].label}${areaWord(effect.target)} ${amount}`;
};

/** True for an effect kind that lays an affliction (Burn, Hex ...). */
const isAfflictionKind = (kind: CardEffect['kind']): boolean =>
  kind in STATUS_IS_AFFLICTION && STATUS_IS_AFFLICTION[kind as StatusId];

/** The line for what a card's element lays on each hit, if anything. */
const elementLines = (cardDef: CardDef, attacker?: Combatant): string[] => {
  const onHit = cardElementOnHit(cardDef);
  if (!onHit || hitsPerPlay(cardDef) === 0) return [];
  const { label } = STATUS_INFO[onHit.status];
  return [`${label} ${elementalStacks(onHit.amount + equipmentValue(attacker?.equipment, onHit.status) + (attacker ? scornBonus(attacker, onHit.status) : 0), onHit.status, attacker)}`];
};

/** True when the effect is given to another card (Last Rites' Remove). */
const isGift = (effect: CardEffect): boolean => effect.kind === 'imbue';

/**
 * Effects in reading order: whatever an Imbue card gives another card
 * reads last (Sam), under the card's own actions.
 */
const actionOrder = (effects: readonly CardEffect[]): CardEffect[] => [
  ...effects.filter((effect) => !isGift(effect)),
  ...effects.filter(isGift),
];

/** Reap's unaimed hint: what its damage scales with. */
const reapHintLine = (multiplier: number): string => `(${multiplier}x target's Hex)`;

/**
 * A card's rules lines: Target N, then its effects (its type shows
 * reach). Its keywords are left out: on screen they are
 * badges (see describeCard for the full text).
 */
// Random multi-hit cards that print "Target N" instead of "Hit N" (one arrow or bolt per pick).
const RANDOM_TARGET_CARDS: ReadonlySet<CardId> = new Set<CardId>(['nightshadeDance', 'arcaneCascade', 'volley']);

export const describeCardRules = (
  cardId: CardId,
  attacker?: Combatant,
  target?: HeroUnit,
  imbues: readonly Imbue[] = [],
  liveX?: number,
): string[] => {
  const cardDef = cardForCombat(cardId, attacker?.legacyEnergyAccuracy, attacker?.legacyCardTuning, attacker?.legacyScytheEbb, attacker?.legacyAngelHeart, attacker?.legacyWhisperblade, attacker?.legacyFollowUp, attacker?.legacyBash, attacker?.legacyThinCut, attacker?.legacyRushNightshade, attacker?.legacyVeilbreaker, attacker?.legacyRuinShelter);
  // Imbued damage reads inside the card's own Damage number (8 -> 13).
  const gifts = imbuedEffects(imbues);
  const { own } = foldImbuedDamage(equipmentPrintedEffects(cardDef, attacker), gifts, cardHasKeyword(cardId, imbues, 'extraHit'));
  const guardRepeats = guardApplications(cardDef, gifts);
  // A hit limit replaces the printed hit count; Volley is still applied by combat.
  const isHitLimited = (attacker?.statuses.hitLimit ?? 0) > 0;
  const hitsOf = (hits: number) => volleyHitsOf(isHitLimited ? 1 : hits, cardDef.type, attacker);
  const damageEffects = own.filter(effect => effect.kind === 'damage');
  const trailingHitLines: string[] = [];
  const isRampage = cardHasKeyword(cardId, imbues, 'rampage');
  const ignoresProtection = piercingCountOf(cardId, imbues) > 0 || cardHasKeyword(cardId, imbues, 'penetrate');
  let previewTarget = target;
  const lines = actionOrder(own).flatMap((effect) => {
    // Do not predict which random buff Dispel removes. Only drop Protection
    // from the preview when the early Dispel is guaranteed to remove it.
    if (effect.kind === 'dispel' && previewTarget?.statuses.protection &&
        effect.amount >= dispellableBuffsOf(previewTarget, getHero(previewTarget.heroId).armor ?? 0).length)
      previewTarget = { ...previewTarget, statuses: { ...previewTarget.statuses, protection: 0 } };
    if (effect.kind === 'buff' && effect.buff === 'sharpshooter') return sharpshooterLines(effect.amount);
    if (effect.kind === 'buff' && effect.perActiveChannel) return [STATUS_INFO[effect.buff].label + ' ' + (liveX === undefined ? 'X' : liveX * effect.amount), '↳ Per Active Channel'];
    if (effect.kind === 'buff') {
      const grant = BUFF_KEYWORDS.find(entry => entry.buff === effect.buff);
      if (grant?.type === 'melee') {
        const enchant = cardDef.keywords.includes('enchant');
        return [
          enchant ? KEYWORD_INFO.enchant.label + ':' : IMBUE_INFO.label,
          (enchant ? '& ' : '') + KEYWORD_LABEL(grant.keyword),
          ALL_MELEE_INFO.label,
        ];
      }
    }
    const line = describeCardEffect(
      effect,
      cardDef,
      attacker,
      previewTarget,
      isRampage,
      guardRepeats,
      ignoresProtection,
      imbueDamageTrade(imbues)?.damagePercent,
    );
    if (cardDef.laneSplitPull && effect.kind === 'pull') return [line, '↳ Midline'];
    if (cardDef.laneSplitPull && effect.kind === 'damage') return [line, '↳ Frontline'];
    if (effect.kind === 'burn' && effect.self) return [`Burn ${effect.amount}`, '& Self'];
    if (effect.kind === 'buff' && effect.buff === 'retaliate' && effect.retaliateWith)
      return [line, '& ' + STATUS_INFO[effect.retaliateWith].label];
    if (effect.kind === 'buff' && effect.buff === 'thorns' && effect.inflictsBleed) return [line, '& Bleed'];
    if (effect.kind === 'disrupt' && effect.target === 'all' && own.some(entry => entry.kind === 'shuffle' && entry.target === 'all'))
      return [line.replace(/ ALL$/, ''), 'All units'];
    if (effect.kind === 'disrupt' && (effect.hits ?? 1) > 1)
      return [line.replace(/ ALL$/, ''), `& Hit ${effect.hits}`, ...(effect.target === 'all' ? ['& ALL units'] : [])];
    if (effect.kind === 'displacement' && effect.disrupt !== undefined) {
      const disrupt = describeCardEffect({ kind: 'disrupt', amount: effect.disrupt, target: effect.target }, cardDef, attacker);
      return [disrupt, 'Randomly Move', `Hit ${effect.amount}`];
    }
    if ((effect.kind === 'shock' || effect.kind === 'hex') && effect.target === 'random')
      return [line, `Target ${effect.hits ?? 1} ${RANDOMLY_INFO.label}`];
    if (effect.kind === 'random') {
      const damage = effect.baseDamage && describeCardEffect({ kind: 'damage', amount: effect.baseDamage, hits: 1, target: 'one' }, cardDef, attacker, target);
      return [...(damage ? [damage] : []), line, `Hit ${effect.hits}`];
    }
    if (effect.kind === 'protect' && effect.turns && !cardDef.lastingTurns) return [line, `Lasts ${effect.turns} ${effect.turns === 1 ? 'turn' : 'turns'}`];
    if (effect.kind === 'damage') {
      if (effect.healTargetMaxHpOnKill) return [line, 'On Kill: Heal target’s max HP'];
      const hits = hitsOf(effect.hits);
      if (effect.bash) {
        const bash = 'Bash ' + BASH_NUMERALS[effect.bash - 1];
        const rows = effect.amount === 0 ? [bash] : [line, bash];
        if (effect.amount === 0 && effect.target === 'all' && !cardDef.reach) rows.push('↳ Frontline Units');
        if (hits > 1) rows.push('Hit ' + hits);
        return rows;
      }
      if (effect.allRandomly) return [line, `Target ${hits}`, ALL_RANDOMLY_INFO.label];
      if (hits === 1 && effect.hits === 1) return effect.guardBonus
        ? [line, `${BASH_INFO.label} ${effect.guardBonus.percent}% Guard (max +${effect.guardBonus.max})`]
        : [line];
      const random = effect.target === 'random' ? ` ${RANDOMLY_INFO.label}` : '';
      const damageLine = random ? line.slice(0, -random.length) : line;
      const damageLines = effect.fromAfflictions ? [damageLine, '& Total Afflictions', ...(effect.consumeAfflictions ? ['Devour All Afflictions'] : [])] : [damageLine];
      const hitLabel = random && (cardDef.lastingTurns || cardDef.backlineOnly || cardDef.targetsAloft || RANDOM_TARGET_CARDS.has(cardId)) ? TARGET_INFO.label : HIT_INFO.label;
      const hitLine = `${hitLabel} ${hits}${random}`;
      if (damageEffects.length > 1) return [...damageLines, hitLine];
      trailingHitLines.push(hitLine);
      return damageLines;
    }
    if (cardId === 'keenEdge' && effect.kind === 'imbue' && effect.gift.kind === 'effect' && effect.gift.effect.kind === 'damage')
      return ['Damage +' + effect.gift.effect.amount, '↳ For Single Targets'];
    if (effect.kind === 'imbue' && effect.gift.kind === 'damageTrade') return describeImbueGift(effect.gift, cardDef).split('\n');
    // LIVE TOTAL: Protection Barrier prints Guard per Channel outside a fight, the scaled total inside one.
    if (effect.kind === 'guard' && effect.perActiveChannel)
      return ['Guard ' + (liveX === undefined ? effect.amount : attacker ? fortifiedGuardAmount(attacker, guardAmount(liveX * effect.amount, attacker, guardRepeats)) : liveX * effect.amount), '↳ Per Active Channel'];
    // LIVE X: in a fight, Dark Surge shows the Energy your active Channels pay right now.
    if (effect.kind === 'energy' && effect.perActiveChannel) return [liveX === undefined ? 'Energy X' : 'Energy ' + liveX * effect.amount, '↳ Per Active Channel'];
    if (effect.kind === 'burn' && effect.recastBurn)
      return ['Devour All Burn', `Burn ${liveX === undefined ? 'X' : elementalStacks(liveX, 'burn', attacker)}`, '& Total Burn'];
    if (effect.kind === 'reap' && (cardId === 'reap' || cardId === 'forceReap'))
      return [previewTarget ? line : 'Damage X', `& ${effect.multiplier}x Hex`];
    if (effect.kind === 'reap' && effect.consumeBleed && cardId === 'crimsonSever')
      return [previewTarget ? line : 'Damage X', `& ${effect.multiplier}x Bleed`, 'Devour Bleed'];
    if (effect.kind === 'consumeHex') return [line, '↳ Heal per stack'];
    if (effect.kind === 'reap' && !target) return [line, effect.consumeBleed ? effect.multiplier + ' damage per stack' : reapHintLine(effect.multiplier)];
    return [line];
  });
  if (cardDef.lastingAfflictionDamagePercent) lines.push('+' + cardDef.lastingAfflictionDamagePercent + '% Affliction Damage');
  if (cardDef.requiredKillsInOneHit) lines.unshift(`Kill ${cardDef.requiredKillsInOneHit} in one blow this fight`);


  const targetLine = cardDef.targets > 1 && !own.some(effect => effect.kind === 'shuffle') ? [`${TARGET_INFO.label} ${cardDef.targets}`] : [];
  if (equipmentValue(attacker?.equipment, 'stormRosary') && cardDef.effects.some(effect => effect.kind === 'shock')) lines.push('Chain: choose an adjacent enemy; choose the primary again to skip.');
  const costs = [

    ...(cardDef.hpCost ? [`Pay ${cardDef.hpCost} HP`] : []),
    ...(cardDef.hpCostPercent ? [`Pay ${cardDef.hpCostPercent}% Max HP`] : []),
  ];
  const momentum = cardDef.momentumBonus ? [describeCardEffect(cardDef.momentumBonus, cardDef, attacker), 'If Momentum'] : [];
  const targetedEffects = cardDef.lastingTurns ? [...lines, ...targetLine] : [...targetLine, ...lines];
  const rules = [...costs, ...targetedEffects, ...elementLines(cardDef, attacker), ...trailingHitLines, ...momentum];
  if (cardDef.costReductionPerKill) {
    const inFight = usesFightKillDiscount(cardId, attacker?.legacyRushNightshade);
    rules.push(`-${cardDef.costReductionPerKill} cost per kill` + (inFight ? ' this fight' : ''));
    if (!inFight) rules.push(THIS_TURN_INFO.label);
  }
  const hasDamage = damageEffects.length > 0;
  const scopes = new Set(own.flatMap(effect => {
    if (!('target' in effect) || !effect.target) return [];
    // On-hit afflictions follow their attack, not an independent target.
    if (hasDamage && isAfflictionKind(effect.kind)) return [];
    return [effect.target];
  }));
  if (damageEffects.some(effect => effect.allRandomly))
    return rules.map(line => line.replace(/ ALL(?=\s|$)/, ''));
  if (scopes.size > 1 || own.some(effect => effect.kind === 'shuffle')) return rules;
  const frontlineSuffix = ` to ${ROW_LABEL.front}`;
  if (rules.some(line => line.endsWith(frontlineSuffix))) {
    return [...rules.map(line => line.endsWith(frontlineSuffix) ? line.slice(0, -frontlineSuffix.length) : line), cardId === 'cycloneCleave' ? ALL_FRONTLINE_INFO.label : ROW_LABEL.front];
  }
  const modifier = rules.some(line => /\bALL\b/.test(line)) ? 'ALL'
    : (!cardDef.keywords.includes('penetrate') || cardDef.targetsAloft || cardId === 'nightshadeDance') && rules.some(line => line.endsWith(` ${RANDOMLY_INFO.label}`)) ? RANDOMLY_INFO.label
    : undefined;
  return modifier ? [...rules.map(line => line.replace(` ${modifier}`, '')), modifier === 'ALL' ? ALL_TARGETS_INFO.label : modifier] : rules;
};

/**
 * All text lines for a card, terse "Name N" lines ("Target 2",
 * "Damage 5", "Hex 1"), then its keywords together on one last line
 * ("Hold", or "Hold, Piercing").
 */
/** CARD FACE: put delayed Fatigue below Channel as a follow-up. */
export const describeCard = (
  cardId: CardId,
  attacker?: Combatant,
  target?: HeroUnit,
  usesSpent = 0,
  imbues: readonly Imbue[] = [],
  repeatRemaining?: number,
  liveX?: number,
): string[] => {
  const lines = describeCardFace(cardId, attacker, target, usesSpent, imbues, repeatRemaining, liveX);
  const { castFatigue, releaseFatigue } = getCard(cardId);
  if (releaseFatigue) return [...lines, `↳ After Fatigue ${releaseFatigue}`];
  return castFatigue ? [...lines, `Fatigue ${castFatigue}`] : lines;
};

/** These three allies use HP instead of a Trigger count. */
const summonUsesHpOnly = (object: FieldObject['kind']): boolean =>
  object === 'kilnWitness' || object === 'sedgeSaint' || object === 'shadeclutch';

const summonTriggerRow = (object: FieldObject['kind'], attacker?: Combatant): string[] =>
  summonUsesHpOnly(object) ? [] : [`${TRIGGER_INFO.label} ${summonStartingTrigger(object, attacker)}`];

/** Live stats behind the compact Summon N keyword. Traps have their own rules. */
export const describeCardSummon = (cardDef: CardDef, attacker?: Combatant): StatusInfo | undefined => {
  const summon = placeEffectOf(cardDef);
  if (!summon) return;
  const { object, count } = summon;
  const item = FIELD_OBJECTS[object];
  if ('onEntry' in item) return;
  const hp = frostSummonMaxHp(object, attacker)
    ?? (summonUsesHpOnly(object) ? item.triggerHits : undefined);
  const stats: string[] = [];
  if (hp !== undefined) stats.push(`HP ${hp}`);
  stats.push(...summonTriggerRow(object, attacker));
  const damage = fieldObjectDamage(object, attacker);
  const frost = fieldFrostOnHit(object, attacker);
  const bomb = placedBombOf(object);
  if (bomb) {
    const status = bomb.status[0]!.toUpperCase() + bomb.status.slice(1);
    stats.push(`At 0 Trigger: ${damage > 0 ? `Damage ${damage} and ` : ''}${status} ${elementalStacks(bomb.stacks, bomb.status, attacker)} ${bomb.onDeath.target === 'line' ? 'on its line' : 'nearby'}`);
  } else if ('onDeath' in item && item.onDeath) {
    const blast = 'frost' in item ? ` and Frost ${elementalStacks(item.frost, 'frost', attacker)}` : '';
    stats.push(`At 0 Trigger: Damage ${damage}${blast} ${item.onDeath.target === 'line' ? 'on its line' : 'nearby'}`);
  } else if ('turnAttack' in item && damage > 0) {
    const type = object === 'colossus' ? 'Blunt ' : frostSummonUsesMagic(object, attacker) ? 'Magic ' : '';
    stats.push(`${type}Damage ${damage} per attack`);
  }
  if (frost > 0) stats.push(`Frost ${frost} ${damage > 0 ? 'per hit' : 'to nearby enemies'}`);
  if ('burn' in item && 'turnAttack' in item) stats.push(`Burn ${elementalStacks(item.burn, 'burn', attacker)} per hit`);
  if ('allyHealPercent' in item) stats.push(`Heals allies for ${item.allyHealPercent}% max HP per hit`);
  if ('firstHitPoison' in item) stats.push(`Poison ${item.firstHitPoison} on its first hit`);
  if ('firstHitDisrupt' in item) stats.push(`Guard 8 on summon`, `Disrupt ${item.firstHitDisrupt} on its first attack`);
  if ('fixedGuard' in item) stats.push(`Guard ${item.fixedGuard} each turn`);
  if ('lifetime' in item) stats.push(`Lasts ${item.lifetime} turns`);
  if ('triggeredGuard' in item) stats.push(`Guard ${fieldTriggeredGuard(object, attacker)} per Trigger`);
  if ('interceptsRange' in item) stats.push('Intercepts ranged attacks');
  if ('supplyOnEmpty' in item) stats.push(`At 0 Trigger: Draw ${item.supplyOnEmpty.draw}, gain ${item.supplyOnEmpty.energy} Energy`);
  if ('wrathAura' in item) stats.push(`Wrath ${item.wrathAura} while active`);
  return { label: item.name, description: [...stats, count === 1 ? SUMMON_INFO.description : `Choose ${count} open Frontline tiles.`].join('\n') };
};

const describeCardFace = (
  cardId: CardId,
  attacker?: Combatant,
  target?: HeroUnit,
  usesSpent = 0,
  imbues: readonly Imbue[] = [],
  repeatRemaining?: number,
  liveX?: number,
): string[] => {
  const cardDef = cardForCombat(cardId, attacker?.legacyEnergyAccuracy, attacker?.legacyCardTuning, attacker?.legacyScytheEbb, attacker?.legacyAngelHeart, attacker?.legacyWhisperblade, attacker?.legacyFollowUp, attacker?.legacyBash, attacker?.legacyThinCut, attacker?.legacyRushNightshade, attacker?.legacyVeilbreaker, attacker?.legacyRuinShelter);
  const placement = placeEffectOf(cardDef);
  if (placement) {
    const item = FIELD_OBJECTS[placement.object];
    const uses = hasLimitedUses(cardId) ? [useCountLabel(cardId, usesSpent, attacker)] : [];
    const additional = cardDef.effects.filter(effect => effect.kind !== 'place').map(effect => describeCardEffect(effect, cardDef, attacker, target));
    if ('onEntry' in item) return [
      `${TRAP_INFO.label} ${item.triggerHits}`,
      'pin' in item.onEntry ? 'Pin ' + item.onEntry.pin : 'Damage ' + item.onEntry.damage + ('burn' in item.onEntry ? ' · Burn ' + item.onEntry.burn : ''), ...additional.map(rule => `& ${rule}`), ...uses,
    ];
    const wait = cardDef.waitTurns ? ['Wait ' + cardDef.waitTurns] : [];
    return [`${SUMMON_INFO.label} ${placement.count}`, ...summonTriggerRow(placement.object, attacker), ...additional.map(rule => `& ${rule}`), ...wait, ...uses];
  }
  const lines = describeCardRules(cardId, attacker, target, imbues, liveX);
  const aim = imbues.find(({ gift }) => gift.kind === 'keyword' && (gift.keyword === 'randomAim' || gift.keyword === 'allEnemyAim'));
  if (aim) lines.push(imbueTag(aim.gift));
  if (cardDef.repeatAfterPlay) {
    const remaining = repeatRemaining ?? cardDef.repeatAfterPlay.count;
    const { name } = cardDef.repeatAfterPlay;
    if (name !== 'Reload' || remaining > 0) lines.push(name + ' ' + remaining);
  }
  const tailKeywords = ['unique', 'remove'] as const;
  const hasWaitRemoval = cardDef.waitTurns && tailKeywords.every(keyword => cardDef.keywords.includes(keyword));
  const keywords = hasWaitRemoval
    ? [...cardDef.keywords.filter(keyword => keyword !== 'unique' && keyword !== 'remove'), ...tailKeywords]
    : cardDef.lastingTurns && cardDef.keywords.includes('exhaust')
      ? [...cardDef.keywords.filter(keyword => keyword !== 'exhaust'), 'exhaust' as const]
      : cardDef.keywords;
  const keywordLabels = keywords
    .filter(keyword => !(cardDef.type === 'imbue' && keyword === 'remove') && isKeywordOn(keyword) && !(keyword === 'enchant' && lines.some(line => line === KEYWORD_INFO.enchant.label || line === KEYWORD_INFO.enchant.label + ':')))
    .map((keyword) =>
      keyword === 'exhaust' || keyword === 'fightUse' ? useCountLabel(cardId, usesSpent, attacker)
        : keyword === 'lasting' ? `Lasting ${cardDef.lastingTurns}`
        : keyword === 'wait' ? `Wait ${cardDef.waitTurns}`
        : keyword === 'channel' ? `Channel ${cardDef.waitTurns}`
        : keyword === 'longRange' && cardId === 'sunspike' ? 'Longrange'
        : KEYWORD_LABEL(keyword, cardDef.pierceCount)
    );
  if (cardDef.type === 'imbue') return [...lines, ...(keywordLabels.length ? [keywordLabels.join(', ')] : []), DESTROY_INFO.label];
  if (cardDef.lastingTurns && keywordLabels.includes('Remove'))
    return [...lines, ...keywordLabels.filter(label => label !== 'Remove'), 'Remove'];
  if (cardDef.targetsAloft) return [...lines, cardDef.backlineOnly ? BACKLINE_ALOFT_LABEL : ALOFT_TARGET_LABEL, ...keywordLabels];
  if (cardDef.backlineOnly && lines.includes(RANDOMLY_INFO.label)) return [...lines, ROW_LABEL.horizon, ...keywordLabels];
  if (cardDef.backlineOnly) return [...lines, keywordLabels.slice(0, 2).join(', '), keywordLabels.slice(2).join(', '), ROW_LABEL.horizon].filter(Boolean);
  if (cardId === 'spiritBomb') return [...lines, 'Within 2 Tiles', keywordLabels.join(', ')];
  if (cardId === 'curaga') return [...lines, ...keywordLabels.filter(label => label !== 'Remove'), 'Remove'];
  const keywordLine = keywordLabels.join(', ');
  if (!keywordLine) return lines;
  if (cardId === 'fieldRation' && lines.length === 3) {
    const [gain, draw, recovery] = lines;
    return [`${gain} · ${draw}`, recovery!, keywordLine];
  }
  if (cardId === 'sinWrathEpic') return [...lines, ...keywordLabels.filter(label => label.startsWith('Lasting ')), ...keywordLabels.filter(label => !label.startsWith('Lasting '))];
  if (cardId === 'winterbindArrow' || cardId === 'nightshadeDance') return [...lines, keywordLine];
  if (cardDef.waitTurns && cardDef.effects[0]?.kind === 'charge' && lines.includes(ROW_LABEL.front)) return [...lines, keywordLine];
  // Keep Remove visible without forcing a fourth line onto the small card face.
  if (cardId === 'sharpshooter') {
    const duration = lines.findIndex(line => line.startsWith('Turn '));
    if (duration >= 0) {
      lines[duration] += ` · ${keywordLine}`;
      return lines;
    }
  }
  // An Imbue's scope follows the gift, before trailing card traits such as Remove.
  if (lines.includes(ALL_MELEE_INFO.label)) return [...lines, keywordLine];
  const isFooter = (line: string) => isCardModifier(line) || cardConditionOf(line) !== undefined;
  return [...lines.filter(line => !isFooter(line)), keywordLine, ...lines.filter(isFooter)];
};

export type CardDamagePenalty = {
  kind: 'range' | 'weaken' | 'enfeeble' | 'protection' | 'armor' | 'imbue' | 'other';
  label: string;
  percent: number;
  flat?: number;
};

/** Explain the modifiers already used by an aimed card preview; no combat changes. */
export function describeCardDamagePenalties(cardId: CardId, attacker?: Combatant, target?: HeroUnit, imbues: readonly Imbue[] = []): CardDamagePenalty[] {
  const card = cardForCombat(cardId, attacker?.legacyEnergyAccuracy, attacker?.legacyCardTuning, attacker?.legacyScytheEbb, attacker?.legacyAngelHeart, attacker?.legacyWhisperblade, attacker?.legacyFollowUp, attacker?.legacyBash, attacker?.legacyThinCut, attacker?.legacyRushNightshade, attacker?.legacyVeilbreaker, attacker?.legacyRuinShelter);
  const penalties: CardDamagePenalty[] = [];
  const add = (kind: CardDamagePenalty['kind'], label: string, multiplier: number) => {
    const percent = Math.round((1 - multiplier) * 100);
    if (percent > 0) penalties.push({ kind, label, percent });
  };
  const trade = imbueDamageTrade(imbues);
  if (trade) add('imbue', IMBUE_INFO.label, trade.damagePercent / 100);
  if (!target || !card.effects.some(effect => effect.kind === 'damage' && effect.target === 'one')) return penalties;
  const range = playerRangeFactor(target, card, attacker?.skillPicks, attacker?.legacyRangeRules, attacker?.defensiveManeuvers);
  add('range', (combatRowOf(target) === 'front' ? CLOSE_QUARTERS_INFO : OUT_OF_RANGE_INFO).label, range);
  if (attacker?.statuses.weaken) add('weaken', STATUS_INFO.weaken.label, WEAKEN_DAMAGE_FACTOR);
  if (attacker?.statuses.enfeeble) add('enfeeble', STATUS_INFO.enfeeble.label, 1 - tierCut(attacker.statuses.enfeeble));
  const ignoresProtection = piercingCountOf(cardId, imbues) > 0 || cardHasKeyword(cardId, imbues, 'penetrate');
  const firstDamage = card.effects.findIndex(effect => effect.kind === 'damage');
  const dispelsProtection = card.effects.slice(0, firstDamage).some(effect => effect.kind === 'dispel' &&
    effect.amount >= dispellableBuffsOf(target, getHero(target.heroId).armor ?? 0).length);
  if (!ignoresProtection && !dispelsProtection) add('protection', STATUS_INFO.protection.label, 1 - protectionCut(target.statuses.protection));
  if (!ignoresProtection && hitsPerPlay(card) === 1 && (card.type === 'melee' || card.type === 'range') && armorOf(target) > 0)
    penalties.push({ kind: 'armor', label: STATUS_INFO.armor.label, percent: 0, flat: armorOf(target) });
  return penalties;
}

/** True when playing this card needs the player to pick a hero. */
export const cardNeedsTarget = (cardId: CardId): boolean =>
  targetRuleOf(cardId) !== 'none';

// --- HERO INTENTS ---
export type IntentKind =
  | 'attack'
  | 'range'
  | 'magic'
  | 'curse'
  | 'poison'
  | 'burn'
  | 'frost'
  | 'shock'
  | 'bleed'
  | 'weaken'
  | 'malaise'
  | 'pin'
  | 'fatigue'
  | 'scramble'
  | 'stun'
  | 'cloak'
  | 'guard'
  | 'brace'
  | 'buff'
  | 'hone'
  | 'protect'
  | 'heal'
  | 'cleanse'
  | 'dispel'
  | 'disrupt'
  | 'summon'
  | 'revive'
  | 'soar'
  | 'pullPlayer'
  | 'knockBack'
  | 'retreatSelf'
  | 'reflect'
  | 'thorns'
  | 'reload'
  | 'hold'
  | 'advance';

/** The intent chip for each way a hero attack can land. */
const ATTACK_INTENT: Record<HeroAttackType, IntentKind> = {
  melee: 'attack',
  range: 'range',
  magic: 'magic',
};
/** How each attack type reads in a tooltip. */
const ATTACK_NAME: Record<HeroAttackType, string> = {
  melee: 'Melee',
  range: 'Projectile',
  magic: 'Magic',
};
/**
 * One intent chip: `text` is just the number (the icon says what it
 * is); `label` spells it out for the tooltip. `isSignature` marks a
 * chip of the hero's signature move (drawn in gold).
 */
export type Intent = {
  kind: IntentKind;
  text: string;
  showValue?: true;
  label: string;
  isSignature?: boolean;
  hoverText?: string;
  hitChance?: number;
  rangePenalty?: 'distance' | 'close';
  disrupted?: true;
};

/** One intent chip for one effect of a hero's next move. */
const describeHeroEffect = (
  unit: HeroUnit,
  effect: HeroEffect,
  debuffBonus = 0,
  player?: Combatant
): Intent => {
  const power = heroSupportOutput(unit, effect)?.amount ?? 0;
  const toWhom = (who: 'self' | 'allies') =>
    who === 'allies' ? ' to every hero' : '';
  // ALL on the chip, like a card's "Damage ALL": it lands on every hero.
  const allTag = (who: 'self' | 'allies') => (who === 'allies' ? 'ALL ' : '');
  switch (effect.kind) {
    case 'stoneSleep':
      return { kind: 'guard', text: String(power), label:
        'Gain ' + power + ' Guard (' + Math.round(effect.currentHpFraction * 100) + '% of Current HP).\nLasting ' + effect.pulses + ': repeats at the start of his next ' + (effect.pulses - 1) + ' turns.' };
    case 'absorbPain':
      return { kind: 'guard', text: String(power), label: 'Gain ' + power + ' Guard.\nGuard equals twice the HP lost this turn.' };
    case 'basaltLayer':
      return { kind: 'guard', text: String(power), label: 'Gain ' + power + ' Guard for 1 turn.\nGuard equals half his missing HP plus HP lost this turn.' };
    case 'armor':
      return effect.cap
        ? { kind: 'buff', text: String(power), label: 'Repair and raise Armor up to ' + power + '.' }
        : { kind: 'buff', text: '+' + power, label: 'Gain ' + power + ' Armor for the rest of the fight. Armor can stack without a cap.' };
    case 'stagSpendArmor':
      return { kind: 'buff', text: '½', label: 'Blunt damage starts at 17 + twice current effective Armor, then Iron Might applies. Spend half of current effective Armor (keeps ' + Math.floor(armorOf(unit) / 2) + ', rounded down).' };
    case 'brace':
      return { kind: 'brace', text: String(power), label: unit.heroId === YULAEL_BOSS_ID && power > 0 ? `Keeps her Guard for ${power === 1 ? 'one extra turn' : power + ' extra turns'}.` : 'Brace ' + power };
    case 'inertiaGather': {
      const amount = inertiaGuardGain(unit);
      return { kind: 'guard', text: String(amount), label: 'Gain ' + amount + ' Guard (twice the most HP lost in one player turn).\nShatter next turn.' };
    }
    case 'inertiaShatter': {
      const damage = inertiaShatterDamage(unit);
      const burn = inertiaShatterBurn(unit.guard, effect.burnPercent);
      return { kind: 'magic', text: String(damage), label: 'Deal ' + damage + ' Fire damage (twice remaining Guard, halved per lane back).\nBurn ' + burn + ' (' + effect.burnPercent + '% of Guard spent).\nKnockback ' + effect.knockback + '\nSpend all Guard.' };
    }
    case 'attack': {
      effect = { ...effect, hits: disruptedHitCount(effect.hits, unit) };
      const { type, perHit, original } = heroAttackOf(unit, effect, debuffBonus, player?.legacyRangeRules);
      const bypassRange = !!effect.longshot || hasLongRangePassive(unit);
      const outOfRange = isOutOfRangeShot(type, unit.row, bypassRange) && (player?.legacyRangeRules || type === 'range');
      const closeQuarters = !player?.legacyRangeRules && type === 'range' && unit.row === 'front';
      const weapon = effect.weapon ?? heroWeaponOf(unit.heroId);
      const projectile = type === 'range' ? rangedProjectileOf(weapon) : undefined;
      const damageName = effect.damageKind === 'burn' ? 'Burn'
        : projectile === 'arrow' ? 'Arrow'
        : projectile === 'bolt' ? 'Bolt'
        : type === 'melee' && weapon === 'blunt' ? 'Blunt'
        : type === 'melee' && weapon === 'sharp' ? 'Sharp' : ATTACK_NAME[type];
      const text = effect.hits > 1 ? `${perHit}×${effect.hits}` : `${perHit}`;
      const hoverText = effect.hits > 1 ? String(perHit * effect.hits) : undefined;
      if (effect.artusExecution) return { kind: ATTACK_INTENT[type], text, label: " Melee damage. Frontline only. Deals 50% of the King's missing HP." };
      const hitChance = player ? heroAttackHitChance(unit, effect, player) : 1;
      const diveRule = unit.rioHorizonDive && effect.damagePerHorizonPercent
        ? (player || isAloft(unit) ? '\nDistance from player: ' + (isAloft(unit) ? unit.unifiedAloft ? battleDistanceOf(unit) : Math.min(3, battleDistanceOf(unit)) : 0) : '') +
          '\n+' + effect.damagePerHorizonPercent + '% base damage per step of distance (max ' + (unit.unifiedAloft ? maxAloftDistanceOf(unit) : 3) + ').'
        : '';
      return markDisruptedIntent({
        kind: effect.damageKind ?? ATTACK_INTENT[type],
        text,
        ...(hoverText && { hoverText }),
        ...(hitChance < 1 && { hitChance }),
        ...(outOfRange && { rangePenalty: 'distance' as const }),
        ...(closeQuarters && { rangePenalty: 'close' as const }),
        label: `${damageName} Damage ${text}${effect.guardMultiplier === undefined ? '' : '\n' + effect.guardMultiplier + '× his current Guard' + (effect.currentHpDamageFraction ? ' + ' + Math.round(effect.currentHpDamageFraction * 100) + '% of his current HP.' : '.')}${effect.longshot ? '\n' + LONGRANGE_LABEL + ': ' + longRangeRule('enemy', false) : ''}${effect.isHoming ? '\nHoming: Cannot be dodged.' : ''}${type === 'melee' && effect.maxRange === 2 ? '\nReaches Frontline and Midline.' : ''}${effect.penetrates ? '\nPenetrate: Ignores Parry, Armor, Guard, Protection and Invincible.' : ''}${spendsBolt(unit, effect) ? '\nReloads next turn.' : ''}${diveRule}`,
      }, { original, amount: perHit });
    }
    case 'hex': {
      const amount = power;
      return { kind: 'curse', text: `${amount}`, label: `Hex ${amount}` };
    }
    case 'poison':
    case 'burn':
    case 'frost':
    case 'bleed':
    case 'shock': {
      const amount = power;
      const label = STATUS_INFO[effect.kind].label;
      return {
        kind: effect.kind,
        text: `${amount}`,
        label: `${label} ${amount}`,
      };
    }
    case 'weaken':
      return {
        kind: 'weaken',
        text: `${power}`,
        label: `Weaken ${power}`,
      };
    case 'malaise':
      return { kind: 'malaise', text: String(power), label: `Malaise ${power}\n${STATUS_INFO.malaise.description}` };
    case 'pin':
    case 'scramble':
      return { kind: effect.kind, text: String(power), label: `${STATUS_INFO[effect.kind].label} ${power}\n${STATUS_INFO[effect.kind].description}` };
    case 'fatigue': {
      const info = STATUS_INFO[effect.all ? 'fatigueAll' : 'fatigue'];
      return { kind: 'fatigue', text: effect.all ? `${power} ALL` : String(power), label: `${fatigueName({ ...effect, amount: power })}\n${info.description}` };
    }
    case 'cloak':
      return { kind: 'cloak', text: String(power), label: `${STATUS_INFO.cloak.label} ${power}\n${untargetableDescription(power)}` };
    case 'parry':
      return { kind: 'buff', showValue: true, text: String(power), label: `Parry ${power}\n${parryDescription(String(power))}` };
    case 'guard': {
      const amount = power;
      return {
        kind: 'guard',
        text: `${allTag(effect.who)}${amount}`,
        label: unit.heroId === YULAEL_BOSS_ID && effect.who === 'self' ? `Gains ${amount} Guard to absorb damage.` : `Guard ${amount}${toWhom(effect.who)}` + (effect.maxHpFraction === undefined ? '' : ` · ${Math.round(effect.maxHpFraction * 100)}% max HP`),
      };
    }
    case 'might':
      return {
        kind: 'buff',
        text: 'ALL +' + power,
        label: 'Might +' + power + ' to all allies. ' + STATUS_INFO.might.description + '. Does not stack with itself.',
      };
    case 'wrath':
      return {
        kind: 'buff',
        text: `${allTag(effect.who)}+${power}`,
        label: `Wrath +${power}${toWhom(effect.who)}`,
      };
    case 'hone':
      return { kind: 'hone', text: `+${power}`, label: `Hone +${power}\nIts Range attacks deal +${power} per hit for the rest of the fight.` };
    case 'heal': {
      const amount = power;
      return {
        kind: 'heal',
        text: `${allTag(effect.who)}${amount}`,
        label: `Heal ${amount}${toWhom(effect.who)}`,
      };
    }
    case 'protect': {
      if (!power) return { kind: 'protect', text: allTag(effect.who) + '0', label: 'Protection 0' + toWhom(effect.who) };
      if (effect.tier === DIVINE_PROTECTION_TIER || effect.tier === TIERED_MAX_TIER) {
        const turns = effect.turns ?? 1;
        return {
          kind: 'protect', text: effect.tier === DIVINE_PROTECTION_TIER ? 'VI' : tierNumeral(effect.tier),
          label: protectionIntentLabel(effect.tier, turns),
        };
      }
      const duration = effect.turns === undefined ? 'Until next turn' : effect.turns + ' turns';
      if (effect.who === 'allies') return {
        kind: 'protect', text: 'ALL', label: 'Protection · All allies\nAdds 1 tier · ' + duration + '.',
      };
      const rank = Math.min(TIERED_MAX_TIER, unit.statuses.protection + 1);
      return {
        kind: 'protect',
        text: '',
        label: unit.statuses.protection >= TIERED_MAX_TIER
          ? 'Protection\nAt cap. Does not refresh.'
          : protectionIntentLabel(rank, effect.turns ?? 1),
      };
    }
    case 'cleanse': {
      const amount = effect.amount ?? 1;
      return {
        kind: 'cleanse',
        text: effect.who === 'allies' ? 'ALL' : amount > 1 ? String(amount) : '',
        label: `Cleanse ${amount}: removes ${amount === 1 ? 'one random affliction' : amount + ' distinct random afflictions'} from ${effect.who === 'allies' ? 'each hero' : 'itself'}.`,
      };
    }
    case 'dispel':
      return { kind: 'dispel', text: String(effect.amount), label: `Dispel ${effect.amount}: removes ${effect.amount === 1 ? 'one random buff' : effect.amount + ' distinct random buffs'} from you.` };
    case 'disrupt':
      return { kind: 'disrupt', text: String(effect.amount), label: `Unravel ${effect.amount}: lowers one random buff or affliction by ${effect.amount}.` };
    case 'revive':
      return { kind: 'revive', text: '', label: 'Revives every fallen ally' };
    case 'concentratePower':
      return { kind: 'buff', text: String(YULAEL_CONCENTRATE_PARRY), showValue: true, label: `Gain Parry ${YULAEL_CONCENTRATE_PARRY}. Next turn: Cleanse ${YULAEL_CONCENTRATE_CLEANSE} first, then +${YULAEL_CONCENTRATE_ACTIONS} actions. Once per fight.` };
    case 'angelParry':
      return { kind: 'buff', text: String(YULAEL_PARRY_TURNS), showValue: true, label: `For ${YULAEL_PARRY_TURNS} turns: +${Math.round(100 * YULAEL_PARRY_DODGE)}% chance to dodge. If she dodges your attack, you take its damage instead. Once per fight.` };
    case 'rioTwinLightning':
      if (effect.small) return { kind: 'buff', text: String(RIO_LIGHTNING_LINGER_TURNS), showValue: true, label: 'Leaves two small seals for 3 turns. Each seal bolt applies Shock 2.' };
      if (unit.rioMidlinePhase) return { kind: 'buff', text: String(RIO_LIGHTNING_LINGER_TURNS), showValue: true, label: 'At half HP, casts from Midline. Seals last 3 turns, even after landing.' };
      if (unit.rioLingeringLightning) return { kind: 'buff', text: String(RIO_LIGHTNING_LINGER_TURNS), showValue: true, label: 'Casts only while airborne. The circles last for the next 3 turns, even after landing. Each landed hit applies Shock ' + RIO_LIGHTNING_SHOCK + ', alternating left then right.' };
      if (unit.rioAloftLightning) return { kind: 'buff', text: '', label: 'Creates two circles while airborne. Each landed hit applies Shock ' + RIO_LIGHTNING_SHOCK + ', starting on the left. The circles vanish on landing.' };
      return { kind: 'buff', text: String(RIO_LIGHTNING_TURNS), showValue: true, label: 'For the next two turns Rio attacks: each landed hit fires one bolt that applies Shock ' + RIO_LIGHTNING_SHOCK + '. Each attack starts on the left, then alternates.' };
    case 'soar':
      if (unit.unifiedAloft) {
        const height = effect.height === undefined ? aloftHeightOf(unit) : clampAloftHeight(effect.height);
        return { kind: 'soar', text: String(height), showValue: true,
          label: 'Aloft ' + height + ': adds ' + height + ' to the lane distance. Charge and Pull close the gap. Only Pull can ground it at distance 1.' };
      }
      return {
        kind: 'soar',
        text: '',
        label: unit.rioMidlineFlight ? 'Aloft: takes flight into Midline. Pull lowers it.'
          : unit.heroId === YULAEL_BOSS_ID ? 'Your melee attacks cannot reach her in the air.' : 'Aloft: flies to Horizon ' + ALOFT_HORIZON_LEVEL + '. Pull lowers it.',
      };
    case 'advanceSelf':
      return { kind: 'advance', text: String(effect.lines), label: effect.backlineOnly ? 'Charge ' + effect.lines + '\nBackline only.' : 'Charges up to ' + effect.lines + ' lanes toward you before striking' };
    case 'retreatSelf':
      return { kind: 'retreatSelf', text: String(effect.lines), label: unit.heroId === YULAEL_BOSS_ID ? `Steps back ${effect.lines} ${effect.lines === 1 ? 'row' : 'rows'}${effect.side ? ' and to the right if there’s room' : ''}.` : effect.fullDistance ? 'Backstep ' + effect.lines : 'Backstep ' + effect.lines + ' after attacking. Stops at Midline.' };
    case 'pullPlayer':
      return { kind: 'pullPlayer', text: String(effect.lines), label: `Pulls you closer by ${effect.lines} line${effect.lines === 1 ? '' : 's'}` };
    case 'knockBack':
      return {
        kind: 'knockBack',
        text: `${effect.lines}`,
        label: `Knocks you back ${effect.lines} line${effect.lines > 1 ? 's' : ''}`,
      };
    case 'angelBarrier':
      return { kind: 'protect', text: String(effect.amount), showValue: true,
        label: `Gain Invincible ${effect.amount}. Blocks the next ${effect.amount} damaging hits or status pulses. Once per fight.` };
    case 'demonBarrier':
      return { kind: 'protect', text: String(effect.amount), label: 'While Aloft, gains Invincible ' + effect.amount + '. Blocks all damage from the next ' + effect.amount + ' damaging attacks or status pulses.' };
    case 'ruthlessSun': {
      // This is a preview of the orb that is visibly held, not the upcoming tier.
      const tier = effect.stage === 3 ? effect.power : unit.ruthlessSunPower ?? effect.power;
      const amount = ruthlessSunBurn(tier);
      const burn = describeHeroEffect(unit, { kind: 'burn', amount }, debuffBonus, player);
      return { ...burn, showValue: true,
        label: effect.stage === 3
          ? 'Throws on his next turn. Burn ' + burn.text + '.' + (effect.ward ? ' Gains Invincible ' + effect.ward + '.' : '')
          : 'Form ' + tier + '. Burn ' + burn.text + ' when thrown.' };
    }
    case 'raptureWindup':
      return { kind: 'summon', text: '1', label: 'The seal fires next enemy turn.' };
    case 'apostlesGate':
      return { kind: 'summon', text: String(APOSTLES_GATE_COUNT), label: `${APOSTLES_SPEARS_PER_VOLLEY} holy spears after each of his next ${APOSTLES_GATE_VOLLEYS} attacks. ${APOSTLES_SPEAR_DAMAGE} Magic damage each.` };
    case 'heavenGates':
      return { kind: 'summon', text: String(HEAVEN_GATES_SIGIL_COUNT), label: `Aloft only. Opens ${HEAVEN_GATES_SIGIL_COUNT} gold sigils. After ${HEAVEN_GATES_DELAY} turns, ${HEAVEN_GATES_PROJECTILE_COUNT} firebolts each deal ${HEAVEN_GATES_MIN_DAMAGE}–${HEAVEN_GATES_MAX_DAMAGE} Fire damage and apply Burn ${HEAVEN_GATES_BURN_PER_HIT} on hit.` };
    case 'artusOrder': {
      const amount = heroOutput(unit, effect.amount).amount;
      const buff = { might: 'Might', invincible: 'Invincibility', move: 'Move', cleanse: 'Cleanse', guard: 'Guard' }[effect.buff];
      return { kind: effect.buff === 'guard' ? 'guard' : 'buff', text: String(amount), showValue: true,
        label: `${buff} ${amount} for Tyrell${effect.buff === 'might' ? ' for the rest of the fight.' : '.'}` };
    }
    case 'artusPriestAid': {
      const amount = heroOutput(unit, effect.amount).amount;
      if (effect.aid === 'reflect' || effect.aid === 'thorns') return {
        kind: effect.aid, text: String(amount), showValue: true,
        label: effect.aid === 'reflect'
          ? `Arturus gains Reflect ${amount}. Returns 50% of landed attack damage to the attacker. One charge per attack.`
          : `Arturus gains Thorns ${amount}. Returns ${amount} damage per landed or Parried hit for the fight.`,
      };
      const verb = { heal: '% max HP healed', cleanse: ' Cleanse', invincible: ' Invincibility', guard: ' Guard', selfInvincible: ' Invincibility' }[effect.aid];
      return { kind: effect.aid === 'heal' ? 'heal' : effect.aid === 'guard' ? 'guard' : 'buff', text: String(amount), showValue: true,
        label: `${amount}${verb} for ${effect.aid === 'selfInvincible' ? ARTUS_PRIEST_NAME : 'Arturus'}.` };
    }
    case 'artusRecovery':
      return { kind: 'heal', text: String(artusRecoveryHeal(unit)), label: 'Heal 5% max HP per turn. Lasting 5. Does not stack.' };
    case 'artusTakeover':
      return { kind: 'advance', text: '2', showValue: true, label: 'Charge 2 toward the player and gain Might 3. Triggers once when Tyrell falls.' };
    case 'summon':
      return {
        kind: 'summon',
        text: `${effect.count}`,
        label: effect.artusPriest
          ? `Summons ${ARTUS_PRIEST_NAME}, a Backline Officer, once at ${unit.artusEarlyLeo ? '50%' : '25%'} HP or less.`
          : `Summons ${effect.count} ${getHero(effect.heroId).name}${effect.count > 1 ? 's' : ''}${effect.onceAt ? ' (once per fight)' : ''}`,
      };
    case 'detonate':
      return {
        kind: 'shock',
        text: '',
        label: `Sets off your Shock now (${SHOCK_BURST_FACTOR}× stacks)`,
      };
  }
};

/** Preserve the zero and show what changed. */
function markDisruptedIntent(intent: Intent, output: { original: number; amount: number } | undefined): Intent {
  return output && output.amount < output.original
    ? { ...intent, disrupted: true, label: intent.label + '\nDisrupt: ' + output.original + ' to ' + output.amount + '.' }
    : intent;
}

/**
 * The extra chip for an attack that lays an affliction on every hit
 * (Thunder Talons: Shock 6 ×3). None for other effects.
 */
const perHitIntents = (unit: HeroUnit, effect: HeroEffect): Intent[] => {
  if (effect.kind !== 'attack') return [];
  return (effect.perHit ?? []).flatMap(proc => {
    const { status } = proc;
    const output = heroProcOutput(unit, proc);
    const scaled = output.amount;
    if (scaled <= 0) return [];
    const hits = effect.hits;
    const intentKind: IntentKind = status === 'hex' ? 'curse' : status;
    return [markDisruptedIntent({
      kind: intentKind,
      text: hits > 1 ? `${scaled}×${hits}` : `${scaled}`,
      label: `${STATUS_INFO[status].label} ${scaled} on every hit`,
    }, output)];
  });
};

/** The chip for a hero with no move it can make from where it stands. */
const ADVANCE_INTENT: Intent = {
  kind: 'advance',
  text: '',
  label: 'Steps one line nearer',
};

/**
 * One move a hero will make: its name, whether it is the hero's
 * signature, and one chip per effect. The view draws a move as ONE
 * action (a hero with two actions a turn, a boss, shows two), so a
 * move with two effects (Guard and Wrath) never reads as two actions.
 */
export type MoveIntent = {
  name: string;
  isSignature: boolean;
  /** Highlights staged signature moves without changing their combat/showcase cues. */
  signatureAppearance?: true;
  intents: Intent[];
};

/** A signature keeps the same presentation through setup, windup and impact. */
export const hasSignatureIntent = (move: MoveIntent): boolean => move.isSignature || move.signatureAppearance === true;

/** The chips for one move: one per effect, in order. */
/**
 * A mounted charge (Mammoth Rider, cavalry) gains Momentum as it advances,
 * before its melee strike lands, so the chip must count it too. A pinned
 * rider cannot charge and gains none.
 */
const withChargeMomentum = (unit: HeroUnit, heroMove: HeroMove): HeroUnit => {
  const charge = heroMove.effects.findIndex(effect => effect.kind === 'advanceSelf' && effect.mountedCharge);
  const strikes = heroMove.effects.slice(charge + 1).some(effect => effect.kind === 'attack' && effect.type === 'melee');
  if (charge < 0 || !strikes || isPinned(unit)) return unit;
  return { ...unit, statuses: { ...unit.statuses, momentum: unit.statuses.momentum > 0 ? 2 : 1 } };
};

const describeMove = (
  moving: HeroUnit,
  heroMove: HeroMove,
  debuffBonus = 0,
  player?: Combatant
): MoveIntent => {
  const unit = withChargeMomentum(moving, heroMove);
  const windup = heroMove.name === ARTUS_EXECUTION_WINDUP.name
    ? "Raises his sword. King's Execution hits the Frontline next turn for 50% of his missing HP. Move back to avoid it."
    : approvedRosterWindup(unit.heroId, heroMove.name);
  const traitNote = newRosterTraitNote(unit, heroMove.name);
  const signatureAppearance = heroMove.signatureCombo !== undefined || heroMove.name === RUTHLESS_SUN ||
    (unit.heroId === WINTERFALL_BOSS_ID && heroMove.name === STAG_WINDUP) ||
    (unit.heroId === 'holyKing' && (heroMove.name === ARTUS_EXECUTION_WINDUP.name || heroMove.name === ARTUS_EXECUTION.name));
  return {
    name: heroMove.name,
    isSignature: heroMove.isSignature ?? false,
    ...(signatureAppearance && { signatureAppearance: true as const }),
    intents: [
      ...(windup ? [{ kind: 'hold' as const, text: '', label: windup }] : []),
      ...(traitNote ? [{ kind: 'hold' as const, text: '', label: traitNote }] : []),
      ...(heroMove.name === 'Blade Fan'
        ? [{ kind: 'hold' as const, text: '', label: 'Marks your current lane. Move forward or back before Sixfold Verdict; Cloak and Aloft alone do not evade it.' }] : []),
      ...(heroMove.name === 'Wind Up'
        ? [{ kind: 'hold' as const, text: '', label: 'Prepares Pinning Bolt for the next enemy turn.' }] : []),
      ...(heroMove.signatureCombo === 'setup' && heroMove.name === 'Hunting Call'
        ? [{ kind: 'hold' as const, text: '', label: 'Marks the lane where Hunting Call leaves you. Change lanes before Pack Ambush.' }] : []),
      ...(heroMove.signatureCombo === 'setup' && heroMove.name === 'Snare' && !unit.rangerRework
        ? [{ kind: 'hold' as const, text: '', label: 'Ranged attacks deal +2 per hit while this mark lasts. Cleanse it or defeat the Ranger.' }] : []),
      ...(heroMove.signatureCombo === 'payoff' && heroMove.effects.length === 0
        ? [{ kind: 'hold' as const, text: '', label: 'The follow-up cannot reach you.' }] : []),
      ...((heroMove.name === 'Reload' || isApprovedRosterReload(unit.heroId, heroMove.name)) && !heroMove.effects.some(effect => effect.kind === 'attack')
        ? [{ kind: 'reload' as const, text: '', label: 'Reloading. No attack this turn.' }] : []),
      ...(unit.heroId === WINTERFALL_BOSS_ID && heroMove.name === STAG_LOCK
        ? [{ kind: 'hold' as const, text: '', label: 'Guard equals 8 + twice current effective Armor before repairs. Readies Antler Clamp next turn.' + (unit.legacyStagArmorBreak || unit.legacyArmorBreak ? ' Break his Armor to stun him and cancel it.' : '') }] : []),
      ...(unit.heroId === WINTERFALL_BOSS_ID && heroMove.name === STAG_CLAMP && heroMove.effects.length > 0
        ? [{ kind: 'hold' as const, text: '', label: unit.legacyArmorBreak ? 'Follow-up from Lock the Plates. Pins on hit; move out of melee range to avoid it.' : 'Follow-up from Lock the Plates. Pins and applies Frost equal to current effective Armor on hit; move out of melee range to avoid it.' }] : []),
      ...(unit.heroId === YULAEL_BOSS_ID && heroMove.effects.length > 0
        ? (heroMove.name === YULAEL_WARD
            ? [{ kind: 'hold' as const, text: '', label: 'She strikes up close next turn. Step back to avoid it.' }]
            : heroMove.name === YULAEL_ASCENT
              ? [{ kind: 'hold' as const, text: '', label: (heroMove.yulaelBank ? `Flies ${heroMove.yulaelBank}.` : 'Takes flight.') + ' If still in the air next turn, she casts two spells, then lands.' }]
              : []) : []),
      ...(heroMove.name === YULAEL_BACKSTEP && heroMove.effects.length
        ? [...(heroMove.yulaelBank ? [{ kind: 'hold' as const, text: '', label: `Moves ${heroMove.yulaelBank} as she steps back.` }] : []),
          { kind: 'buff' as const, text: '+' + Math.round(100 * YULAEL_STARSTEP_DODGE) + '%', showValue: true as const,
            label: `If she moves, she has +${Math.round(100 * YULAEL_STARSTEP_DODGE)}% chance to dodge on your next turn.` }] : []),
      ...((heroMove.name === YULAEL_DIVE || heroMove.name === YULAEL_RAY) && heroMove.yulaelBank
        ? [{ kind: 'hold' as const, text: '', label: `Flies ${heroMove.yulaelBank} as she casts.` }] : []),
      ...(heroMove.name === YULAEL_CHARGE && heroMove.effects.length
        ? [{ kind: 'hold' as const, text: '', label: 'If she cannot get close enough to strike, she casts a spell instead.' }] : []),
      ...(unit.heroId === YULAEL_BOSS_ID && !heroMove.effects.length
        ? [{ kind: 'hold' as const, text: '', label: heroMove.name === YULAEL_VERDICT ? 'You stepped out of reach.' : heroMove.name === YULAEL_BACKSTEP ? 'She cannot move back.' : 'Out of reach.' }] : []),
    ...(unit.heroId === WINTERFALL_BOSS_ID && heroMove.name === STAG_WINDUP
        ? [{ kind: 'hold' as const, text: '', label: 'Avalanche Slam next turn. Move out of melee range to avoid it.' }] : []),
      ...(unit.heroId === WINTERFALL_BOSS_ID && heroMove.effects.length === 0
        ? [{ kind: 'hold' as const, text: '', label: (heroMove.name === STAG_SLAM || heroMove.name === STAG_IRON_AVALANCHE) ? 'You escaped the slam.' : 'Out of reach.' }] : []),
      ...(heroMove.name === OBSTACLE_IDLE_NAME && heroMove.effects.length === 0
        ? [{ kind: 'hold' as const, text: '', label: 'An obstacle. It never acts, it only shelters the units behind it.' }] : []),
      ...foldPerHitAfflictions(heroMove.effects)
      .flatMap((effect) => heroMove.name === RUTHLESS_SUN && effect.kind === 'burn' ? [] : [
        markDisruptedIntent(describeHeroEffect(unit, effect.kind === 'attack' && heroMove.element ? { ...effect, element: heroMove.element } : effect, debuffBonus, player), heroSupportOutput(unit, effect)),
        ...perHitIntents(unit, effect),
      ])
      .map((intent) => ({
        ...intent,
        ...(heroMove.name === STAG_CLAMP && (intent.kind === 'frost' || intent.kind === 'pin') && { showValue: true as const }),
        ...(heroMove.isSignature ? { isSignature: true } : {}),
      })),
      ...(heroMove.signatureCombo === 'payoff' && heroMove.name === 'Pack Ambush'
        ? [{ kind: 'hold' as const, text: '', label: 'Avoid by changing lanes. Up to two other wolves in the Frontline join the attack.' }] : []),
      ...(heroMove.signatureCombo === 'payoff' && heroMove.name === 'Sixfold Verdict'
        ? [{ kind: 'hold' as const, text: '', label: 'Hits the marked lane, even through Cloak or Aloft. Change lanes to escape.' }] : []),
      ...(unit.approvedSignatureCombos && unit.heroId === 'dwarfCannon'
        ? [{ kind: 'hold' as const, text: '', label: 'Powder Backlash: on defeat, loose debris deals 8 Blunt damage to adjacent units on either side. Stay back to avoid it yourself.' }] : []),
    ],
  };
};

/** What a hero with no move it can make does: it steps up. */
const ADVANCE_MOVE: MoveIntent = {
  name: 'Advance',
  isSignature: false,
  intents: [ADVANCE_INTENT],
};

/**
 * ARRIVAL TURN: a fresh wave spends the heroes' first turn walking onto
 * the field (CombatState.waveArrival), so its chip says so instead of
 * promising an attack that will not land this round.
 */
export const ARRIVING_MOVE: MoveIntent = {
  name: 'Arriving',
  isSignature: false,
  intents: [{ kind: 'advance', text: '', label: 'Arriving. Takes the field this turn, attacks next turn.' }],
};

/**
 * What a hero will do this turn: its moves' names ("A, then B" for a
 * boss with two actions), each move with its chips (`moves`), and
 * every chip in order (`intents`), or "Advance" when it has no move it
 * can make from where it stands.
 */
export const describeHeroIntent = (
  unit: HeroUnit,
  heroes: readonly HeroUnit[],
  /** The villain's DEBILITATE bonus, so chips match the real hits. */
  debuffBonus = 0,
  player?: Combatant,
  fieldObjects?: readonly FieldObject[],
  context?: Parameters<typeof plannedHeroMoves>[3]
): { name: string; moves: MoveIntent[]; intents: Intent[] } => {
  if ((unit.stunTurns ?? 0) > 0) {
    const intent: Intent = { kind: 'stun', text: String(unit.stunTurns), label: `Stun ${unit.stunTurns}. Skips its next turn.` };
    return { name: 'Stunned', moves: [{ name: 'Stunned', isSignature: false, intents: [intent] }], intents: [intent] };
  }
  const actor = settleTemporaryGuard(unit);
  const planned = plannedHeroMoves(actor, heroes, fieldObjects, context && { ...context, ...(player && { player }) });
  const moves =
    planned.length === 0
      ? [ADVANCE_MOVE]
      : planned.map(({ move, fieldTargetUid }) => fieldTargetUid === undefined
        ? describeMove(actor, move, debuffBonus, player)
        : { name: move.name, isSignature: false, intents: move.effects.flatMap(effect => {
            if (effect.kind !== 'attack') return [];
            const amount = heroAttackOf(unit, effect, debuffBonus).perHit > 0 ? 1 : 0;
            const hits = effect.hits;
            const text = hits > 1 ? `${amount}x${hits}` : String(amount);
            return [{ kind: 'attack', text, label: `Melee Damage ${text} to the obstruction.` } satisfies Intent];
          }) });
  return {
    name: moves.map((move) => move.name).join(', then '),
    moves,
    intents: moves.flatMap((move) => move.intents),
  };
};

// --- UNIT MOVE LIST ---
/** Prefix on a boss's second-phase moves in the unit move list. */
const SECOND_PHASE_PREFIX = 'Phase 2 · ';

/**
 * Every move a hero can make, in the order it cycles them, at base
 * strength (no might, no buffs), then its second-phase moves. Built from
 * the same describeMove as the battlefield chips, so the Units tab's
 * info can never disagree with a fight.
 */
export const describeHeroMoveList = (heroId: HeroId, might?: number, region?: number): MoveIntent[] => {
  const hero = getHero(heroId);
  const ready = { unifiedAloft: true as const, ...createHeroUnit(heroId, 0, might ?? 1, false, false, false, false, tunedRegionFor(region)), trainingSniper: true as const, mountedTactics: true as const, boltReloads: true as const, paladinKit: true as const, ...(heroId === YULAEL_BOSS_ID && { yulaelBleedKit: true as const, yulaelConcentrateKit: true as const, yulaelStrikeTuning: true as const }),
    ...(region !== undefined && { regionalMoveRegion: region }), ...(heroId === 'grandGriffon' && { rioHorizonDive: true as const, rioAirKit: true as const, rioAloftLightning: true as const, rioMidlineFlight: true as const, rioThundercry: true as const, rioLingeringLightning: true as const, rioWatchtowerKit: true as const, rioReducedDive: true as const, rioMidlinePhase: true as const }) };
  const home = hero.archetype === 'sniper' ? assignRangedHome(ready, 0) : ready;
  const unit: HeroUnit = { ...home, row: home.rangedHomeRow ?? hero.row, col: 0, ...(heroId === 'holyKing' && { artusEarlyLeo: true as const }), ...(heroId === TYRELL_ID && { tyrellSwordsman: true as const }) };
  const moveList = heroId === 'holyKing' ? [ARTUS_CALL, ...ARTUS_ORDERS, ARTUS_TAKEOVER, ARTUS_CALL_PRIEST, ARTUS_CLOSE, ARTUS_SOLO_DEFEND, ARTUS_BACK_STEP, ARTUS_RETURN_CHARGE, ARTUS_EXECUTION_WINDUP, ARTUS_EXECUTION,
    ...movesForHeroPhase(unit, hero).filter(move => move.effects.some(effect => effect.kind === 'attack'))] : movesForHeroPhase(unit, hero);
  const firstPhase = (unit.rioAirKit ? [...moveList, rioTwinSkies, rioMidlineLightning, RIO_THUNDERCRY_MOVE] : moveList).flatMap((heroMove) => {
    const move = describeMove(unit, heroId === WINTERFALL_BOSS_ID && heroMove.name === STAG_LOCK ? stagLockMove(heroMove, armorOf(unit)) : heroMove);
    if (heroMove.name === RIO_THUNDERCRY) return [{ ...move, intents: move.intents.map(intent => ({ ...intent,
      label: 'When you are in Midline and Rio is grounded. ' + intent.label,
    })) }];
    if (heroMove.name === RIO_TWIN_SKIES) return [{ ...move, intents: move.intents.map(intent => ({ ...intent,
      label: 'Below half HP while airborne: charge once from the left, then once from the right. ' + intent.label,
    })) }];
    if (heroId === WINTERFALL_BOSS_ID && heroMove.name === STAG_SWEEP) return [move, describeMove(unit, stagClampMove(armorOf(unit)))];
    if (heroId === WINTERFALL_BOSS_ID && heroMove.name === STAG_SLAM) {
      const finisher = describeMove(unit, stagIronAvalancheMove(heroMove, armorOf(unit)));
      finisher.intents = finisher.intents.map(intent => ({ ...intent,
        label: 'Once per fight at half HP or below, after Avalanche Windup. ' + intent.label,
      }));
      return [move, finisher];
    }
    if (!heroMove.closeRangeShove) return [move];
    const repel = describeMove(unit, SIEGE_REPEL);
    repel.intents = repel.intents.map(intent => ({
      ...intent, label: 'Frontline only. Replaces ' + heroMove.name + ' for this turn. ' + intent.label,
    }));
    return [move, repel];
  });
  const secondPhase = tunedMoves(unit.tunedRegion, heroId, hero.secondPhase?.moves ?? []).map((heroMove) => {
    const move = describeMove({ ...unit, phase: 2, row: hero.secondPhase?.row ?? unit.row }, heroMove);
    return { ...move, name: SECOND_PHASE_PREFIX + move.name };
  });
  const opening = hero.openingMove ? [describeMove(unit, hero.openingMove)] : [];
  const combos = documentedSignatureMoves(unit).map(move => describeMove(unit, move));
  if (heroId === 'apollyonSeraph' && firstPhase[0]?.name === 'Seal of the Host') {
    return [...opening, firstPhase[0], ...combos, ...firstPhase.slice(1), ...secondPhase];
  }
  return [...opening, ...combos, ...firstPhase, ...secondPhase];
};

// --- COUNTED RULE TOOLTIPS ---
/**
 * One lookup for every keyword whose tooltip prints the card's own number
 * ("Knockback 2" -> "2 lines"). Card faces and the inspection panel both read
 * it, so a new counted tooltip is one entry here.
 */
export const COUNTED_RULE_DESCRIBERS: Readonly<Record<string, (line: string) => StatusInfo | undefined>> = {
  Push: describePushRule,
  Draw: describeDrawRule,
  Knockback: describeKnockbackRule,
  Backstep: describeBackstepRule,
  Pull: describePullRule,
  Distance: describeDistanceRule,
  Charge: describeChargeRule,
  Hit: describeHitRule,
  Guard: describeGuardRule,
  Bash: describeBashRule,
  Curse: describeCurseRule,
  Heal: describeHealRule,
  Burn: describeBurnRule,
  Pin: describePinRule,
  Might: describeMightRule,
  Piercing: describePiercingRule,
  Reinforce: describeReinforceRule,
  Dispel: describeDispelRule,
  Disrupt: describeDisruptRule,
  Reload: describeReloadRule,
  Strained: describeStrainedRule,
  Fatigue: describeFatigueRule,
  Parry: describeParryRule,
  Fortify: describeFortifyRule,
};
