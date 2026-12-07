// ===================================================================
// DAILY CLASS POOL OFFER
// Sam (2026-12-07): after picking a class, every Daily draft round offers at
// least one card from that class's deck pool (CLASS_DECKSETS), not just a
// card of the class's focus types. Older drafts keep the type check to replay.
// Import-free so endless.ts and endlessDraft.ts can read it.
// ===================================================================

/** Daily Runs from this version guarantee a class deck pool card in every draft round. */
export const CLASS_POOL_OFFER_ENDLESS_VERSION = 32;
