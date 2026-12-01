import { ALL_CARD_IDS, getCard, isCardInPlay, type CardId } from './cards.ts';
import { implementedEquipment, type ProductionEquipmentId } from './equipmentCatalog.ts';
import { shopCardRarity, type RingRarity } from './ringShop.ts';
import { nextInt, pickOne, pickWeighted, type RngState } from './rng.ts';

export const SIN_CURIO_SCENES = ['greed', 'sloth', 'envy', 'lust', 'pride', 'gluttony', 'wrath'] as const;
export type SinCurioScene = (typeof SIN_CURIO_SCENES)[number];
export const SIN_CURIO_NAMES: Record<SinCurioScene, string> = {
  greed: 'Greed the Gold Glutton', sloth: 'Sloth the Unmoving', envy: 'Envy',
  lust: 'Lust', pride: 'Pride', gluttony: 'Gluttony', wrath: 'Wrath',
};
export const GREED_PREMIUM_GOLD = 1000;
const CURIO_CHANCE = 18;
export const ENVY_SHOP_SLOTS = 10;

export function rollSinCurio(seed: RngState): SinCurioScene | undefined {
  const [roll, next] = nextInt(seed, 100);
  return roll < CURIO_CHANCE ? pickOne(next, SIN_CURIO_SCENES)[0] : undefined;
}

type OfferBase = { name: string; rarity: RingRarity; price: number };
export type SinCurioOffer = OfferBase & (
  | { kind: 'item'; id: ProductionEquipmentId; slot: 'ring' | 'amulet'; description: string }
  | { kind: 'card'; id: CardId; mystery?: true }
);
type Candidate = Omit<Extract<SinCurioOffer, { kind: 'item' }>, 'price'> | Omit<Extract<SinCurioOffer, { kind: 'card' }>, 'price'>;

// Art-reviewed neutral/cool amulets. Greed keeps anything with a golden finish.
const GREED_AMULETS: ReadonlySet<string> = new Set([
  'vr-a002', 'vr-a007', 'vr-a010', 'vr-a011', 'vr-a012', 'vr-a013',
  'vr-a014', 'vr-a015', 'vr-a017', 'vr-a019', 'vr-a020', 'vr-a021',
  'vr-a022', 'vr-a023', 'vr-a024', 'vr-a025', 'vr-a027', 'vr-a030', 'vr-a031',
]);
const SLOT_PRICE: Record<RingRarity, number> = { Common: 28, Uncommon: 52, Rare: 94, Epic: 158, Legendary: 245 };
const STANDARD = [{ item: 'Common', weight: 55 }, { item: 'Uncommon', weight: 35 }, { item: 'Rare', weight: 10 }] as const;
const ENVY = [{ item: 'Common', weight: 66 }, { item: 'Uncommon', weight: 28 }, { item: 'Rare', weight: 5 }, { item: 'Epic', weight: .8 }, { item: 'Legendary', weight: .2 }] as const;
const PREMIUM = [{ item: 'Rare', weight: 45 }, { item: 'Epic', weight: 40 }, { item: 'Legendary', weight: 15 }] as const;
const SLOTH = [...STANDARD, ...PREMIUM.slice(1).map(({ item, weight }) => ({ item, weight: weight / 5 }))];
const playable = ALL_CARD_IDS.filter(id => isCardInPlay(id) && !getCard(id).trainingOnly && getCard(id).rarity !== 'basic');
const BLACKSMITH_BOX_PRICE = 75;
export const BLACKSMITH_BOX_NAME = 'Imbue Box';

