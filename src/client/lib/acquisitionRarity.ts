import { getCard, type CardId } from '../../shared/game/cards';
import { equipmentItem } from '../../shared/game/equipmentCatalog';
import type { GainedIds } from './acquisition';

/** Whether the gain includes a Legendary card or piece of equipment. */
export const isLegendaryGain = ({ cards, gear }: GainedIds) =>
  cards.some(id => getCard(id as CardId).rarity === 'legendary')
  || gear.some(id => equipmentItem(id)?.rarity === 'Legendary');
