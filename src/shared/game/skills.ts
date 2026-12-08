// --- SKILL POINTS ---
import type { CharacterState } from './character.ts';
import { ROW_LABEL } from './rules.ts';
import type { CardType, Combatant, MeleeEdge } from './types.ts';

export const branchNames = [
  'Movement',
  'Melee',
  'Range',
  'Utility and Buffs',
  'Afflictions',
] as const;
export type SkillPick = {
  branch: number;
  tier: number;
  slot: number;
  /** Only stored on purchased 5-SP capstones; absent on grandfathered picks. */
  paidCapstonePrice?: 5;
};
export type Circle = { x: number; parents: number[] };
export const tiers: Circle[][] = [
  [{ x: 0, parents: [] }],
  [
    { x: -32, parents: [0] },
    { x: 32, parents: [0] },
  ],
  [
    { x: -32, parents: [0] },
    { x: 32, parents: [1] },
  ],
  [
    { x: -32, parents: [0] },
    { x: 32, parents: [1] },
  ],
];
/** Validate coordinates before accepting a purchase from a save or run log. */
export function isSkillPick(v: unknown): v is SkillPick {
  if (!v || typeof v !== 'object') return false;
  const index = (n: unknown, limit: number): n is number =>
    typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < limit;
  return (
    'branch' in v &&
    index(v.branch, branchNames.length) &&
    'tier' in v &&
    index(v.tier, tiers.length) &&
    'slot' in v &&
    index(v.slot, tiers[v.tier]!.length) &&
    !('option' in v) &&
    (!('paidCapstonePrice' in v) || (v.tier === 3 && v.paidCapstonePrice === 5))
  );
}
export const skillCap = (tier: number) => (tier % 3 === 0 ? 1 : 5);
export const ENTRY_SKILL_COST = 3;
export const CAPSTONE_SKILL_COST = 5;
/** Price to buy a new rank in this character's ruleset. */
export const skillCost = (tier: number, rules?: Pick<CharacterState, 'fivePointCapstones'>): number =>
  tier === 0 ? ENTRY_SKILL_COST : tier === tiers.length - 1 && rules?.fivePointCapstones ? CAPSTONE_SKILL_COST : 1;
/** When replaying a purchase, preserve the amount originally paid. */
const skillPointsOf = (picks: readonly SkillPick[]): number =>
  picks.reduce((sum, pick) => sum + (pick.paidCapstonePrice ?? skillCost(pick.tier)), 0);
/** "Spend 3 skill points": one wording for the tooltip, the button and the check. */
const skillPointsMessage = (verb: string, points: number): string => verb + ' ' + points + (points === 1 ? ' skill point' : ' skill points');
// --- SKILL POINT INCOME ---
/**
 * Skill points earned by this character's level: 1 per level, or 1 every second
 * level on halfSkillPoints characters. Saved builds that spent more replay their
 * picks in order through buySkill, so only the newest excess picks drop.
 */
export const skillPointsEarned = (c: Pick<CharacterState, 'level' | 'halfSkillPoints' | 'doubleSkillPoints'>): number =>
  Math.floor(c.level * (c.doubleSkillPoints ? 2 : 1) / (c.halfSkillPoints ? 2 : 1));
export const skillPointsLeft = (c: CharacterState) =>
  skillPointsEarned(c) - skillPointsOf(c.skillPicks ?? []);

