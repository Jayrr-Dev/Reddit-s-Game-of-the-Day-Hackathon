// HELL GIFT ROLL
// One place that turns a run into its Artifacts from Hell offers, so the chooser (client)
// and the chooseStop check (server replay) always see the same gifts, rerolled or not.
import {
  CRIMSON_BLEED_CONQUEST_VERSION, EMBER_HEART_CONQUEST_VERSION, GREED_REWARDS_CONQUEST_VERSION, HELL_DOUBLE_POOL_CONQUEST_VERSION,
  HELL_RELICS_CONQUEST_VERSION, LEGENDARY_TOLL_CONQUEST_VERSION, PRIDE_RUSH_CONQUEST_VERSION, SIN_CARD_POOL_CONQUEST_VERSION,
  SIN_DECKSET_LEGENDARIES_CONQUEST_VERSION, DUELIST_FOOTWORK_CONQUEST_VERSION,
} from './conquestAreas.ts';
import type { CardId } from './cards.ts';
import { hasRunGuardExpansion, type GuardExpansionRun } from './guardExpansionAvailability.ts';
import { NEW_SIN_REROLL_CONQUEST_VERSION } from '../constants/hellReroll.ts';
import { hellGiftHost, hellGiftOffers, hellGiftSeed, type HellHostId } from './hellArtifacts.ts';

/** The run fields the gift roll reads. */
export type HellGiftRun = GuardExpansionRun & {
  dailyKey: string; attempt: number; hellGiftKey?: string; conquestVersion?: number | undefined;
  deck: readonly CardId[]; character: { inventory: readonly { id: string }[] };
};

/** Pride's jump attack joined the pool at Conquest v21 (it never got a named constant). */
const PRIDE_JUMP_CONQUEST_VERSION = 21;

/** The themed gifts this run is offered; `rerolled` swaps in the one-time reroll. */
export function runHellGiftOffers(run: HellGiftRun, rerolled = false): ReturnType<typeof hellGiftOffers> {
  const reached = (version: number) => (run.conquestVersion ?? 0) >= version;
  return hellGiftOffers(hellGiftSeed(run), run.character.inventory.map(item => item.id), run.deck,
    reached(GREED_REWARDS_CONQUEST_VERSION), reached(HELL_RELICS_CONQUEST_VERSION), reached(HELL_DOUBLE_POOL_CONQUEST_VERSION),
    reached(CRIMSON_BLEED_CONQUEST_VERSION), reached(PRIDE_JUMP_CONQUEST_VERSION), reached(EMBER_HEART_CONQUEST_VERSION),
    reached(PRIDE_RUSH_CONQUEST_VERSION), reached(SIN_CARD_POOL_CONQUEST_VERSION), reached(LEGENDARY_TOLL_CONQUEST_VERSION),
    reached(SIN_DECKSET_LEGENDARIES_CONQUEST_VERSION), rerolled, reached(DUELIST_FOOTWORK_CONQUEST_VERSION), reached(NEW_SIN_REROLL_CONQUEST_VERSION), hasRunGuardExpansion(run));
}

/** The Sin the run meets in Hell; from v154 the reroll brings a different Sin. */
export const runHellGiftHost = (run: HellGiftRun, rerolled = false): HellHostId =>
  hellGiftHost(hellGiftSeed(run), rerolled, (run.conquestVersion ?? 0) >= NEW_SIN_REROLL_CONQUEST_VERSION);
