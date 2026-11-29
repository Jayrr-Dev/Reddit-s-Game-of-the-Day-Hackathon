// ===================================================================
// FROST AURA
// The Frost snowflake stays visible while a unit is frozen, like Hex's
// sigil. Faint at low stacks; brighter and faster once the tint is at
// full strength (FROST_TINT_FULL_STACKS), so a deep freeze reads at a glance.
// ===================================================================

import { FROST_TINT_FULL_STACKS } from '../../../content/frostTint';
import { FrostSigil } from './FrostSigil';
import { StatusAura } from './StatusAura';

// --- COMPONENT ---
/** Renders the aura over its parent's box while Frost is active. */
export const FrostAura = ({ frost }: { frost: number }) => {
  if (frost <= 0) return null;
  const state = frost >= FROST_TINT_FULL_STACKS ? 'primed' : 'waiting';
  return <StatusAura toneClass="text-frost" state={state}><FrostSigil /></StatusAura>;
};