// --- SKILL EFFECTS ---
/** A circle that does something in combat: its name and rules text. */
export type SkillEffect = { name: string; description: string };
/** What each live circle does, keyed "branch-tier-slot". Others are blank for now. */
export const SKILL_EFFECTS: Readonly<Record<string, SkillEffect>> = {
  '0-0-0': {
    name: 'Endurance',
    description: 'Charge and Backstep cost 1 less energy',
  },
  '0-1-0': {
    name: 'Impact',
    description: '+5% Momentum damage bonus per rank (up to +25% damage)',
  },
  '0-1-1': {
    name: 'Light Feet',
    description: 'Adds Reflex: each Backstep gives +5% dodge per rank until your next turn (up to +25%)',
  },
  '0-2-0': {
    name: 'Tank',
    description: 'Each Charge: +1 Guard and +1% of max HP as Guard per rank.',
  },
  '0-2-1': {
    name: 'Defensive Maneuvers',
    description: 'Gain 1 Guard per rank each time you Charge or Backstep (up to 5).',
  },
  '1-0-0': {
    name: 'Armory',
    description: 'Melee cards are 30% more likely in card offers',
  },
  '2-0-0': {
    name: 'Range',
    description: 'Bow, bolt, and Magic cards are 30% more likely in card offers',
  },
  '3-0-0': {
    name: 'Apothecary',
    description: 'Utility and Buff cards are 30% more likely in card offers',
  },
  '3-1-0': {
    name: 'Empower',
    description:
      'Buffs from cards give 5% more stacks per rank, rounded to nearest (up to +25%)',
  },
  '3-1-1': {
    name: 'Mender',
    description: 'Healing is 5% stronger per rank (up to +25%)',
  },
  '3-2-1': {
    name: 'Deep Pockets',
    description: '+1 max hand size per rank (up to +5)',
  },
  '3-2-0': {
    name: 'Potency',
    description:
      'Buffs (Wrath, Might, Surge, Hone, Reinforce) are 3% stronger per rank (up to +15%)',
  },
  '4-1-0': {
    name: 'Malediction',
    description: 'Afflictions deal 5% more damage per rank (up to +25%)',
  },
  '4-1-1': {
    name: 'Virulence',
    description:
      'Poison, Bleed, Burn, Frost and Shock apply 5% more stacks per rank (up to +25%)',
  },
  '4-2-0': {
    name: 'Debilitate',
    description:
      'Per rank: Weaken and Enfeeble cut 5% more damage. Disrupt +2.',
  },
  '4-2-1': {
    name: 'Tolerance',
    description: 'Affliction damage you take is 5% lower per rank (up to -25%)',
  },
  '4-3-1': {
    name: 'Relentless',
    description:
      'On-hit afflictions land on every hit, even blocked, for 0, dodged or missed',
  },
  '4-3-0': {
    name: 'Sixfold Curse',
    description:
      'Hex bursts deal double damage at multiples of 6. Disrupt 5+ breaks 1 Protection tier once per target each turn.',
  },
  '4-0-0': {
    name: 'Grimoire',
    description:
      '30% more affliction offers. First Curse to affect a foe each turn grants Guard: 6 + 4% max HP.',
  },
  '2-1-0': {
    name: 'Overwhelming Power',
    description: 'Channel scaling increases by 1% per rank (up to 5%)',
  },
  '2-1-1': {
    name: 'Sniper',
    description:
      `Range cards deal +5% damage per rank to heroes past the ${ROW_LABEL.front} (up to +25%)`,
  },
  '2-2-1': {
    name: 'Steady Aim',
    description: 'Range cards are +5% more accurate per rank (up to +25%)',
  },
  '2-2-0': {
    name: 'Arcane Focus',
    description: 'Elemental damage and Burn, Frost, and Shock stacks increase by 5% per rank (up to 25%)',
  },
  '2-3-0': {
    name: 'Herald of the Arcane',
    description: 'Increase Channel by 1',
  },
  '2-3-1': {
    name: 'Volley',
    description:
      'After a Backstep, Range cards hit 1 more time for the rest of the turn',
  },
  '3-3-0': {
    name: 'Everlasting',
    description: 'Stackable effects last 1 more turn',
  },
  '3-3-1': {
    name: 'Overflow',
    description: 'Utility cards get +1 use',
  },
  '1-1-0': {
    name: 'Heavy Hands',
    description: 'Blunt Melee cards deal +5% damage per rank (up to +25%)',
  },
  '1-1-1': {
    name: 'Keen Edge',
    description: 'Sharp Melee cards deal +5% damage per rank (up to +25%)',
  },
  '1-2-0': {
    name: 'Guard Break',
    description:
      'Blunt Melee cards deal +5% damage per rank to heroes with Guard or Armor (up to +25%)',
  },
  '1-2-1': {
    name: 'Flesh Wound',
    description:
      'Per rank: +5% Sharp damage vs. unguarded foes. Your first landed Sharp hit each turn grants Guard: 2 + 1% max HP.',
  },
  '1-3-0': {
    name: 'Overwhelm',
    description:
      'While you have Momentum, Melee strikes Cleave: they hit every hero in reach',
  },
  '1-3-1': {
    name: 'Lunge',
    description: 'Melee reaches any grounded line. +15% Melee damage beyond Frontline.',
  },
  '0-3-0': {
    name: 'Battle Rush',
    description: 'After a kill with Momentum, gain 1 energy',
  },
  '0-3-1': {
    name: 'Dodge Roll',
    description:
      'Each Backstep adds 1 Parry: each stack blocks a Melee or Range hit',
  },
};
/** Ranks bought in one circle of any path (0 when not taken). */
const ranksIn = (
  picks: readonly SkillPick[] = [],
  branch: number,
  tier: number,
  slot: number
): number =>
  picks.filter((p) => p.branch === branch && p.tier === tier && p.slot === slot)
    .length;
