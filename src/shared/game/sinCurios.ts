import { getItem, HEX_BOX, REALM_APPLE, RESPEC_ITEM, SHOP_APPLE, TOME_STOCK_CHANCE, TOME_STOCK_PRICE } from './items.ts';
import { ALL_CARD_IDS, getCard, isCardInPlay, type CardId } from './cards.ts';
import { FATEWEAVER, implementedEquipment, equipmentItem, STATUS_AMULET_IDS, VITAL_GEAR_IDS, type ProductionEquipmentId } from './equipmentCatalog.ts';
import { cardShopPrice, shopCardRarity, type RingRarity } from './ringShop.ts';
import { nextInt, pickDistinct, pickOne, pickWeighted, type RngState } from './rng.ts';
import { ROAMING_SLOTH_PERCENT } from './curioOdds.ts';

export const SIN_CURIO_SCENES = ['greed', 'sloth', 'envy', 'lust', 'pride', 'gluttony', 'wrath'] as const;
export type SinCurioScene = (typeof SIN_CURIO_SCENES)[number];
export const SIN_CURIO_NAMES: Record<SinCurioScene, string> = {
  greed: 'Greed the Gold Glutton', sloth: 'Sloth the Unmoving', envy: 'Envy',
  lust: 'Lust', pride: 'The Pinnacle of Strength', gluttony: 'Gluttony', wrath: 'Wrath',
};
export const GREED_PREMIUM_GOLD = 1000;
const CURIO_CHANCE = 18;
export const ENVY_SHOP_SLOTS = 10;
export const SLOTH_ROADSIDE_SLOTS = 5;
export const PRIDE_MOVEMENT_SLOTS = 5;
export const LUST_AMULET_SLOTS = 5;
/** Wares Sam cut from each Sin shop from Conquest v163 (5 = Envy's second half, Pride's movement row, Lust's amulet row, roadside Sloth's road row). */
export const FEWER_WARES_CUT = 5;
const SLOTH_TRAP_STOCK = ['spikeTrap', 'snareTrap', 'emberTrap', 'lanternMine'] as const satisfies readonly CardId[];

/** A seeded Curio chance, separate from guaranteed map merchants. */
export const rollsRoamingSloth = (seed: RngState) => nextInt(seed, 100)[0] < ROAMING_SLOTH_PERCENT;

export function rollSinCurio(seed: RngState): SinCurioScene | undefined {
  const [roll, next] = nextInt(seed, 100);
  return roll < CURIO_CHANCE ? pickOne(next, SIN_CURIO_SCENES)[0] : undefined;
}

export const WORLD_STOCK_CHANCE = 8;
const WORLD_STOCK = {
  envy: { id: RESPEC_ITEM, price: TOME_STOCK_PRICE },
  gluttony: { id: SHOP_APPLE, price: 75 },
  greed: { id: REALM_APPLE, price: 145 },
  sloth: { id: HEX_BOX, price: 180 },
} as const;
export type SinWorldItemId = (typeof WORLD_STOCK)[keyof typeof WORLD_STOCK]['id'];

export function isWorldStockMerchant(merchant: SinCurioScene): merchant is keyof typeof WORLD_STOCK {
  return Object.hasOwn(WORLD_STOCK, merchant);
}

type OfferBase = { name: string; rarity: RingRarity; price: number };
export type SinCurioOffer = OfferBase & (
  | { kind: 'item'; id: ProductionEquipmentId; slot: 'ring' | 'amulet'; description: string }
  | { kind: 'card'; id: CardId; mystery?: true }
  | { kind: 'world'; id: SinWorldItemId }
);
type Candidate = Omit<Extract<SinCurioOffer, { kind: 'item' }>, 'price'> | Omit<Extract<SinCurioOffer, { kind: 'card' }>, 'price'>;

