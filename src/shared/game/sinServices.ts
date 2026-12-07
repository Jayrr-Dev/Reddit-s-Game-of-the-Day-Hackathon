// --- SIN SHOP SERVICES ---
// Paid services some Sins offer beside their stock (Sam, 2026-12-07):
// - Gluttony eats 1 card from your deck.
// - Envy lifts 1 random Curse, or sells you a new one (Curses carry benefits too).
// - Sloth adds 1 random Imbue to a card, or strips the newest Imbue from one.
// - Pride buys up to 3 pieces of equipment for his armoury.
// - Lust heals you.
// Each service has a use limit per visit. Rules live in run.ts (useSinService).

import type { RingRarity } from './ringShop.ts';
import { SLOT_PRICE, type SinCurioScene } from './sinCurios.ts';
import { WORLD_CURSES, worldCurseRules, type WorldCurseId } from './worldCurses.ts';

// --- CONSTANTS ---
import { SIN_SERVICES_CONQUEST_VERSION } from '../constants/sinServices.ts';
export { SIN_SERVICES_CONQUEST_VERSION };

export const SIN_SERVICE_IDS = ['devour', 'cleanse', 'curse', 'imbue', 'unimbue', 'sellGear', 'heal'] as const;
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
/** Share of Lust's heal, as a fraction of max HP. */
export const LUST_HEAL_FRACTION = 0.5;
/** Pride pays half of what a Sin shop asks for the same rarity. */
export const gearSalePrice = (rarity: RingRarity): number => Math.round(SLOT_PRICE[rarity] / 2);

export const SIN_SERVICES: Readonly<Record<SinServiceId, SinService>> = {
  devour: {
    id: 'devour', merchant: 'gluttony', label: 'Feed Gluttony a card', price: 75, target: 'card', usesPerVisit: 1,
    detail: 'Gluttony eats 1 card you choose. It is gone for the rest of the run.',
  },
  cleanse: {
    id: 'cleanse', merchant: 'envy', label: 'Give Envy a Curse', price: 125, target: 'none', usesPerVisit: 1,
    detail: 'Envy takes 1 random Curse off you and keeps it for herself.',
  },
  curse: {
    id: 'curse', merchant: 'envy', label: 'Buy a Curse', price: 40, target: 'none', usesPerVisit: 1,
    detail: 'Envy lays 1 random Curse on you, with its benefits and its drawbacks.',
  },
  imbue: {
    id: 'imbue', merchant: 'sloth', label: 'Random Imbue', price: 75, target: 'card', usesPerVisit: 1,
    detail: 'Sloth adds 1 random Imbue that fits the card you choose.',
  },
  unimbue: {
    id: 'unimbue', merchant: 'sloth', label: 'Strip an Imbue', price: 50, target: 'card', usesPerVisit: 1,
    detail: 'Sloth pulls the newest Imbue off the card you choose.',
  },
  sellGear: {
    id: 'sellGear', merchant: 'pride', label: 'Sell Pride equipment', price: 0, target: 'item', usesPerVisit: 3,
    detail: 'Pride buys up to 3 pieces of equipment for his armoury, at half the shop price.',
  },
  heal: {
    id: 'heal', merchant: 'lust', label: 'Let Lust tend you', price: 60, target: 'none', usesPerVisit: 1,
    detail: 'Lust heals you for half your max HP.',
  },
};

// --- QUERIES ---
/** Services a Sin's shop offers under a run's rules; Blacksmith visits offer none. */
export const sinServicesFor = (merchant: SinCurioScene, version: number): SinService[] =>
  version >= SIN_SERVICES_CONQUEST_VERSION
    ? SIN_SERVICE_IDS.map((id) => SIN_SERVICES[id]).filter((service) => service.merchant === merchant)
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
