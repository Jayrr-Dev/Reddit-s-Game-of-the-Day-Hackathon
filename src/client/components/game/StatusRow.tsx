import { GODLY_BLESSING, GODLY_BLESSING_FLAVOR, godlyBlessingTitle, godlyBossPassiveOf, godlyMoveBoostLabel } from '../../../shared/game/godlyBlessing';
import { armorOf, momentumMultiplierOf } from '../../../shared/game/combatant';
import { YULAEL_PARRY_DODGE, YULAEL_STARSTEP_DODGE, yulaelLastStandBonus } from '../../../shared/game/angelknightYulael';
import { ironMightPercent } from '../../../shared/game/winterfallStag';
// ===================================================================
// STATUS ROW
// A boss's passives (gold), then Guard and any active statuses on a
// combatant, as square chips
// (intents are round, so effects in play read apart from what's coming).
// Enemy effects wrap after six per side and never hide. Player effects
// still collapse into +N if their corner HUD runs out of space.
// ===================================================================

import { useCurseClimb } from '../../lib/curseClimb';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { empowerPercent } from '../../../shared/game/rules';
import { equipmentValue } from '../../../shared/game/equipmentCatalog';
import {
  tierNumeral,
  sharpshooterLines,
  untargetableDescription,
  burnDescription,
  DISRUPT_INFO,
  PASSIVE_INFO,
  describeStackedStatus,
  STATUS_INFO,
  parryDescription,
  rowLabel,
} from '../../../shared/game/describe';
import {
  incomingAfflictionDamage,
  bleedBonusDamage,
  frostShatterDamage,
  frostDamageReceivedPercent,
  hexBurstDamage,
  tierCut,
  protectionCut,
} from '../../../shared/game/combatant';
import {
  ALOFT_EVASION,
  WEAKEN_DAMAGE_FACTOR,
  SHOCK_BURST_FACTOR,
  TIERED_MAX_TIER,
  DIVINE_PROTECTION_TIER,
  STATUS_IS_AFFLICTION,
} from '../../../shared/game/rules';
import { aloftDistance, aloftHeightOf, battleDistanceOf, combatRowOf } from '../../../shared/game/battlefield';
import { nextHellsDomainBurn } from '../../../shared/game/kemor';
import type {
  Combatant,
  HeroUnit,
  PassiveId,
  StatusId,
  TimedBuff,
} from '../../../shared/game/types';
import {
  INTENT_LOOK,
  PASSIVE_LOOK,
  STATUS_LOOK,
  toneVarOf,
} from '../../content/visuals';
import {
  placeFloating,
  type FloatingPlacement,
} from '../../lib/floatingPlacement';
import { useFitCount } from '../../hooks/useFitCount';
import { prefersReducedMotion } from '../../lib/motion';
import { gainedStatusIds } from '../../lib/statusArrivals';
import { useShockSplash } from '../../hooks/useShockSplash';
import { Chip, type ChipProps } from '../ui/Chip';
import { Glyph } from '../ui/Glyph';
import { RichText, TintedText, type BoostedNumber } from '../ui/RichText';
import { Tooltip } from '../ui/Tooltip';
import {
  SHOCK_SPLASH,
  SHOCK_PRIMED,
  type ShockCharge as Charge,
} from '../../lib/shockStage';
import { ShockCharge } from './ShockCharge';
import { reflexDodgeOf } from '../../../shared/game/skills';

// --- TYPES ---
/** One status as a chip, with its tooltip text. */
type TieredStatus = 'protection' | 'enfeeble' | 'instinct' | 'empower';
type StatusChip = Required<Pick<ChipProps, 'glyph' | 'text' | 'toneClass'>> &
  Pick<ChipProps, 'fill' | 'turnsLeft'> & {
    /** Shock's drop stage, drawn in place of its glyph. */
    shockCharge?: Charge;
    tier?: { kind: TieredStatus; rank: number };
    isDebuff?: boolean;
    isBossPassive?: boolean;
    key: StatusId | PassiveId | 'guard' | 'disrupt' | 'intercept' | 'summonTrigger' | 'taunt' | 'stun' | 'angelParry' | 'starstepDodge' | 'godlyBlessing';
    title: string;
    description: string;
    /** Muted italic line under the rules (STATUS_INFO flavor). */
    flavor?: string | undefined;
    flavorTone?: 'gold' | undefined;
    boostedNumber?: BoostedNumber | undefined;
  };

// --- HELPERS ---
/** GODLY BLESSING CHIP: the tier numeral on a white, blue or gold tile. */
const godlyBlessingChipOf = (unit: HeroUnit): StatusChip[] => {
  const tier = unit.godlyBlessing;
  if (!tier) return [];
  const look = GODLY_BLESSING[tier];
  // The rolled bonus: a move boost by name, or the boss passive's label.
  const passive = godlyBossPassiveOf(unit.godlyPassive);
  const bonus = unit.godlyPassive && (godlyMoveBoostLabel(unit.godlyPassive) ?? (passive && PASSIVE_INFO[passive].label));
  return [{ key: 'godlyBlessing', glyph: 'godlyBlessing', toneClass: 'text-accent', fill: look.color,
    text: look.numeral, title: godlyBlessingTitle(tier), flavor: GODLY_BLESSING_FLAVOR[tier], flavorTone: 'gold',
    description: `Heaven favours this unit: **+${Math.round(look.bonus * 100)}%** Max HP and damage.` +
      (bonus ? `\nBlessed with **${bonus}**.` : '') }];
};

