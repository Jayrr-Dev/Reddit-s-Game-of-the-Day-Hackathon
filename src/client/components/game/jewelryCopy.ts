// ===================================================================
// JEWELRY COPY
// Flavor and one-line effect text for rings and amulets.
// ===================================================================
import { equipmentItem } from '../../../shared/game/equipmentCatalog';
import { equipmentRuleSummary } from '../../../shared/game/equipmentCopy';
import { shopAmuletBonus, shopAmuletSummary } from '../../../shared/game/amuletBonuses';
import { IRON_RING_RESERVE, TRAVELERS_AMULET_DRAW, type Equipment } from '../../../shared/game/character';
import { TRAINING_JEWELRY } from '../../../shared/game/trainingJewelry';

/** Flavor line for every ring and amulet. */
export const itemFlavor: Record<string, string> = {
  ...Object.fromEntries(TRAINING_JEWELRY.map(item => [item.id, item.flavor])),
  'iron-ring': 'The smith left a single hammer mark inside the band.',
  'travelers-amulet': 'The clasp is worn smooth where a traveler rubbed it at every crossroads.',
};

/** Short ledger copy uses the same item values as the detailed effect. */
export const itemBonusSummary = (id: string, equipment?: Equipment) => {
  if (equipment?.broken?.includes(id)) return 'Broken for this run';
  if (id === 'vr-r062' && equipment) return 'Double natural Wait Frost · ' + (equipment.charges?.[id] ?? 2) + '/2 boosts left';
  if (id === 'iron-ring') return '+' + IRON_RING_RESERVE + ' reserve energy';
  if (id === 'travelers-amulet') return equipment?.legacyTravelersDraw ? '+' + TRAVELERS_AMULET_DRAW + ' card per turn' : '+1 card reward reroll';
  const item = equipmentItem(id);
  return item ? (item.implemented ? equipmentRuleSummary(id) + ('availability' in item ? ' · Not in loot: needs a Frost Wait spell.' : '') : 'Design pending — excluded from loot') : shopAmuletSummary(id) ?? 'Cosmetic';
};

/** Display the same effect icon and ink in the inventory and item details. */
export const itemInk = (id: string) => shopAmuletBonus(id)?.draw ? 'draw' : id === 'iron-ring' || shopAmuletBonus(id)?.reserve ? 'energy' : undefined;
