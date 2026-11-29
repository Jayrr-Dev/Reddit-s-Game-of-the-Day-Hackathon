// ===================================================================
// STATUS ROW
// A boss's passives (gold), then Guard and any active statuses on a
// combatant, as square chips
// (intents are round, so effects in play read apart from what's coming).
// Enemy effects wrap after six per side and never hide. Player effects
// still collapse into +N if their corner HUD runs out of space.
// ===================================================================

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
import {
  tierNumeral,
  sharpshooterLines,
  untargetableDescription,
  burnDescription,
  DISRUPT_INFO,
  PASSIVE_INFO,
  PROTECTION_CAP_RULE,
  STATUS_INFO,
} from '../../../shared/game/describe';
import {
  incomingAfflictionDamage,
  bleedBiteOf,
  hexAfterGrowth,
  hexBurstDamage,
  tierCut,
  protectionCut,
} from '../../../shared/game/combatant';
import {
  WEAKEN_DAMAGE_FACTOR,
  SHOCK_BURST_FACTOR,
  TIERED_MAX_TIER,
  DIVINE_PROTECTION_TIER,
  MALAISE_TURNS,
  STATUS_IS_AFFLICTION,
} from '../../../shared/game/rules';
import { aloftDistance } from '../../../shared/game/battlefield';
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
import { TintedText } from '../ui/RichText';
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
type TieredStatus = 'protection' | 'enfeeble' | 'instinct';
type StatusChip = Required<Pick<ChipProps, 'glyph' | 'text' | 'toneClass'>> &
  Pick<ChipProps, 'fill' | 'turnsLeft'> & {
    /** Shock's drop stage, drawn in place of its glyph. */
    shockCharge?: Charge;
    tier?: { kind: TieredStatus; rank: number };
    isDebuff?: boolean;
    key: StatusId | PassiveId | 'guard' | 'disrupt';
    title: string;
    description: string;
  };

// --- CONSTANTS ---
const IMPORTANT_PLAYER_STATUSES: readonly StatusId[] = ['momentum', 'hex', 'poison', 'burn', 'bleed', 'shock'];
/** These effects store duration as their value, rather than potency or stacks. */
const TURN_VALUE_STATUSES: ReadonlySet<StatusId> = new Set([
  'cloak', 'hitLimit', 'malaise', 'pin', 'scramble', 'sharpshooter', 'vex', 'weaken',
]);
const MAX_DRAWN_TURNS = 9;
const EXTRA_PLAYER_STATUSES: readonly StatusId[] = ['pin', 'fatigue', 'fatigueAll', 'scramble'];
const isTieredStatus = (id: StatusId): id is TieredStatus =>
  id === 'protection' || id === 'enfeeble' || id === 'instinct';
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
  'protection',
  'reinforce',
  'brace',
  'cloak',
  // ATTACK
  'wrath',
  'might',
  'hone',
  'sharpshooter',
  'berserker',
  'bane',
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
  if (id === 'momentum') return '';
  if (id === 'protection' && value === DIVINE_PROTECTION_TIER) return 'VI';
  if (isTieredStatus(id)) return tierNumeral(value);
  return String(value);
};

/** A boss's passives as gold chips (always on, so they come first). */
const passiveChipsOf = (passives: readonly PassiveId[]): StatusChip[] =>
  passives.map((id) => ({
    key: id,
    ...PASSIVE_LOOK[id],
    fill: toneVarOf(PASSIVE_LOOK[id]),
    title: PASSIVE_INFO[id].label,
    description: PASSIVE_INFO[id].description,
  }));

/** Short Hex rules and the next relevant outcome for this unit. */
const hexChipOf = (hex: number, target: Combatant, source?: Combatant, isPlayer = false): Partial<StatusChip> => {
  const next = hexAfterGrowth(hex);
  const opening = hexBurstDamage(target, hex, source);
  const action = isPlayer ? 0 : hexBurstDamage(target, next, source);
  const displaced = hexBurstDamage(target, hex, source, 'displacement');
  return {
    fill: (opening || action) ? toneVarOf(STATUS_LOOK.hex) : undefined,
    text: String(hex),
    description: [
      `**Stacks: ${hex}**. Bursts at **3, 6, 9…**. Each trigger spends **1**.`,
      `Reapply Hex: bursts at the new stack count.`,
      `Forced movement: **${displaced} damage** at any stack count.`,
      opening && `Turn start: **${opening} damage**.`,
      !isPlayer && `Hex cards that don’t directly curse this unit: **+1**${action ? `, then **${action} damage**` : ''}.`,
    ].filter(Boolean).join('\n'),
  };
};