/** MOMENTUM TOOLTIP: the live Melee bonus first, then how to upgrade it (x2 cap). */
const momentumDescriptionOf = (combatant: Combatant): string => {
  const percent = Math.round((momentumMultiplierOf(combatant) - 1) * 100);
  return `**+${percent}%** **Melee** damage to your next attack.\nUpgradable by stacking Momentum up to **x2**.`;
};

// --- CONSTANTS ---
const IMPORTANT_PLAYER_STATUSES: readonly StatusId[] = ['momentum', 'hex', 'poison', 'burn', 'bleed', 'shock'];
/** These effects store duration as their value, rather than potency or stacks. */
const TURN_VALUE_STATUSES: ReadonlySet<StatusId> = new Set([
  'cloak', 'hitLimit', 'malaise', 'pin', 'sharpshooter', 'vex', 'weaken',
]);
const MAX_DRAWN_TURNS = 9;
const EXTRA_PLAYER_STATUSES: readonly StatusId[] = ['fatigue', 'fatigueAll', 'strained'];
const isTieredStatus = (id: StatusId): id is TieredStatus =>
  id === 'protection' || id === 'enfeeble' || id === 'instinct' || id === 'empower';
/**
 * Left to right, grouped by what they do (Guard itself is drawn first):
 * defence, then attack, then magic, then debuffs.
 */
const STATUS_ORDER: readonly StatusId[] = [
  // DEFENCE
  'aloft',
  'instinct',
  'reflex',
  'invincible',
  'parry',
  'protection',
  'reflect',
  'thorns',
  'retaliate',
  'reinforce',
  'fortify',
  'brace',
  'cloak',
  // ATTACK
  'wrath',
  'might',
  'hone',
  'sharpshooter',
  'berserker',
  'bane',
  'empower',
  'momentum',
  'move',
  'rush',
  'armor',
  // MAGIC
  'surge',
  // DEBUFFS
  'hex',
  'poison',
  'burn',
  'frost',
  'shock',
  'bleed',
  'weaken',
  'vex',
  'enfeeble',
  'malaise',
  'pin',
  'hitLimit',
];

/** The popover's width (px), and the room it needs to open upward. */
const POPOVER_WIDTH = 230;
const POPOVER_MIN_ROOM_ABOVE = 200;

// --- HELPERS ---
/**
 * What a chip says: its stacks, Horizon distance, or a status-specific value.
 */
const chipText = (id: StatusId, value: number): string => {
  if (id === 'protection' && value === DIVINE_PROTECTION_TIER) return 'VI';
  if (isTieredStatus(id)) return tierNumeral(value);
  return String(value);
};

/** For issued older battles, keep the original Horizon readout. */
function flightChipOf(stacks: number, enemy?: HeroUnit) {
  const evasion = `**Melee** can't normally reach it.\nEvades **${Math.round(ALOFT_EVASION * 100)}%** of **Range** and **Magic** hits.`;
  if (!enemy?.unifiedAloft) {
    const horizon = aloftDistance(stacks, Number(enemy?.approachedAloft ?? 0));
    return { text: String(horizon), title: 'Horizon ' + horizon,
      description: 'Aloft. Pull ' + horizon + ' to bring it down.\n' + evasion };
  }
  const height = aloftHeightOf(enemy);
  const distance = battleDistanceOf(enemy);
  return { text: String(distance), title: `Aloft ${height} · Distance ${distance}`,
    description: `${rowLabel(combatRowOf(enemy))} · Aloft adds **${height}** distance.\nCharge closes the gap but does not land it. ${distance === 1 ? '**Pull** to bring it down.' : '**Pull** brings it closer; at Distance 1 it lands on the next Pull.'}\n` + evasion };
}

/** A boss's passives as gold chips (always on, so they come first). */
const passiveChipsOf = (passives: readonly PassiveId[], combatant: HeroUnit): StatusChip[] =>
  passives.map((id) => ({
    key: id,
    ...PASSIVE_LOOK[id],
    text: id === 'hellsDomain' ? String(nextHellsDomainBurn(combatant.hellsDomainBurn))
      : id === 'ironMight' ? '+' + ironMightPercent(armorOf(combatant)) + '%'
        : id === 'heroicLastStand' ? ['', '+1', '+2'][yulaelLastStandBonus(combatant.hp, combatant.maxHp)]! : PASSIVE_LOOK[id].text,
    // Innate boss powers use gold ink, not a black glyph on a gold fill.
    isBossPassive: PASSIVE_LOOK[id].toneClass === 'text-accent',
    fill: PASSIVE_LOOK[id].toneClass === 'text-accent' ? undefined : toneVarOf(PASSIVE_LOOK[id]),
    title: PASSIVE_INFO[id].label,
    description: id === 'masterSwordsman'
      ? `${PASSIVE_INFO[id].description}\nProgress: ${combatant.tyrellAttackProgress ?? 0}/3.` : PASSIVE_INFO[id].description,
    ...(PASSIVE_INFO[id].flavor && { flavor: PASSIVE_INFO[id].flavor, flavorTone: 'gold' }),
  }));

/** Preview the existing stacks, before another application adds to them. */
const afflictionDamageLine = (source: Combatant | undefined, lineIndex: number, damageOf: (source?: Combatant) => number) => {
  const damage = damageOf(source);
  const boostedNumber = source && empowerPercent(source.statuses.empower) > 0 &&
    damage > damageOf({ ...source, statuses: { ...source.statuses, empower: 0 } })
    ? { lineIndex, value: damage } : undefined;
  return { damage, boostedNumber };
};

