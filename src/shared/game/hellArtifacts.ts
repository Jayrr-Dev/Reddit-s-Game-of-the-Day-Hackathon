import { getCard, type CardId } from './cards.ts';
import { equipmentItem, type ProductionEquipmentId } from './equipmentCatalog.ts';
import { hashSeed, pickOne, shuffle } from './rng.ts';
import type { BorrowedStat, BorrowedStats } from './borrowedPowers.ts';
import { hellCurseRule, HELL_RELIC_RULES, type HellRelicId } from './hellArtifactRelics.ts';

export const HELL_ARTIFACTS = [
  { id: 'ember-heart', name: 'Ember Heart', detail: '+10 max HP, up to the health cap.', icon: 'heart', color: '#ee9174' },
  { id: 'bone-sigil', name: 'Bone Sigil', detail: 'Add Bone Ward to your deck.', icon: 'aegis', color: '#e5c48f', card: 'boneWard' },
  { id: 'ashen-vial', name: 'Ashen Vial', detail: 'Add Antidote to your deck.', icon: 'flask', color: '#b4cd8f', card: 'antidote' },
] as const;

export const HELL_HOST_IDS = ['pride', 'greed', 'lust', 'envy', 'gluttony', 'sloth'] as const;
export type HellHostId = (typeof HELL_HOST_IDS)[number];
export const HELL_GIFT_OFFER_COUNT = 3;
type GiftIcon = 'heart' | 'aegis' | 'flask' | 'sword' | 'crown' | 'eye' | 'drop' | 'cards' | 'bolt' | 'hourglass' | 'swirl';
type GiftEffect =
  | { effect: 'item'; item: ProductionEquipmentId }
  | { effect: 'buff'; stat: BorrowedStat; amount: number }
  | { effect: 'health'; amount: number }
  | { effect: 'gold'; amount: number }
  | { effect: 'spoils'; bonuses: HellGiftRewardBonuses }
  | { effect: 'card'; cards: readonly CardId[] };
type Gift<ID extends string = string> = { id: ID; name: string; detail: string; icon: GiftIcon; color: string } & GiftEffect;
type OfferCategory = 'Item' | 'Buff' | 'Card';
type HellGiftRewardBonuses = { legendaryPoints?: number; battleGoldPercent?: number; cardChoices?: number };

const steel = '#e4c58f', venom = '#b4d58d', blood = '#f29a9b', spell = '#d1b2ec', frost = '#a9d1ea', gold = '#efd080';
const item = <ID extends string>(id: ID, gear: ProductionEquipmentId, detail: string, icon: GiftIcon, color: string) =>
  ({ id, name: equipmentItem(gear)!.name, detail, icon, color, effect: 'item', item: gear } as const);
const buff = <ID extends string>(id: ID, name: string, detail: string, stat: BorrowedStat, amount: number, icon: GiftIcon, color: string) =>
  ({ id, name, detail, icon, color, effect: 'buff', stat, amount } as const);
const trade = <T extends ReturnType<typeof buff>>(entry: T, detail: string, stat: BorrowedStat, amount: number) =>
  ({ ...entry, detail: entry.detail + ' ' + detail, price: { stat, amount } } as const);
const health = <ID extends string>(id: ID, name: string, amount: number, color: string) =>
  ({ id, name, detail: '+' + amount + ' max HP, up to the health cap.', icon: 'heart', color, effect: 'health', amount } as const);
const coins = <ID extends string>(id: ID, name: string, amount: number) =>
  ({ id, name, detail: 'Gain ' + amount + ' Gold to spend on shops during this run.', icon: 'crown', color: gold, effect: 'gold', amount } as const);
const cards = <ID extends string>(id: ID, ids: readonly [CardId, ...CardId[]], color: string) =>
  ({ id, name: ids.map(card => getCard(card).name).join(' + '),
    detail: ids.length === 1 ? 'Add this card to your run deck.' : 'Add both cards to your run deck.',
    icon: 'cards', color, effect: 'card', cards: ids } as const);

const spoils = <ID extends string>(id: ID, name: string, detail: string, bonuses: HellGiftRewardBonuses, icon: GiftIcon) =>
  ({ id, name, detail, bonuses, icon, color: gold, effect: 'spoils' } as const);