/** Active Shock is always primed. Show the damage the next attack will trigger. */
const shockChipOf = (combatant: Combatant, source?: Combatant): Partial<StatusChip> => ({
  shockCharge: SHOCK_PRIMED,
  description: `Next attack: ${incomingAfflictionDamage(combatant, combatant.statuses.shock * SHOCK_BURST_FACTOR, source)} Shock damage. Halves after bursting.`,
});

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
  const capped = tier === TIERED_MAX_TIER || tier === DIVINE_PROTECTION_TIER;
  return (
    <svg viewBox="0 0 24 24" className="size-full" aria-hidden="true"
      data-protection-tier={tier} data-protection-max={capped || undefined}>
      <path d="M12 2 21 4v6c0 5.6-3.4 9.4-9 12-5.6-2.6-9-6.4-9-12V4Z"
        fill={capped ? '#f6be43' : 'currentColor'} stroke={capped ? '#4d2b0e' : '#101822'}
        strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M5 6 12 4.4 19 6" fill="none" stroke={capped ? '#fff0b5' : '#e0efff'}
        strokeWidth="1.1" strokeLinecap="round" />
      {tier === DIVINE_PROTECTION_TIER && <text x="12" y="15.3" textAnchor="middle"
        className="font-display" fontSize="11" fontWeight="900" fill="#382006">VI</text>}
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
  source?: Combatant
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
    const total = combatant.statuses[id];
    if (!total) return [];
    const handModifier = id === 'momentum' || id === 'sharpshooter' ||
      id === 'weaken' || id === 'reflex' || isTieredStatus(id);
    const once = oneUseAmount(id, total, timedBuffs);
    const amount = total;
    const approach = 'approachedAloft' in combatant ? Number(combatant.approachedAloft ?? 0) : 0;
    const horizon = id === 'aloft' ? aloftDistance(total, approach) : 0;
    const timedTurns = id === 'protection' ? combatant.cardProtectionTurns ?? 0
      : id === 'enfeeble' ? combatant.enfeebleTurns ?? 0
      : id === 'instinct' ? combatant.instinctTurns ?? 0 : 0;
    // TURNS LEFT: timed tiers count down; untimed Protection and Reflex show one turn.
    const remainingThisTurn = owner === 'player'
      && timedBuffs.filter(buff => buff.buff === id && buff.duration === 'turn').reduce((sum, buff) => sum + buff.amount, 0) === total;
    const turnsLeft = timedTurns > 0 ? timedTurns
      : TURN_VALUE_STATUSES.has(id) ? total
      : id === 'protection' || id === 'reflex' || id === 'momentum' || remainingThisTurn ? 1 : undefined;
    const durationText = turnsLeft === undefined ? '' : `${turnsLeft} ${turnsLeft === 1 ? 'turn' : 'turns'} left.`;
    return [{
      ...(turnsLeft !== undefined && { turnsLeft }),
      key: id,
      ...(isTieredStatus(id) && { tier: { kind: id, rank: id === 'protection' && amount === DIVINE_PROTECTION_TIER ? amount : Math.min(amount, TIERED_MAX_TIER) } }),
      isDebuff: STATUS_IS_AFFLICTION[id],
      ...STATUS_LOOK[id],
      text: id === 'aloft' ? String(horizon) : id === 'reflex' ? `+${Math.round(reflexDodgeOf(combatant) * 100)}%`
        : owner === 'player' && (id === 'weaken' || isTieredStatus(id))
        ? `${id === 'instinct' ? '+' : '-'}${Math.round(100 * (id === 'weaken' ? 1 - WEAKEN_DAMAGE_FACTOR : tierCut(amount)))}%`
        : TURN_VALUE_STATUSES.has(id) && id !== 'vex' ? '' : chipText(id, amount),
      title: id === 'aloft' ? 'Horizon ' + horizon : id === 'sharpshooter' ? 'Attack Bonus'
        : id === 'instinct' && amount === TIERED_MAX_TIER ? 'Ultra Instinct' : STATUS_INFO[id].label,
      description: id === 'aloft' ? 'Aloft. Pull ' + horizon + ' to bring it down.\n' + STATUS_INFO.aloft.description.split('\n').slice(2).join('\n') : id === 'sharpshooter' ? sharpshooterLines(total).join('\n')
        : isTieredStatus(id)
        ? [
            `Tier ${id === 'protection' && amount === DIVINE_PROTECTION_TIER ? 'VI' : tierNumeral(amount)}: **${Math.round(100 * (id === 'protection' ? protectionCut(amount) : tierCut(amount)))}%** ${id === 'protection'
              ? 'less hit and affliction damage.' : id === 'enfeeble'
                ? 'less attack damage dealt.' : 'dodge chance. Hex cannot be dodged.'}`,
            ...(durationText ? [durationText] : []),
            ...(id === 'protection' && amount === TIERED_MAX_TIER ? [PROTECTION_CAP_RULE] : []),
            ...(amount === TIERED_MAX_TIER ? [`On expiry: **Malaise ${MALAISE_TURNS}**.`] : []),
          ].join('\n')
        : id === 'malaise'
          ? `Cannot use Buff cards or buff moves for ${total} more ${total === 1 ? 'turn' : 'turns'}.`
          : id === 'cloak'
          ? untargetableDescription(total)
          : [STATUS_INFO[id].description, !handModifier && owner === 'player' && once === total ? 'Expires after your next card.' : id === 'momentum' ? '' : durationText].filter(Boolean).join('\n'),
      ...(id === 'hex' ? hexChipOf(total, combatant, source, owner === 'player') : {}),
      ...(id === 'shock' ? shockChipOf(combatant, source) : {}),
      ...(id === 'poison' ? {description: `Deals ${incomingAfflictionDamage(combatant, total, source)} damage ${owner === 'player' ? 'at the start of your turn' : 'before each action'}, then loses 1 stack.`} : {}),
      ...(id === 'burn' ? {description: burnDescription(incomingAfflictionDamage(combatant, total, source), owner !== 'player')} : {}),
      ...(id === 'bleed' ? {description: `Each landed Melee or Range hit adds ${incomingAfflictionDamage(combatant, bleedBiteOf(total), source)} Bleed damage. The total lands after the attack, then Bleed loses 1 stack.`} : {}),
    }];
  });
  const splash =
    splashed !== null && combatant.statuses.shock === 0
      ? [splashChipOf(splashed)]
      : [];
  return [...guard, ...statuses, ...splash];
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
      {(overflow !== undefined || /^\d+$/.test(chip.text ?? '')) &&
        <span className="player-aura-count" aria-hidden="true"><span className="num-center">{overflow === undefined ? chip.text : '+' + overflow}</span></span>}
    </span>
    {chip.turnsLeft !== undefined && <StatusTurnPips turns={chip.turnsLeft} />}
  </span>
);

