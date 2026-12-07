// --- HEX BOX OPENER ---
// Lets the Backpack open the Hex Box seal dialog that HexBoxControl owns.
import { createContext } from 'react';

/** Opens the Hex Box seal dialog. Undefined when no Hex Box can be used right now (no Story run, none owned). */
export const HexBoxOpener = createContext<(() => void) | undefined>(undefined);