/** Items, blessings and Rare-or-better card gifts, with extra reward blessings from Greed. */
export const HELL_GIFT_POOLS = {
  pride: [
    item('pride-edge-medal', 'vr-a017', 'Equip for +15% Sharp damage.', 'sword', steel),
    item('pride-cleareye', 'vr-a007', 'Equip for +5 percentage points of Accuracy.', 'eye', steel),
    item('pride-longshot', 'vr-r047', 'Equip for +2 Projectile damage per hit.', 'sword', steel),
    trade(buff('pride-champion', 'Champion’s Bearing', '+15% Melee damage.', 'meleePercent', 15, 'sword', steel), '−10% Magic damage.', 'magicPercent', -10),
    buff('pride-parade', 'Royal Marksman', '+15% Ranged damage.', 'rangePercent', 15, 'eye', steel),
    buff('pride-watch', 'Unblinking Eye', '+10 percentage points of Accuracy.', 'accuracyPercent', 10, 'eye', steel),
    cards('pride-duelist', ['wardbreaker', 'saintsplitterShaft'], steel),
    cards('pride-sundering', ['sunderingBlow'], steel),
    cards('pride-volley', ['explodingBarrel'], steel),
  ],
  greed: [
    item('greed-hoard-ember', 'vr-a014', 'Equip for +1 Energy Reserve capacity.', 'bolt', gold),
    item('greed-open-scripture', 'vr-a020', 'Draw +1 card at the start of each battle.', 'cards', gold),
    item('greed-fateweaver', 'vr-a035', 'See +1 card choice at rewards.', 'cards', gold),
    coins('greed-purse', 'Vault Purse', 75),
    buff('greed-deep-pockets', 'Deep Pockets', '+1 Energy Reserve capacity.', 'retainEnergy', 1, 'bolt', gold),
    trade(buff('greed-credit', 'Line of Credit', '+2 maximum Energy.', 'maxEnergy', 2, 'bolt', gold), '−5 percentage points of Accuracy.', 'accuracyPercent', -5),
    cards('greed-rations', ['fieldRation'], gold),
    cards('greed-hand', ['steadyHand'], gold),
    cards('greed-stock', ['blackwoodSalvo', 'ridgeburst'], gold),
    spoils('greed-collector-eye', "Collector's Eye", '+5 percentage points to Legendary odds in rolled battle card rewards.', { legendaryPoints: 5 }, 'eye'),
    spoils('greed-gilded-dividend', 'Gilded Dividend', 'Earn 30% more Gold from battle victories.', { battleGoldPercent: 30 }, 'crown'),
    spoils('greed-house-advantage', 'House Advantage', 'See 1 extra card to choose from at battle rewards.', { cardChoices: 1 }, 'cards'),
  ],
  lust: [
    item('lust-blood-band', 'vr-r009', 'Equip for +2 Bleed on existing applications.', 'drop', blood),
    item('lust-scarlet-vow', 'vr-r053', 'Equip for +3 Bleed on existing applications.', 'drop', blood),
    item('lust-blood-toll', 'vr-a029', 'Equip: every third play grants 1 Draw and 1 Energy; each manual play costs 1 HP.', 'heart', blood),
    trade(buff('lust-pulse', 'Scarlet Pulse', '+20% Affliction damage.', 'afflictionDamagePercent', 20, 'drop', blood), '−10% Healing in battle.', 'healingPercent', -10),
    buff('lust-vow', 'Scarlet Kiss', '+15% Melee damage.', 'meleePercent', 15, 'sword', blood),
    health('lust-heart', 'Heart of Desire', 12, blood),
    cards('lust-ledger', ['crimsonLedger', 'lastIncision'], blood),
    cards('lust-burst', ['crimsonSever'], blood),
    cards('lust-debt', ['bloodDue'], blood),
  ],
  envy: [
    item('envy-venom-ring', 'vr-r010', 'Equip for +2 Poison on existing applications.', 'flask', venom),
    item('envy-malice-bead', 'vr-a010', 'Equip for +1 stack on existing Affliction applications.', 'flask', venom),
    item('envy-black-censer', 'vr-a011', 'Equip for +15% Affliction damage.', 'swirl', venom),
    trade(buff('envy-jealousy', 'Venomous Jealousy', '+20% Affliction damage.', 'afflictionDamagePercent', 20, 'flask', venom), '−10% Ranged damage.', 'rangePercent', -10),
    buff('envy-stolen-look', 'Covetous Gaze', '+10 percentage points of Accuracy.', 'accuracyPercent', 10, 'eye', venom),
    buff('envy-borrowed-edge', 'Stolen Edge', '+10% Melee damage.', 'meleePercent', 10, 'sword', venom),
    cards('envy-street-venom', ['greenChoir', 'streetsOfFangs'], venom),
    cards('envy-orchard', ['daggerOrchard'], venom),
    cards('envy-nightshade', ['nightshadeDance'], venom),
  ],
  gluttony: [
    item('gluttony-heartstone', 'vr-a001', 'Equip for +10 max HP, up to the health cap.', 'heart', spell),
    item('gluttony-black-censer', 'vr-a011', 'Equip for +15% Affliction damage.', 'swirl', spell),
    item('gluttony-mercy', 'vr-a026', 'Equip for +20% Healing received.', 'heart', spell),
    trade(buff('gluttony-appetite', 'Ravenous Curse', '+25% Affliction damage.', 'afflictionDamagePercent', 25, 'swirl', spell), 'Guard gained −1.', 'shieldFlat', -1),
    buff('gluttony-feast', 'Bottomless Feast', '+20% Healing in battle.', 'healingPercent', 20, 'heart', spell),
    health('gluttony-flesh', 'Feast of Flesh', 14, spell),
    cards('gluttony-lure', ['oathUnmade', 'wraithLure'], spell),
    cards('gluttony-match', ['finalMatch'], spell),
    cards('gluttony-doom', ['doom'], spell),
  ],
  sloth: [
    item('sloth-shieldseal', 'vr-a002', 'Equip for +10% Guard gained.', 'aegis', frost),
    item('sloth-stone', 'vr-a012', 'Equip for +2 Guard on cards that grant Guard.', 'aegis', frost),
    item('sloth-oath', 'vr-a030', 'Keep up to 12 expiring Guard; Backstep clears it.', 'hourglass', frost),
    trade(buff('sloth-stillness', 'Stillstone Skin', '+2 Guard when you gain Guard.', 'shieldFlat', 2, 'aegis', frost), '−10% Melee damage.', 'meleePercent', -10),
    buff('sloth-slowblood', 'Slowblood', '+15% Healing in battle.', 'healingPercent', 15, 'heart', frost),
    buff('sloth-patience', 'Patient Flame', '+1 Energy Reserve capacity.', 'retainEnergy', 1, 'hourglass', frost),
    cards('sloth-benny', ['iceBenny', 'keepTheGate'], frost),
    cards('sloth-bastion', ['cryobomb'], frost),
    cards('sloth-cloak', ['oathOfStone'], frost),
  ],
} as const satisfies Record<HellHostId, readonly Gift[]>;