/** True when the picks hold that circle (any rank). */
const hasSkill = (
  picks: readonly SkillPick[] = [],
  branch: number,
  tier: number,
  slot: number
): boolean =>
  picks.some((p) => p.branch === branch && p.tier === tier && p.slot === slot);
/** BULL RUSH: Momentum bonus added per rank (Charge line, first circle). */
export const BULL_RUSH_PER_RANK = 0.05;
/** Extra Momentum bonus from Bull Rush's ranks (0 to 0.25). */
export const momentumSkillBonusOf = (
  picks: readonly SkillPick[] = []
): number =>
  picks.filter((p) => p.branch === 0 && p.tier === 1 && p.slot === 0).length *
  BULL_RUSH_PER_RANK;
/** LIGHT FEET: Reflex dodge added per rank (Backstep line, first circle). */
export const LIGHT_FEET_PER_RANK = 0.05;
/** Light Feet ranks bought (0 to 5): any rank makes Backstep grant Reflex. */
export const lightFeetRanksOf = (picks: readonly SkillPick[] = []): number =>
  picks.filter((p) => p.branch === 0 && p.tier === 1 && p.slot === 1).length;
/** The dodge Reflex gives this unit: only Light Feet's ranks, 5% each. */
export const reflexDodgeOf = (unit: {
  skillPicks?: readonly SkillPick[];
}): number => lightFeetRanksOf(unit.skillPicks) * LIGHT_FEET_PER_RANK;
/** Ranks bought in one circle (0 when not taken). */
const ranksOf = (
  picks: readonly SkillPick[] = [],
  tier: number,
  slot: number
): number =>
  picks.filter((p) => p.branch === 0 && p.tier === tier && p.slot === slot)
    .length;
/** TANK: each rank grants 1 Guard and 1% max HP as Guard per Charge. */
export const chargeGuardOf = (picks?: readonly SkillPick[], maxHp = 0): number => {
  const ranks = ranksOf(picks, 2, 0);
  return ranks + Math.floor(maxHp * ranks / 100);
};
/** SKIRMISHER: Range damage added per rank at a hero on Midline. */
export const SKIRMISHER_PER_RANK = 0.05;
/** Defensive Maneuvers gives 1 Guard per rank on successful voluntary movement. */
export const movementGuardOf = (picks?: readonly SkillPick[]): number => Math.min(5, ranksOf(picks, 2, 1));
/** Legacy Skirmisher bonus on Midline projectiles (0 to 0.25). */
export const lineTwoRangeBonusOf = (picks?: readonly SkillPick[]): number =>
  ranksOf(picks, 2, 1) * SKIRMISHER_PER_RANK;
/** HEAVY HANDS / KEEN EDGE: damage added per rank to one Melee edge. */
export const EDGE_DAMAGE_PER_RANK = 0.05;
/** Extra damage for a Blunt (top line) or Sharp (bottom line) Melee card. */
export const edgeDamageBonusOf = (
  picks: readonly SkillPick[] = [],
  edge: MeleeEdge
): number =>
  picks.filter(
    (p) =>
      p.branch === 1 && p.tier === 1 && p.slot === (edge === 'blunt' ? 0 : 1)
  ).length * EDGE_DAMAGE_PER_RANK;
/** GUARD BREAK (Blunt line): extra Blunt damage at a hero with Guard. */
export const guardBreakBonusOf = (picks: readonly SkillPick[] = []): number =>
  picks.filter((p) => p.branch === 1 && p.tier === 2 && p.slot === 0).length *
  EDGE_DAMAGE_PER_RANK;
