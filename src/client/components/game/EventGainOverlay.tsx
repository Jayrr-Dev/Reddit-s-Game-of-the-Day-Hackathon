import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { playSound, type Sound } from '../../lib/gameAudio';
import { MagicCircle } from './fx/MagicCircle';
import type { WorldCurseType } from '../../../shared/game/worldCurses';

export type EventGain = { kind: 'heal' | 'damage' | 'hurt' | 'guard' | 'healing'; amount: number; flat?: true; presentation?: 'impact' };
type EventSealKind = EventGain['kind'] | 'curse' | 'key';
const EVENT_SEAL_CUES = {
  heal: ['heal', 1, .82],
  healing: ['heal', 1, .82],
  guard: ['guardSet', 1, .82],
  damage: ['buffMajor', 1, .75],
  hurt: ['bluntImpact', 1, .7],
  curse: ['curse', .7, .6],
  key: ['artifactReveal', 1, .8],
} as const satisfies Record<EventSealKind, readonly [Sound, number, number]>;

function useEventSealSound(kind: EventSealKind | undefined) {
  const sounded = useRef(false);
  useEffect(() => {
    if (!kind || sounded.current) return;
    sounded.current = true;
    const [name, rate, gain] = EVENT_SEAL_CUES[kind];
    playSound(name, rate, gain);
  }, [kind]);
}

export function EventSealSound({ kind }: { kind: EventSealKind }) {
  useEventSealSound(kind);
  return null;
}

const GAIN_DURATION_MS = 2800;
const CURSE_CIRCLE_COLORS = { Conquest:'#ffc978', War:'#ff838d', Famine:'#cddd87', Death:'#cd9cf8' } satisfies Record<WorldCurseType, string>;

/** Keep the earned seal readable; family light stays behind it, never over dialogue. */
export function EventCurseSeal({ family, children }: { family: WorldCurseType; children: ReactNode }) {
  useEventSealSound('curse');
  return <span className="event-curse-seal" data-family={family}>
    <span className="event-curse-seal-circle" aria-hidden="true"><MagicCircle complexity="small" seed={19} color={CURSE_CIRCLE_COLORS[family]} spinSpeed={.62}/></span>
    {children}
  </span>;
}

/** Event rewards stay still and readable before fading; combat feedback is separate. */
export function EventGainOverlay({ kind, amount, flat, presentation }: EventGain) {
  const [visible, setVisible] = useState(true);
  useEventSealSound(amount ? kind : undefined);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), GAIN_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, []);
  if (!amount || !visible) return null;
  return <div className="encounter-gain-overlay" data-gain={kind} data-presentation={presentation} role="status"
    style={{ '--event-gain-duration': GAIN_DURATION_MS + 'ms' } as CSSProperties}>
    {presentation !== 'impact' && <div className="encounter-gain-seal" aria-hidden="true"><MagicCircle complexity="large" seed={45} color="currentColor" spinSpeed={.82}/></div>}
    <strong className="encounter-gain-label">{kind === 'hurt' ? '−' : '+'}{amount}{kind === 'damage' ? '% Damage' : kind === 'guard' ? (flat ? ' Guard' : '% Guard') : kind === 'healing' ? '% Healing' : ' HP'}</strong>
  </div>;
}

/** A one-line milestone (e.g. the Vault Key) shown with the same seal and timing as event gains. */
export function EventNoticeOverlay({ label }: { label: string }) {
  const [visible, setVisible] = useState(true);
  useEventSealSound('key');
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), GAIN_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return <div className="encounter-gain-overlay" data-gain="key" role="status"
    style={{ '--event-gain-duration': GAIN_DURATION_MS + 'ms' } as CSSProperties}>
    <div className="encounter-gain-seal" aria-hidden="true"><MagicCircle complexity="large" seed={45} color="currentColor" spinSpeed={.82}/></div>
    <strong className="encounter-gain-label">{label}</strong>
  </div>;
}
