import type { MagicElement } from '../../../../shared/game/types';
import { Glyph } from '../../ui/Glyph';
import { MagicCircle } from '../fx/MagicCircle';
import { WaitHourglass } from './WaitHourglass';
import './wait-seal.css';

// LASTING SEAL: same geometry and seed as the Magic Circle Lab's Large (cyan) preset.
const WAIT_CIRCLE_SEED = 5;
const LASTING_SEAL_SPEED = 10;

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
  lastingGlow?: boolean;
  onSkip?: () => void;
};

/** The spell's seal and countdown stay attached to its card, including while lifted. */
export const WaitSeal = ({ element, turns, cost, canRelease, blockedByPlacement, interactionDisabled, bloom, releasing, lasting, channel, channelBonusPercent = 0, lastingGlow, onSkip }: WaitSealProps) => (
  <div className={`wait-seal-overlay pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-lg ${canRelease ? '' : 'bg-black/25'}`}>
    <div aria-hidden="true" data-wait-seal="" data-wait-element={element ?? 'arcane'} data-wait-bloom={bloom || undefined}
      data-wait-spinning-up={releasing || undefined} data-lasting-glow={lastingGlow || undefined}
      className="grid aspect-square w-[82%] place-items-center rounded-full">
      {/* Wait shows a white hourglass; Channel and Lasting keep the spinning circle. */}
      {lasting || channel
        ? <MagicCircle complexity="large" seed={WAIT_CIRCLE_SEED} color="var(--wait-seal-color)" spinSpeed={lasting ? LASTING_SEAL_SPEED : 1} />
        : <WaitHourglass turns={turns} />}
      {channel && !lasting && <span data-channel-count="" className="absolute font-display font-black tabular-nums leading-none">{turns}</span>}
      {channel && !lasting && channelBonusPercent > 0 && (
        <span data-channel-bonus="" className="absolute bottom-[14%] font-display text-[11px] font-black tabular-nums leading-none">+{channelBonusPercent}% dmg</span>
      )}
    </div>
    {lasting && (
      <span aria-hidden="true" data-card-energy="" data-wait-countdown={turns} data-lasting-countdown=""
        className="absolute -top-1.5 -left-1.5 z-10 flex size-5 items-center justify-center gap-px font-display text-[11px] font-black tabular-nums">
        <Glyph name="hourglass" className="wait-orb-hourglass" />
        <span className="num-center">{turns}</span>
      </span>
    )}
    {onSkip && (
      <button type="button" onClick={onSkip} disabled={!canRelease || interactionDisabled}
        aria-label={blockedByPlacement ? 'Waiting for an open Frontline tile' : `Skip Wait for ${cost} Energy; ${turns} ${turns === 1 ? 'turn' : 'turns'} remaining`}
        title={blockedByPlacement ? 'Waiting for an open Frontline tile' : `Spend ${cost} Energy to activate now`}
        className="pointer-events-auto absolute inset-0 rounded-lg enabled:cursor-grab enabled:active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-magic" />
    )}
  </div>
);
