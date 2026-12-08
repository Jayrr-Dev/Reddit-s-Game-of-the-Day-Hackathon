// --- SIN SHOP SERVICES ---
// Paid services some Sins offer beside their stock (Sam, 2026-12-07):
// - Gluttony eats 1, 2 or 3 cards you choose for 75 / 180 / 300 (v133; before: 1 card, or every copy of one).
// - Envy consumes 1 random Curse, or sells you a new one (Curses carry benefits too).
// - Sloth adds 1 random Imbue to a card, or strips the newest Imbue from one.
// - Pride buys up to 3 pieces of equipment for his armoury, and hands out a random Rare or Epic+ weapon card.
// - Lust heals you.
// - Greed trades a card you hand him for a random class card of the same rarity, or one rarity higher.
// Each menu lists 2-3 options, cheapest first (Sam, 2026-12-07). Each service has a use limit per visit. Rules live in run.ts (useSinService).

import { ALL_CARD_IDS, getCard, isCardInPlay, type CardId } from './cards.ts';
import type { CardRarity } from './types.ts';
import type { RingRarity } from './ringShop.ts';
import { CHAOS_SMITH_PRICE, SLOT_PRICE, type SinCurioScene } from './sinCurios.ts';
import { WORLD_CURSES, worldCurseRules, type WorldCurseId } from './worldCurses.ts';

// --- CONSTANTS ---
import { GLUTTONY_COURSES_CONQUEST_VERSION, PRIDE_EPIC_PLUS_CONQUEST_VERSION, SIN_SERVICES_CONQUEST_VERSION } from '../constants/sinServices.ts';
export { GLUTTONY_COURSES_CONQUEST_VERSION, SIN_SERVICES_CONQUEST_VERSION };

/** Menu order: within a Sin, cheapest first. */
export const SIN_SERVICE_IDS = ['devour', 'feast', 'banquet', 'curse', 'cleanse', 'unimbue', 'imbue', 'sellGear', 'bladeRare', 'bladeEpic', 'healLight', 'healMid', 'heal', 'tradeSame', 'tradeUp'] as const;
export type SinServiceId = (typeof SIN_SERVICE_IDS)[number];

/** What the player points the service at: a deck copy, a piece of equipment, or nothing. */
export type SinServiceTarget = 'card' | 'item' | 'none';
export type SinService = {
  id: SinServiceId;
  merchant: SinCurioScene;
  label: string;
  detail: string;
  /** Gold paid; Pride's buyback pays the player instead (see gearSalePrice). */
  price: number;
  target: SinServiceTarget;
  usesPerVisit: number;
};
/** Lust's heals, as a fraction of max HP (Sam, 2026-12-07: 10%, 25% and 50%). */
export const LUST_HEAL_FRACTIONS = { healLight: 0.1, healMid: 0.25, heal: 0.5 } as const;
/** Rarity of the weapon card each of Pride's blade services hands out. */
type PrideBladeRarity = 'rare' | 'epic' | 'epicPlus';
export const prideBladeRarity = (service: 'bladeRare' | 'bladeEpic', version: number): PrideBladeRarity =>
  service === 'bladeRare' ? 'rare' : version < PRIDE_EPIC_PLUS_CONQUEST_VERSION ? 'epic' : 'epicPlus';
/** Melee and Range cards in play at a rarity: the pool Pride's blades draw from. */
export const prideBladePool = (rarity: PrideBladeRarity): CardId[] => ALL_CARD_IDS.filter(id => {
  const card = getCard(id);
  const eligibleRarity = rarity === 'epicPlus' ? card.rarity === 'epic' || card.rarity === 'legendary' : card.rarity === rarity;
  return eligibleRarity && (card.type === 'melee' || card.type === 'range') && isCardInPlay(id) && !card.trainingOnly && !card.questOnly;
});
/** Rarity Greed deals back for a traded card. Basic counts as Common; nothing beats Legendary. */
const TRADE_LADDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
export function greedTradeRarity(given: CardRarity, service: 'tradeSame' | 'tradeUp'): CardRarity | undefined {
  const rung = Math.max(0, TRADE_LADDER.indexOf(given as (typeof TRADE_LADDER)[number]));
  return TRADE_LADDER[rung + (service === 'tradeUp' ? 1 : 0)];
}
/** Pride pays half of what a Sin shop asks for the same rarity. */
export const gearSalePrice = (rarity: RingRarity): number => Math.round(SLOT_PRICE[rarity] / 2);

