import { baseEquipmentId, EQUIPMENT_CATALOG, implementedEquipment, equipmentItem, type ProductionEquipmentId } from './equipmentCatalog.ts';
import { copyNumber, isJewelryCopyId, nextJewelryId, type JewelryCopyId } from './jewelryCopies.ts';
import { BASE_CARRY_CAPACITY } from './capacityUpgrades.ts';
import { readBossRecovery, type BossRecoveryHistory } from './bossRecovery.ts';
import { albumIsFull, availableCarryCards, isCarrySelection, IMBUE_CARDS, IMBUE_PRICE, isShopStockKey, readCarryCards, isShopCardReceiptPrice, metatronPrice, limitedUseShopPrice, EPIC_SHOP_CARD_PRICE, LEGENDARY_SHOP_CARD_PRICE, shopCardReceipt, SHOP_IMBUE_ID, type CarryCards } from './carryCards.ts';
import { ALL_CARD_IDS, STORY_PREVIEW_DECKSET_CARD_IDS, getCard, isCardInPlay, type CardId } from './cards.ts';
import { hashSeed, nextInt, pickDistinct, pickOne, pickWeighted, type RngState } from './rng.ts';
import { LEGACY_TEST_RING_IDS, TRAINING_JEWELRY } from './trainingJewelry.ts';
import { shopAmuletSummary, type ShopAmuletId } from './amuletBonuses.ts';
import { drawPandoraEvent, readPandoraEvent, PANDORA_CURSE_BOUNTY, PANDORA_EVENT_CHANCE, PANDORA_EVENT_TICKETS, PANDORA_TOME_CHANCE, pandoraGoldReward, type PandoraEvent, type PandoraRunEffect } from './pandora.ts';
import type { EquipmentSlot } from './character.ts';
import { NO_RARITY_MISSES, nextRarityMisses, risingRarityOdds, type RarityMisses, type RarityOdds } from './eventRarity.ts';
import { getItem, isItemBag, itemQuantity, PANDORA_BOX_ITEM, REALM_APPLE, RESPEC_ITEM, SHOP_APPLE, TOME_STOCK_CHANCE, TOME_STOCK_PRICE, spendItem, type ItemBag, type ShopApple } from './items.ts';

import { usesOf } from './uses.ts';
import { metatronRarityOdds } from './metatronRarity.ts';

// --- STOCK AND PRICES ---
export const RING_RARITIES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'] as const;
export type RingRarity = (typeof RING_RARITIES)[number];
const PRICE_RANGE: Readonly<Record<RingRarity, readonly [number, number]>> = {
  Common: [24, 36],
  Uncommon: [48, 68],
  Rare: [85, 110],
  Epic: [145, 190],
  Legendary: [230, 290],
};
const RING_SLOTS = 3;
const AMULET_CHANCE = 12;
const SHOP_IMBUE_CHANCE = 65;
const PANDORA_CARD_CHANCE = 20;
const PLAYABLE_CARDS = ALL_CARD_IDS.filter(id => isCardInPlay(id) && !STORY_PREVIEW_DECKSET_CARD_IDS.includes(id));
const NON_IMBUE_CARDS = PLAYABLE_CARDS.filter(id => getCard(id).type !== 'imbue');

/** Shop tiers group starter and Common cards under the same display label. */
export const cardShopPrice = (rarity: RingRarity, base: number, cardId?: CardId): number => {
  const usual = rarity === 'Legendary' ? LEGENDARY_SHOP_CARD_PRICE : rarity === 'Epic' ? EPIC_SHOP_CARD_PRICE : base;
  return cardId !== undefined && getCard(cardId).type === 'utility' ? limitedUseShopPrice(usual, usesOf(cardId)) : usual;
};

export function shopCardRarity(id: CardId): RingRarity {
  const rarity = getCard(id).rarity;
  return rarity === 'legendary' ? 'Legendary' : rarity === 'epic' ? 'Epic' : rarity === 'rare' ? 'Rare' : rarity === 'uncommon' ? 'Uncommon' : 'Common';
}

export const PANDORA_CARD_TIERS = [
  { item: 'Common', weight: 35 }, { item: 'Uncommon', weight: 30 },
  { item: 'Rare', weight: 25 }, { item: 'Legendary', weight: 10 },
] as const;
const pandoraCardPools = Object.fromEntries(PANDORA_CARD_TIERS.map(({ item }) =>
  [item, PLAYABLE_CARDS.filter(id => shopCardRarity(id) === item)] as const));

/** Roll the rarity first so the number of cards in a tier doesn't affect its odds. */
export function drawPandoraCard(raritySeed: RngState, cardSeed: RngState): CardId {
  const [rarity] = pickWeighted(raritySeed, PANDORA_CARD_TIERS);
  return pickOne(cardSeed, pandoraCardPools[rarity]!)[0];
}

export const TEMP_RING_IDS = LEGACY_TEST_RING_IDS;
const AMULET_RARITY = {
  'ferryman-token': 'Rare', 'vesper-locket': 'Epic', 'last-lantern': 'Legendary',
} as const satisfies Record<ShopAmuletId, RingRarity>;
const AMULET_IDS = ['ferryman-token', 'vesper-locket', 'last-lantern'] as const satisfies readonly ShopAmuletId[];
const ACTIVE_AMULET_IDS = ['ferryman-token', 'vesper-locket'] as const satisfies readonly ShopAmuletId[];
// The wallet and replay fields keep their original names for existing saves and clients.
export type ShopRingId = (typeof TEMP_RING_IDS)[number] | ShopAmuletId | ProductionEquipmentId | JewelryCopyId;
const PANDORA_JEWELRY = [{ item: 'ring', weight: 35 }, { item: 'amulet', weight: 15 }] as const;

/** Pandora's base jewelry rarity weights; Rare, Epic and Legendary rise while missed. */
export const PANDORA_JEWELRY_ODDS: RarityOdds = [['Common', 35], ['Uncommon', 35], ['Rare', 19], ['Epic', 5], ['Legendary', 1]];