/** Live damage previews use the same damage functions as combat. */
const afflictionChipOf = (id: StatusId, stacks: number, target: Combatant, source: Combatant | undefined, isPlayer: boolean): Partial<StatusChip> => {
  const incoming = (amount: number, lineIndex = 0) =>
    afflictionDamageLine(source, lineIndex, from => incomingAfflictionDamage(target, amount, from));
  switch (id) {
    case 'hex': {
      const { damage, boostedNumber } = afflictionDamageLine(source, 2, from => hexBurstDamage(target, stacks, from));
      return { text: String(stacks), description: `${STATUS_INFO.hex.description}\nCurrent burst: ${damage} damage.`, boostedNumber };
    }
    case 'shock': {
      const { damage, boostedNumber } = incoming(stacks * SHOCK_BURST_FACTOR);
      return { shockCharge: SHOCK_PRIMED, description: `Burst: ${damage} damage\n${target.shockHits ?? 0}/3 attacks or Shock applications this turn\nOn burst, removes half its stacks\nOn burst, sets off all other Shocks${isPlayer && target.shockShedOnMove ? '\nMoving removes **1** Shock stack.' : ''}`, boostedNumber };
    }
    case 'frost': {
      const { damage, boostedNumber } = afflictionDamageLine(source, 3, from => frostShatterDamage(stacks, from));
      const current = target.legacyFrostPenalty ? 'Deal ' + stacks + ' less damage per hit.'
        : 'Take ' + frostDamageReceivedPercent(target) + '% more damage.';
      return { description: current + '\n' + (isPlayer ? 'Lose **1** stack after each action you take.' : 'Lose **1** stack after your actions or its own.') + '\nKnockback shatters all stacks.\nShatter per Knockback: ' + damage + ' damage.', boostedNumber };
    }
    case 'burn': {
      const { damage, boostedNumber } = incoming(stacks, 1);
      return { description: burnDescription(damage, !isPlayer), boostedNumber };
    }
    case 'poison': {
      const { damage, boostedNumber } = incoming(stacks);
      return { description: `Deals ${damage} damage ${isPlayer ? 'at the start of your turn' : 'before each action'}, then loses 1 stack.`, boostedNumber };
    }
    case 'bleed': {
      const { damage, boostedNumber } = afflictionDamageLine(source, 0, from => bleedBonusDamage(target, stacks, from));
      const legacy = target.legacyPerHitBleed || source?.legacyPerHitBleed;
      return { description: legacy
        ? `Deal ${damage} bonus damage per landed Melee or Range hit after the attack, then lose 1 stack.`
        : `Each Physical Attack that lands deals ${damage} bonus damage\nThen Bleed loses 1 stack`, boostedNumber };
    }
    default: return {};
  }
};

/** Only the next-action share of a stacked attack buff belongs over the hand. */
const oneUseAmount = (id: StatusId, total: number, buffs: readonly TimedBuff[]) => {
  if (id === 'momentum') return total;
  if (id !== 'hone' && id !== 'might' && id !== 'surge') return 0;
  return Math.min(total, buffs.reduce((sum, buff) =>
    buff.buff === id && buff.duration === 'action' ? sum + buff.amount : sum, 0));
};


/** The chip a burst Shock leaves for a moment: its drop splashing. */
const splashChipOf = (value: number): StatusChip => ({
  key: 'shock',
  isDebuff: true,
  ...STATUS_LOOK.shock,
  text: String(value),
  title: STATUS_INFO.shock.label,
  description: `Burst for ${value}.`,
  shockCharge: SHOCK_SPLASH,
});

/** Each Protection tier is read from the marks on the shield, not a floating label. */
const TierMarks = ({ rank, top, height, stroke }: { rank: number; top: number; height: number; stroke: string }) =>
  Array.from({length: rank}, (_, mark) => {
    const x = 12 + (mark - (rank - 1) / 2) * 3.4;
    return <path key={mark} data-tier-mark d={`M${x} ${top}v${height}`} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />;
  });

const ProtectionShield = ({ tier }: { tier: number }) => {
  const divine = tier === DIVINE_PROTECTION_TIER;
  const capped = tier === TIERED_MAX_TIER || divine;
  return (
    <svg viewBox="0 0 24 24" className="size-full" aria-hidden="true"
      data-protection-tier={tier} data-protection-max={capped || undefined}>
      <path d="M12 2 21 4v6c0 5.6-3.4 9.4-9 12-5.6-2.6-9-6.4-9-12V4Z"
        fill={capped ? '#f6be43' : 'currentColor'} stroke={capped ? '#4d2b0e' : '#101822'}
        strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M5 6 12 4.4 19 6" fill="none" stroke={capped ? '#fff0b5' : '#e0efff'}
        strokeWidth="1.1" strokeLinecap="round" />
      {capped && <path data-protection-rank={divine ? 'VI' : 'IV'}
        d={divine ? 'M6.5 8.5 10 15.8l3.5-7.3M16.5 8.5v7.3' : 'M7.5 8.5v7.3m3-7.3 3.5 7.3 3.5-7.3'}
        fill="none" stroke="#382006" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />}
      {!capped && <TierMarks rank={tier} top={8.5} height={6} stroke="#071928" />}
    </svg>
  );
};

