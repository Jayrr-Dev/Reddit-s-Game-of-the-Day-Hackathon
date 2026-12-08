import { isGuardExpansionCard } from './guardExpansionAvailability.ts';
import { getCard, type CardId } from './cards.ts';
import { equipmentItem, type ProductionEquipmentId } from './equipmentCatalog.ts';
import { hashSeed, pickOne, shuffle } from './rng.ts';
import type { BorrowedStat, BorrowedStats } from './borrowedPowers.ts';
import { hellCurseRule, HELL_CURSE_RULES, HELL_RELIC_RULES, type HellCurseId, type HellRelicId } from './hellArtifactRelics.ts';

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
  | { effect: 'card'; cards: readonly CardId[] }
  | { effect: 'runCards'; grantedCards: readonly CardId[] }
  | { effect: 'runRush'; amount: number; toll: number; rarity: 'Legendary' };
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

/** Additive v17 choices. Older signed runs never shuffle these into their offers. */
function expandedCurse<ID extends Exclude<HellCurseId, 'greed-credit'>>(id: ID, color: string) {
  const curse = HELL_CURSE_RULES[id];
  const gift = buff(id, curse.name, curse.detail, curse.benefit.stat, curse.benefit.amount, 'swirl', color);
  return { ...gift, price: curse.drawback };
}

