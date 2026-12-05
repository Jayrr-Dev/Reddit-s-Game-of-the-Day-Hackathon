// FOUND REWARD
// The one display for an item found in an event, shown above the event's title the way
// Card Cache shows its card: equipment (amulets, rings, gear) shows its art, name, rarity
// and effects; a World Item (Hex Box, keepsakes) shows its art, name and what it does.
import { equipmentItem } from '../../../shared/game/equipmentCatalog';
import { getItem } from '../../../shared/game/items';
import type { FoundItem } from '../../../shared/game/run';
import { JewelryInfo } from './JewelryInfo';
import { WorldItemArt } from './WorldItemArt';

export function FoundReward({ found }: { found: FoundItem }) {
  if (found.kind === 'equipment') {
    const item = equipmentItem(found.id);
    return item ? <JewelryInfo id={found.id} name={item.name} slot={item.slot} compact /> : null;
  }
  const item = getItem(found.id);
  return <div className="found-world-item">
    <WorldItemArt item={item} className="size-24" />
    <strong className="found-world-item-name">{item.name}</strong>
    <p className="found-world-item-detail">{item.description}</p>
  </div>;
}