/** FLESH WOUND (Sharp line): extra Sharp damage at an unprotected hero. */
export const fleshWoundBonusOf = (picks: readonly SkillPick[] = []): number =>
  picks.filter((p) => p.branch === 1 && p.tier === 2 && p.slot === 1).length *
  EDGE_DAMAGE_PER_RANK;
// --- CARD OFFER ODDS ---
/** ARMORY / QUIVER / GRIMOIRE: offer weight added by a path's entry (10% per point). */
export const ENTRY_CARD_CHANCE = 0.3;
/** Which path's entry circle raises which card type's offer odds. */
const CARD_CHANCE_ENTRIES: Partial<Record<CardType, number>> = {
  melee: 1,
  range: 2,
  utility: 3,
  buff: 3,
};
/** GRIMOIRE (Afflictions entry): cards that lay an affliction, +30%. */
export const afflictionChanceBonusOf = (
  picks?: readonly SkillPick[]
): number => (hasSkill(picks, 4, 0, 0) ? ENTRY_CARD_CHANCE : 0);
/** How much more often a card of `type` is offered (0.3 = +30%). */
export const cardChanceBonusOf = (
  picks: readonly SkillPick[] = [],
  type: CardType
): number => {
  const branch = type === 'magic' ? 2 : CARD_CHANCE_ENTRIES[type];
  return branch !== undefined && hasSkill(picks, branch, 0, 0)
    ? ENTRY_CARD_CHANCE
    : 0;
};
/** OVERWHELMING POWER (Magic line): Channel's per-turn multiplier grows 0.01 per rank, up to 0.05 (x1.25 to x1.30). */
export const overwhelmingPowerGrowthOf = (picks?: readonly SkillPick[]): number =>
  Math.min(5, ranksIn(picks, 2, 1, 0)) / 100;
/** SNIPER (Arrows line): extra Range damage past Frontline, +5% per rank. */
export const sniperBonusOf = (picks?: readonly SkillPick[]): number =>
  ranksIn(picks, 2, 1, 1) * EDGE_DAMAGE_PER_RANK;
/** STEADY AIM (Arrows line): extra Range accuracy, +5% per rank. */
export const rangeAccuracyBonusOf = (picks?: readonly SkillPick[]): number =>
  ranksIn(picks, 2, 2, 1) * EDGE_DAMAGE_PER_RANK;
/** ARCANE FOCUS (Magic line): elemental damage and stacks, +5% per rank. */
export const arcaneFocusPercentOf = (picks?: readonly SkillPick[]): number =>
  Math.min(5, ranksIn(picks, 2, 2, 0)) * 5;
/** Previously issued runs must reproduce their old Magic shot rolls exactly. */
export const legacyArcaneAccuracyOf = (picks?: readonly SkillPick[]): number =>
  ranksIn(picks, 2, 2, 0) * EDGE_DAMAGE_PER_RANK;
/** HERALD OF THE ARCANE (Magic capstone): every Channel spell channels 1 turn longer. */
export const heraldChannelTurnsOf = (picks?: readonly SkillPick[]): number =>
  hasSkill(picks, 2, 3, 0) ? 1 : 0;
/**
 * True once the villain has Backstepped this turn with Light Feet: Reflex
 * comes only from that and clears when the villain's next turn starts.
 */
const hasBackStepped = (unit: Combatant): boolean => unit.statuses.reflex > 0;
/** VOLLEY (Arrows capstone): after a Backstep, every Range card hits once more. */
export const volleyHitsOf = (
  hits: number,
  type: CardType,
  unit?: Combatant
): number =>
  unit &&
  type === 'range' &&
  hasBackStepped(unit) &&
  hasSkill(unit.skillPicks, 2, 3, 1)
    ? hits + 1
    : hits;
/** EVERLASTING (Utility and Buffs capstone): extra turns for Stacked Buffs. */
export const stackedBuffTurnsOf = (picks?: readonly SkillPick[]): number =>
  hasSkill(picks, 3, 3, 0) ? 1 : 0;
/** OVERFLOW: extra uses for a card of `type` (Utility only). */
export const bonusUsesOf = (
  type: CardType,
  picks?: readonly SkillPick[]
): number => (type === 'utility' && hasSkill(picks, 3, 3, 1) ? 1 : 0);
/**
 * EMPOWER (Buffs line): stacks a card's buff gives, +5% per rank (up to
 * +25%), rounded to the nearest (halves up). On/off buffs are left alone by the caller.
 */