export const EXPANDED_HELL_GIFT_POOLS = {
  pride: [
    buff('pride-crown-shard', "Crown Shard", "+10% Melee damage.", 'meleePercent', 10, 'crown', steel),
    buff('pride-eagle-shaft', "Eagle Shaft", "+10% Ranged damage.", 'rangePercent', 10, 'sword', steel),
    buff('pride-royal-aegis', "Lion Aegis", "+2 Guard when you gain Guard.", 'shieldFlat', 2, 'aegis', steel),
    buff('pride-court-prism', "Court Prism", "+12% Magic damage.", 'magicPercent', 12, 'bolt', steel),
    buff('pride-first-banner', "First Banner", "+2 maximum Energy.", 'maxEnergy', 2, 'bolt', steel),
    expandedCurse('pride-ivory-arrogance', steel),
    cards('pride-crimson-salute', ["hookAndSever"], steel),
    cards('pride-crown-volleys', ["threefoldSight"], steel),
    cards('pride-marching-vow', ["warpathEdge"], steel),
  ],
  greed: [
    buff('greed-vault-spark', "Vault Spark", "+1 Energy each turn.", 'startingEnergy', 1, 'bolt', gold),
    spoils('greed-merchant-scale', "Merchant Scale", "Earn 20% more Gold from battle victories.", { battleGoldPercent: 20 }, 'crown'),
    spoils('greed-prospectors-coin', "Prospector\u2019s Coin", "+3 percentage points to Legendary odds in rolled battle card rewards.", { legendaryPoints: 3 }, 'eye'),
    buff('greed-scrip-case', "Scrip Case", "+2 maximum Energy.", 'maxEnergy', 2, 'cards', gold),
    buff('greed-underwriters-key', "Underwriter\u2019s Key", "+2 Guard when you gain Guard.", 'shieldFlat', 2, 'bolt', gold),
    buff('greed-market-chime', "Market Chime", "Draw 1 extra card each turn.", 'cardsPerTurn', 1, 'cards', gold),
    buff('greed-locksmoke', "Locksmoke Flask", "+10% Ranged damage.", 'rangePercent', 10, 'flask', gold),
    buff('greed-changers-cup', "Changer\u2019s Cup", "+15% Healing in battle.", 'healingPercent', 15, 'flask', gold),
    expandedCurse('greed-borrowed-fortune', gold),
    cards('greed-silver-draft', ["breachRelay"], gold),
    cards('greed-copper-bounty', ["lastFooting"], gold),
    cards('greed-ransom-move', ["graveCompass"], gold),
  ],
  lust: [
    buff('lust-rose-knife', "Rose Knife", "+10% Melee damage.", 'meleePercent', 10, 'sword', blood),
    buff('lust-heart-chalice', "Heart Chalice", "+15% Healing in battle.", 'healingPercent', 15, 'flask', blood),
    buff('lust-red-brooch', "Red Brooch", "+12% Affliction damage.", 'afflictionDamagePercent', 12, 'bolt', blood),
    buff('lust-kiss-mirror', "Kiss Mirror", "+6 percentage points of Accuracy.", 'accuracyPercent', 6, 'eye', blood),
    buff('lust-silk-fan', "Silk Fan", "+1 Energy Reserve capacity.", 'retainEnergy', 1, 'bolt', blood),
    expandedCurse('lust-crimson-fixation', blood),
    cards('lust-velvet-reprisal', ["returnToTheWound"], blood),
    cards('lust-lover-cut', ["thornstepMassacre"], blood),
    cards('lust-thorn-covenant', ["gallowsReversal"], blood),
  ],
  envy: [
    buff('envy-venom-vial', "Green Widow", "+1 Energy Reserve capacity.", 'retainEnergy', 1, 'flask', venom),
    buff('envy-mask-splinter', "Mask Splinter", "+10% Magic damage.", 'magicPercent', 10, 'bolt', venom),
    buff('envy-second-shadow', "Second Shadow", "+2 Guard when you gain Guard.", 'shieldFlat', 2, 'aegis', venom),
    buff('envy-mimic-lens', "Mimic Lens", "+6 percentage points of Accuracy.", 'accuracyPercent', 6, 'eye', venom),
    buff('envy-serpent-buckle', "Serpent Buckle", "+2 maximum Energy.", 'maxEnergy', 2, 'bolt', venom),
    expandedCurse('envy-pilfered-sight', venom),
    cards('envy-stolen-toxin', ["venomLoom"], venom),
    cards('envy-shadow-spill', ["nightMarketSpill"], venom),
    cards('envy-poached-ink', ["blackbriarNeedle"], venom),
  ],
  gluttony: [
    buff('gluttony-devourer-fork', "Devourer\u2019s Fork", "+10% Affliction damage.", 'afflictionDamagePercent', 10, 'sword', spell),
    buff('gluttony-tallow-jar', "Tallow Jar", "+2 maximum Energy.", 'maxEnergy', 2, 'flask', spell),
    buff('gluttony-grease-stone', "Grease Stone", "+2 Guard when you gain Guard.", 'shieldFlat', 2, 'aegis', spell),
    buff('gluttony-second-serving', "Second Serving", "Draw 1 extra card each turn.", 'cardsPerTurn', 1, 'cards', spell),
    buff('gluttony-maw-spindle', "Maw Spindle", "+10% Melee damage.", 'meleePercent', 10, 'bolt', spell),
    expandedCurse('gluttony-hollow-feast', spell),
    cards('gluttony-feast-in-cinders', ["furnaceGust"], spell),
    cards('gluttony-devouring-hour', ["blackHour"], spell),
    cards('gluttony-scarred-banquet', ["chainOfMisfortune"], spell),
  ],
  sloth: [
    buff('sloth-hush-cloak', "Hush Mantle", "+15% Guard gained on cards.", 'shieldPercent', 15, 'aegis', frost),
    buff('sloth-dream-pillow', "Dream Pillow", "+10% Healing in battle.", 'healingPercent', 10, 'heart', frost),
    buff('sloth-slow-sigil', "Slow Sigil", "+3 Guard when you gain Guard.", 'shieldFlat', 3, 'aegis', frost),
    buff('sloth-cool-coal', "Cool Coal", "+2 maximum Energy.", 'maxEnergy', 2, 'bolt', frost),
    buff('sloth-glacier-pin', "Glacier Pin", "+6 percentage points of Accuracy.", 'accuracyPercent', 6, 'sword', frost),
    expandedCurse('sloth-stone-sleep', frost),
    cards('sloth-frost-spire', ["glacierLance"], frost),
    cards('sloth-last-shelter', ["ruinShelter"], frost),
    cards('sloth-snow-watch', ["pillarHold"], frost),
  ],
} as const satisfies Record<HellHostId, readonly Gift[]>;

