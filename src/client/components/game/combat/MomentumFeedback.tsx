// ===================================================================
// MOMENTUM FEEDBACK
// When Momentum activates or rises (a Charge, a card, Rampage), a short
// icon stack in the middle of the screen shows the next Melee card's
// bonus: the Momentum icon on top, "+50% [Melee sword]" under it. Icons
// instead of words keep it light (Sam found the red "+50% Melee Damage"
// text jarring). It grows with the Momentum tier (x1.5, x1.75, x2).
// ===================================================================

import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { CARD_LOOK, STATUS_LOOK } from '../../../content/visuals';
import type { MomentumTier } from '../../../lib/momentumImpact';
import { Glyph } from '../../ui/Glyph';
import './momentumFeedback.css';

// --- CONSTANTS ---
/** How long the popup stays mounted (matches momentumFeedback.css). */
const DISPLAY_MS = 1150;
/** Size per Momentum tier: higher Momentum, bigger popup. */
const TIER_SCALE: Record<MomentumTier, number> = { 1: 1, 2: 1.25, 3: 1.55 };

// --- COMPONENT ---
/** Show the Melee bonus in the middle of the screen without covering input. */
export const MomentumFeedback = ({ percent, tier }: { percent: number; tier: MomentumTier }) => {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), DISPLAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;
  const style = { '--momentum-scale': TIER_SCALE[tier] } as CSSProperties;
  return createPortal(
    <div className="momentum-feedback" role="status" aria-label={`Momentum: +${percent}% Melee damage`}
      data-momentum-tier={tier} style={style}>
      <span className="momentum-feedback-stack">
        <Glyph name={STATUS_LOOK.momentum.glyph} className="momentum-feedback-icon momentum-feedback-icon-top" />
        <span className="momentum-feedback-line">
          <span>+{percent}%</span>
          <Glyph name={CARD_LOOK.melee.glyph} className="momentum-feedback-icon" />
        </span>
      </span>
    </div>,
    document.fullscreenElement ?? document.body,
  );
};
