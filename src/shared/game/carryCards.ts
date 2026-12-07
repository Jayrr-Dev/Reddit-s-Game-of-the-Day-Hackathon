import { BASE_CARRY_CAPACITY, MAX_CAPACITY_TIER } from './capacityUpgrades.ts';
import { isUniqueCard, isUniqueInDeck } from './unique.ts';
import { ALL_CARD_IDS, STORY_PREVIEW_DECKSET_CARD_IDS, getCard, isCardId, isCardInPlay, type CardId } from './cards.ts';

export const SHOP_IMBUE_ID = 'imbue-card';
export const IMBUE_PRICE = 85;
export const EPIC_SHOP_CARD_PRICE = 250;
export const LEGENDARY_SHOP_CARD_PRICE = 350;
/** Each missing use below three reduces the usual price by twenty percentage points. */
export const limitedUseShopPrice = (usual: number, uses: number | null): number =>
  uses === 1 ? Math.round(usual * 0.6) : uses === 2 ? Math.round(usual * 0.8) : usual;

// --- METATRON MARKUP ---
/** Metatron sells everything for 50% more than the base prices (Sam, 2026-12-07). Sin shops keep base prices. */
export const METATRON_PRICE_MARKUP = 1.5;
/** One base price after Metatron's markup, rounded up to whole Gold. */
export const metatronPrice = (base: number): number => Math.ceil(base * METATRON_PRICE_MARKUP);

// Receipts from before and after the markup both stay valid.
const validShopCardPrices = new Set(
  [IMBUE_PRICE, EPIC_SHOP_CARD_PRICE, LEGENDARY_SHOP_CARD_PRICE].flatMap(usual =>
    [1, 2, 3].flatMap(uses => [limitedUseShopPrice(usual, uses), metatronPrice(limitedUseShopPrice(usual, uses))])),
);
export const isShopCardReceiptPrice = (price: unknown): price is number =>
  typeof price === 'number' && validShopCardPrices.has(price);
export const albumCopyLimit = (cardId: CardId) => isUniqueCard(cardId) ? 1 : 2;
export const ALBUM_SLOTS = 4;
export const MAX_CARRY_CARDS = BASE_CARRY_CAPACITY + MAX_CAPACITY_TIER;
export const IMBUE_CARDS = ALL_CARD_IDS.filter(id => getCard(id).type === 'imbue' && isCardInPlay(id) && !STORY_PREVIEW_DECKSET_CARD_IDS.includes(id));
export type CarryCard = { id: string; cardId: CardId; source: 'shop' | 'ferryman' | 'pandora' | 'test' | 'grant' | 'hex-box' | 'curio'; pricePaid?: number; spent?: string; discarded?: true; sealed?: true };
export type CarryCards = Partial<Record<string, CarryCard>>;

const TEST_CARDS = ['keenEdge', 'emberRune', 'wardingBolt', 'ruin'] as const satisfies readonly CardId[];
export function seededAdminCarryCards(): CarryCards {
  return Object.fromEntries(TEST_CARDS.map((cardId, index) => {
    const id = 'test:' + index;
    return [id, { id, cardId, source: 'test' }];
  }));
}

/** Import admin samples and earned visit cards without replacing normal Hell Coffin slots or reissuing trashed grants. */
export function grantAdminAlbumCards(owned: CarryCards, visit?: CarryCards): CarryCards {
  const originals = visit ?? seededAdminCarryCards();
  const alreadyOwned = new Set(availableCarryCards(owned).map(card => card.cardId));
  let next = owned;
  for (const card of Object.values(originals)) {
    if (!card || !isTestCarryCardId(card.id)) continue;
    const id = 'grant:' + card.cardId;
    if (next[id]) continue;
    const discarded = card.discarded || alreadyOwned.has(card.cardId) || albumIsFull(next, card.cardId);
    next = { ...next, [id]: { id, cardId: card.cardId, source: 'grant', ...(discarded && { discarded: true }) } };
    if (!discarded) alreadyOwned.add(card.cardId);
  }
  return next;
}

