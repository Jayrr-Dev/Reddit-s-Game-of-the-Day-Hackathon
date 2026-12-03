import { useEffect, useState } from 'react';
import { GainLine } from './combat/HitNumbers';
import { MagicCircle } from './fx/MagicCircle';

export type EventGain = { kind: 'heal' | 'damage'; amount: number };

/** A resolved event benefit, rendered with the same number and circle as battle. */
export function EventGainOverlay({ kind, amount }: EventGain) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 1250);
    return () => window.clearTimeout(timer);
  }, []);
  if (!amount || !visible) return null;
  return <div className="encounter-gain-overlay" data-gain={kind} role="status" aria-label={`+${amount}${kind === 'heal' ? ' HP' : '% Damage'}`}>
    <div className="encounter-gain-seal" aria-hidden="true"><MagicCircle complexity="large" seed={45} color="currentColor" isSpinning={false}/></div>
    {kind === 'heal' ? <GainLine kind="heal" amount={amount} typical={amount} sizeMultiplier={1.35} unit="HP"/>
      : <strong className="encounter-gain-damage animate-hit-pop">+{amount}% Damage</strong>}
  </div>;
}
