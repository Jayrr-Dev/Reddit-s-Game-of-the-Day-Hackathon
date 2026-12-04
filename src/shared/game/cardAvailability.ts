import type { CardId } from './cards.ts';

// One per-card flag for temporary holds. Keep definitions and saved copies intact.
export const CARD_DISABLED_FLAGS: Readonly<Partial<Record<CardId, true>>> = {
  spikeTrap: true,
  emberTrap: true,
  snareTrap: true,
  lanternMine: true,
  sillSpike: true,
  pineLoop: true,
};

export const DISABLED_CARD_IDS = Object.keys(CARD_DISABLED_FLAGS) as CardId[];
export const isCardDisabled = (id: CardId, legacy = false): boolean => !legacy && CARD_DISABLED_FLAGS[id] === true;
export const isActiveCard = (id: CardId): boolean => !isCardDisabled(id);