export function carrySourceLabel(source: CarryCard['source']): string {
  return source === 'hex-box' ? 'Hex Box' : source === 'shop' ? 'Shop' : source === 'test' ? 'Admin test' : source === 'pandora' ? 'Pandora' : source === 'curio' ? 'Curio' : source === 'grant' ? 'Hell Coffin' : 'From Hell';
}

export const isShopStockKey = (value: unknown): value is string => typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}(?:T(?:[01]\d|2[0-3])\.\d{1,10}p?)?$/.test(value);

/** Derive hourly stock; the cycle increments only when another boss-clearing run finishes. */
export const shopStockKey = (time: Date, bossRuns: number): string =>
  time.toISOString().slice(0, 13) + '.' + bossRuns;

const isPandoraCarryId = (id: string, prefix: 'pandora' | 'test-pandora') => {
  const [kind, stock, box, ...extra] = id.split(':');
  return kind === prefix && !extra.length && isShopStockKey(stock) && /^mystery-box-[1-5]$/.test(box ?? '');
};

export const shopCardReceipt = (stock: string, practice = false): string => (practice ? 'test-shop:' : 'shop:') + stock;
const isTestShopReceipt = (id: string) => id.startsWith('test-shop:') && isShopStockKey(id.slice('test-shop:'.length));
export const isTestCarryCardId = (id: string): boolean => /^test:[0-3]$/.test(id) || isTestShopReceipt(id) || isPandoraCarryId(id, 'test-pandora');

export const isCurioCarryCardId = (value: unknown): boolean => typeof value === 'string' &&
  /^curio-album:[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}:[a-z0-9-]{1,96}(?::[23])?$/.test(value);

export const isCarryCardId = (value: unknown): value is string => typeof value === 'string' &&
  ((value.startsWith('shop:') && isShopStockKey(value.slice(5))) || /^(?:hell|boss-recovery):[a-f0-9-]{36}$/.test(value) || /^hex-box:[a-f0-9-]{36}(?::\d{1,3})?$/.test(value) ||
    isTestCarryCardId(value) || isCurioCarryCardId(value) || isPandoraCarryId(value, 'pandora') || (value.startsWith('grant:') && isCardId(value.slice(6))));

/** Validate the selected inventory receipts, not client-supplied catalog IDs. */
export const isCarrySelection = (value: unknown): value is string[] => Array.isArray(value) &&
  value.length <= MAX_CARRY_CARDS && value.every(isCarryCardId) && new Set(value).size === value.length;

export const isCarriedDeck = (value: unknown): value is CardId[] => Array.isArray(value) &&
  value.length > 0 && value.length <= MAX_CARRY_CARDS && value.every(isCardId);

export function appendCarriedCards(starter: readonly CardId[], carried: readonly CardId[]) {
  const deck = [...starter];
  for (const id of carried) if (!isUniqueInDeck(deck, id)) deck.push(id);
  return deck;
}

/** Map run deck positions to the selected Hell Coffin slot, tracking all permanent origins in new runs. */
export function albumUtilitySlotsFor(starter: readonly CardId[], carried: readonly CardId[], all = false): Record<number, number> | undefined {
  let deck = [...starter];
  const slots: Record<number, number> = {};
  carried.forEach((cardId, slot) => {
    const next = appendCarriedCards(deck, [cardId]);
    if (next.length > deck.length && (all || getCard(cardId).type === 'utility')) slots[deck.length] = slot;
    deck = next;
  });
  return Object.keys(slots).length ? slots : undefined;
}

/** Idempotently retire the exact spent receipts without erasing purchase history. */
export function consumeAlbumUtilities(owned: CarryCards | undefined, receipts: readonly string[], slots: readonly number[], all = false): CarryCards | undefined {
  if (!owned) return owned;
  let next = owned;
  for (const slot of slots) {
    const id = receipts[slot];
    const card = id === undefined ? undefined : next[id];
    if (!card || card.discarded || (!all && getCard(card.cardId).type !== 'utility')) continue;
    next = { ...next, [card.id]: { ...card, discarded: true } };
  }
  return next;
}

