import type { MagicElement } from '../../../../shared/game/types';
import { Glyph } from '../../ui/Glyph';
import { Tooltip, type TooltipContent } from '../../ui/Tooltip';
import { channelColorOf, channelComplexityOf, channelHeatOf, spiritBombChargeOf } from '../../../lib/channelHeat';
import { MagicCircle } from '../fx/MagicCircle';
import { CARD_LOOK, POP_LOOK, STATUS_LOOK } from '../../../content/visuals';
import type { ChannelStat } from '../../../lib/channelDamage';
import { WaitHourglass } from './WaitHourglass';
import { ShockAura } from './ShockAura';
import './wait-seal.css';

// LASTING SEAL: same geometry and seed as the Magic Circle Lab's Large (cyan) preset.
const WAIT_CIRCLE_SEED = 5;
const LASTING_SEAL_SPEED = 10;

/** At 3 channeled turns (+95%) the seal turns unstable: the card crackles and the circle shakes. */
const UNSTABLE_MIN_HEAT = 3;
/** Shock stacks fed to the crackle per channeled turn (3 turns = 5 arcs, 4 = 6 arcs). */
const UNSTABLE_STACKS_PER_HEAT = 5;
/** Extra spin per channeled turn. */
const CHANNEL_SPIN_PER_TURN = .9;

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
  /** Channel's damage bonus earned so far (x1.25 per turn channeled, compounding). */
  channelBonusPercent?: number;
  spiritBomb?: boolean;
  /** Which number the seal grows: Damage (default) or Guard for a shield spell. */
  channelStat?: ChannelStat | undefined;
  /** The Damage if Hasted now (hover tooltip only). */
  channelDamage?: number | undefined;
  /** The Damage after one more turn of Wait: always shown on the seal, in green, climbing each turn. */
  channelNextDamage?: number | undefined;
  lastingGlow?: boolean;
  onSkip?: () => void;
};