export const empoweredStacks = (
  amount: number,
  picks?: readonly SkillPick[]
): number =>
  Math.round(
    amount * (1 + ranksIn(picks, 3, 1, 0) * EDGE_DAMAGE_PER_RANK) + 1e-9
  );
/** MENDER (Utility line): healing added per rank, +5% (up to +25%). */
export const healingSkillBonusOf = (picks?: readonly SkillPick[]): number =>
  ranksIn(picks, 3, 1, 1) * EDGE_DAMAGE_PER_RANK;
/** DEEP POCKETS (Utility line): extra hand slots, one per rank. */
export const handSizeBonusOf = (picks?: readonly SkillPick[]): number =>
  ranksIn(picks, 3, 2, 1);
/** POTENCY: buff strength added per rank (Buffs line, second circle). */
export const POTENCY_PER_RANK = 0.03;
/** How much stronger buffs' flat bonuses are (0 to 0.15). */
export const buffPowerBonusOf = (picks?: readonly SkillPick[]): number =>
  ranksIn(picks, 3, 2, 0) * POTENCY_PER_RANK;
/** SIXFOLD CURSE (Afflictions capstone): Triggered Hex deals double damage at multiples of 6. */
export const hasHexSixOf = (picks?: readonly SkillPick[]): boolean =>
  hasSkill(picks, 4, 3, 0);
/** MALEDICTION (Hex and Curses line): affliction damage, +5% per rank. */
export const afflictionSkillBonusOf = (picks?: readonly SkillPick[]): number =>
  ranksIn(picks, 4, 1, 0) * EDGE_DAMAGE_PER_RANK;
/**
 * VIRULENCE (other afflictions line): stacks applied, +5% per rank (up to
 * +25%), rounded to the nearest like Empower. The caller limits it to the
 * bottom-line afflictions (everything stack-counted except Hex).
 */
export const virulentStacks = (
  amount: number,
  picks?: readonly SkillPick[]
): number =>
  Math.round(
    amount * (1 + ranksIn(picks, 4, 1, 1) * EDGE_DAMAGE_PER_RANK) + 1e-9
  );
/**
 * DEBILITATE (Hex and Curses line): added to the damage share Weaken and
 * Enfeeble cut, +5% per rank (additive: Weaken 25% becomes up to 50%).
 */
export const debuffPowerOf = (picks?: readonly SkillPick[]): number =>
  ranksIn(picks, 4, 2, 0) * EDGE_DAMAGE_PER_RANK;
/** DEBILITATE: Disrupt adds two suppression per rank. */
export const disruptBonusOf = (picks?: readonly SkillPick[]): number => ranksIn(picks, 4, 2, 0) * 2;

export const SIXFOLD_BREACH_MIN = 5;

/** TOLERANCE (other afflictions line): affliction damage taken, -5% per rank. */
export const afflictionResistOf = (picks?: readonly SkillPick[]): number =>
  ranksIn(picks, 4, 2, 1) * EDGE_DAMAGE_PER_RANK;
/** RELENTLESS (other afflictions capstone): afflictions ride blocked hits. */
export const afflictsThroughBlocksOf = (
  picks?: readonly SkillPick[]
): boolean => hasSkill(picks, 4, 3, 1);
/** SHOCKWAVE (Blunt capstone): Momentum turns Melee strikes into Cleaves. */
export const hasMomentumCleave = (picks?: readonly SkillPick[]): boolean =>
  hasSkill(picks, 1, 3, 0);
/** First successful Curse of the turn gives an early, HP-scaled defensive payoff. */
export const grimoireGuardOf = (unit: Pick<Combatant, 'maxHp' | 'skillPicks'>): number =>
  hasSkill(unit.skillPicks, 4, 0, 0) ? 6 + Math.floor(unit.maxHp * 0.04) : 0;

/** First landed Sharp hit, not every hit in a multi-hit or cleave card. */
export function fleshWoundGuardOf(unit: Pick<Combatant, 'maxHp' | 'skillPicks'>): number {
  const ranks = ranksIn(unit.skillPicks, 1, 2, 1);
  return 2 * ranks + Math.floor(unit.maxHp * ranks / 100);
}

export const LUNGE_DAMAGE_BONUS = 0.15;