type ThemedGift = (typeof HELL_GIFT_POOLS)[HellHostId][number];
type LegacyGift = (typeof HELL_ARTIFACTS)[number];
const ALL_THEMED_GIFTS: readonly ThemedGift[] = Object.values(HELL_GIFT_POOLS).flat();
export type HellArtifactId = LegacyGift['id'] | ThemedGift['id'];
export type RunArtifactId = HellArtifactId;
export type RunArtifact = (LegacyGift | ThemedGift) & { kind: 'artifact'; duration: 'run' };

/** Artifact definitions live outside permanent items and the Album. */
export function getRunArtifact(id: RunArtifactId, standalone = false): RunArtifact {
  const artifact = ALL_THEMED_GIFTS.find(entry => entry.id === id) ?? HELL_ARTIFACTS.find(entry => entry.id === id)!;
  return { ...(standalone && 'effect' in artifact ? standaloneGift(artifact) : artifact), kind: 'artifact', duration: 'run' };
}

export const isHellArtifact = (value: unknown): value is HellArtifactId =>
  HELL_ARTIFACTS.some(artifact => artifact.id === value) || ALL_THEMED_GIFTS.some(artifact => artifact.id === value);

/** Keep the legacy cosmetic host order while using replayable seed data for new runs. */
export function pickHellHost(seed: string): HellHostId {
  return pickOne(hashSeed('conquest-sin:' + seed), HELL_HOST_IDS)[0];
}

/** Show the provenance of an offered reward without obscuring its effect. */
export function hellGiftCategory(artifact: LegacyGift | ThemedGift): OfferCategory {
  if (!('effect' in artifact)) return 'card' in artifact ? 'Card' : 'Buff';
  return artifact.effect === 'card' ? 'Card' : artifact.effect === 'item' ? 'Item' : 'Buff';
}

