// ===================================================================
// RESPEC BUTTON
// The small oak Respec button on the Player stats and Skill tree
// headers. When the respec spends an item it shows that item's icon
// and how many the player owns, so the cost is visible before the
// confirm dialog opens.
// ===================================================================
import { Glyph } from '../ui/Glyph';
import type { RespecItem } from './RespecDialog';

// --- BUTTON ---
/** Respec label, then the spent item's icon and count when there is one. */
export const RespecButton = ({ item, isDisabled, onClick }: {
  item?: RespecItem | undefined;
  isDisabled: boolean;
  onClick: () => void;
}) => (
  <button type="button" className="cs-respec" data-own-sound disabled={isDisabled} onClick={onClick}
    aria-label={item ? `Respec, uses a ${item.name}. ${item.owned} left.` : 'Respec'}>
    Respec
    {item && <span className="cs-respec-cost" title={`${item.owned} ${item.owned === 1 ? item.name : item.pluralName}`}>
      <Glyph name={item.icon} className="cs-respec-icon" />{item.owned}
    </span>}
  </button>
);