/** Split jewelry by slot first, then rarity, rising by the boxes that missed each rarity. */
export function drawPandoraJewelry(slotSeed: RngState, tierSeed: RngState, rewardSeed: RngState, misses: RarityMisses = NO_RARITY_MISSES): ShopRingId {
  const [slot] = pickWeighted(slotSeed, PANDORA_JEWELRY);
  const [rarity] = pickWeighted(tierSeed, risingRarityOdds(misses, PANDORA_JEWELRY_ODDS).map(([item, weight]) => ({ item, weight })));
  const modern = implementedEquipment.filter(item => item.slot === slot && item.rarity === rarity);
  if (modern.length) return pickOne(rewardSeed, modern)[0].id;
  // Retired test rings remain valid for old receipts, never for fresh loot.
  return slot === 'amulet' ? pickOne(rewardSeed, ACTIVE_AMULET_IDS)[0]
    : pickOne(rewardSeed, implementedEquipment.filter(item => item.slot === 'ring'))[0].id;
}
export type RingOffer = { id: ShopRingId; name: string; flavor: string; slot: EquipmentSlot; effect?: string; rarity: RingRarity; price: number };
export type RingPurchases = Partial<Record<ShopRingId, number>>;

export const MYSTERY_BOX_IDS = ['mystery-box-1', 'mystery-box-2', 'mystery-box-3', 'mystery-box-4', 'mystery-box-5'] as const;
export type MysteryBoxId = (typeof MYSTERY_BOX_IDS)[number];
export type ShopOfferId = ShopRingId | MysteryBoxId | typeof SHOP_IMBUE_ID | typeof RESPEC_ITEM;
type MysteryOffer = { id: MysteryBoxId; name: string; flavor: string; slot: 'box'; rarity: RingRarity; price: number };
type CardOffer = { id: typeof SHOP_IMBUE_ID; name: string; flavor: string; slot: 'card'; cardId: CardId; rarity: RingRarity; price: number };
type TomeOffer = { id: typeof RESPEC_ITEM; name: string; slot: 'world'; rarity: 'Rare'; price: number };
export type ShopOffer = RingOffer | MysteryOffer | CardOffer | TomeOffer;

/** Credit the same account item for a shop purchase or a box find. */
export const creditTome = (bag: ItemBag): ItemBag => ({ ...bag, [RESPEC_ITEM]: itemQuantity(bag, RESPEC_ITEM) + 1 });
/** A bought Pandora's Box waits unopened in the Inventory. */
export const creditPandoraBox = (bag: ItemBag): ItemBag => ({ ...bag, [PANDORA_BOX_ITEM]: itemQuantity(bag, PANDORA_BOX_ITEM) + 1 });
export type AppleQuestStage = 'offered' | 'realm';
export type AppleQuestStatus = AppleQuestStage | 'first-completed' | 'completed';
export const isAppleQuestStage = (value: unknown): value is AppleQuestStage => value === 'offered' || value === 'realm';
export type ShopWallet = { tomePurchases?: Record<string, number>; appleQuest?: AppleQuestStatus; items: RingPurchases; boxes: Partial<Record<string, ShopRingId>>;
  /** Bought but unopened boxes: receipt -> price paid (0 for the daily free box). Opening moves the receipt to boxes/events. */
  boxPurchases?: Partial<Record<string, number>>; events?: Partial<Record<string, PandoraEvent>>; freeBoxes?: Partial<Record<string, true>>; battleJewelry?: Partial<Record<string, ShopRingId>>; pandoraMisses?: RarityMisses; jewelryPurchases?: Partial<Record<string, ShopRingId>>; carry?: CarryCards; unreadCarry?: Record<string, unknown>; bossRecovery?: BossRecoveryHistory; testFruit?: { items: ItemBag; stock: string } };
export type ShopReward =
  | { kind: 'jewelry'; id: ShopRingId; name: string; slot: EquipmentSlot; rarity: RingRarity }
  | PandoraEvent;
/** A box found in the world, not bought: `found.<n>:<box id>`, always free. */
const FOUND_BOX_PREFIX = 'found.';
const isFoundBoxStock = (stock: string | undefined) => !!stock?.startsWith(FOUND_BOX_PREFIX) && /^[1-9]\d*$/.test(stock.slice(FOUND_BOX_PREFIX.length));
const isBoxReceipt = (key: string) => {
  const [stock, box, ...extra] = key.split(':');
  return !extra.length && (isShopStockKey(stock) || isFoundBoxStock(stock)) && MYSTERY_BOX_IDS.some(id => id === box);
};
export const ADMIN_SHOP_GOLD = 1000;
/** The pre-markup box price; receipts from stock before BOX_MARKUP_STOCK paid exactly this. */
export const MYSTERY_BOX_PRICE = 100;
/**
 * BOX PRICE BY STOCK: the box has no per-receipt price on record once opened,
 * so the price is read from the receipt's stock hour. Stock from this hour on
 * carries Metatron's markup; older receipts keep their original 100 Gold.
 */
const BOX_MARKUP_STOCK = '2026-12-07T12';
export const boxPriceForStock = (stock: string): number =>
  stock.slice(0, 13) >= BOX_MARKUP_STOCK ? metatronPrice(MYSTERY_BOX_PRICE) : MYSTERY_BOX_PRICE;
/** What a paid box receipt cost; free receipts are handled by the caller. */
const paidBoxPrice = (receipt: string) => boxPriceForStock(receipt.split(':')[0] ?? '');
const STARTER_TEST_FRUIT: Readonly<ItemBag> = { [SHOP_APPLE]: 3, [REALM_APPLE]: 2 };
export const testShopFruit = (wallet: ShopWallet): ItemBag => wallet.testFruit?.items ?? { ...STARTER_TEST_FRUIT };

export function testShopStockKey(day: string, wallet: ShopWallet): string {
  const hour = day.slice(0, 13);
  const custom = wallet.testFruit?.stock;
  // Admin testing uses its own stock seed, never the player's real restock count.
  return custom?.slice(0, 13) === hour ? custom : hour.length === 13 ? hour + '.0' : day;
}

