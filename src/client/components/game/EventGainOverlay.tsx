import { useEffect, useState, type CSSProperties } from 'react';
import { MagicCircle } from './fx/MagicCircle';

export type EventGain = { kind: 'heal' | 'damage'; amount: number };

const GAIN_DURATION_MS = 2800;

/** Event rewards stay still and readable before fading; combat feedback is separate. */
export function EventGainOverlay({ kind, amount }: EventGain) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), GAIN_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, []);
  if (!amount || !visible) return null;
  return <div className="encounter-gain-overlay" data-gain={kind} role="status"
    style={{ '--event-gain-duration': GAIN_DURATION_MS + 'ms' } as CSSProperties}>
    <div className="encounter-gain-seal" aria-hidden="true"><MagicCircle complexity="large" seed={45} color="currentColor" isSpinning={false}/></div>
    <strong className="encounter-gain-label">+{amount}{kind === 'heal' ? ' HP' : '% Damage'}</strong>
  </div>;
}