const TierStatusIcon = ({ kind, rank }: NonNullable<StatusChip['tier']>) => {
  if (kind === 'protection') return <ProtectionShield tier={rank} />;
  const capped = rank === TIERED_MAX_TIER;
  const color = !capped ? 'currentColor' : kind === 'enfeeble' ? '#09080c' : '#f6be43';
  return (
    <svg viewBox="0 0 24 24" className="size-full" aria-hidden="true"
      data-status-tier={rank} data-status-tier-kind={kind} data-status-tier-max={capped || undefined}>
      {kind === 'enfeeble'
        ? <path fill={color} stroke={capped ? '#c6bac9' : undefined} strokeWidth={capped ? 1.2 : undefined}
            strokeLinejoin="round" d="m19 2-1.2 4.2-4.2 4.2L12 8.7l-3 2.6-1-1L15 3ZM9.6 12.7l2.1-1.4 1.2 1.3-2.5 2.5 1.1 1.1-1.4 1.4-2-2-2.3 2.3-1.5-1.5 2.3-2.3-2-2L6 10.7Z" />
        : <><path d="M2 9s4-5 10-5 10 5 10 5-4 5-10 5S2 9 2 9Z" fill="none" stroke={color} strokeWidth="1.8" />
          <circle cx="12" cy="9" r="2.6" fill={color} /></>}
      {!capped && <TierMarks rank={rank} top={18.5} height={3} stroke="currentColor" />}
    </svg>
  );
};

/** A chip's own drawing in place of its glyph, if it has one. */
const chipIconOf = (chip: Pick<StatusChip, 'tier' | 'shockCharge'>) =>
  chip.tier ? <TierStatusIcon {...chip.tier} />
    : chip.shockCharge ? <ShockCharge charge={chip.shockCharge} /> : undefined;

/**
 * Every active effect on a combatant as chips, Guard first; `splashed`
 * adds a Shock that just burst, splashing (see useShockSplash).
 */