export function offerTestShopFruit(wallet: ShopWallet, day: string, item: ShopApple): ShopWallet | undefined {
  const items = spendItem(testShopFruit(wallet), item);
  if (!items) return undefined;
  const revision = 1_000_000_000 + (5 - itemQuantity(items, SHOP_APPLE) - itemQuantity(items, REALM_APPLE));
  const stock = day.slice(0, 13) + '.' + revision + (item === REALM_APPLE ? 'p' : '');
  return { ...wallet, testFruit: { items, stock } };
}
export const PANDORA_BOX_NAME = "Pandora's Box";
export const PANDORA_BOX_FLAVOR = 'It once held the evils of the world.';
const BOX_CHANCE = [8, 8, 8, 16, 24] as const;
const boxOffer = (id: MysteryBoxId, stock: string): MysteryOffer => ({
  id, name: PANDORA_BOX_NAME, slot: 'box', rarity: 'Rare', price: boxPriceForStock(stock),
  flavor: PANDORA_BOX_FLAVOR,
});
export const isShopOfferId = (id: unknown): id is ShopOfferId =>
  id === RESPEC_ITEM || id === SHOP_IMBUE_ID || isShopRingId(id) || MYSTERY_BOX_IDS.some(known => known === id);

const SHOP_IDS: readonly ShopRingId[] = [...TEMP_RING_IDS, ...AMULET_IDS, ...EQUIPMENT_CATALOG.map(item => item.id)];
const catalog = new Map(TRAINING_JEWELRY.map(item => [item.id, item]));
const rings: readonly { id: ShopRingId; rarity: RingRarity }[] = [
  ...implementedEquipment.filter(item => item.slot === 'ring').map(item => ({ id: item.id, rarity: item.rarity })),
];
const everydayRings = rings.filter(({ rarity }) => rarity === 'Common' || rarity === 'Uncommon');
const rareRings = rings.filter(({ rarity }) => rarity === 'Rare');
type StockItem = { id: ShopRingId; rarity: RingRarity };

/** Validate an item ID for the existing shop wire format. */
export const isShopRingId = (id: unknown): id is ShopRingId => SHOP_IDS.some(known => known === id) || isJewelryCopyId(id);
/** Catalog order for any jewelry id; copies sort right after their original. */
const shopOrder = (id: ShopRingId) => SHOP_IDS.findIndex(known => known === baseEquipmentId(id)) * 10_000 + copyNumber(id);
/** Return canonical, unique IDs for persisted purchases and replay. */
export const shopRingIds = (value: unknown): ShopRingId[] =>
  Array.isArray(value) ? [...new Set(value.filter(isShopRingId))].sort((a, b) => shopOrder(a) - shopOrder(b)) : [];

/** Five offers, with at most one Pandora box. An amulet can only appear in slot five. Rarity odds rise with player level. */
export function shopOffers(day: string, admin = false, ensurePandora = false, level = 1): ShopOffer[] {
  const premium = day.endsWith('p');
  const odds = metatronRarityOdds(level);
  const seed = (label: string) => hashSeed('metatron:stock:' + day + ':' + label);
  const [regular] = pickDistinct(seed('regular'), everydayRings, RING_SLOTS);
  const remaining = everydayRings.filter(candidate => !regular.includes(candidate));
  const [fourthRoll] = nextInt(seed('fourth-rarity'), 100);
  const [fourth] = pickOne(seed('fourth-item'), premium ? rings.filter(item => item.rarity === 'Legendary') : fourthRoll < odds.fourthRare ? rareRings : remaining);
  const [roll] = nextInt(seed('fifth-rarity'), 100);
  let fifth: StockItem;
  if (roll < AMULET_CHANCE) {
    const [tier] = nextInt(seed('amulet-tier'), 100);
    const rarity = tier < 100 - odds.amuletEpic - odds.amuletLegendary ? 'Rare' : tier < 100 - odds.amuletLegendary ? 'Epic' : 'Legendary';
    const pool: ShopRingId[] = [...ACTIVE_AMULET_IDS.filter(id => AMULET_RARITY[id] === rarity), ...implementedEquipment.filter(item => item.slot === 'amulet' && item.rarity === rarity).map(item => item.id)];
    const [id] = pickOne(seed('amulet-item'), pool);
    fifth = { id, rarity };
  } else {
    const low = remaining.filter(candidate => candidate.id !== fourth.id);
    // Premium refreshes keep fixed odds; the normal stock uses the level odds as stacked cutoffs.
    const legendaryCut = premium ? 33 : odds.fifthLegendary;
    const epicCut = premium ? 63 : legendaryCut + odds.fifthEpic;
    const rareCut = premium ? 90 : epicCut + odds.fifthRare;
    const target = roll < legendaryCut ? 'Legendary' : roll < epicCut ? 'Epic' : roll < rareCut || !low.length ? 'Rare' : undefined;
    const preferred = target ? rings.filter(candidate => candidate.id !== fourth.id && candidate.rarity === target) : low;
    const fallback = [...RING_RARITIES].reverse().flatMap(rarity => rings.filter(candidate => candidate.id !== fourth.id && !regular.some(item => item.id === candidate.id) && candidate.rarity === rarity));
    [fifth] = pickOne(seed('fifth-item'), preferred.length ? preferred : fallback);
  }
  const boxCandidates = admin ? [] : MYSTERY_BOX_IDS.filter((id, index) =>
    (!premium || index !== 3) && nextInt(seed(id), 100)[0] < BOX_CHANCE[index]!);
  const box = admin ? MYSTERY_BOX_IDS[4] :
    boxCandidates.length ? pickOne(seed('single-pandora-box'), boxCandidates)[0] : ensurePandora ? MYSTERY_BOX_IDS[4] : undefined;
  return [...regular, fourth, fifth].map(({ id, rarity }, index): ShopOffer => {
    if (box && MYSTERY_BOX_IDS[index] === box) return boxOffer(box, day);
    const cardRoll = nextInt(seed('card-offer'), 100)[0];
    if (index === 3 && !premium && cardRoll < 35) {
      const imbue = nextInt(seed('card-family'), 100)[0] < SHOP_IMBUE_CHANCE;
      const pool = imbue ? IMBUE_CARDS : NON_IMBUE_CARDS;
      const [cardId] = pickOne(seed('carry-card'), pool);
      return { id: SHOP_IMBUE_ID, name: getCard(cardId).name, slot: 'card', cardId, rarity: shopCardRarity(cardId), price: metatronPrice(cardShopPrice(shopCardRarity(cardId), IMBUE_PRICE, cardId)),
        flavor: imbue ? 'The mark survives the battle, but not the march.' : 'Someone paid to leave this here. They never came back for it.' };
    }
    const { name, flavor, slot } = catalog.get(id)!;
    const effect = equipmentItem(id)?.bullets.join(' · ') ?? shopAmuletSummary(id);
    const [min, max] = PRICE_RANGE[rarity];
    const [priceRoll] = nextInt(hashSeed('metatron:ring:' + day + ':' + id), max - min + 1);
    const basePrice = min + priceRoll;
    return { id, name, flavor, slot, rarity, price: metatronPrice(slot === 'amulet' ? Math.ceil(basePrice * 1.25) : basePrice), ...(effect && { effect }) };
  });
}