export const SIN_SERVICES: Readonly<Record<SinServiceId, SinService>> = {
  devour: {
    id: 'devour', merchant: 'gluttony', label: 'A Second Supper', price: 75, target: 'card', usesPerVisit: 1,
    detail: 'He tucks a napkin under his chins. He eats 1 card you choose.',
  },
  feast: {
    id: 'feast', merchant: 'gluttony', label: 'A Full Feast', price: 180, target: 'card', usesPerVisit: 1,
    detail: 'He loosens his belt a notch. He eats 2 cards you choose.',
  },
  banquet: {
    id: 'banquet', merchant: 'gluttony', label: 'The Endless Banquet', price: 300, target: 'card', usesPerVisit: 1,
    detail: 'He clears the whole table. He eats 3 cards you choose.',
  },
  cleanse: {
    id: 'cleanse', merchant: 'envy', label: 'Borrowed Crown', price: 150, target: 'none', usesPerVisit: 1,
    detail: 'She leans in, already hungry for it. She consumes 1 random Curse.',
  },
  curse: {
    id: 'curse', merchant: 'envy', label: 'A Curse to Covet', price: 100, target: 'none', usesPerVisit: 1,
    detail: 'She lends what she could never keep. Gain 1 random Curse.',
  },
  imbue: {
    id: 'imbue', merchant: 'sloth', label: 'Idle Hands', price: CHAOS_SMITH_PRICE, target: 'card', usesPerVisit: 1,
    detail: 'He hums a spell without opening his eyes. Add 1 random Imbue to a card.',
  },
  unimbue: {
    id: 'unimbue', merchant: 'sloth', label: 'Let It Rest', price: 50, target: 'card', usesPerVisit: 1,
    detail: "One slow claw, one loose thread. Remove a card's newest Imbue.",
  },
  sellGear: {
    id: 'sellGear', merchant: 'pride', label: 'Worthy of the Wall', price: 0, target: 'item', usesPerVisit: 3,
    detail: 'Only the worthy hang on his wall. He buys up to 3 pieces at half price.',
  },
  bladeRare: {
    id: 'bladeRare', merchant: 'pride', label: 'Steel for the Striving', price: 70, target: 'none', usesPerVisit: 1,
    detail: 'A blade he has long outgrown. Gain 1 random Rare Melee or Range card.',
  },
  bladeEpic: {
    id: 'bladeEpic', merchant: 'pride', label: 'A Blade Worth Bearing', price: 140, target: 'none', usesPerVisit: 1,
    detail: 'From his own rack, for one who could be worthy. Gain 1 random Epic+ Melee or Range card.',
  },
  tradeSame: {
    id: 'tradeSame', merchant: 'greed', label: 'A Fair Exchange', price: 40, target: 'card', usesPerVisit: 1,
    detail: 'Every card owes me rent. Hand 1 over for a random class card of the same rarity.',
  },
  tradeUp: {
    id: 'tradeUp', merchant: 'greed', label: 'Trading Up', price: 120, target: 'card', usesPerVisit: 1,
    detail: 'Pay the interest and I deal from the top. Hand 1 over for a random class card one rarity higher.',
  },
  healLight: {
    id: 'healLight', merchant: 'lust', label: 'A Silken Touch', price: 20, target: 'none', usesPerVisit: 1,
    detail: 'A fingertip traced along the cut. Heal 10% of your max HP.',
  },
  healMid: {
    id: 'healMid', merchant: 'lust', label: 'A Silken Stitch', price: 50, target: 'none', usesPerVisit: 1,
    detail: 'One red thread, drawn tight. Heal 25% of your max HP.',
  },
  heal: {
    id: 'heal', merchant: 'lust', label: 'A Silken Mend', price: 100, target: 'none', usesPerVisit: 1,
    detail: 'Her silk closes what the road opened. Heal half your max HP.',
  },
};

