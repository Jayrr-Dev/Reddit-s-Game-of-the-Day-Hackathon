// ===================================================================
// HERO PLATE
// The figure anchors its intent at the head and its HP at the feet.
// Both stay legible at screen size, independent of the sprite's scale.
// ===================================================================

import { YULAEL_BOSS_ID } from '../../../../shared/game/angelknightYulael';
import { isKemorHovering } from '../../../../shared/game/kemor';
import { createPortal } from 'react-dom';
import { memo, useLayoutEffect, useRef, useState } from 'react';
import {
  ARRIVING_MOVE,
  describeHeroIntent,
  hasSignatureIntent,
  OUT_OF_RANGE_INFO, CLOSE_QUARTERS_INFO, LEGACY_OUT_OF_RANGE_DESCRIPTION,
  type MoveIntent,
  type IntentKind,
} from '../../../../shared/game/describe';
import {
  passivesOf,
} from '../../../../shared/game/combat';
import { getHero } from '../../../../shared/game/heroes';
import { debuffPowerOf } from '../../../../shared/game/skills';
import type { Combatant, HeroUnit } from '../../../../shared/game/types';
import { INTENT_LOOK, TIER_NAME_CLASS, toneVarOf } from '../../../content/visuals';
import { Chip } from '../../ui/Chip';
import { Glyph } from '../../ui/Glyph';
import { Tooltip } from '../../ui/Tooltip';
import { EnemyStatuses } from '../StatusRow';
import { FLOATING_UID_ATTR, PLATE_UID_ATTR } from '../../../hooks/usePlateSpacing';
import type { FieldObject } from '../../../../shared/game/fieldObjects';
import { unitTypeLine } from '../../../../shared/game/unitNicknames';
import { EnemyHealthShield } from './EnemyHealthShield';
import { MoveEffect } from '../MoveEffect';

// --- CONSTANTS ---
/** A marching unit's HP plate fades in once the body has mostly landed. */
const FORMATION_PLATE_LAG_MS = 360;

// --- TYPES ---
export type HeroPlateProps = {
  unit: HeroUnit;
  player: Combatant;
  showName: boolean;
  formationDelay?: number | undefined;
  combatTurn: number;
  travelRows: number;
  /** Every hero on the field (the plan shown depends on them). */
  field: readonly HeroUnit[];
  fieldObjects?: readonly FieldObject[] | undefined;
  /** True on a fresh wave's arrival turn: heroes walk in and do not attack. */
  isArriving?: boolean;
  /**
   * Set while a held card can target this hero. The plate (health and
   * intent) then takes the tap too, so a hero standing behind a big front
   * unit can still be picked by its plate.
   */
  onTarget?: (() => void) | undefined;
  /** Hovering the plate counts as hovering its hero (mouse only). */
  onHover?: ((hovered: boolean) => void) | undefined;
};

// --- SUBCOMPONENTS ---
/** Attacks and known Guard gains show their values at a glance. */
function isAttackIntent(kind: IntentKind) {
  return kind === 'attack' || kind === 'range' || kind === 'magic';
}

const intentValue = (kind: IntentKind, value: string) => isAttackIntent(kind) || kind === 'guard' ? value : '';

/** Use the old intent badge fill as the icon and text color. */
function intentFill(kind: IntentKind) {
  if (isAttackIntent(kind)) return '#f08080';
  if (kind === 'heal') return 'var(--color-heal)';
  if (kind === 'guard') return 'var(--color-guard)';
  return undefined;
}
/**
 * The popover under an intent chip: each effect in its battlefield
 * colour with bright numbers (the same MoveEffect as the unit info
 * window). The positioning note was dropped: Sam found it noise.
 */
const IntentPopoverBody = ({ move }: { move: MoveIntent }) => (
  <ul className="intent-popover">
    {move.intents.map((intent, index) => <MoveEffect key={index} intent={intent} signature={hasSignatureIntent(move)} />)}
  </ul>
);

/**
 * One unframed chip per move. Ordinary effects keep their intent colors.
 */
const MoveChip = ({ move, legacy, kemorHover }: { move: MoveIntent; legacy?: boolean; kemorHover?: boolean }) => {
  const penalty = move.intents.find(intent => intent.rangePenalty)?.rangePenalty;
  const info = penalty === 'close' ? CLOSE_QUARTERS_INFO : OUT_OF_RANGE_INFO;
  const [lead, ...rest] = move.intents;
  if (!lead) return null;
  const signature = hasSignatureIntent(move);
  const attack = (
    <Chip
      {...INTENT_LOOK[lead.kind]}
      shape="plain"
      signature={signature}
      icon={kemorHover && lead.kind === 'soar' ? <svg className="kemor-hover-icon" viewBox="0 0 20 20" role="img"
                aria-label="Hover. Charge to reach him in melee. Ranged and magic attacks face 25% evasion.">
                <title>Hover: Charge to reach him in melee. Ranged and magic attacks face 25% evasion.</title>
                <path d="M10 2l1.2 2.8L14 6l-2.8 1.2L10 10 8.8 7.2 6 6l2.8-1.2L10 2Z" fill="currentColor" />
                <path d="M2 11c3 0 4.5 3 8 3s5-3 8-3M5 15c2 .3 2.8 2 5 2s3-1.7 5-2" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              </svg> : undefined}
      fill={intentFill(lead.kind)}
      disrupted={lead.disrupted}
      text={lead.showValue ? lead.text : intentValue(lead.kind, lead.text)}
      hoverText={isAttackIntent(lead.kind) ? lead.hoverText : undefined}
      extras={rest.map((intent) => ({
        glyph: INTENT_LOOK[intent.kind].glyph,
        text: intent.showValue ? intent.text : intentValue(intent.kind, intent.text),
        hoverText: isAttackIntent(intent.kind) ? intent.hoverText : undefined,
        fill: intentFill(intent.kind) ?? toneVarOf(INTENT_LOOK[intent.kind]),
        disrupted: intent.disrupted,
      }))}
      info={{
        title: move.name,
        signatureTitle: signature,
        description: move.intents.map(intent => intent.label).join('\n'),
        body: <IntentPopoverBody move={move} />,
      }}
    />
  );
  if (!penalty) return attack;
  return (
    <div className="battlefield-intent-group">
      <Tooltip content={{ title: info.label, description: legacy ? LEGACY_OUT_OF_RANGE_DESCRIPTION : info.description }} opensOn="click">
        <button type="button" className="battlefield-intent-range" data-out-of-range={penalty === 'distance' ? '' : undefined} aria-label={info.label}>
          <Glyph name={legacy ? "eyeOff" : "longrangeArrow"} className="size-[.9375rem]" />
        </button>
      </Tooltip>
      {attack}
    </div>
  );
};