const statusChipsOf = (
  combatant: Combatant,
  splashed: number | null,
  owner?: 'player',
  timedBuffs: readonly TimedBuff[] = [],
  source?: Combatant,
  enemy?: HeroUnit,
): StatusChip[] => {
  const guard: StatusChip[] =
    owner !== 'player' && combatant.guard > 0
      ? [
          {
            key: 'guard',
            ...STATUS_LOOK.guard,
            text: String(combatant.guard),
            title: STATUS_INFO.guard.label,
            description: STATUS_INFO.guard.description,
          },
        ]
      : [];
  const order = owner === 'player'
    ? [...IMPORTANT_PLAYER_STATUSES, ...STATUS_ORDER.filter(id => !IMPORTANT_PLAYER_STATUSES.includes(id)), ...EXTRA_PLAYER_STATUSES]
    : STATUS_ORDER;
  const statuses = order.flatMap((id): StatusChip[] => {
    const fatigueNow = id === 'fatigue' ? combatant.fatigueDrawLoss ?? 0 : 0;
    const total = (id === 'armor' ? armorOf(combatant) : combatant.statuses[id]) + (id === 'wrath' ? (combatant.fieldWrath ?? 0) + equipmentValue(combatant.equipment, 'passiveWrath') : fatigueNow);
    if (!total) return [];
    const handModifier = id === 'momentum' || id === 'sharpshooter' ||
      id === 'weaken' || id === 'reflex' || isTieredStatus(id);
    const once = oneUseAmount(id, total, timedBuffs);
    const amount = total;
    const flight = id === 'aloft' ? flightChipOf(total, enemy) : undefined;
    const timedTurns = id === 'protection' ? combatant.cardProtectionTurns ?? 0
      : id === 'enfeeble' ? combatant.enfeebleTurns ?? 0
      : id === 'instinct' ? combatant.instinctTurns ?? 0
      : id === 'empower' ? combatant.empowerTurns ?? 0 : 0;
    // TURNS LEFT: timed tiers count down; untimed Protection and Reflex show one turn.
    const remainingThisTurn = owner === 'player'
      && timedBuffs.filter(buff => buff.buff === id && buff.duration === 'turn').reduce((sum, buff) => sum + buff.amount, 0) === total;
    const turnsLeft = timedTurns > 0 ? timedTurns
      : TURN_VALUE_STATUSES.has(id) ? total
      : id === 'protection' || id === 'reflex' || id === 'momentum' || remainingThisTurn ? 1 : undefined;
    const stacked = isTieredStatus(id) ? describeStackedStatus(id, amount, turnsLeft, true) : undefined;
    const durationText = turnsLeft === undefined ? '' : `${turnsLeft} ${turnsLeft === 1 ? 'turn' : 'turns'} left.`;
    return [{
      ...(turnsLeft !== undefined && { turnsLeft }),
      key: id,
      ...(isTieredStatus(id) && { tier: { kind: id, rank: id === 'protection' && amount === DIVINE_PROTECTION_TIER ? amount : Math.min(amount, TIERED_MAX_TIER) } }),
      isDebuff: STATUS_IS_AFFLICTION[id],
      ...STATUS_LOOK[id],
      text: flight ? flight.text : id === 'reflex' ? `+${Math.round(reflexDodgeOf(combatant) * 100)}%`
        : id === 'empower' ? `+${empowerPercent(amount)}%`
        : owner === 'player' && (id === 'weaken' || isTieredStatus(id))
        ? `${id === 'instinct' ? '+' : '-'}${Math.round(100 * (id === 'weaken' ? 1 - WEAKEN_DAMAGE_FACTOR : id === 'protection' ? protectionCut(amount) : tierCut(amount)))}%`
        : id === 'momentum' ? 'x' + Math.round(momentumMultiplierOf(combatant) * 100) / 100
        : TURN_VALUE_STATUSES.has(id) && id !== 'vex' && !(id === 'pin' && enemy) ? '' : chipText(id, amount),
      title: flight ? flight.title : id === 'sharpshooter' ? 'Attack Bonus'
        : id === 'momentum' && combatant.stackedMomentum === 2 ? 'Momentum 2' : stacked?.label ?? STATUS_INFO[id].label,
      description: flight ? flight.description : id === 'sharpshooter' ? sharpshooterLines(total).join('\n')
        : id === 'retaliate' && combatant.retaliateModifiers?.length
          ? [STATUS_INFO.retaliate.description, ...combatant.retaliateModifiers.map(mod => {
            const duration = mod.turnsLeft ?? (mod.untilNextTurn ? 1 : undefined);
            const count = duration ? ` (${duration} ${duration === 1 ? 'turn' : 'turns'} left)` : '';
            return `${mod.amount} ${mod.affliction ? STATUS_INFO[mod.affliction].label + ' instead of damage' : 'damage'}${count}.`;
          })].join('\n')
        : id === 'armor' && 'heroId' in combatant && combatant.heroId === 'winterfallStag' && combatant.legacyHalfArmorRecovery && !combatant.legacyArmorBreak && !combatant.legacyStagArmorBreak
          ? 'Each point blocks 1 damage from **Melee** and **Range** hits. Hits that damage HP or Guard wear off 1 Armor. If his Armor breaks, it refreshes next turn with **1 less Armor**. This does not stun him.'
        : id === 'armor' && combatant.legacyArmorBreak
          ? 'Each point blocks 1 damage from **Melee** and **Range** hits. Armor lost to hits refreshes next turn.'
        : id === 'armor' && combatant.legacyHalfArmorRecovery
          ? STATUS_INFO.armor.description.replace('three quarters', 'half')
        : stacked ? stacked.description
        : id === 'fatigue' && fatigueNow > 0
          ? `Reduce card draw by ${fatigueNow} this turn.${total > fatigueNow ? ` Draw ${total - fatigueNow} fewer cards next turn.` : ''}`
        : id === 'strained' && combatant.strainedTurns !== undefined
          ? `Gain ${total} less Energy until ${combatant.strainedTurns === 0 ? 'the end of this turn' : `the end of the next ${combatant.strainedTurns} ${combatant.strainedTurns === 1 ? 'turn' : 'turns'}`}.`
        : id === 'malaise'
          ? `Cannot use Buff cards or buff moves for ${total} more ${total === 1 ? 'turn' : 'turns'}.`
          : id === 'cloak'
          ? untargetableDescription(total)
          : id === 'parry'
          ? parryDescription(String(total), (owner === 'player' ? combatant : source)?.parryDecay ?? false)
          : [id === 'momentum' ? momentumDescriptionOf(combatant) : STATUS_INFO[id].description, !handModifier && owner === 'player' && once === total ? 'Expires after your next card.' : id === 'momentum' ? '' : durationText].filter(Boolean).join('\n'),
      ...(id in STATUS_INFO && { flavor: STATUS_INFO[id].flavor }),
      ...afflictionChipOf(id, total, combatant, source, owner === 'player'),
    }];
  });
  const splash =
    splashed !== null && combatant.statuses.shock === 0
      ? [splashChipOf(splashed)]
      : [];
  const stances: StatusChip[] = [
    ...(combatant.yulaelParryTurns ? [{ key: 'angelParry' as const, ...STATUS_LOOK.reflex, text: String(combatant.yulaelParryTurns),
      title: 'Angel Parry', description: '+' + Math.round(YULAEL_PARRY_DODGE * 100) + '% Dodge. Reflects fully dodged hits. ' +
        combatant.yulaelParryTurns + (combatant.yulaelParryTurns === 1 ? ' turn left.' : ' turns left.') }] : []),
    ...(combatant.yulaelStepDodgeTurns ? [{ key: 'starstepDodge' as const, ...STATUS_LOOK.reflex, text: '+' + Math.round(YULAEL_STARSTEP_DODGE * 100) + '%',
      title: 'Starstep', description: '+' + Math.round(YULAEL_STARSTEP_DODGE * 100) + '% Dodge this turn.' }] : []),
  ];
  return [...guard, ...stances, ...statuses, ...splash];
};

/** One pip per remaining turn. Large durations use the exact number. */
const StatusTurnPips = ({ turns }: { turns: number }) => (
  <span className="status-turn-pips" data-turns-left={turns}
    data-turn-rows={turns > 5 && turns <= MAX_DRAWN_TURNS ? 2 : 1} aria-hidden="true">
    {turns > MAX_DRAWN_TURNS
      ? <span className="status-turn-numeric">{turns}</span>
      : Array.from({ length: turns }, (_, i) => <span key={i} className="status-turn-pip" />)}
  </span>
);

/** Duration sits below the aura; the overflow tile keeps its +N badge. */
const PlayerStatusIcon = ({ chip, overflow }: {
  chip: Pick<StatusChip, 'glyph' | 'toneClass' | 'fill' | 'isDebuff' | 'turnsLeft' | 'shockCharge' | 'tier'> & { text?: string };
  overflow?: number;
}) => (
  <span className={`player-aura ${chip.toneClass}`} data-debuff={chip.isDebuff || undefined}
    style={chip.fill ? { color: chip.fill } : undefined}>
    <span className="player-aura-art">
      {chipIconOf(chip) ?? <Glyph name={chip.glyph} className="size-full" />}
      {(overflow !== undefined || /^(\d+|x[\d.]+)$/.test(chip.text ?? '')) &&
        <span className="player-aura-count" aria-hidden="true" data-chars={(overflow === undefined ? chip.text ?? '' : '+' + overflow).length}><span className="num-center">{overflow === undefined ? chip.text : '+' + overflow}</span></span>}
    </span>
    {chip.turnsLeft !== undefined && <StatusTurnPips turns={chip.turnsLeft} />}
  </span>
);

