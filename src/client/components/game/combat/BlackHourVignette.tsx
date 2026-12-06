// BLACK HOUR VIGNETTE
// While Black Hour channels, the screen's edges sink into darkness. Each turn it
// charges the vignette closes in and deepens, darkest when the Channel is full.
import type { CSSProperties } from 'react';
import { getCard } from '../../../../shared/game/cards';
import { sealedTurnsOf, type PendingWaitPlay } from '../../../../shared/game/combat';
import './black-hour-vignette.css';

const BLACK_HOUR_CARD = 'blackHour';
/** Edge darkness on cast, and how much more a full Channel adds. */
const BASE_DARKNESS = .3;
const FULL_EXTRA_DARKNESS = .62;

/** Darkness from 0 to 1: light on cast, near-black edges at full Channel. */
const darknessOf = (sealedTurns: number, channelTurns: number) =>
  BASE_DARKNESS + FULL_EXTRA_DARKNESS * Math.min(1, sealedTurns / Math.max(1, channelTurns));

export function BlackHourVignette({ pending, turn }: { pending: readonly PendingWaitPlay[] | undefined; turn: number }) {
  // The most-charged Black Hour sets the darkness when more than one is sealed.
  const levels = (pending ?? []).filter(spell => spell.cardId === BLACK_HOUR_CARD)
    .map(spell => darknessOf(sealedTurnsOf(spell, turn), getCard(spell.cardId).waitTurns ?? 1));
  if (!levels.length) return null;
  const darkness = Math.max(...levels);
  return <div className="black-hour-vignette" style={{ '--darkness': darkness, '--clear': (1 - darkness) * 60 + '%' } as CSSProperties} aria-hidden="true" />;
}