/**
 * The hero’s next moves, in execution order. Yulael reads left to right.
 */
const IntentChips = ({
  unit,
  field,
  fieldObjects,
  player,
  combatTurn,
  travelRows,
  debuffBonus = 0,
  isArriving = false,
}: {
  unit: HeroUnit;
  field: readonly HeroUnit[];
  fieldObjects?: readonly FieldObject[] | undefined;
  player: Combatant;
  combatTurn: number;
  travelRows: number;
  /** The villain's Debilitate share, so attack chips show the real hit. */
  debuffBonus?: number;
  isArriving?: boolean;
}) => {
  const moves = isArriving ? [ARRIVING_MOVE] : describeHeroIntent(unit, field, debuffBonus, player, fieldObjects, { turn: combatTurn, travelRows }).moves;
  const row = unit.heroId === YULAEL_BOSS_ID && moves.length > 1;
  return <div className="hero-action-chips" data-action-layout={row ? 'row' : undefined}
    role={row ? 'group' : undefined} aria-label={row ? 'Upcoming actions, in order' : undefined}>
    {moves.map((move, index) => (
      <MoveChip key={`${move.name}-${index}`} move={move} legacy={!!player.legacyRangeRules} kemorHover={isKemorHovering(unit)} />
    ))}
  </div>;
};

/** Decorative orbit; the Stunned intent still provides the accessible status. */
const StunStars = () => (
  <div className="stun-stars" aria-hidden="true">
    {[0, 1, 2].map(index => (
      <svg key={index} className="stun-star" viewBox="0 0 20 20">
        <path d="m10 1.8 2.2 5 5.5.6-4 3.7 1.1 5.3-4.8-2.7-4.8 2.7 1.1-5.3-4-3.7 5.5-.6z" />
      </svg>
    ))}
  </div>
);

// --- COMPONENT ---
/** Renders one hero's plate, with color-coded names for elites and bosses. */
export const HeroPlate = memo(function HeroPlate({ unit, field, fieldObjects, player, combatTurn, travelRows, showName, formationDelay, isArriving = false, onTarget, onHover }: HeroPlateProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    setLayer(
      anchorRef.current
        ?.closest('.dueling-table')
        ?.querySelector('.hero-plate-layer') ?? null
    );
  }, []);
  const { tier, name } = getHero(unit.heroId);
  const nameClass = TIER_NAME_CLASS[tier];
  return (
    <>
      <div
        ref={anchorRef}
        aria-hidden="true"
        {...{ [PLATE_UID_ATTR]: unit.uid }}
        className="pointer-events-none shrink-0 origin-bottom"
      />
      {layer &&
        createPortal(
          <div
            {...{ [FLOATING_UID_ATTR]: unit.uid }}
            onClick={(event) => { event.stopPropagation(); onTarget?.(); }}
            onPointerEnter={onTarget && onHover ? event => { if (event.pointerType === 'mouse') onHover(true); } : undefined}
            onPointerLeave={onTarget && onHover ? event => { if (event.pointerType === 'mouse') onHover(false); } : undefined}
            data-hero-kind={unit.heroId}
            data-plate-target={onTarget ? '' : undefined}
            className={`hero-plate ${onTarget ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'} absolute top-0 invisible ${formationDelay === undefined ? '' : 'formation-plate-arrival'}`}
            style={formationDelay === undefined ? undefined : { animationDelay: `${formationDelay + FORMATION_PLATE_LAG_MS}ms` }}
          >
            <div className="hero-plate-head">
              {unit.hp > 0 && (unit.stunTurns ?? 0) > 0 && <StunStars />}
              {showName && <span
                data-hero-tier={tier}
                className={`hero-plate-name font-display font-bold text-[11px] uppercase leading-tight tracking-wider ${nameClass}`}
              >
                {unit.nickname ?? name}{unit.phase === 2 && <span className="ml-1 text-[#ebd2ff]">II</span>}
                {/* A named Officer or Elite shows its region and role on a small second line. */}
                {unit.nickname && <span className="hero-plate-type">{unitTypeLine(unit)}</span>}
              </span>}
              <IntentChips unit={unit} field={field} fieldObjects={fieldObjects} player={player} combatTurn={combatTurn} travelRows={travelRows} debuffBonus={debuffPowerOf(player.skillPicks)} isArriving={isArriving} />
            </div>
            <div className="hero-plate-health">
              <EnemyStatuses
                combatant={unit}
                source={player}
                passives={passivesOf(unit)}
              >
                <EnemyHealthShield uid={unit.uid} hp={unit.hp} maxHp={unit.maxHp} />
              </EnemyStatuses>
            </div>
          </div>,
          layer
        )}
    </>
  );
});
