import { CORRUPTED_KEY_CURIO_ID, FIERY_CORRUPTION_CURIOS } from './storyCurioFieryCorruption.ts';
import { KEMOR_QUEST_GATE } from './storyCurioKemor.ts';

const corruptedIds = new Set([CORRUPTED_KEY_CURIO_ID, KEMOR_QUEST_GATE, ...FIERY_CORRUPTION_CURIOS.map(event => event.id)]);

/** The Corruption discoveries and their two triggered encounters, not Kemor combat. */
export const isCorruptedStoryCurio = (id: string): boolean => corruptedIds.has(id);
