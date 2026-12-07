// ===================================================================
// CHARGE FEEDBACK
// When a Charge grants Momentum, a short icon line in the middle of the
// screen says how much harder the next Melee card hits:
// [Momentum icon] +50% [Melee sword]. Icons instead of words keep it
// light (Sam found the red "+50% Melee Damage" text jarring) and match
// how the Momentum chip and hit numbers already read.
// ===================================================================

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CARD_LOOK, STATUS_LOOK } from '../../../content/visuals';
import { Glyph } from '../../ui/Glyph';
import './chargeFeedback.css';

// --- CONSTANTS ---
/** How long the line stays mounted (matches chargeFeedback.css). */
const DISPLAY_MS = 1150;

// --- COMPONENT ---
/** Show the Melee bonus in the middle of the screen without covering input. */
export const ChargeFeedback = ({ percent }: { percent: number }) => {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), DISPLAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;
  return createPortal(
    <div
      className="charge-feedback"
      role="status"
      aria-label={`+${percent}% Melee damage`}
    >
      <span className="charge-feedback-line" data-charge-feedback={percent}>
        <Glyph
          name={STATUS_LOOK.momentum.glyph}
          className="charge-feedback-icon"
        />
        <span>+{percent}%</span>
        <Glyph name={CARD_LOOK.melee.glyph} className="charge-feedback-icon" />
      </span>
    </div>,
    document.fullscreenElement ?? document.body
  );
};
