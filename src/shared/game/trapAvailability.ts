import type { CardId } from './cards.ts';
import { isActiveCard } from './cardAvailability.ts';

// Ground-entry traps are paused for redesign; keep their definitions for old run replays.
export const TRAP_CARD_IDS = [
  'spikeTrap', 'emberTrap', 'snareTrap', 'lanternMine', 'sillSpike', 'pineLoop',
] as const satisfies readonly CardId[];

export const TRAPS_ENABLED: boolean = TRAP_CARD_IDS.some(isActiveCard);
const trapCards: ReadonlySet<CardId> = new Set(TRAP_CARD_IDS);
export const isTrapCard = (id: CardId): boolean => trapCards.has(id);