// --- GLUTTONY'S COURSES ---
/** Cards each plate eats from v133 (Sam: 1 for 75, 2 for 180, 3 for 300); 'every' is the old Full Feast (all copies of one card). */
export const GLUTTONY_BITES = { devour: 1, feast: 2, banquet: 3 } as const;
/** Gluttony's plates as runs before v133 were sold them. */
const LEGACY_GLUTTONY: Partial<Record<SinServiceId, Pick<SinService, 'price' | 'detail'>>> = {
  feast: { price: 150, detail: 'He clears the whole plate. He eats every copy of 1 card you choose.' },
};
/** How many cards a Gluttony plate eats under a run's rules (undefined for other services). */
export function gluttonyBites(service: SinServiceId, version: number): number | 'every' | undefined {
  if (service !== 'devour' && service !== 'feast' && service !== 'banquet') return undefined;
  if (version >= GLUTTONY_COURSES_CONQUEST_VERSION || service === 'devour') return GLUTTONY_BITES[service];
  return service === 'feast' ? 'every' : undefined;
}

// --- QUERIES ---
/** One service as a run with this version is offered it (price and copy). */
export function sinServiceFor(id: SinServiceId, version: number): SinService {
  if (id === 'bladeEpic' && prideBladeRarity(id, version) === 'epic') {
    return { ...SIN_SERVICES[id], detail: SIN_SERVICES[id].detail.replace('Epic+', 'Epic') };
  }
  const legacy = version < GLUTTONY_COURSES_CONQUEST_VERSION ? LEGACY_GLUTTONY[id] : undefined;
  return legacy ? { ...SIN_SERVICES[id], ...legacy } : SIN_SERVICES[id];
}

/** Services a Sin's shop offers under a run's rules; Blacksmith visits offer none. */
export const sinServicesFor = (merchant: SinCurioScene, version: number): SinService[] =>
  version >= SIN_SERVICES_CONQUEST_VERSION
    ? SIN_SERVICE_IDS.map((id) => sinServiceFor(id, version))
      .filter((service) => service.merchant === merchant && (service.id !== 'banquet' || version >= GLUTTONY_COURSES_CONQUEST_VERSION))
    : [];

export const isSinServiceId = (value: unknown): value is SinServiceId =>
  typeof value === 'string' && (SIN_SERVICE_IDS as readonly string[]).includes(value);

// --- CURSE REMOVAL ---
/** Curses Envy can lift. Pandora's opening effect is the run's chosen rule, so it stays. */
export type CursedRun = {
  storyCurioCurses?: readonly WorldCurseId[] | undefined;
  matchGirlCurse?: WorldCurseId | undefined;
  blackNoteCurse?: WorldCurseId | undefined;
};
export const liftableCurses = (run: CursedRun): WorldCurseId[] => [
  ...(run.storyCurioCurses ?? []),
  ...(run.matchGirlCurse ? [run.matchGirlCurse] : []),
  ...(run.blackNoteCurse ? [run.blackNoteCurse] : []),
];

/** Curses Envy can still lay: any the run does not already carry, Pandora's included. */
export const buyableCurses = (run: CursedRun & { pandoraEffect?: unknown }): WorldCurseId[] => {
  const held = new Set<unknown>([...liftableCurses(run), run.pandoraEffect]);
  return WORLD_CURSES.map((curse) => curse.id).filter((id) => !held.has(id));
};

/**
 * Base max HP once a Curse is gone. Curses scale base max HP by (100 + maxHpPercent)%,
 * so lifting one divides it back out.
 */
export const baseMaxHpWithout = (baseMaxHp: number, curse: WorldCurseId): number => {
  const percent = worldCurseRules(curse)?.maxHpPercent ?? 0;
  return percent ? Math.max(1, Math.round((baseMaxHp * 100) / (100 + percent))) : baseMaxHp;
};