const StatusChipView = ({ chip, pending }: { chip: StatusChip; pending: boolean }) => (
  <Tooltip opensOn="click" content={{
    title: chip.title,
    boostedNumber: chip.boostedNumber,
    flavor: chip.flavor, flavorTone: chip.flavorTone,
    description: [chip.description, chip.key !== 'hex' && chip.key !== 'strained' && chip.text ? `Current: **${chip.text}**.` : '']
      .filter(Boolean).join('\n'),
  }}>
    <button type="button" className="player-aura-button" data-player-status={chip.key}
      data-arrival-pending={pending || undefined}
      aria-label={[`${chip.title} ${chip.text}`.trim(), chip.turnsLeft === undefined
        ? '' : `${chip.turnsLeft} ${chip.turnsLeft === 1 ? 'turn' : 'turns'} left`].filter(Boolean).join(', ')}>
      <PlayerStatusIcon chip={chip} />
    </button>
  </Tooltip>
);

// --- SUBCOMPONENTS ---
/** The popover: every status, its chip, name and what it does. */
const StatusPopover = ({
  chips,
  placement,
}: {
  chips: readonly StatusChip[];
  placement: FloatingPlacement;
}) => (
  <div
    role="dialog"
    aria-label="All effects"
    className={`fixed z-[100] flex flex-col gap-1.5 rounded-md border border-edge bg-surface-raised p-2 shadow-[0_6px_18px_rgb(0_0_0/0.5)] animate-tooltip-in ${placement.isAbove ? '-translate-y-full' : ''}`}
    style={{ left: placement.left, top: placement.top, width: POPOVER_WIDTH }}
    onPointerDown={(event) => event.stopPropagation()}
  >
    {chips.map((chip) => (
      <div key={chip.key} className="flex items-start gap-2">
        <span className="shrink-0 pt-0.5">
          <Chip
            glyph={chip.glyph}
            text={chip.text}
            toneClass={chip.toneClass}
            fill={chip.fill}
            turnsLeft={chip.turnsLeft}
            icon={chipIconOf(chip)}
            shape="square"
          />
        </span>
        <p className="text-[11px] leading-snug text-ink-muted">
          <span className="font-semibold text-ink">{chip.title}. </span>
          <TintedText text={chip.description} />
        </p>
      </div>
    ))}
  </div>
);

/**
 * The player's "+N" chip opens the list of effects when its HUD is full.
 */
