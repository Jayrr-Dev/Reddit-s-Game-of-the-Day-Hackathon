import type { MagicElement } from '../../../../shared/game/types';
import { Glyph } from '../../ui/Glyph';
import { Tooltip, type TooltipContent } from '../../ui/Tooltip';
import { CHANNEL_DAMAGE_PERCENT_PER_TURN } from '../../../../shared/game/rules';
import { MagicCircle } from '../fx/MagicCircle';
import { CARD_LOOK } from '../../../content/visuals';
import { WaitHourglass } from './WaitHourglass';
import './wait-seal.css';

// LASTING SEAL: same geometry and seed as the Magic Circle Lab's Large (cyan) preset.
const WAIT_CIRCLE_SEED = 5;
const LASTING_SEAL_SPEED = 10;

// --- CHANNEL HEAT ---
// A Channel circle starts dark blue and simple, then shifts one step per
// channeled turn through violet and crimson to red-black at +100%: more rings
// and a faster spin each step.
const CHANNEL_HEAT_COLORS = ['#2f55d6', '#4a2fa8', '#7a1d6a', '#9a1028', '#3a0408'] as const;
const CHANNEL_HEAT_COMPLEXITY = ['small', 'large', 'large', 'complex', 'complex'] as const;
const CHANNEL_SPIN_PER_TURN = .9;
/** Turns of bonus earned so far (each turn channeled adds one step). */
const channelHeatOf = (bonusPercent: number) => Math.max(0, Math.round(bonusPercent / CHANNEL_DAMAGE_PERCENT_PER_TURN));
/** The circle's colour for that many channeled turns, capped at white. */
const channelColorOf = (heat: number): string => CHANNEL_HEAT_COLORS[Math.min(heat, CHANNEL_HEAT_COLORS.length - 1)] ?? CHANNEL_HEAT_COLORS[0];
/** The circle's ring count for that many channeled turns, capped at the most complex. */
const channelComplexityOf = (heat: number) => CHANNEL_HEAT_COMPLEXITY[Math.min(heat, CHANNEL_HEAT_COMPLEXITY.length - 1)] ?? 'small';

type WaitSealProps = {
  element?: MagicElement | undefined;
  turns: number;
  cost: number;
  canRelease: boolean;
  blockedByPlacement?: boolean;
  interactionDisabled?: boolean;
  bloom?: boolean;
  releasing?: boolean;
  lasting?: boolean;
  /** Magic's Channel: a magic circle with the count, instead of the Wait hourglass. */
  channel?: boolean;
  /** Channel's damage bonus earned so far (+25% per turn channeled). */
  channelBonusPercent?: number;
  /** The Damage if Accelerated now (hover tooltip only). */
  channelDamage?: number | undefined;
  /** The Damage when it fires after the full Channel: always shown on the seal, in green. */
  channelFullDamage?: number | undefined;
  lastingGlow?: boolean;
  onSkip?: () => void;
};