/** The spell's seal and countdown stay attached to its card, including while lifted. */
export const WaitSeal = ({ element, turns, cost, canRelease, blockedByPlacement, interactionDisabled, bloom, releasing, lasting, channel, channelBonusPercent = 0, spiritBomb, channelStat = 'damage', channelDamage, channelNextDamage, lastingGlow, onSkip }: WaitSealProps) => {
  const heat = channel && !lasting ? channelHeatOf(channelBonusPercent) : 0;
  const isChanneling = !!channel && !lasting;
  const spiritCharge = isChanneling && spiritBomb ? spiritBombChargeOf(heat) : undefined;
  const circleColor = spiritCharge?.color ?? (isChanneling ? channelColorOf(heat) : 'var(--wait-seal-color)');
  const circleComplexity = isChanneling ? channelComplexityOf(spiritCharge?.heat ?? heat) : 'large';
  const isUnstable = spiritCharge?.ready ?? (isChanneling && heat >= UNSTABLE_MIN_HEAT);
  const circleSpin = lasting ? LASTING_SEAL_SPEED : 1 + heat * CHANNEL_SPIN_PER_TURN;
  // STAT LOOK: a shield spell climbs in Guard blue with a shield, attacks in magic Damage.
  const statWord = { guard: 'Guard', burn: 'Burn', heal: 'HP', damage: 'Damage' }[channelStat];
  const statVerb = { guard: 'Gain', burn: 'Apply', heal: 'Heal', damage: 'Deal' }[channelStat];
  const statIcon = channelStat === 'heal'
    ? <Glyph name={POP_LOOK.heal.glyph} className={`channel-damage-icon size-[.8em] ${POP_LOOK.heal.toneClass}`} />
    : channelStat === 'guard' || channelStat === 'burn'
    ? <Glyph name={STATUS_LOOK[channelStat].glyph} className={`channel-damage-icon size-[.8em] ${STATUS_LOOK[channelStat].toneClass}`} />
    : <Glyph name={CARD_LOOK.magic.glyph} className="channel-damage-icon size-[.8em] text-magic" />;
  // HOVER TOOLTIP: the choice a channeling spell offers, Haste now or keep channeling.
  const channelTip: TooltipContent | undefined = isChanneling && !blockedByPlacement && channelDamage !== undefined && channelNextDamage !== undefined ? {
    title: 'Channel',
    description: [`Pay ${cost} Energy to Haste`, `${statVerb} ${channelDamage} ${statWord}`, 'or Wait', `${statVerb} ${channelNextDamage} ${statWord}`].join('\n'),
    body: (
      <div className="flex flex-col">
        <span>Pay <b className="font-bold text-energy">{cost} Energy</b> to <b className="font-bold italic text-white">Haste</b></span>
        <span>{statVerb} <b className="font-bold">{channelDamage}</b> {statWord}</span>
        <span className="mt-1">or <b className="font-bold text-white">Wait</b></span>
        <span>{statVerb} <b className="font-bold text-heal">{channelNextDamage}</b> {statWord}</span>
      </div>
    ),
  } : undefined;
  return (
  <div className={`wait-seal-overlay pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-lg ${canRelease ? '' : 'bg-black/25'}`}>
    <div aria-hidden="true" data-wait-seal="" data-wait-element={element ?? 'arcane'} data-wait-bloom={bloom || undefined}
      data-spirit-bomb-seal={!!spiritCharge || undefined} data-spirit-bomb-ready={spiritCharge?.ready || undefined}
      style={spiritCharge ? { scale: spiritCharge.scale } : undefined}
      data-wait-spinning-up={releasing || undefined} data-lasting-glow={lastingGlow || undefined} data-channel-unstable={isUnstable || undefined}
      className="grid aspect-square w-[82%] place-items-center rounded-full">
      {/* Wait shows a white hourglass; Channel and Lasting keep the spinning circle. */}
      {lasting || channel
        ? <MagicCircle complexity={circleComplexity} seed={WAIT_CIRCLE_SEED} color={circleColor} spinSpeed={circleSpin} className="channel-circle" />
        : <WaitHourglass turns={turns} />}
    </div>
    {/* UNSTABLE CHANNEL: red arcs crackle over the card. */}
    {isUnstable && <ShockAura stacks={(spiritCharge?.heat ?? heat) * UNSTABLE_STACKS_PER_HEAT} {...(!spiritCharge && { tone: 'red' })} />}
    {/* CHANNEL READOUT: the turns left, with the Damage it deals when it fires directly under it.
        Kept outside the seal, so hovering fades the circle but not the Damage. */}
    {isChanneling && (
      <div className="channel-readout pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1">
        <span data-channel-count="" className="font-display font-black tabular-nums leading-none">{spiritCharge?.ready ? 'Ready' : turns}</span>
        {channelNextDamage !== undefined && (
          <span data-channel-bonus="" data-boosted="" aria-label={`${statVerb}s ${channelNextDamage} ${statWord} if you Wait one more turn`} className="inline-flex items-center gap-0.5 font-display text-[20px] font-black tabular-nums leading-none">
            {statIcon}
            <span className="channel-damage-number">{channelNextDamage}</span>
          </span>
        )}
        {/* HOVER: swaps in this turn's normal Damage (what Haste deals now). */}
        {channelDamage !== undefined && (
          <span data-channel-now="" aria-hidden="true" className="items-center gap-0.5 font-display text-[20px] font-black tabular-nums leading-none">
            {statIcon}
            <span className="channel-damage-number">{channelDamage}</span>
          </span>
        )}
      </div>
    )}
    {/* HASTE COST ORB: a channeling card keeps its gold Energy orb, showing what Haste costs now. */}
    {isChanneling && !releasing && (
      <span aria-hidden="true" data-card-energy="" data-haste-cost={cost}
        className="absolute -top-1.5 -left-1.5 z-10 flex size-5 items-center justify-center font-display text-[11px] font-black tabular-nums">
        <span className="num-center">{cost}</span>
      </span>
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