/** Restore paid and recovered cards without trusting an arbitrary catalog key. */
export function readCarryCards(value: unknown, onUnread?: (id: string, row: unknown) => void): CarryCards {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid carry cards');
  const cards: CarryCards = {};
  for (const [id, row] of Object.entries(value)) {
    if (!isCarryCardId(id) || !row || typeof row !== 'object' || !isCardId(row.cardId) ||
      (row.source !== 'shop' && row.source !== 'ferryman' && row.source !== 'pandora' && row.source !== 'test' && row.source !== 'grant' && row.source !== 'hex-box' && row.source !== 'curio') ||
      (row.source === 'shop' && !id.startsWith('shop:') && !isTestShopReceipt(id)) ||
      (row.source === 'ferryman' && !id.startsWith('hell:') && !id.startsWith('boss-recovery:')) ||
      (row.source === 'pandora' && !isPandoraCarryId(id, 'pandora')) ||
      (row.source === 'hex-box' && (!id.startsWith('hex-box:') || (row.sealed !== undefined && row.sealed !== true))) ||
      (row.source !== 'hex-box' && (id.startsWith('hex-box:') || row.sealed !== undefined)) ||
      (row.source === 'grant' && id !== 'grant:' + row.cardId) ||
      ((row.source === 'curio') !== isCurioCarryCardId(id)) ||
      (row.source === 'test' && (!isTestCarryCardId(id) || (id.startsWith('test:') && row.cardId !== TEST_CARDS[Number(id.slice(5))]))) ||
      (row.spent !== undefined && (typeof row.spent !== 'string' || !/^[a-f0-9-]{36}$/.test(row.spent))) ||
      (row.discarded !== undefined && row.discarded !== true && row.discarded !== false)) {
      if (!onUnread) throw new Error('Invalid carry card receipt');
      onUnread(id, row);
      continue;
    }
    cards[id] = { id, cardId: row.cardId, source: row.source,
      ...(row.source === 'shop' && isShopCardReceiptPrice(row.pricePaid) && { pricePaid: row.pricePaid }),
      ...(row.spent && { spent: row.spent }), ...(row.discarded && { discarded: true }), ...(row.sealed && { sealed: true }) };
  }
  return cards;
}

/** Keep historical receipts intact; only in-limit copies appear in the usable Hell Coffin. */
export function availableCarryCards(owned?: CarryCards): CarryCard[] {
  const counts = new Map<CardId, number>();
  return Object.values(owned ?? {}).flatMap(card => {
    if (!card || card.discarded || card.sealed) return [];
    const count = counts.get(card.cardId) ?? 0;
    if (count >= albumCopyLimit(card.cardId)) return [];
    counts.set(card.cardId, count + 1);
    return [{ id: card.id, cardId: card.cardId, source: card.source }];
  });
}

export const albumCardCount = (owned: CarryCards | undefined, cardId: CardId): number =>
  Object.values(owned ?? {}).filter(card => card?.cardId === cardId && !card.discarded).length;

export const albumIsFull = (owned: CarryCards | undefined, cardId: CardId): boolean =>
  albumCardCount(owned, cardId) >= albumCopyLimit(cardId);

export type AlbumAction = { type: 'trash'; id: string } | { type: 'swap'; id: string; with: string };

/** Moves legacy extras into the four carryable positions or marks a confirmed discard. */
export function changeAlbum(owned: CarryCards, action: AlbumAction): CarryCards | undefined {
  const active = availableCarryCards(owned);
  const index = active.findIndex(card => card.id === action.id);
  const card = owned[action.id];
  if (index < 0 || !card) return undefined;
  if (action.type === 'trash') return { ...owned, [action.id]: { ...card, discarded: true } };
  const other = active.findIndex(card => card.id === action.with);
  if (index < ALBUM_SLOTS || other < 0 || other >= ALBUM_SLOTS) return undefined;
  [active[index], active[other]] = [active[other]!, active[index]!];
  return Object.fromEntries([
    ...active.map(({ id }) => [id, owned[id]] as const),
    ...Object.entries(owned).filter(([id]) => !active.some(card => card.id === id)),
  ]);
}