const StatusChipView = ({ chip, pending }: { chip: StatusChip; pending: boolean }) => (
  <Tooltip opensOn="click" content={{
    title: chip.title,
    description: [chip.description, chip.key !== 'hex' && chip.text ? `Current: **${chip.text}**.` : '']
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
const EnemyStatusTile = ({ chip }: { chip: StatusChip }) => (
  <Tooltip opensOn="click" gap={ENEMY_TILE_POPOVER_GAP}
    content={{title: chip.title, description: chip.description}}>
    <button type="button" aria-label={(chip.key === 'aloft' ? chip.title : [chip.title, chip.text].join(' ').trim()) + (chip.turnsLeft !== undefined ? ', ' + chip.turnsLeft + (chip.turnsLeft === 1 ? ' turn left' : ' turns left') : '')}
      data-status={chip.key}
      className={`relative grid size-6 cursor-pointer place-items-center rounded-[3px] bg-surface-sunken ring-1 ring-edge focus-visible:outline-2 focus-visible:outline-accent ${chip.fill ? 'text-black' : chip.toneClass}`}
      style={{backgroundColor: chip.fill}}>
      <span className="enemy-status-icon" aria-hidden="true">
        {chipIconOf(chip) ?? <Glyph name={chip.glyph} className="block size-full" />}
      </span>
      {!chip.tier && chip.text && <span className="enemy-status-count" aria-hidden="true"
        data-chars={chip.text.length}><span className="num-center">{chip.text}</span></span>}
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
    description: DISRUPT_INFO.description.replace('-N', `**-${amount}**`),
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
  const chips = [
    ...passiveChipsOf(passives),
    ...disruptChipOf(combatant),
    ...statusChipsOf(combatant, splashed, undefined, [], source),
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

export const StatusRow = ({ combatant, timedBuffs, runBuff }: {
  combatant: Combatant;
  timedBuffs?: readonly TimedBuff[];
  runBuff?: ReactNode;
}) => {
  const splashed = useShockSplash(combatant);
  const chips = statusChipsOf(combatant, splashed, 'player', timedBuffs);
  const rowRef = useRef<HTMLDivElement>(null);
  const previous = useRef(combatant.statuses);
  const nextId = useRef(0);
  const [arrivalLayer, setArrivalLayer] = useState<{
    row: HTMLDivElement;
    table: Element;
    tiles: StatusArrival[];
  } | null>(null);

  useLayoutEffect(() => {
    const gained = new Set<StatusChip['key']>(gainedStatusIds(previous.current, combatant.statuses));
    previous.current = combatant.statuses;
    if (!gained.size) return;
    const fresh = chips.filter(chip => gained.has(chip.key))
      .map(chip => ({ id: nextId.current++, chip }));
    const row = rowRef.current;
    const table = row?.closest('.dueling-table');
    if (!row || !table || !fresh.length) return;
    setArrivalLayer(current => ({ row, table, tiles: [...(current?.tiles ?? []), ...fresh] }));
  }, [chips, combatant.statuses]);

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