// --- V47 SIN CARD GIFTS ---
/** Additive v47 card gifts: one more card lane per Sin, split between combos that set each other up and strong singles. */
export const SIN_CARD_GIFT_POOLS = {
  pride: [
    cards('pride-hunters-pose', ['nockAndBreathe', 'ballistaThread'], steel),
    cards('pride-shield-boast', ['stonewardVow', 'wardplateRetort'], steel),
    cards('pride-demon-charge', ['ironAdvance', 'undyingHatred'], steel),
    cards('pride-decimate', ['decimate'], steel),
    cards('pride-angelkiller', ['sunspike'], steel),
    cards('pride-cyclone', ['cycloneCleave'], steel),
  ],
  greed: [
    cards('greed-smugglers-haul', ['sootPrism', 'ghostMarket'], gold),
    cards('greed-energy-hoard', ['kindlyDarkness', 'cutpursesBreath'], gold),
    cards('greed-double-dip', ['echoEdge', 'hunterLacquer'], gold),
    cards('greed-starheart', ['starheartElixir'], gold),
    cards('greed-hollow-discount', ['hollowEdge'], gold),
    cards('greed-reversal', ['pilgrimsReversal'], gold),
  ],
  lust: [
    cards('lust-open-vein', ['secondIncision', 'redRefrain'], blood),
    cards('lust-vampire-kiss', ['bloodwell', 'drain'], blood),
    cards('lust-reaping-hook', ['bloodglassEdge', 'returnOfTheScythe'], blood),
    cards('lust-scourge', ['scourgeFiligree'], blood),
    cards('lust-eviscerate', ['processionOfKnives'], blood),
    cards('lust-new-flesh', ['regenerateFlesh'], blood),
  ],
  envy: [
    cards('envy-widows-web', ['widowsInk', 'widowsQuiver'], venom),
    cards('envy-thorn-gallery', ['rainOfThorns', 'eightRookVolley'], venom),
    cards('envy-evil-eye', ['weakeningGaze', 'massDisrupt'], venom),
    cards('envy-malaise', ['malaiseSpore'], venom),
    cards('envy-panic', ['winterTithe'], venom),
    cards('envy-legion', ['legionStamp'], venom),
  ],
  gluttony: [
    cards('gluttony-second-helping', ['rainOfCoals', 'wraithFlamelance'], spell),
    cards('gluttony-set-the-table', ['convergence', 'cataclysm'], spell),
    cards('gluttony-storm-feast', ['stormLink', 'conductorsRod'], spell),
    cards('gluttony-funeral-star', ['funeralStar'], spell),
    cards('gluttony-calamity', ['sunderSigil'], spell),
    cards('gluttony-chaos', ['chaosBarrage'], spell),
  ],
  sloth: [
    cards('sloth-long-rest', ['glacierSeal', 'lastBastion'], frost),
    cards('sloth-frozen-keep', ['iceWall', 'iceBeacon'], frost),
    cards('sloth-hibernate', ['rimePassage', 'thunderBulwark'], frost),
    cards('sloth-whiteout', ['whiteout'], frost),
    cards('sloth-ice-golem', ['iceGolem'], frost),
    cards('sloth-stand-down', ['guardbreakerStance'], frost),
  ],
} as const satisfies Record<HellHostId, readonly Gift[]>;

// --- V80 SIN LEGENDARY GIFTS ---
/** Additive v80 Legendary card gifts (Sam, 2026-12-06): two more per Sin, each paying a rolled Legendary toll. */
export const SIN_LEGENDARY_GIFT_POOLS = {
  pride: [cards('pride-berserker', ['berserker'], steel), cards('pride-crown-etching', ['crownEtching'], steel)],
  greed: [cards('greed-angel-heart', ['pilgrimStep'], gold), cards('greed-bloodhound-step', ['crosswindStep'], gold)],
  lust: [cards('lust-life-thread', ['lifeThread'], blood), cards('lust-curaga', ['curaga'], blood)],
  envy: [cards('envy-demon-army', ['winterbindArrow'], venom), cards('envy-storm-piercer', ['stormPiercer'], venom)],
  gluttony: [cards('gluttony-crimson-explosion', ['crimsonExplosion'], spell), cards('gluttony-soul-bomb', ['spiritBomb'], spell)],
  sloth: [cards('sloth-saint-ward', ['saintWard'], frost), cards('sloth-ward-script', ['wardScript'], frost)],
} as const satisfies Record<HellHostId, readonly Gift[]>;

// --- V127 SIN DECKSET LEGENDARIES ---
/**
 * Each Sin's decksets (see decksetCatalog.ts) and a Sin title per Legendary in them (Sam, 2026-12-07).
 * Listed by hand, not read from the catalogue, so a new Legendary never reshuffles an issued run's offers;
 * hellArtifacts.test.ts checks the lists still match the decksets.
 */