/** The spell's seal and countdown stay attached to its card, including while lifted. */
export const WaitSeal = ({ element, turns, cost, canRelease, blockedByPlacement, interactionDisabled, bloom, releasing, lasting, channel, channelBonusPercent = 0, channelDamage, channelFullDamage, lastingGlow, onSkip }: WaitSealProps) => {
  const heat = channel && !lasting ? channelHeatOf(channelBonusPercent) : 0;
  const isChanneling = !!channel && !lasting;
  const circleColor = isChanneling ? channelColorOf(heat) : 'var(--wait-seal-color)';
  const circleComplexity = isChanneling ? channelComplexityOf(heat) : 'large';
  const circleSpin = lasting ? LASTING_SEAL_SPEED : 1 + heat * CHANNEL_SPIN_PER_TURN;
  // HOVER TOOLTIP: the choice a channeling spell offers, Haste now or keep channeling.
  const channelTip: TooltipContent | undefined = isChanneling && !blockedByPlacement && channelDamage !== undefined && channelFullDamage !== undefined ? {
    title: 'Channel',
    description: [`Pay ${cost} Energy to Accelerate`, `Deal ${channelDamage} Damage`, 'or Wait', `Deal ${channelFullDamage} Damage`].join('\n'),
    body: (
      <div className="flex flex-col">
        <span>Pay <b className="font-bold text-energy">{cost} Energy</b> to <b className="font-bold italic text-white">Accelerate</b></span>
        <span>Deal <b className="font-bold">{channelDamage}</b> Damage</span>
        <span className="mt-1">or <b className="font-bold text-white">Wait</b></span>
        <span>Deal <b className="font-bold text-heal">{channelFullDamage}</b> Damage</span>
      </div>
    ),
  } : undefined;
  return (
  <div className={`wait-seal-overlay pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-lg ${canRelease ? '' : 'bg-black/25'}`}>
    <div aria-hidden="true" data-wait-seal="" data-wait-element={element ?? 'arcane'} data-wait-bloom={bloom || undefined}
      data-wait-spinning-up={releasing || undefined} data-lasting-glow={lastingGlow || undefined}
      className="grid aspect-square w-[82%] place-items-center rounded-full">
      {/* Wait shows a white hourglass; Channel and Lasting keep the spinning circle. */}
      {lasting || channel
        ? <MagicCircle complexity={circleComplexity} seed={WAIT_CIRCLE_SEED} color={circleColor} spinSpeed={circleSpin} className="channel-circle" />
        : <WaitHourglass turns={turns} />}
    </div>
    {/* CHANNEL READOUT: the turns left, with the Damage it deals when it fires directly under it.
        Kept outside the seal, so hovering fades the circle but not the Damage. */}
    {isChanneling && (
      <div className="channel-readout pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1">
        <span data-channel-count="" className="font-display font-black tabular-nums leading-none">{turns}</span>
        {channelFullDamage !== undefined && (
          <span data-channel-bonus="" data-boosted="" aria-label={`Deals ${channelFullDamage} Damage when Channel finishes`} className="inline-flex items-center gap-0.5 font-display text-[20px] font-black tabular-nums leading-none">
            <Glyph name={CARD_LOOK.magic.glyph} className="channel-damage-icon size-[.8em] text-magic" />
            <span className="channel-damage-number">{channelFullDamage}</span>
          </span>
        )}
        {/* HOVER: swaps in this turn's normal Damage (what Accelerate deals now). */}
        {channelDamage !== undefined && (
          <span data-channel-now="" aria-hidden="true" className="items-center gap-0.5 font-display text-[20px] font-black tabular-nums leading-none">
            <Glyph name={CARD_LOOK.magic.glyph} className="channel-damage-icon size-[.8em] text-magic" />
            <span className="channel-damage-number">{channelDamage}</span>
          </span>
        )}
      </div>
    )}
    {lasting && (
      <span aria-hidden="true" data-card-energy="" data-wait-countdown={turns} data-lasting-countdown=""
        className="absolute -top-1.5 -left-1.5 z-10 flex size-5 items-center justify-center gap-px font-display text-[11px] font-black tabular-nums">
        <Glyph name="hourglass" className="wait-orb-hourglass" />
        <span className="num-center">{turns}</span>
      </span>
    )}
    {onSkip && (() => {
      const button = (
        <button type="button" onClick={onSkip} disabled={!canRelease || interactionDisabled}
          aria-label={blockedByPlacement ? 'Waiting for an open Frontline tile' : `Skip Wait for ${cost} Energy; ${turns} ${turns === 1 ? 'turn' : 'turns'} remaining`}
          {...(!channelTip && { title: blockedByPlacement ? 'Waiting for an open Frontline tile' : `Spend ${cost} Energy to activate now` })}
          className="pointer-events-auto absolute inset-0 rounded-lg enabled:cursor-grab enabled:active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-magic" />
      );
      return channelTip ? <Tooltip content={channelTip} triggerClassName="absolute inset-0">{button}</Tooltip> : button;
    })()}
  </div>
);
};