/** Restore purchases into their actual equipment slots. */
export const ringInventory = (ids: readonly ShopRingId[]) =>
  shopRingIds(ids).map(id => {
    const { name, slot } = catalog.get(baseEquipmentId(id))!;
    return { id, name, slot };
  });

/** Restore old ring receipts and new amulet receipts without changing the wallet format. */
export function readPurchases(raw?: string, freeJewelry: ReadonlySet<string> = new Set()): RingPurchases {
  if (!raw) return {};
  const data: unknown = JSON.parse(raw);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid jewelry purchase history');
  const entries = Object.entries(data);
  if (entries.some(([id, cost]) => !isShopRingId(id) || !Number.isSafeInteger(cost) || cost < 0 || (cost === 0 && !freeJewelry.has(id))))
    throw new Error('Invalid jewelry purchase history');
  return data as RingPurchases;
}

/** Gold paid for every saved piece of jewelry; free pieces count 0. */
const jewelrySpent = (items: RingPurchases): number => Object.values(items).reduce<number>((sum, price) => sum + (price ?? 0), 0);

export const goldAfterPurchases = (earned: number, purchases: RingPurchases): number =>
  Math.max(0, earned - jewelrySpent(purchases));

export function quotePurchase(earned: number, purchases: RingPurchases, offer: RingOffer) {
  if (purchases[offer.id] !== undefined) return { status: 'owned' } as const;
  if (goldAfterPurchases(earned, purchases) < offer.price) return { status: 'short' } as const;
  return { status: 'buy', next: { ...purchases, [offer.id]: offer.price } } as const;
}

/** Keep old flat ring receipts readable. Box receipts live in the same atomic record. */
/** Saved Pandora miss counters: three whole numbers, never negative. */
function readRarityMisses(value: unknown): RarityMisses {
  const valid = (count: unknown) => typeof count === 'number' && Number.isSafeInteger(count) && count >= 0;
  if (!value || typeof value !== 'object' || !('rare' in value) || !('epic' in value) || !('legendary' in value) ||
    !valid(value.rare) || !valid(value.epic) || !valid(value.legendary)) throw new Error('Invalid Pandora rarity misses');
  return { rare: value.rare as number, epic: value.epic as number, legendary: value.legendary as number };
}