export const SIN_LEGENDARY_DECKSETS = {
  pride: ['meleeSet', 'bluntSet'],
  greed: ['otherSet', 'movementSet'],
  lust: ['assassinSet', 'healingSet'],
  envy: ['rogueSet', 'rangerSet', 'archerSet'],
  gluttony: ['cursedSet', 'fireSet', 'magicSet', 'lightningSet'],
  sloth: ['guardSet', 'frostSet'],
} as const satisfies Record<HellHostId, readonly string[]>;

export const SIN_LEGENDARY_TITLES = {
  pride: { berserker: 'The Pinnacle’s Fury', processionOfKnives: 'The Pinnacle’s Verdict', cycloneCleave: 'The Pinnacle’s Whirlwind', sunderingBlow: 'The Pinnacle’s Sundering' },
  greed: { starheartElixir: 'Greed’s Gilded Draught', finalMatch: 'Greed’s Last Match', ironAdvance: 'Greed’s Hostile Claim', crosswindStep: 'Greed’s Debt Collector', ultimateInstincts: 'Greed’s Untouchable Hoard' },
  lust: { redRefrain: 'Lust’s Last Kiss', curaga: 'Lust’s Tender Mercy', saintWard: 'Lust’s Red Vow', pilgrimStep: 'Lust’s Sweet Remedy' },
  envy: { nightshadeDance: 'Envy’s Stolen Dance', winterbindArrow: 'Envy’s Borrowed Army', chaosBarrage: 'Envy’s Spite Volley', sunspike: 'Envy’s Fallen Halo', stormPiercer: 'Envy’s Coveted Storm' },
  gluttony: { doom: 'Gluttony’s Final Course', winterTithe: 'Gluttony’s Cold Hunger', crimsonExplosion: 'Gluttony’s Bursting Feast', wraithFlamelance: 'Gluttony’s Roasting Spit', spiritBomb: 'Gluttony’s Swallowed Souls', blackHour: 'Gluttony’s Midnight Feast', stormBrand: 'Gluttony’s Storm Supper' },
  sloth: { thunderBulwark: 'Sloth’s Long Sleep', oathOfStone: 'Sloth’s Unmoving Mantle', whiteout: 'Sloth’s Endless Winter', citadelReversal: 'Sloth’s Last Bastion' },
} as const satisfies Record<HellHostId, Partial<Record<CardId, string>>>;

const HOST_COLORS: Readonly<Record<HellHostId, string>> = { pride: steel, greed: gold, lust: blood, envy: venom, gluttony: spell, sloth: frost };
type SinLegendaryId = `${HellHostId}-legend-${string}`;

/** One titled card gift per Sin Legendary, so offers, replay and the Artifact library all read the same entry. */
const SIN_DECKSET_LEGENDARY_GIFTS = HELL_HOST_IDS.flatMap(host =>
  Object.entries(SIN_LEGENDARY_TITLES[host]).map(([card, title]) => ({
    id: `${host}-legend-${card}` as SinLegendaryId, name: title, detail: 'Add ' + getCard(card as CardId).name + ' to your run deck.',
    icon: 'cards' as const, color: HOST_COLORS[host], effect: 'card' as const, cards: [card as CardId] as readonly [CardId, ...CardId[]],
  })));

// --- LATE SIN LEGENDARIES ---
/** Legendaries that joined a Sin's decksets after v127 roll only on runs issued at v136+, so older gifts replay unchanged. */
const LATE_SIN_LEGENDARIES: ReadonlySet<CardId> = new Set<CardId>(['ultimateInstincts']);

/** The host's titled Legendaries, in catalogue order; late additions only when the run's version has them. */
export const sinDecksetLegendaries = (host: HellHostId, lateLegendaries: boolean, guardExpansion = false) => SIN_DECKSET_LEGENDARY_GIFTS.filter(gift =>
  gift.id.startsWith(host + '-legend-') && (lateLegendaries || !LATE_SIN_LEGENDARIES.has(gift.cards[0])) &&
  (guardExpansion || !isGuardExpansionCard(gift.cards[0])));