/** LUNGE (Sharp capstone): extra rows Melee reaches past Frontline. */
export const meleeReachOf = (picks?: readonly SkillPick[], legacyCombatSkills = false): number =>
  hasSkill(picks, 1, 3, 1) ? (legacyCombatSkills ? 1 : 2) : 0;
/** BATTLE RUSH (Charge capstone): energy gained when a play kills. */
export const rageEnergyOf = (picks?: readonly SkillPick[]): number =>
  hasSkill(picks, 0, 3, 0) ? 1 : 0;
/** DODGE ROLL (Backstep capstone): Parry stacks per Backstep. */
export const iFramesOf = (picks?: readonly SkillPick[]): number =>
  hasSkill(picks, 0, 3, 1) ? 1 : 0;
/** The effect of a circle, if it has one. */
export const skillEffectOf = (pick: SkillPick, legacySkirmisher = false): SkillEffect | undefined =>
  legacySkirmisher && pick.branch === 0 && pick.tier === 2 && pick.slot === 1
    ? { name: 'Skirmisher', description: `+5% Projectile damage per rank at heroes on the ${ROW_LABEL.back} (up to +25%)` }
    : SKILL_EFFECTS[`${pick.branch}-${pick.tier}-${pick.slot}`];
/** ENDURANCE: energy taken off each move's base cost (legacy runs: off the streak surcharge), 0 or 1. */
export const movementDiscountOf = (picks: readonly SkillPick[] = []): number =>
  picks.some((p) => p.branch === 0 && p.tier === 0 && p.slot === 0) ? 1 : 0;
export const skillRank = (picks: SkillPick[], tier: number, slot: number) =>
  picks.filter((p) => p.tier === tier && p.slot === slot).length;

/** Required investment in this branch before buying a milestone. */
function requiredInvestment(tier: number) {
  return tier === 3 ? 10 : 0;
}

export function skillRequirement(
  c: CharacterState,
  pick: SkillPick,
  cost = skillCost(pick.tier, c),
): string | null {
  if (!isSkillPick(pick)) return 'Unknown circle';
  const { branch, tier, slot } = pick;
  const picks = (c.skillPicks ?? []).filter((p) => p.branch === branch);
  if (skillRank(picks, tier, slot) >= skillCap(tier)) return 'Fully ranked';
  const required = requiredInvestment(tier);
  if (picks.length < required)
    return 'Requires ' + required + ' points in this path';
  if (
    tier &&
    !tiers[tier]![slot]!.parents.some((parent) =>
      skillRank(picks, tier - 1, parent)
    )
  )
    return 'Requires one rank in a connected circle below';
  return skillPointsLeft(c) >= cost
    ? null
    : 'Needs ' + cost + ' skill points';
}
/** Append valid purchases in order for deterministic replay. */
export function buySkill(c: CharacterState, pick: SkillPick): CharacterState {
  if (!isSkillPick(pick)) return c;
  const { branch, tier, slot } = pick;
  const cost = skillCost(tier, c);
  return skillRequirement(c, pick, cost)
    ? c
    : { ...c, skillPicks: [...(c.skillPicks ?? []), { branch, tier, slot, ...(cost === CAPSTONE_SKILL_COST && { paidCapstonePrice: CAPSTONE_SKILL_COST }) }] };
}

/** Restore an owned rank without repricing it during a refund or save migration. */
export function restoreSkillPurchase(c: CharacterState, pick: SkillPick): CharacterState {
  return skillRequirement(c, pick, pick.paidCapstonePrice ?? skillCost(pick.tier))
    ? c
    : { ...c, skillPicks: [...(c.skillPicks ?? []), pick] };
}

