import type { CardId } from './cards.ts';

// Ground-entry traps are paused for redesign; keep their definitions for old run replays.
export const TRAPS_ENABLED: boolean = false;
export const TRAP_CARD_IDS = [
  'spikeTrap', 'emberTrap', 'snareTrap', 'lanternMine', 'sillSpike', 'pineLoop',
] as const satisfies readonly CardId[];

const trapCards: ReadonlySet<CardId> = new Set(TRAP_CARD_IDS);
export const isTrapCard = (id: CardId): boolean => trapCards.has(id);

export const isActiveTrapPoolCard = (id: CardId): boolean => TRAPS_ENABLED || !isTrapCard(id);