const crimsonBleedGift = expandedCurse('lust-crimson-fixation-bleed', blood);
/** Pride can roll this artifact alongside the original artifact candidates. */
const prideJumpAttack = {
  id: 'pride-jump-attack', name: 'Jump Attack', detail: 'Add 2 copies of Jump to your deck for this run only.',
  color: steel, icon: 'cards', effect: 'runCards', grantedCards: ['jump', 'jump'],
} as const satisfies Gift;

const prideRushToll = {
  id: 'pride-rush-toll', name: 'The Gilded Spur', detail: 'Gain Rush 1 at the start of your turn. Movement costs 1 more.',
  color: gold, icon: 'bolt', effect: 'runRush', amount: 1, toll: 1, rarity: 'Legendary',
} as const satisfies Gift;

// Same ID, art and health cap as the original gift; only its offer slot is new.
const gluttonyEmberHeart = { ...HELL_ARTIFACTS[0], effect: 'health', amount: 10 } as const satisfies Gift;

type ThemedGift = (typeof SIN_DECKSET_LEGENDARY_GIFTS)[number] | typeof gluttonyEmberHeart | typeof prideRushToll | typeof prideJumpAttack | typeof crimsonBleedGift | (typeof HELL_GIFT_POOLS)[HellHostId][number] | (typeof EXPANDED_HELL_GIFT_POOLS)[HellHostId][number] | (typeof SIN_CARD_GIFT_POOLS)[HellHostId][number] | (typeof SIN_LEGENDARY_GIFT_POOLS)[HellHostId][number];
type LegacyGift = (typeof HELL_ARTIFACTS)[number];
const ALL_THEMED_GIFTS: readonly ThemedGift[] = [...Object.values(HELL_GIFT_POOLS).flat(), ...Object.values(EXPANDED_HELL_GIFT_POOLS).flat(), ...Object.values(SIN_CARD_GIFT_POOLS).flat(), ...Object.values(SIN_LEGENDARY_GIFT_POOLS).flat(), ...SIN_DECKSET_LEGENDARY_GIFTS, crimsonBleedGift, prideJumpAttack, prideRushToll];
export type HellArtifactId = LegacyGift['id'] | ThemedGift['id'];
export type RunArtifactId = HellArtifactId;
export type RunArtifact = (LegacyGift | ThemedGift) & { kind: 'artifact'; duration: 'run' };

/** Stable, deduplicated catalog of run gifts, including versioned variants. */
export function listRunArtifactIds(): readonly RunArtifactId[] {
  return [...new Set<RunArtifactId>([...HELL_ARTIFACTS, ...ALL_THEMED_GIFTS].map(gift => gift.id))];
}

/** Artifact definitions live outside permanent items and the Hell Coffin. */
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

// REROLL RULE
/** One reroll per Hell visit: appended to the gift seed for the rerolled offers; the original seed stays untouched for replays. */
const HELL_GIFT_REROLL_SUFFIX = ':reroll';

/** The Sin hosting this Hell visit. From v154 a reroll calls a different Sin; before it the host never changed. */
export function hellGiftHost(seed: string, rerolled = false, newSin = false): HellHostId {
  const host = pickHellHost(seed);
  if (!rerolled || !newSin) return host;
  return pickOne(hashSeed('conquest-sin:' + seed + HELL_GIFT_REROLL_SUFFIX), HELL_HOST_IDS.filter(id => id !== host))[0];
}