/** Toggle a circle atomically, keeping dependent purchases valid after a refund. */
export function planSkillPath(
  c: CharacterState,
  pick: SkillPick
): { character: CharacterState; message: string } {
  if (!isSkillPick(pick)) return { character: c, message: 'Unknown circle' };
  const picks = c.skillPicks ?? [];
  const local = picks.filter((p) => p.branch === pick.branch);
  if (skillRank(local, pick.tier, pick.slot)) {
    let next: CharacterState = {
      ...c,
      skillPicks: picks.filter((p) => p.branch !== pick.branch),
    };
    let waiting = local.filter(
      (p) => p.tier !== pick.tier || p.slot !== pick.slot
    );
    // Retry deferred nodes so an alternative parent bought later can keep its descendants.
    while (waiting.length) {
      const deferred: SkillPick[] = [];
      for (const p of waiting) {
        const result = restoreSkillPurchase(next, p);
        if (result === next) deferred.push(p);
        else next = result;
      }
      if (waiting.length === deferred.length) break;
      waiting = deferred;
    }
    return {
      character: next,
      message: skillPointsMessage('Refund', skillPointsOf(picks) - skillPointsOf(next.skillPicks ?? [])),
    };
  }
  /** Enumerate connected routes from existing ranks to the requested circle. */
  function routes(p: SkillPick): SkillPick[][] {
    if (skillRank(local, p.tier, p.slot)) return [[]];
    if (!p.tier) return [[p]];
    return tiers[p.tier]![p.slot]!.parents.flatMap((slot) =>
      routes({ branch: p.branch, tier: p.tier - 1, slot }).map((route) => [
        ...route,
        p,
      ])
    );
  }
  let best: CharacterState | undefined;
  let fewest = Infinity;
  let reason = '';
  for (const route of routes(pick)) {
    let next = c;
    for (const step of route) {
      let invested = (next.skillPicks ?? []).filter(
        (p) => p.branch === pick.branch
      );
      const gate = requiredInvestment(step.tier);
      while (invested.length < gate && skillPointsLeft(next) > 0) {
        // Rank owned circles first. Open another connected circle only when necessary.
        const candidates = tiers
          .slice(0, step.tier)
          .flatMap((row, tier) =>
            skillCap(tier) === 1
              ? []
              : row.map((_, slot) => ({ branch: pick.branch, tier, slot }))
          );
        const open = candidates.filter((p) => !skillRequirement(next, p));
        const candidate =
          open.find((p) => skillRank(invested, p.tier, p.slot)) ?? open[0];
        if (!candidate) break;
        next = buySkill(next, candidate);
        invested = [...invested, candidate];
      }
      const blocked = skillRequirement(next, step);
      if (blocked) {
        reason ||= blocked;
        next = c;
        break;
      }
      next = buySkill(next, step);
    }
    if (next === c) continue;
    const added = next.skillPicks!.slice(picks.length);
    const circles = new Set(
      added
        .filter((p) => !skillRank(local, p.tier, p.slot))
        .map((p) => p.tier + '-' + p.slot)
    ).size;
    if (
      circles < fewest ||
      (circles === fewest &&
        added.length < best!.skillPicks!.length - picks.length)
    ) {
      best = next;
      fewest = circles;
    }
  }
  if (!best) return { character: c, message: reason };
  return {
    character: best,
    message: skillPointsMessage('Spend', skillPointsOf(best.skillPicks!.slice(picks.length))),
  };
}

/** Resolve a node click into individual purchases that can be replayed in order. */
export function skillPurchases(c: CharacterState, pick: SkillPick) {
  const owned = (c.skillPicks ?? []).filter((p) => p.branch === pick.branch);
  const steps: SkillPick[] = [];
  function fill(tier: number, slot: number, target: number) {
    const rank = skillRank(owned, tier, slot);
    for (let i = rank; i < target; i++)
      steps.push({ branch: pick.branch, tier, slot });
  }
  if (pick.tier === tiers.length - 1) {
    // Both capstones may be owned: only this one being owned stops a buy.
    if (skillRank(owned, pick.tier, pick.slot))
      return {
        steps: [],
        message: skillRequirement(c, pick) ?? 'Fully ranked',
      };
    fill(0, 0, 1);
    for (let tier = 1; tier < pick.tier; tier++)
      fill(tier, pick.slot, skillCap(tier));
  } else if (!skillRank(owned, pick.tier, pick.slot)) {
    const plan = planSkillPath(c, pick);
    return {
      steps: (plan.character.skillPicks ?? []).slice(c.skillPicks?.length ?? 0),
      message: plan.message,
    };
  }
  steps.push(pick);
  const price = steps.reduce((total, step) => total + skillCost(step.tier, c), 0);
  if (price > skillPointsLeft(c))
    return { steps: [], message: skillPointsMessage('Requires', price) };
  let next = c;
  for (const step of steps) {
    const blocked = skillRequirement(next, step);
    if (blocked) return { steps: [], message: blocked };
    next = buySkill(next, step);
  }
  return {
    steps,
    message: skillPointsMessage('Spend', price),
  };
}
