// --- EVENT DECKSET ---
// Cards earned through Story events. Training shows them as the Event Deckset,
// and the Daily Run draft can rarely offer one in its general-pool slot.
import type { CardId } from './cards.ts';
import { EVENT_COMMON_UTILITY_CARD_IDS } from './eventCommonUtilityCards.ts';

export const EVENT_DECKSET_CARD_IDS: readonly CardId[] = [
  ...EVENT_COMMON_UTILITY_CARD_IDS, 'kilnWitness', 'sedgeSaint', 'shadeclutch', 'brambleFamiliar', 'lanternWhelp', 'colossus', 'chapelSentinel', 'cinderHound', 'cinderSutures',
  'blackNote', 'finalMatch', 'iceBenny', 'iceGolem',
];
