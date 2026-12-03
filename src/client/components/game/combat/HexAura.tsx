import { HexSigil } from './HexSigil';
import { StatusAura } from './StatusAura';

/** A faint sigil while a unit carries Hex. */
export const HexAura = ({ hex }: { hex: number }) => hex > 0
  ? <StatusAura toneClass="text-hex" state="primed"><HexSigil /></StatusAura>
  : null;
