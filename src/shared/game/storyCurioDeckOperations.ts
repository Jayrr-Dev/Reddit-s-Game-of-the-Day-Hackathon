import { CAPACITY_GOALS_CONQUEST_VERSION } from './conquestAreas.ts';
import { getCard, isCardInPlay, type CardId } from './cards.ts';
import { remapCurioDrawOrder } from './storyCurioDrawOrder.ts';
import type { RunState } from './run.ts';

/** An index identifies the exact copy, even when several cards share the same ID. */
export type CurioDeckCopy = Readonly<{ index: number; card: CardId }>;

export type CurioDeckDestruction = Pick<
  RunState,
  'deck' | 'deckImbues' | 'giftedRunCopies' | 'albumUtilitySlots' |
  'consumedAlbumUtilitySlots' | 'curioDrawOrder' | 'capacityCardWork' | 'capacityCardsDestroyed'
>;

/**
 * Prepare an atomic permanent removal. Undefined means none of the selection can be
 * committed; callers must check before applying a reward, cost, or event outcome.
 * Pass current deck positions captured by the selection UI (never resolve by card ID).
 */
export function prepareCurioDeckDestruction(
  state: RunState,
  selection: readonly CurioDeckCopy[],
  count: number,
  eligible: (card: CardId, index: number) => boolean = () => true,
): CurioDeckDestruction | undefined {
  if (!Number.isSafeInteger(count) || count < 1 || count !== selection.length || state.deck.length <= count) {
    return undefined;
  }

  const removed = new Set<number>();
  const retiredAlbumSlots = new Set(state.consumedAlbumUtilitySlots);
  for (const { index, card } of selection) {
    if (!Number.isSafeInteger(index) || index < 0 || index >= state.deck.length ||
        removed.has(index) || state.deck[index] !== card || getCard(card).questOnly ||
        !eligible(card, index)) return undefined;

    removed.add(index);
    const albumSlot = state.albumUtilitySlots?.[index];
    if (albumSlot !== undefined) retiredAlbumSlots.add(albumSlot);
  }

  const kept = state.deck.map((_, index) => index).filter(index => !removed.has(index));
  const remap = <T>(entries: Readonly<Record<number, T>>) => Object.fromEntries(kept.flatMap((old, next) => {
    const value = entries[old];
    return value === undefined ? [] : [[next, value] as const];
  }));
  const trackWork = (state.conquestVersion ?? 0) >= CAPACITY_GOALS_CONQUEST_VERSION;

  return {
    deck: kept.map(index => state.deck[index]!),
    ...(state.curioDrawOrder && { curioDrawOrder: remapCurioDrawOrder(state.curioDrawOrder, kept) }),
    ...(state.deckImbues && { deckImbues: remap(state.deckImbues) }),
    ...(state.giftedRunCopies && { giftedRunCopies: kept.flatMap((old, next) =>
      state.giftedRunCopies?.includes(old) ? [next] : []) }),
    ...(state.albumUtilitySlots && { albumUtilitySlots: remap(state.albumUtilitySlots) }),
    ...(retiredAlbumSlots.size > (state.consumedAlbumUtilitySlots?.length ?? 0) &&
      { consumedAlbumUtilitySlots: [...retiredAlbumSlots] }),
    ...(trackWork && { capacityCardWork: (state.capacityCardWork ?? 0) + count,
      capacityCardsDestroyed: (state.capacityCardsDestroyed ?? 0) + count }),
  };
}

/** A transfer is not a destruction or a Hell Coffin retirement. Never transfer an existing Hell Coffin copy. */
export function prepareCurioAlbumDeckRemoval(state: RunState, copies: readonly CurioDeckCopy[], minimumDeck: number,
  isProtected: (card: CardId, index: number) => boolean): Omit<CurioDeckDestruction,
    'consumedAlbumUtilitySlots' | 'capacityCardWork' | 'capacityCardsDestroyed'> | undefined {
  if (!Number.isSafeInteger(minimumDeck) || minimumDeck < 1 || state.deck.length - copies.length < minimumDeck ||
      copies.some(copy => state.albumUtilitySlots?.[copy.index] !== undefined || !isCardInPlay(copy.card))) return;
  const prepared = prepareCurioDeckDestruction(state, copies, copies.length, (card, index) => !isProtected(card, index));
  if (!prepared) return;
  const { consumedAlbumUtilitySlots: _slots, capacityCardWork: _work, capacityCardsDestroyed: _destroyed, ...moving } = prepared;
  return moving;
}
