// ===================================================================
// GODLY BLESSING BODY
// Wraps a blessed unit's sprite (Sam, 2026-12-07): a pulsing golden
// aura behind it, a gold tint that deepens per tier (III is almost
// solid gold, kept sharp with extra contrast) and a bigger sprite
// (+7% / +14% / +30%). Looks live in godlyBlessing.css; the numbers
// in shared/game/godlyBlessing.ts. Unblessed units render unchanged.
// ===================================================================

import type { ReactNode } from 'react';
import { GODLY_BLESSING, type GodlyBlessingTier } from '../../../../shared/game/godlyBlessing';
import { cssVars } from '../../../lib/cssVars';
import './godlyBlessing.css';

// --- COMPONENT ---
/** Draws the blessing around its children, or just the children when unblessed. */
export const GodlyBlessingBody = ({ tier, children }: { tier: GodlyBlessingTier | undefined; children: ReactNode }) => {
  if (!tier) return <>{children}</>;
  return (
    <div className="godly-blessing relative h-full w-full" data-godly-blessing={tier}
      style={cssVars({ '--godly-scale': GODLY_BLESSING[tier].spriteScale })}>
      <div className="godly-blessing-aura" aria-hidden="true" />
      <div className="godly-blessing-sprite h-full w-full">{children}</div>
    </div>
  );
};