/** The Blacksmith only sells Imbues, including the hidden card in his box. */
export function rollBlacksmithStock(seed: RngState, compatible: (id: CardId) => boolean = () => true): SinCurioOffer[] {
  const pool = playable.filter(id => getCard(id).type === 'imbue');
  const eligible = pool.filter(compatible);
  const boxTiers = SLOTH.filter(tier => eligible.some(card => shopCardRarity(card) === tier.item));
  const [boxRarity, boxSeed] = boxTiers.length ? pickWeighted(seed, boxTiers) : [undefined, seed] as const;
  const box = eligible.length ? pickOne(boxSeed, boxRarity ? eligible.filter(card => shopCardRarity(card) === boxRarity) : eligible)[0] : undefined;
  if (box) pool.splice(pool.indexOf(box), 1);
  const offers: SinCurioOffer[] = [];
  for (let i = 0; i < 4 && pool.length; i++) {
    const valid = STANDARD.filter(tier => pool.some(id => shopCardRarity(id) === tier.item));
    const [rarity, next] = valid.length ? pickWeighted(seed, valid) : [undefined, seed] as const;
    const [id, after] = pickOne(next, rarity ? pool.filter(card => shopCardRarity(card) === rarity) : pool);
    seed = after;
    pool.splice(pool.indexOf(id), 1);
    const cardRarity = shopCardRarity(id);
    offers.push({ kind: 'card', id, name: getCard(id).name, rarity: cardRarity, price: SLOT_PRICE[cardRarity] });
  }
  if (box) offers.push({ kind: 'card', id: box, name: BLACKSMITH_BOX_NAME, rarity: shopCardRarity(box), price: BLACKSMITH_BOX_PRICE, mystery: true });
  return offers;
}

/** Sloth usually tends the forge; the same goods are available in his absence. */
export const isSlothAtBlacksmith = (seed: RngState): boolean => nextInt(seed, 100)[0] < 80;
const defensive = (id: CardId) => {
  const card = getCard(id);
  return card.type === 'defend' || card.effects.some(e => e.kind === 'guard' || e.kind === 'brace' ||
    e.kind === 'armor' || (e.kind === 'buff' && /protect|guard|fortif/i.test(e.buff)));
};

function stockFor(merchant: 'sloth' | 'greed' | 'envy'): Candidate[] {
  const equip = implementedEquipment.filter(item => merchant === 'envy' || (merchant === 'greed'
    ? item.slot === 'amulet' && GREED_AMULETS.has(item.id)
    : /guard|brace|protection|shield|armor|emergency survival/i.test(item.family)));
  const cards = playable.filter(id => merchant === 'envy' || (merchant === 'greed' ? getCard(id).type === 'utility' : defensive(id)));
  return [
    ...equip.map(item => ({ kind: 'item' as const, id: item.id, name: item.name, rarity: item.rarity, slot: item.slot, description: item.description })),
    ...cards.map(id => ({ kind: 'card' as const, id, name: getCard(id).name, rarity: shopCardRarity(id) })),
  ];
}

export function rollSinCurioStock(merchant: SinCurioScene, gold: number, seed: RngState, envyShop = true): SinCurioOffer[] {
  if (merchant !== 'sloth' && merchant !== 'greed' && (merchant !== 'envy' || !envyShop)) return [];
  const tiers = merchant === 'envy' ? ENVY : merchant === 'sloth' ? SLOTH : gold > GREED_PREMIUM_GOLD ? PREMIUM : STANDARD;
  const available = stockFor(merchant).filter(offer => tiers.some(({ item }) => item === offer.rarity));
  const result: SinCurioOffer[] = [];
  for (let index = 0; index < (merchant === 'envy' ? ENVY_SHOP_SLOTS : 5) && available.length; index++) {
    // Stock includes at least one piece of gear and one card whenever pools allow.
    const match = (offer: Candidate) => merchant === 'envy'
      ? index === 0 ? offer.kind === 'item' && offer.slot === 'ring' : index === 1 ? offer.kind === 'item' && offer.slot === 'amulet' : index === 2 ? offer.kind === 'card' : true
      : index === 0 ? offer.kind === 'item' : index === 1 ? offer.kind === 'card' : true;
    const required = available.filter(match);
    const subset = required.length ? required : available;
    const [rarity, next] = pickWeighted(seed, tiers.filter(({ item }) => subset.some(offer => offer.rarity === item)));
    const [offer, after] = pickOne(next, subset.filter(row => row.rarity === rarity));
    seed = after;
    result.push({ ...offer, price: SLOT_PRICE[offer.rarity] });
    available.splice(available.indexOf(offer), 1);
  }
  return result;
}