// Art-reviewed neutral/cool amulets. Greed keeps anything with a golden finish.
const GREED_AMULETS: ReadonlySet<string> = new Set([
  'vr-a002', 'vr-a007', 'vr-a010', 'vr-a011', 'vr-a012', 'vr-a013',
  'vr-a014', 'vr-a015', 'vr-a017', 'vr-a019', 'vr-a020', 'vr-a021',
  'vr-a022', 'vr-a023', 'vr-a024', 'vr-a025', 'vr-a027', 'vr-a030', 'vr-a031', FATEWEAVER,
]);
export const SLOT_PRICE: Record<RingRarity, number> = { Common: 28, Uncommon: 52, Rare: 94, Epic: 158, Legendary: 245 };
const STANDARD = [{ item: 'Common', weight: 55 }, { item: 'Uncommon', weight: 35 }, { item: 'Rare', weight: 10 }] as const;
const ENVY = [{ item: 'Common', weight: 66 }, { item: 'Uncommon', weight: 28 }, { item: 'Rare', weight: 5 }, { item: 'Epic', weight: .8 }, { item: 'Legendary', weight: .2 }] as const;
const PREMIUM = [{ item: 'Rare', weight: 45 }, { item: 'Epic', weight: 40 }, { item: 'Legendary', weight: 15 }] as const;
const SLOTH = [...STANDARD, ...PREMIUM.slice(1).map(({ item, weight }) => ({ item, weight: weight / 5 }))];
const playable = ALL_CARD_IDS.filter(id => isCardInPlay(id) && !getCard(id).trainingOnly && getCard(id).rarity !== 'basic');
export const BLACKSMITH_BOX_PRICE = 75;
export const CHAOS_SMITH_PRICE = 150;
export const BLACKSMITH_VISIBLE_SLOTS = 6;
export const currentStoryStockPrices = (offers: SinCurioOffer[], discountLimitedUses = false) => offers.map(offer =>
  offer.kind === 'card' && !offer.mystery ? { ...offer, price: cardShopPrice(offer.rarity, offer.price, discountLimitedUses ? offer.id : undefined) } : offer);
export const BLACKSMITH_IMBUES = playable.filter(id => getCard(id).type === 'imbue');
export type BlacksmithPath = 'cards' | 'forge';
export const BLACKSMITH_BOX_NAME = 'Imbue Box';

/** Reserve one flexible spot for a Tome without replacing other world stock or the Imbue Box. */
function stockTome(offers: SinCurioOffer[], seed: RngState, guaranteed = false) {
  if (!guaranteed && nextInt(seed + 11843, 100)[0] >= TOME_STOCK_CHANCE) return;
  const index = offers.findLastIndex((offer, slot) => slot >= 2 && offer.kind !== 'world' && !(offer.kind === 'card' && offer.mystery));
  if (index < 0) return;
  offers[index] = { id: RESPEC_ITEM, kind: 'world', name: getItem(RESPEC_ITEM).name, rarity: 'Rare', price: TOME_STOCK_PRICE };
}

/** The Blacksmith stocks Imbues and occasionally a Tome. */
export function rollBlacksmithStock(seed: RngState, compatible: (id: CardId) => boolean = () => true, tomes = false, expanded = true): SinCurioOffer[] {
  const pool = [...BLACKSMITH_IMBUES];
  const eligible = pool.filter(compatible);
  const boxTiers = SLOTH.filter(tier => eligible.some(card => shopCardRarity(card) === tier.item));
  const [boxRarity, boxSeed] = boxTiers.length ? pickWeighted(seed, boxTiers) : [undefined, seed] as const;
  const box = eligible.length ? pickOne(boxSeed, boxRarity ? eligible.filter(card => shopCardRarity(card) === boxRarity) : eligible)[0] : undefined;
  if (box) pool.splice(pool.indexOf(box), 1);
  const offers: SinCurioOffer[] = [];
  for (let i = 0; i < (expanded ? BLACKSMITH_VISIBLE_SLOTS : 4) && pool.length; i++) {
    const valid = (expanded ? SLOTH : STANDARD).filter(tier => pool.some(id => shopCardRarity(id) === tier.item));
    const [rarity, next] = valid.length ? pickWeighted(seed, valid) : [undefined, seed] as const;
    const [id, after] = pickOne(next, rarity ? pool.filter(card => shopCardRarity(card) === rarity) : pool);
    seed = after;
    pool.splice(pool.indexOf(id), 1);
    const cardRarity = shopCardRarity(id);
    offers.push({ kind: 'card', id, name: getCard(id).name, rarity: cardRarity, price: SLOT_PRICE[cardRarity] });
  }
  if (box) offers.push({ kind: 'card', id: box, name: BLACKSMITH_BOX_NAME, rarity: shopCardRarity(box), price: BLACKSMITH_BOX_PRICE, mystery: true });
  if (tomes) stockTome(offers, seed);
  return expanded ? currentStoryStockPrices(offers) : offers;
}