export function readShopWallet(raw?: string, practice = false): ShopWallet {
  if (!raw) return { items: {}, boxes: {} };
  const data: unknown = JSON.parse(raw);
  if (data && typeof data === 'object' && 'items' in data && 'boxes' in data) {
    const freeBoxes: NonNullable<ShopWallet['freeBoxes']> = {};
    if ('freeBoxes' in data) {
      if (!data.freeBoxes || typeof data.freeBoxes !== 'object' || Array.isArray(data.freeBoxes))
        throw new Error('Invalid free Pandora history');
      for (const [receipt, value] of Object.entries(data.freeBoxes)) {
        if (!isBoxReceipt(receipt) || value !== true) throw new Error('Invalid free Pandora receipt');
        freeBoxes[receipt] = true;
      }
    }
    const boxes: ShopWallet['boxes'] = {};
    const freeJewelry = new Set<string>();
    if (!data.boxes || typeof data.boxes !== 'object' || Array.isArray(data.boxes))
      throw new Error('Invalid mystery box history');
    for (const [receipt, id] of Object.entries(data.boxes)) {
      if (!isBoxReceipt(receipt) || !isShopRingId(id) || Object.values(boxes).includes(id))
        throw new Error('Invalid mystery box receipt');
      boxes[receipt] = id;
      if (freeBoxes[receipt]) freeJewelry.add(id);
    }
    // Jewelry won in battle is free, and each piece exists once per account.
    const battleJewelry: NonNullable<ShopWallet['battleJewelry']> = {};
    if ('battleJewelry' in data) {
      if (!data.battleJewelry || typeof data.battleJewelry !== 'object' || Array.isArray(data.battleJewelry))
        throw new Error('Invalid battle jewelry');
      for (const [receipt, id] of Object.entries(data.battleJewelry)) {
        if (!receipt || !isShopRingId(id) || Object.values(boxes).includes(id) || Object.values(battleJewelry).includes(id))
          throw new Error('Invalid battle jewelry receipt');
        battleJewelry[receipt] = id;
        freeJewelry.add(id);
      }
    }
    const items = readPurchases(JSON.stringify(data.items), freeJewelry);
    if (Object.values(battleJewelry).some(id => id && items[id] !== 0)) throw new Error('Invalid battle jewelry price');
    // Which piece each shop offer sold, so an offer sells only once per stock.
    const jewelryPurchases: NonNullable<ShopWallet['jewelryPurchases']> = {};
    if ('jewelryPurchases' in data) {
      if (!data.jewelryPurchases || typeof data.jewelryPurchases !== 'object' || Array.isArray(data.jewelryPurchases))
        throw new Error('Invalid jewelry purchases');
      for (const [receipt, id] of Object.entries(data.jewelryPurchases)) {
        if (!receipt || !isShopRingId(id) || items[id] === undefined) throw new Error('Invalid jewelry purchase receipt');
        jewelryPurchases[receipt] = id;
      }
    }
    for (const [receipt, id] of Object.entries(boxes)) {
      if (id && items[id] !== (freeBoxes[receipt] ? 0 : paidBoxPrice(receipt))) throw new Error('Invalid mystery box price');
    }
    const events: NonNullable<ShopWallet['events']> = {};
    if ('events' in data) {
      if (!data.events || typeof data.events !== 'object' || Array.isArray(data.events))
        throw new Error('Invalid Pandora receipts');
      for (const [receipt, event] of Object.entries(data.events)) {
        if (!isBoxReceipt(receipt) || boxes[receipt]) throw new Error('Invalid Pandora receipt');
        events[receipt] = readPandoraEvent(event);
      }
    }
    if (Object.keys(freeBoxes).some(receipt => !boxes[receipt] && !events[receipt]))
      throw new Error('Missing free Pandora outcome');
    // Unopened boxes keep their purchase receipt until the Inventory opens them.
    const boxPurchases: NonNullable<ShopWallet['boxPurchases']> = {};
    if ('boxPurchases' in data) {
      if (!data.boxPurchases || typeof data.boxPurchases !== 'object' || Array.isArray(data.boxPurchases))
        throw new Error('Invalid Pandora purchases');
      for (const [receipt, price] of Object.entries(data.boxPurchases)) {
        if (!isBoxReceipt(receipt) || boxes[receipt] || events[receipt] || freeBoxes[receipt] || (price !== 0 && price !== paidBoxPrice(receipt)))
          throw new Error('Invalid Pandora purchase receipt');
        boxPurchases[receipt] = price;
      }
    }
    // Keep unrecognized rows intact for recovery without blocking login or granting them.
    const unread: [string, unknown][] = [];
    const separate = 'unreadCarry' in data && data.unreadCarry && typeof data.unreadCarry === 'object' ? data.unreadCarry : undefined;
    const saved = 'carry' in data ? data.carry : undefined;
    const savedCarry = saved || separate ? readCarryCards({ ...separate, ...(typeof saved === 'object' && saved) },
      (id, row) => unread.push([id, row])) : undefined;
    // Existing admin receipts used the real shop prefix but only live in the test wallet.
    const carry = practice && savedCarry ? Object.fromEntries(
      Object.values(savedCarry).flatMap(card => {
        if (!card) return [];
        const id = card.source === 'shop' && card.id.startsWith('shop:')
          ? shopCardReceipt(card.id.slice(5), true) : card.id;
        return [[id, { ...card, id }] as const];
      })
    ) : savedCarry;
    const fruit = 'testFruit' in data ? data.testFruit : undefined;
    let testFruit: ShopWallet['testFruit'];
    if (fruit !== undefined) {
      if (!fruit || typeof fruit !== 'object' || !('items' in fruit) || !isItemBag(fruit.items) ||
        !('stock' in fruit) || !isShopStockKey(fruit.stock)) throw new Error('Invalid test shop fruit');
      testFruit = { items: fruit.items, stock: fruit.stock };
    }
    const bossRecovery = 'bossRecovery' in data ? readBossRecovery(data.bossRecovery) : undefined;
    const pandoraMisses = 'pandoraMisses' in data ? readRarityMisses(data.pandoraMisses) : undefined;
    const appleQuest = 'appleQuest' in data && (isAppleQuestStage(data.appleQuest) || data.appleQuest === 'first-completed' || data.appleQuest === 'completed') ? data.appleQuest : undefined;
    const tomePurchases: Record<string, number> = {};
    if ('tomePurchases' in data) {
      if (!data.tomePurchases || typeof data.tomePurchases !== 'object' || Array.isArray(data.tomePurchases))
        throw new Error('Invalid Tome purchases');
      for (const [stock, price] of Object.entries(data.tomePurchases)) {
        if (!isShopStockKey(stock) || typeof price !== 'number' || !Number.isSafeInteger(price) || price <= 0)
          throw new Error('Invalid Tome receipt');
        tomePurchases[stock] = price;
      }
    }
    return { items, boxes, ...(pandoraMisses && { pandoraMisses }), ...(Object.keys(battleJewelry).length && { battleJewelry }), ...(Object.keys(jewelryPurchases).length && { jewelryPurchases }), ...(Object.keys(tomePurchases).length && { tomePurchases }), ...(appleQuest && { appleQuest }), ...(bossRecovery && { bossRecovery }), ...(Object.keys(events).length && { events }), ...(Object.keys(boxPurchases).length && { boxPurchases }), ...(Object.keys(freeBoxes).length && { freeBoxes }), ...(carry && { carry }), ...(unread.length && { unreadCarry: Object.fromEntries(unread) }), ...(testFruit && { testFruit }) };
  }
  return { items: readPurchases(raw), boxes: {} };
}

/** Include box tickets, Gold outcomes and cleared curse bounties in the balance. */
export function shopGoldBalance(earned: number, wallet: ShopWallet): number {
  const purchases = jewelrySpent(wallet.items);
  const events = Object.entries(wallet.events ?? {}).reduce((sum, [receipt, event]) =>
    sum - (wallet.freeBoxes?.[receipt] ? 0 : paidBoxPrice(receipt)) + (event?.kind === 'gold' ? event.change : event?.kind === 'run' && event.claimed ? PANDORA_CURSE_BOUNTY : 0), 0);
  const knownCharges = Object.values(wallet.carry ?? {}).reduce((sum, card) => sum + (card?.source === 'shop' ? card.pricePaid ?? IMBUE_PRICE : 0), 0);
  const unreadCharges = Object.entries(wallet.unreadCarry ?? {}).filter(([id, row]) =>
    (id.startsWith('shop:') || id.startsWith('test-shop:')) && isShopStockKey(id.slice(id.indexOf(':') + 1)) &&
    row && typeof row === 'object' && 'source' in row && row.source === 'shop').reduce((sum, [, row]) => sum + receivedCardPrice(row), 0);
  const runeCost = knownCharges + unreadCharges;
  return Math.max(0, earned - purchases + events - runeCost - tomeGoldSpent(wallet) - unopenedBoxGold(wallet));
}

