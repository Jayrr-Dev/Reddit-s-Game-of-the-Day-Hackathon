import { HexSigil } from './HexSigil';
import { StatusAura } from './StatusAura';

/**
 * A faint sigil while a unit carries Hex. Each Hex detonation (`hitId`) bursts a red copy
 * of the seal that expands and fades, even when the burst used up the last stack.
 */
export const HexAura = ({ hex, hitId = null }: { hex: number; hitId?: number | null }) => (
  <>
    {hex > 0 && <StatusAura toneClass="text-hex" state="primed"><HexSigil /></StatusAura>}
    {hitId !== null && <svg key={hitId} className="hex-seal-burst" viewBox="0 0 10 10" aria-hidden="true"><HexSigil /></svg>}
  </>
);
