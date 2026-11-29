// ===================================================================
// HEX AURA
// The Hex sigil stays visible while a unit is cursed. Status icons show stacks.
// The ring is faint unless the next action or turn start will trigger a burst.
// ===================================================================

import { hexAfterGrowth, hexBurnAmount } from '../../../../shared/game/combatant';
import type { Combatant } from '../../../../shared/game/types';
import { HexSigil } from './HexSigil';
import { StatusAura, type StatusAuraState } from './StatusAura';

// --- HELPERS ---
/** How bright the ring is, or null when the unit has no Hex. */
const auraStateOf = (hex: number, source?: Combatant): StatusAuraState | null => {
  if (hex <= 0) return null;
  return (hexBurnAmount(hex, source) || hexBurnAmount(hexAfterGrowth(hex), source)) > 0 ? 'primed' : 'waiting';
};

// --- COMPONENT ---
/** Renders the aura over its parent's box while Hex is active. */
export const HexAura = ({ hex, source }: { hex: number; source?: Combatant }) => {
  const state = auraStateOf(hex, source);
  if (!state) return null;
  return <StatusAura toneClass="text-hex" state={state}><HexSigil /></StatusAura>;
};