export const APPLE_QUEST_SPEND = 1000;
export const APPLE_QUEST_CHANCE = 25;
export const APPLE_QUEST_COUNT = 33;
export const REALM_APPLE_QUEST_SPEND = 2000;
export const REALM_APPLE_QUEST_COUNT = 16;

/** Gold paid for boxes still waiting in the Inventory; opening moves the charge to the outcome receipt. */
const unopenedBoxGold = (wallet: ShopWallet) => Object.values(wallet.boxPurchases ?? {}).reduce<number>((sum, price) => sum + (price ?? 0), 0);

/** Total paid to Metatron for Tomes, including earlier stock refreshes. */
const tomeGoldSpent = (wallet: ShopWallet) => Object.values(wallet.tomePurchases ?? {}).reduce((sum, price) => sum + price, 0);

const receivedCardPrice = (row: unknown) => row && typeof row === 'object' && 'pricePaid' in row && isShopCardReceiptPrice(row.pricePaid) ? row.pricePaid : IMBUE_PRICE;

/** Lifetime paid receipts, excluding free openings and Gold payouts. */
export function metatronGoldSpent(wallet: ShopWallet) {
  return jewelrySpent(wallet.items) + tomeGoldSpent(wallet) + unopenedBoxGold(wallet)
    + Object.keys(wallet.events ?? {}).filter(receipt => !wallet.freeBoxes?.[receipt]).reduce((sum, receipt) => sum + paidBoxPrice(receipt), 0)
    + Object.values(wallet.carry ?? {}).filter(card => card?.source === 'shop' && card.id.startsWith('shop:')).reduce((sum, row) => sum + receivedCardPrice(row), 0)
    + Object.entries(wallet.unreadCarry ?? {}).filter(([id, row]) => id.startsWith('shop:') &&
      isShopStockKey(id.slice(5)) && row && typeof row === 'object' && 'source' in row && row.source === 'shop').reduce((sum, [, row]) => sum + receivedCardPrice(row), 0);
}

/** Roll only for an eligible paid purchase. Never overwrite an existing quest. */
export function rollMetatronAppleQuest(wallet: ShopWallet, price: number, entropy: string): ShopWallet {
  const stage = wallet.appleQuest === 'first-completed' ? 'realm' : wallet.appleQuest === undefined ? 'offered' : undefined;
  if (!stage || price <= 0 || metatronGoldSpent(wallet) < (stage === 'realm' ? REALM_APPLE_QUEST_SPEND : APPLE_QUEST_SPEND) ||
    nextInt(hashSeed('metatron:apple-quest:' + stage + ':' + entropy), 100)[0] >= APPLE_QUEST_CHANCE) return wallet;
  return { ...wallet, appleQuest: stage };
}

/** Complete exactly the reviewed quest stage to prevent stale retries spending the other fruit. */
export function completeMetatronAppleQuest(wallet: ShopWallet, bag: ItemBag, stage: AppleQuestStage) {
  const realm = stage === 'realm';
  const item = realm ? REALM_APPLE : SHOP_APPLE;
  const count = realm ? REALM_APPLE_QUEST_COUNT : APPLE_QUEST_COUNT;
  const available = itemQuantity(bag, item);
  if (wallet.appleQuest !== stage || available < count) return undefined;
  const cardId = realm ? 'enchantedGoldenApple' as const : 'goldenApple' as const;
  const id = 'grant:' + cardId;
  const next: ShopWallet = { ...wallet, appleQuest: realm ? 'completed' : 'first-completed', carry: {
    ...wallet.carry, [id]: { id, cardId, source: 'grant' },
  } };
  return { wallet: next, items: { ...bag, [item]: available - count }, cardId };
}

/** Read all box receipts for this refresh, including older stock that had multiple boxes. */
export const openedShopBoxes = (day: string, wallet: ShopWallet): MysteryBoxId[] =>
  MYSTERY_BOX_IDS.filter(box => wallet.boxes[day + ':' + box] || wallet.events?.[day + ':' + box] || wallet.boxPurchases?.[day + ':' + box] !== undefined);

/** One box is guaranteed while the daily claim is available. After claiming, keep its slot for this visit. */
export function pandoraStock(stock: string, wallet: ShopWallet, admin: boolean, claimDay?: string, level = 1) {
  const opened = openedShopBoxes(stock, wallet);
  const free = !opened.length && claimDay !== stock.slice(0, 10);
  const hasFreeReceipt = opened.some(id => wallet.freeBoxes?.[stock + ':' + id] || wallet.boxPurchases?.[stock + ':' + id] === 0);
  const offers = shopOffers(stock, admin, free || hasFreeReceipt, level).map(offer =>
    offer.slot === 'box' && free ? { ...offer, price: 0 } : offer);
  if (nextInt(hashSeed('metatron:tome-stock:' + stock), 100)[0] < TOME_STOCK_CHANCE) {
    const index = offers.findIndex((offer, i) => i < RING_SLOTS && offer.slot === 'ring');
    if (index >= 0) offers[index] = { id: RESPEC_ITEM, name: getItem(RESPEC_ITEM).name, slot: 'world', rarity: 'Rare', price: metatronPrice(TOME_STOCK_PRICE) };
  }
  return { offers, opened: opened.length ? offers.flatMap(offer => offer.slot === 'box' ? [offer.id] : []) : [] };
}

/** Existing unclaimed half-life outcomes adopt the new payout; issued runs keep their baseline. */
export function pendingPandoraEffect(wallet: ShopWallet): PandoraRunEffect | undefined {
  const next = Object.values(wallet.events ?? {}).find(event => event?.kind === 'run' && !event.runId);
  if (next?.kind !== 'run') return undefined;
  return next.effect === 'half-life' ? 'half-life-double-gold' : next.effect;
}