/** Roll three distinct gifts without changing legacy order or eligibility. */
export function hellGiftOffers(seed: string, ownedItems: readonly string[] = [], deck: readonly CardId[] = [], expandedGreed = true, standalone = false, doubledPool = false, crimsonBleed = false, prideJump = false, gluttonyHeart = false, prideRush = false, sinCardPool = false, sinLegendaryPool = false, decksetLegendary = false, rerolled = false, lateLegendaries = false, newSinReroll = false, guardExpansion = false): readonly ThemedGift[] {
  // Before v154 the host comes from the base seed, so a reroll swaps the gifts but keeps the same host.
  const host = hellGiftHost(seed, rerolled, newSinReroll);
  const roll = rerolled ? seed + HELL_GIFT_REROLL_SUFFIX : seed;
  const doubled = [...HELL_GIFT_POOLS[host], ...EXPANDED_HELL_GIFT_POOLS[host]];
  // v47 appends its card gifts after the v17 pool, so older seeds keep their exact offers.
  // v80 appends its Legendary gifts after those, for the same reason.
  const withCards = sinCardPool ? [...doubled, ...SIN_CARD_GIFT_POOLS[host], ...(sinLegendaryPool ? SIN_LEGENDARY_GIFT_POOLS[host] : [])] : doubled;
  const pool = standalone && doubledPool ? withCards : HELL_GIFT_POOLS[host];
  const eligible = (standalone ? pool.map(gift => standaloneGift(crimsonBleed && gift.id === 'lust-crimson-fixation' ? crimsonBleedGift : gift)) : pool).filter(gift =>
    (expandedGreed || gift.effect !== 'spoils') &&
    (standalone || gift.effect !== 'item' || !ownedItems.includes(gift.item)) &&
    (gift.effect !== 'card' || gift.cards.every(card => !deck.includes(card))));
  const [ordered] = shuffle(hashSeed('conquest-gift:' + roll), eligible);
  if (standalone) {
    const artifacts = ordered.filter(gift => gift.effect !== 'card' && !hellCurseRule(gift.id));
    // Keep Curse/Card rolls and existing artifact order unchanged. Only the artifact slot can roll the addition.
    const hasJump = prideJump && host === 'pride' &&
      pickOne(hashSeed('conquest-pride-jump:' + roll), [...artifacts, prideJumpAttack])[0] === prideJumpAttack;
    const hasHeart = gluttonyHeart && host === 'gluttony' &&
      pickOne(hashSeed('conquest-gluttony-ember:' + roll), [...artifacts, gluttonyEmberHeart])[0] === gluttonyEmberHeart;
    const hasRush = prideRush && host === 'pride' && !hasJump &&
      pickOne(hashSeed('conquest-pride-rush:' + roll), [...artifacts, ...artifacts, prideRushToll])[0] === prideRushToll;
    const artifact = hasRush ? prideRushToll : hasJump ? prideJumpAttack : hasHeart ? gluttonyEmberHeart : artifacts[0];
    const curse = ordered.find(gift => hellCurseRule(gift.id));
    // v127: the card slot is one random Legendary from the Sin's decksets that the deck doesn't hold yet.
    const legendaries = sinDecksetLegendaries(host, lateLegendaries, guardExpansion).filter(gift => !deck.includes(gift.cards[0]));
    const card = decksetLegendary && legendaries.length
      ? pickOne(hashSeed('conquest-sin-legend:' + roll), legendaries)[0]
      : ordered.find(gift => gift.effect === 'card');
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
  if (standalone && artifacts && artifacts.length > 1) {
    const stats: BorrowedStats = { ...hellGiftStats(artifacts.slice(0, 1), standalone) };
    for (const id of new Set(artifacts.slice(1))) {
      const rule = hellCurseRule(id);
      if (!rule) continue;
      const { stat, amount } = rule.drawback;
      stats[stat] = (stats[stat] ?? 0) + amount;
      const benefit = rule.benefit;
      if (benefit.stat !== 'battleGoldPercent') stats[benefit.stat] = (stats[benefit.stat] ?? 0) + benefit.amount;
    }
    return stats;
  }
  const curse = standalone && artifacts?.[0] ? hellCurseRule(artifacts[0]) : undefined;
  if (curse) return { [curse.drawback.stat]: curse.drawback.amount,
    ...(curse.benefit.stat !== 'battleGoldPercent' && { [curse.benefit.stat]: curse.benefit.amount }) };
  const artifact = artifacts?.[0] ? getRunArtifact(artifacts[0]) : undefined;
  if (artifact && 'effect' in artifact && artifact.effect === 'runRush') {
    return { rushPerTurn: artifact.amount, movementToll: artifact.toll };
  }
  return artifact && 'effect' in artifact && artifact.effect === 'buff'
    ? { [artifact.stat]: artifact.amount, ...('price' in artifact && { [artifact.price.stat]: artifact.price.amount }) } : undefined;
}

/** Cards granted by the new opening gifts are restricted to the run. */
export function hellGiftCards(artifacts: readonly HellArtifactId[] | undefined, standalone = false): readonly CardId[] {
  const artifact = artifacts?.[0] ? getRunArtifact(artifacts[0], standalone) : undefined;
  return artifact && 'effect' in artifact && artifact.effect === 'card' ? artifact.cards : [];
}

/** Taking a Sin card offer with at least one Legendary costs one draw per turn. */
export function legendaryGiftDrawPenalty(offer: LegacyGift | ThemedGift | undefined): 0 | 1 {
  return offer && 'effect' in offer && offer.effect === 'card' &&
    offer.cards.some(card => getCard(card).rarity === 'legendary') ? 1 : 0;
}

// --- LEGENDARY GIFT TOLL ---
/**
 * The drawback a Legendary card gift costs. Runs before v80 always pay one Draw per turn;
 * from v80 (Sam, 2026-12-06) each offer rolls one of these, seeded by the run and the offer.
 */
export const LEGENDARY_GIFT_TOLLS = ['draw', 'maxEnergy', 'reserveEnergy', 'maxHp', 'damage', 'weakDamage', 'weakGuard', 'weakHealing'] as const;
export type LegendaryGiftToll = (typeof LEGENDARY_GIFT_TOLLS)[number];
/** Max HP lost (percent), damage taken at once, and the weak tolls' cut and their length before v118 (run-long since). */
export const LEGENDARY_TOLL_MAX_HP_PERCENT = 10;
export const LEGENDARY_TOLL_DAMAGE = 25;
export const LEGENDARY_TOLL_WEAK_PERCENT = 25;
export const LEGENDARY_TOLL_WEAK_FIGHTS = 6;
/** The drawback line shown under the gift (after a minus sign). */
export const LEGENDARY_TOLL_TEXT: Record<LegendaryGiftToll, string> = {
  draw: '1 Draw per turn for this run.',
  maxEnergy: '1 max Energy for this run.',
  reserveEnergy: '1 Energy Reserve capacity for this run.',
  maxHp: LEGENDARY_TOLL_MAX_HP_PERCENT + '% max HP for this run.',
  damage: 'Take ' + LEGENDARY_TOLL_DAMAGE + ' damage now.',
  weakDamage: LEGENDARY_TOLL_WEAK_PERCENT + '% damage dealt for this run.',
  weakGuard: LEGENDARY_TOLL_WEAK_PERCENT + '% Guard gained for this run.',
  weakHealing: LEGENDARY_TOLL_WEAK_PERCENT + '% Healing received for this run.',
};
// --- REGION-ONLY TOLLS ---
/** Gifts whose weak toll lasts only the next region (v129, Sam 2026-12-07): the Matchbox is a consumable. */
const REGION_TOLL_GIFTS: ReadonlySet<string> = new Set(['greed-legend-finalMatch']);
/** True when this gift's toll is a weak toll that lasts only the next region. */
export const isRegionLegendaryToll = (offerId: string, toll: LegendaryGiftToll): boolean =>
  REGION_TOLL_GIFTS.has(offerId) && toll in LEGENDARY_TOLL_MODIFIER;
/** The drawback line for this gift and toll (after a minus sign). */
export const legendaryTollText = (offerId: string, toll: LegendaryGiftToll): string =>
  isRegionLegendaryToll(offerId, toll) ? LEGENDARY_TOLL_TEXT[toll].replace('for this run.', 'for the next region.') : LEGENDARY_TOLL_TEXT[toll];
/** The timed tolls, as the run's timed fight modifiers. */
export const LEGENDARY_TOLL_MODIFIER = { weakDamage: 'outgoingDamage', weakGuard: 'guardGained', weakHealing: 'healingReceived' } as const;

/** Which toll this offer costs: always Draw without a seed (older runs), else rolled per run and offer. */
export function legendaryGiftTollOf(offerId: string, seed: string | undefined): LegendaryGiftToll {
  return seed === undefined ? 'draw' : pickOne(hashSeed('legendary-toll:' + seed + ':' + offerId), LEGENDARY_GIFT_TOLLS)[0];
}

/** Looks up the toll a gift offer would cost (undefined: no toll is shown, as in runs before v22). */
export type LegendaryTollOf = (offerId: string) => LegendaryGiftToll;

/** Energy tolls ride on the gift's borrowed stats each fight. */
export function legendaryTollStats(toll: LegendaryGiftToll | undefined): BorrowedStats | undefined {
  return toll === 'maxEnergy' ? { maxEnergy: -1 } : toll === 'reserveEnergy' ? { retainEnergy: -1 } : undefined;
}
