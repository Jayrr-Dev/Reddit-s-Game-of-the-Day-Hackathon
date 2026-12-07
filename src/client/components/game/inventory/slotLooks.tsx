// ===================================================================
// INVENTORY SLOT LOOKS
// How each kind of inventory slot draws its icon and its details.
// Items from the shared item list draw themselves from their entry;
// only a brand-new slot kind needs a new case here.
// ===================================================================
import type { ReactNode } from 'react';
import { carrySourceLabel } from '../../../../shared/game/carryCards';
import { describeCard } from '../../../../shared/game/describe';
import { CardView } from '../CardView';
import type { InventorySlot } from '../../../../shared/game/inventory';
import { isCapacityUpgrade } from '../../../../shared/game/capacityUpgrades';
import { getItem } from '../../../../shared/game/items';
import { WorldItemArt } from '../WorldItemArt';
import { JewelryIcon } from '../jewelry';
import { itemBonusSummary } from '../jewelryCopy';
import { JewelryInfo } from '../JewelryInfo';
import { RichText } from '../../ui/RichText';

// --- TYPES ---
export type SlotLook = {
  /** Small picture inside the bag slot. */
  icon: ReactNode;
  /** One line under the name in the details panel. */
  subtitle: string;
  /** The full details shown when the slot is tapped. */
  details: ReactNode;
};

// --- LOOKUP ---
/** Builds the look for one slot; the switch keeps every slot kind covered. */
export const slotLook = (slot: InventorySlot): SlotLook => {
  switch (slot.kind) {
    case 'card':
      return {
        icon: <span className="inv-card-miniature"><CardView cardId={slot.cardId} size="fan" /></span>,
        subtitle: 'Card · ' + carrySourceLabel(slot.source),
        details: <>
          <ul className="inv-card-rules">{describeCard(slot.cardId).map(line => <li key={line}>{line.replace(/\*\*/g, '')}</li>)}</ul>
          <p className="cs-item-lore">Use Bring a Card before starting a story run. Permanently Destroyed cards are lost from your collection.</p>
        </>,
      };
    case 'item':
      return {
        icon: <WorldItemArt item={getItem(slot.id)} className="inv-glyph" />,
        subtitle: isCapacityUpgrade(getItem(slot.id)) ? 'Permanent upgrade' : `Consumable · ${slot.quantity} owned`,
        // Rules text goes through the shared RichText renderer (FORMATTING_RULES.md): one bullet per line, keywords coloured.
        details: <div className="cs-item-lore"><RichText text={slot.description} /></div>,
      };
    case 'jewelry':
      return {
        icon: <JewelryIcon slot={slot.slot} id={slot.id} />,
        subtitle: `${slot.slot === 'ring' ? 'Ring' : 'Amulet'} · ${itemBonusSummary(slot.id)}`,
        details: <JewelryInfo id={slot.id} name={slot.name} slot={slot.slot} />,
      };
  }
};