/** Attach the oldest unused effect to an issued run. */
export function assignPandoraEffect(wallet: ShopWallet, runId: string) {
  for (const [receipt, event] of Object.entries(wallet.events ?? {})) {
    if (event?.kind !== 'run' || event.runId) continue;
    const effect: PandoraRunEffect = event.effect === 'half-life' ? 'half-life-double-gold' : event.effect;
    return { effect, wallet: { ...wallet, events: { ...wallet.events, [receipt]: { ...event, effect, runId } } } };
  }
  return undefined;
}

/** Credit a curse bounty only once, after verified progress for the assigned run. */
export function claimPandoraBounty(wallet: ShopWallet, runId: string): ShopWallet | undefined {
  for (const [receipt, event] of Object.entries(wallet.events ?? {})) {
    if (event?.kind !== 'run' || event.effect !== 'half-life' || event.runId !== runId || event.claimed) continue;
    return { ...wallet, events: { ...wallet.events, [receipt]: { ...event, claimed: true } } };
  }
  return undefined;
}

export function shopCarryUnavailable(wallet: ShopWallet, stock: string, cardId?: CardId, practice = false): boolean {
  const receipt = shopCardReceipt(stock, practice);
  return !!wallet.carry?.[receipt] || Object.hasOwn(wallet.unreadCarry ?? {}, receipt) ||
    (cardId !== undefined && albumIsFull(wallet.carry, cardId));
}

// --- PANDORA'S BOX: BUY, THEN OPEN FROM THE INVENTORY ---
/**
 * Checkout for the live shop. A Pandora's Box is only bought here: its
 * receipt waits in wallet.boxPurchases and the box goes to the Inventory.
 */
export function quoteShopCheckout(earned: number, wallet: ShopWallet, offer: ShopOffer, day: string, practice = false) {
  if (offer.slot !== 'box') return quoteAnyPurchase(earned, wallet, offer, day, practice);
  const receipt = day + ':' + offer.id;
  if (openedShopBoxes(day, wallet).length) return { status: 'owned' } as const;
  if (shopGoldBalance(earned, wallet) < offer.price) return { status: 'short' } as const;
  return { status: 'buy', boxItem: true, next: { ...wallet, boxPurchases: { ...wallet.boxPurchases, [receipt]: offer.price } } } as const;
}

/** The oldest bought box that is still unopened (stock keys sort by time). */
export const nextUnopenedBox = (wallet: ShopWallet): string | undefined => Object.keys(wallet.boxPurchases ?? {}).sort()[0];

/**
 * FOUND BOX RECEIPT: a Pandora's Box found in the world has no purchase
 * receipt, so opening one first files a free receipt under the next unused
 * `found.<n>` key. The opening then settles it like a free daily box.
 */
export function withFoundBoxReceipt(wallet: ShopWallet): { wallet: ShopWallet; receipt: string } {
  const used = new Set([...Object.keys(wallet.boxes), ...Object.keys(wallet.events ?? {}), ...Object.keys(wallet.boxPurchases ?? {})]);
  let count = 1;
  while (used.has(FOUND_BOX_PREFIX + count + ':' + MYSTERY_BOX_IDS[0])) count++;
  const receipt = FOUND_BOX_PREFIX + count + ':' + MYSTERY_BOX_IDS[0];
  return { receipt, wallet: { ...wallet, boxPurchases: { ...wallet.boxPurchases, [receipt]: 0 } } };
}

/**
 * Opens one bought box. The outcome is stored exactly like an old
 * buy-and-open receipt, so Gold, jewelry and curses keep one ledger.
 * Every opening moves the rising jewelry odds: jewelry of a rarity resets
 * that rarity, and every other rarity gains a miss.
 */
export function openPandoraBox(wallet: ShopWallet, receipt: string, entropy: string, level = 1, earned = 0, practice = false) {
  const price = wallet.boxPurchases?.[receipt];
  if (price === undefined) return undefined;
  const balance = shopGoldBalance(earned, wallet);
  const { [receipt]: _opened, ...pending } = wallet.boxPurchases ?? {};
  const { boxPurchases: _all, ...rest } = wallet;
  const base: ShopWallet = { ...rest, ...(Object.keys(pending).length && { boxPurchases: pending }),
    ...(price === 0 && { freeBoxes: { ...wallet.freeBoxes, [receipt]: true as const } }) };
  const opened = drawPandoraOutcome(base, receipt, entropy, price, balance, level, practice);
  const drawn = opened.reward.kind === 'jewelry' ? opened.reward.rarity : undefined;
  return { ...opened, next: { ...opened.next, pandoraMisses: nextRarityMisses(wallet.pandoraMisses ?? NO_RARITY_MISSES, drawn) } };
}

/** Buy and open in one step: previews (Event Library) and tests of the draw. */
export function quoteShopPurchase(earned: number, wallet: ShopWallet, offer: ShopOffer, day: string, entropy: string, practice = false, level = 1) {
  const quote = quoteShopCheckout(earned, wallet, offer, day, practice);
  if (offer.slot !== 'box' || quote.status !== 'buy') return quote;
  const opened = openPandoraBox(quote.next, day + ':' + offer.id, entropy, level, earned, practice)!;
  return { status: 'buy', reward: opened.reward, next: opened.next } as const;
}

/** Every shop offer except a Pandora's Box. */
function quoteAnyPurchase(earned: number, wallet: ShopWallet, offer: Exclude<ShopOffer, { slot: 'box' }>, day: string, practice = false) {
  const balance = shopGoldBalance(earned, wallet);
  if (offer.slot === 'world') {
    if (wallet.tomePurchases?.[day] !== undefined) return { status: 'owned' } as const;
    if (balance < offer.price) return { status: 'short' } as const;
    return { status: 'buy', next: { ...wallet, tomePurchases: { ...wallet.tomePurchases, [day]: offer.price } } } as const;
  }
  if (offer.slot === 'card') {
    const id = shopCardReceipt(day, practice);
    if (shopCarryUnavailable(wallet, day, offer.cardId, practice)) return { status: 'owned' } as const;
    if (balance < offer.price) return { status: 'short' } as const;
    return { status: 'buy', next: { ...wallet, carry: { ...wallet.carry, [id]: { id, cardId: offer.cardId, source: 'shop', ...(offer.price !== IMBUE_PRICE && { pricePaid: offer.price }) } } } } as const;
  }
  // Each offer sells once per stock; a piece that allows copies can be bought again in a later stock.
  const receipt = day + ':' + offer.id;
  const id = nextJewelryId(wallet.items, offer.id);
  if (!id || wallet.jewelryPurchases?.[receipt]) return { status: 'owned' } as const;
  if (balance < offer.price) return { status: 'short' } as const;
  return { status: 'buy', next: { ...wallet, items: { ...wallet.items, [id]: offer.price }, jewelryPurchases: { ...wallet.jewelryPurchases, [receipt]: id } } } as const;
}