const OverflowChip = ({
  hidden,
  all,
  auraOverflow,
}: {
  hidden: readonly StatusChip[];
  all: readonly StatusChip[];
  auraOverflow?: 'buffs' | 'debuffs';
}) => {
  const [placement, setPlacement] = useState<FloatingPlacement | null>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const first = hidden[0];

  // CLOSE ON ANY PRESS OUTSIDE (the popover stops its own presses)
  useEffect(() => {
    if (!placement) return;
    const close = () => setPlacement(null);
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [placement]);

  /** Opens the popover over the chip, or closes it if open. */
  const toggle = (event: MouseEvent | KeyboardEvent) => {
    event.stopPropagation();
    const rect = triggerRef.current?.getBoundingClientRect();
    if (placement || !rect) return setPlacement(null);
    setPlacement(placeFloating(rect, POPOVER_WIDTH, POPOVER_MIN_ROOM_ABOVE));
  };

  if (!first) return null;
  return (
    <>
      <span
        ref={triggerRef}
        role="button"
        tabIndex={0}
        aria-label={`${hidden.length} more effects`}
        data-aura-overflow={auraOverflow}
        aria-expanded={placement !== null}
        onClick={toggle}
        onKeyDown={(event) => event.key === 'Enter' && toggle(event)}
        onPointerDown={(event) => event.stopPropagation()}
        className="pointer-events-auto inline-flex cursor-pointer"
      >
        <PlayerStatusIcon chip={{ glyph: first.glyph, toneClass: 'text-ink', isDebuff: !!first.isDebuff }} overflow={hidden.length} />
      </span>
      {placement &&
        createPortal(
          <StatusPopover chips={all} placement={placement} />,
          document.body
        )}
    </>
  );
};

// --- COMPONENT ---
/** Maximum tiles per row on either side of the HP shield. */
const ENEMY_STATUS_COLUMNS = 6;
/** Lift an enemy tile's popover clear of the tile and the HP shield beside it (px). */
const ENEMY_TILE_POPOVER_GAP = 22;

/** An enemy's small status tile retains its full detail on click. */
export const EnemyStatusTile = ({ chip }: { chip: StatusChip }) => (
  <Tooltip opensOn="click" gap={ENEMY_TILE_POPOVER_GAP} fitToViewport={chip.isBossPassive ?? false}
    content={{
      title: chip.title, description: chip.description, boostedNumber: chip.boostedNumber,
      flavor: chip.flavor, flavorTone: chip.flavorTone,
      ...(chip.isBossPassive && {
        look: { glyph: chip.glyph, toneClass: chip.toneClass },
        body: <div className="text-accent [&_*]:text-accent"><RichText text={chip.description} /></div>,
      }),
    }}>
    <button type="button" aria-label={(chip.key === 'aloft' ? chip.title : [chip.title, chip.text].join(' ').trim()) + (chip.turnsLeft !== undefined ? ', ' + chip.turnsLeft + (chip.turnsLeft === 1 ? ' turn left' : ' turns left') : '')}
      data-status={chip.key}
      data-boss-passive={chip.isBossPassive || undefined}
      className={`relative grid size-6 cursor-pointer place-items-center rounded-[3px] bg-surface-sunken ring-1 focus-visible:outline-2 focus-visible:outline-accent ${chip.isBossPassive ? 'ring-accent/75' : 'ring-edge'} ${chip.fill ? 'text-black' : chip.toneClass}`}
      style={{backgroundColor: chip.fill}}>
      <span className="enemy-status-icon" aria-hidden="true">
        {chipIconOf(chip) ?? <Glyph name={chip.glyph} className="block size-full" />}
      </span>
      {!chip.tier && chip.text && <span className="enemy-status-count" aria-hidden="true"
        data-chars={chip.text.length}><span className={`num-center ${chip.isBossPassive ? 'text-accent' : ''}`}>{chip.text}</span></span>}
      {chip.turnsLeft !== undefined && <StatusTurnPips turns={chip.turnsLeft} />}
    </button>
  </Tooltip>
);

/** Render one side of the HP shield, keeping the first effect closest to HP. */
function EnemyEffectGroup({ chips, side }: { chips: readonly StatusChip[]; side: 'buffs' | 'debuffs' }) {
  return <div role={chips.length ? 'group' : undefined} aria-label={chips.length ? `Enemy ${side}` : undefined}
    data-effect-side={side} className="enemy-status-grid"
    style={{ '--enemy-status-columns': Math.min(chips.length, ENEMY_STATUS_COLUMNS) || 1 } as CSSProperties}>
    {chips.map(chip => <EnemyStatusTile key={chip.key} chip={chip} />)}
  </div>;
}

/** Disrupt shows the live reduction, not the historical number of casts. */
const disruptChipOf = (unit: HeroUnit): StatusChip[] => {
  const amount = unit.disruptedOutput ?? 0;
  if (amount <= 0) return [];
  return [{
    ...INTENT_LOOK.disrupt,
    key: 'disrupt',
    isDebuff: true,
    text: String(amount),
    title: DISRUPT_INFO.label,
    description: DISRUPT_INFO.description.replace('**N**', `**${amount}**`),
  }];
};

/** Center HP between beneficial and harmful effects, without moving the shield. */
export const EnemyStatuses = ({
  combatant, passives, source, children,
}: {
  combatant: HeroUnit;
  source: Combatant;
  passives: readonly PassiveId[];
  children: ReactNode;
}) => {
  const splashed = useShockSplash(combatant);
  const climb = useCurseClimb(combatant.uid);
  const shownUnit = climb === undefined ? combatant : { ...combatant, ...climb };
  const chips = [
    ...passiveChipsOf(passives, combatant),
    ...disruptChipOf(shownUnit),
    ...((combatant.stunTurns ?? 0) > 0 ? [{ key: 'stun' as const, ...INTENT_LOOK.stun, isDebuff: true,
      text: String(combatant.stunTurns), title: `Stun ${combatant.stunTurns}`, description: 'Skips its next turn.' }] : []),
    ...(combatant.summonTaunt ? [{ key: 'taunt' as const, glyph: 'taunt' as const, toneClass: 'text-hp',
      text: String(combatant.summonTaunt.turns), title: 'Taunt', isDebuff: true,
      description: 'Melee attacks target the summon that cast **Taunt**.' }] : []),
    ...statusChipsOf(shownUnit, splashed, undefined, [], source, shownUnit),
    ...godlyBlessingChipOf(combatant),
  ];
  return <>
    <EnemyEffectGroup side="buffs" chips={chips.filter(chip => !chip.isDebuff)} />
    {children}
    <EnemyEffectGroup side="debuffs" chips={chips.filter(chip => chip.isDebuff)} />
  </>;
};

type StatusArrival = { id: number; chip: StatusChip };
const ARRIVAL_HOLD_MS = 800;
const ARRIVAL_FLY_MS = 410;

/** Hold the enlarged tile at center, then measure its live corner destination. */
const StatusArrivalTile = ({ arrival, row, onFinish }: {
  arrival: StatusArrival;
  row: HTMLDivElement;
  onFinish: (id: number) => void;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const { chip, id } = arrival;
  useEffect(() => {
    const tile = ref.current;
    if (!tile) return;
    let animation: Animation | undefined;
    const hold = window.setTimeout(() => {
      const anchor = row.querySelector(`[data-player-status="${chip.key}"]`) ??
        row.querySelector(`[data-aura-overflow="${chip.isDebuff ? 'debuffs' : 'buffs'}"]`);
      const from = tile.getBoundingClientRect();
      const to = anchor?.getBoundingClientRect();
      if (typeof tile.animate !== 'function') {
        onFinish(id);
        return;
      }
      const canFly = !prefersReducedMotion() && to && to.width > 0 && from.width > 0;
      animation = tile.animate(canFly ? [
        { transform: 'none', opacity: 1 },
        { transform: `translate(${to.left + to.width / 2 - from.left - from.width / 2}px, ${to.top + to.height / 2 - from.top - from.height / 2}px) scale(${to.width / from.width})`, opacity: .9 },
      ] : [{ opacity: 1 }, { opacity: 0 }], {
        duration: canFly ? ARRIVAL_FLY_MS : 170,
        easing: 'cubic-bezier(.35, 0, .25, 1)',
        fill: 'forwards',
      });
      animation.onfinish = () => onFinish(id);
    }, ARRIVAL_HOLD_MS);
    return () => {
      window.clearTimeout(hold);
      if (animation) {
        animation.onfinish = null;
        animation.cancel();
      }
    };
  }, [chip, id, row, onFinish]);
  return <div ref={ref} className={`player-status-arrival ${chip.toneClass}`} data-status-arrival={chip.key}
    style={chip.fill ? { color: chip.fill } : undefined}>
    {chipIconOf(chip) ?? <Glyph name={chip.glyph} className="size-full" />}
  </div>;
};

/** Each row keeps its effects separate and folds excess tiles into +N. */
const PlayerAuraRow = ({ chips, side, runBuff, arriving }: {
  chips: readonly StatusChip[];
  side: 'buffs' | 'debuffs';
  runBuff?: ReactNode;
  arriving: ReadonlySet<StatusChip['key']>;
}) => {
  // Momentum drives the next melee decision, so reserve its slot before measuring overflow.
  const momentum = chips.find(chip => chip.key === 'momentum');
  const foldable = momentum ? chips.filter(chip => chip !== momentum) : chips;
  const { spaceRef, measureRef, overflowRef, fitCount } = useFitCount(foldable.length);
  const hidden = foldable.slice(fitCount);
  return <div className="player-aura-group" role="group" aria-label={`Player ${side}`}>
    <div ref={spaceRef} className="player-aura-space">
      <div ref={measureRef} aria-hidden="true" className="player-aura-row invisible h-0 overflow-hidden">
        {foldable.map(chip => <PlayerStatusIcon key={chip.key} chip={chip} />)}
      </div>
      <span ref={overflowRef} aria-hidden="true" className="invisible absolute left-0 top-0">
        <PlayerStatusIcon chip={{ glyph: 'eye', toneClass: 'text-ink' }} overflow={9} />
      </span>
      <div className="player-aura-row">
        {hidden.length > 0 && <OverflowChip hidden={hidden} all={chips} auraOverflow={side} />}
        {foldable.slice(0, fitCount).map(chip => <StatusChipView key={chip.key} chip={chip} pending={arriving.has(chip.key)} />)}
      </div>
    </div>
    {momentum && <StatusChipView chip={momentum} pending={arriving.has('momentum')} />}
    {runBuff && <div className="player-aura-run">{runBuff}</div>}
  </div>;
};

export const StatusRow = ({ combatant, timedBuffs, runBuff, whiteoutPulse }: {
  combatant: Combatant;
  timedBuffs?: readonly TimedBuff[];
  runBuff?: ReactNode;
  whiteoutPulse?: string | undefined;
}) => {
  const splashed = useShockSplash(combatant);
  const chips = statusChipsOf(combatant, splashed, 'player', timedBuffs);
  const rowRef = useRef<HTMLDivElement>(null);
  const previous = useRef(combatant.statuses);
  const lastWhiteoutPulse = useRef<string | undefined>(undefined);
  const lastProtectionCasts = useRef(combatant.cardProtectionCasts ?? 0);
  const nextId = useRef(0);
  const [arrivalLayer, setArrivalLayer] = useState<{
    row: HTMLDivElement;
    table: Element;
    tiles: StatusArrival[];
  } | null>(null);

  useLayoutEffect(() => {
    const pulsed = whiteoutPulse !== undefined && whiteoutPulse !== lastWhiteoutPulse.current && combatant.statuses.frost > 0;
    if (pulsed || whiteoutPulse === undefined) lastWhiteoutPulse.current = whiteoutPulse;
    const casts = combatant.cardProtectionCasts ?? 0;
    const protectionCast = casts > lastProtectionCasts.current;
    lastProtectionCasts.current = casts;
    const gained = new Set<StatusChip['key']>(gainedStatusIds(previous.current, combatant.statuses, pulsed, protectionCast));
    previous.current = combatant.statuses;
    if (!gained.size) return;
    const fresh = chips.filter(chip => gained.has(chip.key))
      .map(chip => ({ id: nextId.current++, chip }));
    const row = rowRef.current;
    const table = row?.closest('.dueling-table');
    if (!row || !table || !fresh.length) return;
    setArrivalLayer(current => ({ row, table, tiles: [...(current?.tiles ?? []), ...fresh] }));
  }, [chips, combatant.statuses, combatant.cardProtectionCasts, whiteoutPulse]);

  const finish = useCallback((id: number) => setArrivalLayer(current => {
    if (!current) return null;
    const tiles = current.tiles.filter(arrival => arrival.id !== id);
    return tiles.length ? { ...current, tiles } : null;
  }), []);
  const arriving = new Set(arrivalLayer?.tiles.map(({ chip }) => chip.key));
  const buffs = chips.filter(chip => !chip.isDebuff);
  const debuffs = chips.filter(chip => chip.isDebuff);
  if (!chips.length && !runBuff && !arrivalLayer) return null;
  return <div ref={rowRef} className="table-player-status" role="group" aria-label="Player status effects" data-tooltip-size="medium">
    {(buffs.length > 0 || runBuff) && <PlayerAuraRow chips={buffs} side="buffs" runBuff={runBuff} arriving={arriving} />}
    {debuffs.length > 0 && <PlayerAuraRow chips={debuffs} side="debuffs" arriving={arriving} />}
    {arrivalLayer && createPortal(
      <div className="player-status-arrivals" aria-hidden="true">
        {arrivalLayer.tiles.map(arrival => <StatusArrivalTile key={arrival.id} arrival={arrival} row={arrivalLayer.row} onFinish={finish} />)}
      </div>,
      arrivalLayer.table
    )}
  </div>;
};
