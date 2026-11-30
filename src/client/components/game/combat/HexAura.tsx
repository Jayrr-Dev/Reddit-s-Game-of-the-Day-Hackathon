// ===================================================================
// HEX AURA
// The Hex sigil stays visible while a unit is cursed. Status icons show stacks.
// It stays armed until Hex, Vex, Enfeeble, Disrupt, or forced movement triggers it.
// ===================================================================

import { HexSigil } from './HexSigil';
import { StatusAura } from './StatusAura';

// --- COMPONENT ---
/** Shows the Hex mark and flashes it for each hit that deals Hex damage. */
export const HexAura = ({ hex, hitId }: { hex: number; hitId: number | null }) => {
  if (hex <= 0 && hitId === null) return null;
  const burst = hitId === null ? null : (
    <g key={hitId} className="hex-aura-burst"><HexSigil /></g>
  );
  return <StatusAura toneClass="text-hex" state="primed" burst={burst}>
    {hex > 0 && <HexSigil />}
  </StatusAura>;
};