/** Roll one box's outcome onto a wallet whose receipt is already settled. */
function drawPandoraOutcome(wallet: ShopWallet, receipt: string, entropy: string, price: number, balance: number, level: number, practice: boolean): { reward: ShopReward; next: ShopWallet } {
  const seed = (label: string) => hashSeed('metatron:box:' + entropy + ':' + receipt + ':' + label);
  const kindRoll = nextInt(seed('kind'), 100)[0];
  if (kindRoll < PANDORA_CARD_CHANCE) {
    const cardId = drawPandoraCard(seed('card-rarity'), seed('card'));
    if (albumIsFull(wallet.carry, cardId)) {
      const rarity = shopCardRarity(cardId);
      const reward = pandoraGoldReward(level, rarity);
      return { reward,
        next: { ...wallet, events: { ...wallet.events, [receipt]: reward } } } as const;
    }
    const id = (practice ? 'test-pandora:' : 'pandora:') + receipt;
    const card = { id, cardId, source: practice ? 'test' : 'pandora' } satisfies NonNullable<CarryCards[string]>;
    const reward = { kind: 'card', cardId } as const;
    return { reward, next: { ...wallet, events: { ...wallet.events, [receipt]: reward }, carry: { ...wallet.carry, [id]: card } } } as const;
  }
  if (kindRoll < PANDORA_CARD_CHANCE + PANDORA_EVENT_CHANCE) {
    const event = drawPandoraEvent(nextInt(seed('event'), PANDORA_EVENT_TICKETS)[0], balance, level, {
      pool: nextInt(seed('curse-pool'), 2)[0], family: nextInt(seed('world-curse-family'), 100)[0],
      slot: nextInt(seed('world-curse-seal'), 8)[0],
    });
    return { reward: event, next: { ...wallet, events: { ...wallet.events, [receipt]: event } } } as const;
  }
  if (kindRoll >= 100 - PANDORA_TOME_CHANCE) {
    const reward = { kind: 'world', item: RESPEC_ITEM } as const;
    return { reward, next: { ...wallet, events: { ...wallet.events, [receipt]: reward } } } as const;
  }
  const id = drawPandoraJewelry(seed('jewelry-slot'), seed('tier'), seed('reward'), wallet.pandoraMisses);
  const rarity = shopRarity(id);
  const saveAs = nextJewelryId(wallet.items, id);
  if (!saveAs) {
    const reward = pandoraGoldReward(level, rarity);
    return { reward, next: { ...wallet, events: { ...wallet.events, [receipt]: reward } } } as const;
  }
  const item = catalog.get(id)!;
  return {
    reward: { kind: 'jewelry', id: saveAs, name: item.name, slot: item.slot, rarity },
    next: { ...wallet, items: { ...wallet.items, [saveAs]: price }, boxes: { ...wallet.boxes, [receipt]: saveAs } },
  } as const;
}

/** Look up the actual item tier, not the box's presentation tier. */
export function shopRarity(copyId: ShopRingId): RingRarity {
  const id = baseEquipmentId(copyId) as ShopRingId;
  const production = equipmentItem(id);
  if (production) return production.rarity;
  const legacyIndex = TEMP_RING_IDS.findIndex(known => known === id);
  if (legacyIndex >= 0) return RING_RARITIES[Math.floor(legacyIndex / 2)]!;
  return rings.find(ring => ring.id === id)?.rarity ?? AMULET_IDS.map(key => ({ key, rarity: AMULET_RARITY[key] })).find(entry => entry.key === id)!.rarity;
}

/** Resolve an entire ordered selection of owned receipts without consuming them. */
export function selectCarryCards(wallet: ShopWallet, receipts: readonly string[], capacity = BASE_CARRY_CAPACITY) {
  if (!isCarrySelection(receipts) || receipts.length > capacity) return undefined;
  const owned = availableCarryCards(wallet.carry);
  const active = new Map(owned.map(card => [card.id, card.cardId]));
  const cards: CardId[] = [];
  for (const receipt of receipts) {
    const card = active.get(receipt);
    if (!card) return undefined;
    cards.push(card);
  }
  return cards;
}

/** Put a surrendered card into Inventory after a verified death, once per run. */
export function recoverCardFromHell(wallet: ShopWallet, runId: string, cardId: CardId): ShopWallet | undefined {
  const id = 'hell:' + runId;
  if (wallet.carry?.[id] || Object.hasOwn(wallet.unreadCarry ?? {}, id) ||
    albumIsFull(wallet.carry, cardId)) return undefined;
  return { ...wallet, carry: { ...wallet.carry, [id]: { id, cardId, source: 'ferryman' } } };
}

/** When every item is owned the box can still give a non-jewelry outcome. */
/** Jewelry offers this stock can no longer sell: already sold this stock, or an owned one-of-a-kind piece. */
export const soldOutJewelry = (wallet: ShopWallet, stock: string, offers: readonly ShopOffer[]): ShopRingId[] =>
  offers.flatMap(offer => offer.slot === 'box' || offer.slot === 'card' || offer.slot === 'world' ? []
    : wallet.jewelryPurchases?.[stock + ':' + offer.id] || !nextJewelryId(wallet.items, offer.id) ? [offer.id] : []);

export const allShopJewelryOwned = (items: RingPurchases): boolean => SHOP_IDS.every(id => items[id] !== undefined);