/** Retained to replay older runs that recorded Sloth at a forge. */
export const isSlothAtBlacksmith = (seed: RngState): boolean => nextInt(seed, 100)[0] < 80;
const defensive = (id: CardId) => {
  const card = getCard(id);
  return card.type === 'defend' || card.effects.some(e => e.kind === 'guard' || e.kind === 'brace' ||
    e.kind === 'armor' || (e.kind === 'buff' && /protect|guard|fortif/i.test(e.buff)));
};

type Merchant = Exclude<SinCurioScene, 'wrath'>;

/** Affinity follows the equipment's authored rule family, not visual color or rarity. */
function gearFor(merchant: Merchant, item: (typeof implementedEquipment)[number]): boolean {
  switch (merchant) {
    case 'envy': return true;
    case 'greed': return item.slot === 'amulet' && GREED_AMULETS.has(item.id);
    case 'sloth': return /guard|brace|protection|shield|armor|emergency survival/i.test(item.family);
    case 'pride': return /melee|ranged?|projectile|sharp|blunt|piercing|accuracy/i.test(item.family);
    case 'lust': return /magic|spell|elemental damage/i.test(item.family);
    case 'gluttony': return item.slot === 'amulet';
  }
}

/** Identify the effect itself so the shop does not rely on card names. */
function applies(id: CardId, kind: 'poison' | 'bleed'): boolean {
  return getCard(id).effects.some(effect => effect.kind === kind);
}

/** Each new shop sells its own card category, rather than sharing a random pool. */
function cardFor(merchant: Merchant, id: CardId): boolean {
  const card = getCard(id);
  switch (merchant) {
    case 'envy': return true;
    case 'greed': return card.type === 'utility';
    case 'sloth': return defensive(id);
    case 'pride': return card.type === 'melee' || card.type === 'range';
    case 'lust': return card.type === 'magic' || applies(id, 'bleed');
    case 'gluttony': return card.effects.some(effect => effect.kind === 'hex');
  }
}

function stockFor(merchant: Merchant, revisedAmulets: boolean): Candidate[] {
  const equip = implementedEquipment.filter(item =>
    (revisedAmulets || (item.id !== FATEWEAVER && item.id !== 'travelers-amulet')) && gearFor(merchant, item));
  const cards = playable.filter(id => cardFor(merchant, id));
  return [
    ...equip.map(item => ({ kind: 'item' as const, id: item.id, name: item.name, rarity: item.rarity, slot: item.slot, description: item.description })),
    ...cards.map(id => ({ kind: 'card' as const, id, name: getCard(id).name, rarity: shopCardRarity(id) })),
  ];
}