/** Roll distinct, eligible gifts from the host’s nine options. */
/** Update UI text while retaining each gift's stable ID and legacy effect shape. */
function standaloneGift(gift: ThemedGift): ThemedGift {
  const curse = hellCurseRule(gift.id);
  if (curse && gift.effect === 'buff') return { ...gift, name: curse.name, detail: curse.detail };
  if (gift.id === 'sloth-cloak') return { ...gift, name: getCard('steelReprisal').name, cards: ['steelReprisal'] };
  if (gift.effect === 'item') return { ...gift, detail: gift.detail.replace(/^Equip for /, '').replace(/^Equip: every /, 'Every ') };
  return gift;
}

/** The relic effect is drawn from the independent pool, not permanent gear. */
export const hellRelicRule = (id: HellArtifactId) => Object.hasOwn(HELL_RELIC_RULES, id) ? HELL_RELIC_RULES[id as HellRelicId] : undefined;

/** Roll three distinct gifts without changing legacy order or eligibility. */
export function hellGiftOffers(seed: string, ownedItems: readonly string[] = [], deck: readonly CardId[] = [], expandedGreed = true, standalone = false): readonly ThemedGift[] {
  const pool = HELL_GIFT_POOLS[pickHellHost(seed)];
  const eligible = (standalone ? pool.map(standaloneGift) : pool).filter(gift =>
    (expandedGreed || gift.effect !== 'spoils') &&
    (standalone || gift.effect !== 'item' || !ownedItems.includes(gift.item)) &&
    (gift.effect !== 'card' || gift.cards.every(card => !deck.includes(card))));
  const [ordered] = shuffle(hashSeed('conquest-gift:' + seed), eligible);
  if (standalone) {
    const artifact = ordered.find(gift => gift.effect !== 'card' && !hellCurseRule(gift.id));
    const curse = ordered.find(gift => hellCurseRule(gift.id));
    const card = ordered.find(gift => gift.effect === 'card');
    const picks = [artifact, curse, card].filter((gift): gift is ThemedGift => Boolean(gift));
    return [...picks, ...ordered.filter(gift => !picks.includes(gift))].slice(0, HELL_GIFT_OFFER_COUNT);
  }
  const visible = (['Item', 'Buff', 'Card'] as const)
    .flatMap(category => ordered.find(gift => hellGiftCategory(gift) === category) ?? []);
  return [...visible, ...ordered.filter(gift => !visible.includes(gift))].slice(0, HELL_GIFT_OFFER_COUNT);
}

/** Use the same seed on the chooser and on action replay, never a client-provided run ID. */
export const hellGiftSeed = (run: { dailyKey: string; attempt: number; hellGiftKey?: string }) =>
  run.dailyKey + ':' + (run.hellGiftKey ?? run.attempt);

/** Greed's reward blessings are read from the accepted run artifact, not equipment. */
export function hellGiftRewardBonuses(artifacts: readonly HellArtifactId[] | undefined, standalone = false): HellGiftRewardBonuses {
  const curse = standalone && artifacts?.[0] ? hellCurseRule(artifacts[0]) : undefined;
  if (curse?.benefit.stat === 'battleGoldPercent') return { battleGoldPercent: curse.benefit.amount };
  const artifact = artifacts?.[0] ? getRunArtifact(artifacts[0]) : undefined;
  return artifact && 'effect' in artifact && artifact.effect === 'spoils' ? artifact.bonuses : {};
}

/** Supply the opening blessing to each new combat as part of the normal stat pipeline. */
export function hellGiftStats(artifacts: readonly HellArtifactId[] | undefined, standalone = false): BorrowedStats | undefined {
  const curse = standalone && artifacts?.[0] ? hellCurseRule(artifacts[0]) : undefined;
  if (curse) return { [curse.drawback.stat]: curse.drawback.amount,
    ...(curse.benefit.stat !== 'battleGoldPercent' && { [curse.benefit.stat]: curse.benefit.amount }) };
  const artifact = artifacts?.[0] ? getRunArtifact(artifacts[0]) : undefined;
  return artifact && 'effect' in artifact && artifact.effect === 'buff'
    ? { [artifact.stat]: artifact.amount, ...('price' in artifact && { [artifact.price.stat]: artifact.price.amount }) } : undefined;
}

/** Cards granted by the new opening gifts are restricted to the run. */
export function hellGiftCards(artifacts: readonly HellArtifactId[] | undefined, standalone = false): readonly CardId[] {
  const artifact = artifacts?.[0] ? getRunArtifact(artifacts[0], standalone) : undefined;
  return artifact && 'effect' in artifact && artifact.effect === 'card' ? artifact.cards : [];
}
