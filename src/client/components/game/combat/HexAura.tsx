// ===================================================================
// HEX AURA
// The Hex sigil stays visible while a unit is cursed. Status icons show stacks.
// It stays armed until Hex, Disrupt, or forced movement triggers it.
// ===================================================================

import { HexSigil } from './HexSigil';
import { StatusAura } from './StatusAura';

// --- COMPONENT ---
/** Renders the aura over its parent's box while Hex is active. */
export const HexAura = ({ hex }: { hex: number }) => {
  if (hex <= 0) return null;
  return <StatusAura toneClass="text-hex" state="primed"><HexSigil /></StatusAura>;
};