export function rollSinCurioStock(merchant: SinCurioScene, gold: number, seed: RngState, envyShop = true, revisedAmulets = true, deck: readonly CardId[] = [], worldStock?: { hexBoxFound?: boolean | undefined; tomes?: boolean; statusAmulets?: boolean; vitalGear?: boolean; fewerWares?: boolean }, excludedCards: readonly CardId[] = []): SinCurioOffer[] {
  const stockSeed = seed;
  const special = worldStock && !(worldStock.tomes && merchant === 'envy') && isWorldStockMerchant(merchant) &&
    nextInt(seed + 7331, 100)[0] < WORLD_STOCK_CHANCE ? WORLD_STOCK[merchant] : undefined;
  const newMerchant = merchant === 'pride' || merchant === 'lust' || merchant === 'gluttony';
  if (merchant === 'wrath' || (merchant === 'envy' && !envyShop) || (newMerchant && !revisedAmulets)) return [];
  const tiers = merchant === 'envy' ? ENVY : merchant === 'sloth' || newMerchant ? SLOTH : gold > GREED_PREMIUM_GOLD ? PREMIUM : STANDARD;
  const available = stockFor(merchant, revisedAmulets).filter(offer => tiers.some(({ item }) => item === offer.rarity) &&
    (offer.kind !== 'card' || !excludedCards.includes(offer.id)));
  const result: SinCurioOffer[] = [];
  const melee = merchant === 'pride' ? deck.filter(id => getCard(id).type === 'melee').length : 0;
  const ranged = merchant === 'pride' ? deck.filter(id => getCard(id).type === 'range').length : 0;
  // Of Pride's three card slots, round the active deck mix to the nearest offer.
  const prideMeleeSlots = melee === ranged ? 1 + nextInt(seed, 2)[0] : Math.round(3 * melee / (melee + ranged));
  for (let index = 0; index < (merchant === 'envy' ? ENVY_SHOP_SLOTS - (worldStock?.fewerWares ? FEWER_WARES_CUT : 0) : 5) && available.length; index++) {
    // Stock includes at least one piece of gear and one card whenever pools allow.
    const match = (offer: Candidate) => merchant === 'envy'
      ? index === 0 ? offer.kind === 'item' && offer.slot === 'ring' : index === 1 ? offer.kind === 'item' && offer.slot === 'amulet' : (index === 2 || (index === 3 && revisedAmulets)) ? offer.kind === 'card' : true
      : merchant === 'pride' || merchant === 'lust'
        ? index === 0 ? offer.kind === 'item' && offer.slot === 'ring'
          : index === 1 ? offer.kind === 'item' && offer.slot === 'amulet'
            : merchant === 'pride' ? offer.kind === 'card' && getCard(offer.id).type === (index - 2 < prideMeleeSlots ? 'melee' : 'range')
              : (index === 2 || index === 3) ? offer.kind === 'card' : true
        : index === 0 ? offer.kind === 'item' : index === 1 ? offer.kind === 'card' : true;
    const required = available.filter(match);
    const subset = required.length ? required : available;
    const [rarity, next] = pickWeighted(seed, tiers.filter(({ item }) => subset.some(offer => offer.rarity === item)));
    const atRarity = subset.filter(row => row.rarity === rarity);
    const affinity = !revisedAmulets ? undefined : merchant === 'envy' ? 'poison' : merchant === 'lust' ? 'bleed' : undefined;
    // Choose rarity before tailoring the card pool. Gear and rarity odds are unchanged by affinity.
    const [offer, after] = !affinity ? pickOne(next, atRarity) : pickWeighted(next, atRarity.map(item => ({
      item, weight: affinity && item.kind === 'card' && applies(item.id, affinity) ? 6 : 1,
    })));
    seed = after;
    result.push({ ...offer, price: SLOT_PRICE[offer.rarity] });
    available.splice(available.indexOf(offer), 1);
  }
  // Replace a flexible final spot, not the guaranteed gear/card slots.
  if (special && result.length > 2 && !(special.id === HEX_BOX && worldStock?.hexBoxFound))
    result[result.length - 1] = { ...special, kind: 'world', name: getItem(special.id).name, rarity: 'Rare' };
  if (worldStock?.tomes) stockTome(result, stockSeed, merchant === 'envy');
  if (merchant === 'pride' && !worldStock?.fewerWares) result.push(...rollPrideMovementStock(seed, excludedCards));
  if (merchant === 'lust' && worldStock?.statusAmulets && !worldStock.fewerWares) result.push(...rollLustAmuletStock(stockSeed));
  if (merchant === 'sloth' && worldStock?.vitalGear && !worldStock.fewerWares) result.push(...rollSlothSanctumStock(stockSeed));
  return result;
}

// --- SLOTH'S SANCTUM SHELF ---
/** Pieces of Vital Boon gear (massive max HP %, sand Guard) Sloth shows per visit. */
const SLOTH_SANCTUM_SLOTS = 2;

/** Sloth's second shelf: Vital Boon gear, seeded apart so the first row stays as it was. */
export function rollSlothSanctumStock(seed: RngState): SinCurioOffer[] {
  const [picked] = pickDistinct(seed + 9137, VITAL_GEAR_IDS, SLOTH_SANCTUM_SLOTS);
  return VITAL_GEAR_IDS.filter(id => picked.includes(id)).map(id => {
    const item = equipmentItem(id)!;
    return { kind: 'item', id, name: item.name, rarity: item.rarity, slot: item.slot, description: item.description, price: SLOT_PRICE[item.rarity] };
  });
}

/** Lust's second shelf: status amulets, seeded apart so her first row stays as it was. */
export function rollLustAmuletStock(seed: RngState): SinCurioOffer[] {
  const [picked] = pickDistinct(seed + 4241, STATUS_AMULET_IDS, LUST_AMULET_SLOTS);
  return STATUS_AMULET_IDS.filter(id => picked.includes(id)).map(id => {
    const item = equipmentItem(id)!;
    return { kind: 'item', id, name: item.name, rarity: item.rarity, slot: 'amulet', description: item.description, price: SLOT_PRICE[item.rarity] };
  });
}

/** A separate shelf leaves the original Pride offers, prices, and indices intact. */
function rollPrideMovementStock(seed: RngState, excludedCards: readonly CardId[]): SinCurioOffer[] {
  const pool = playable.filter(id => getCard(id).type === 'movement' && !excludedCards.includes(id));
  const row: SinCurioOffer[] = [];
  while (pool.length && row.length < PRIDE_MOVEMENT_SLOTS) {
    const [rarity, next] = pickWeighted(seed, SLOTH.filter(({ item }) => pool.some(id => shopCardRarity(id) === item)));
    const [id, after] = pickOne(next, pool.filter(card => shopCardRarity(card) === rarity));
    row.push({ kind: 'card', id, name: getCard(id).name, rarity, price: SLOT_PRICE[rarity] });
    pool.splice(pool.indexOf(id), 1);
    seed = after;
  }
  return row;
}

/** Sloth puts his road supplies on the top row and keeps the defensive stock below. */
export function rollRoamingSlothStock(gold: number, seed: RngState, deck: readonly CardId[] = [], worldStock?: { hexBoxFound?: boolean | undefined; tomes?: boolean; fewerWares?: boolean }, excludedCards: readonly CardId[] = []): SinCurioOffer[] {
  const base = rollSinCurioStock('sloth', gold, seed, true, true, deck, worldStock, excludedCards);
  // FEWER WARES (v163): the 5-card road row is dropped, the base stock stays as it was.
  if (worldStock?.fewerWares) return base;
  const stocked = new Set(base.map(offer => offer.id));
  const traps = SLOTH_TRAP_STOCK.filter(id => !stocked.has(id));
  const supply = playable.filter(id => !stocked.has(id) && !excludedCards.includes(id) && getCard(id).type === 'utility' &&
    !SLOTH_TRAP_STOCK.some(trap => trap === id));
  const row: SinCurioOffer[] = [];
  let rng = seed + 1619;
  for (let slot = 0; slot < SLOTH_ROADSIDE_SLOTS; slot++) {
    const options: CardId[] = slot < 2 && traps.length ? traps : supply;
    if (!options.length) break;
    const [id, next] = pickOne(rng, options);
    rng = next;
    options.splice(options.indexOf(id), 1);
    const rarity = shopCardRarity(id);
    row.push({ kind: 'card', id, name: getCard(id).name, rarity, price: SLOT_PRICE[rarity] });
  }
  return [...row, ...base];
}
