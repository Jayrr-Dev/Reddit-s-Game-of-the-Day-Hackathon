// ===================================================================
// RUN MECHANICS (DATA)
// The Mechanics library's "Run" tab: rules of a Story run that are not
// words printed on cards (starter decks, Sin gifts and their tolls, Sin
// services, loot). Kept out of the GLOSSARY on purpose, so card text
// never bolds these names. Numbers and names are read from the shared
// rules, so the page follows the game when prices or sizes change.
// ===================================================================

import type { StatusInfo } from '../../shared/game/describe';
import { LATEST_CONQUEST_VERSION } from '../../shared/game/conquestAreas';
import { LEGENDARY_GIFT_TOLLS, LEGENDARY_TOLL_TEXT, SIN_LEGENDARY_TITLES } from '../../shared/game/hellArtifacts';
import { SIN_CURIO_NAMES, type SinCurioScene } from '../../shared/game/sinCurios';
import { GLUTTONY_BITES, LUST_HEAL_FRACTIONS, sinServicesFor } from '../../shared/game/sinServices';
import { starterDeckSize } from '../../shared/game/starters';

// --- HELPERS ---
/** ["1", "2", "3"] -> "1, 2 or 3". */
const orList = (words: readonly (string | number)[]): string =>
  words.length < 2 ? words.join('') : words.slice(0, -1).join(', ') + ' or ' + words.at(-1);

// --- SIN SERVICES ---
/** What each Sin's service menu does, in the order the menus list it (cheapest first). */
const SIN_SERVICE_SUMMARY: Readonly<Partial<Record<SinCurioScene, string>>> = {
  gluttony: `Eats ${orList(Object.values(GLUTTONY_BITES))} cards you choose`,
  envy: 'Sells you a random **Curse**, or takes one off you',
  sloth: 'Strips the newest **Imbue** from a card, or adds a random one',
  pride: 'Buys up to 3 pieces of your gear at half price, or sells a random Rare or Epic weapon card',
  lust: `Heals ${orList(Object.values(LUST_HEAL_FRACTIONS).map((fraction) => fraction * 100 + '%'))} of your max HP`,
  greed: 'Trades a card you give him for a random class card of the same rarity, or one higher',
};

/** "75 / 180 / 300 Gold": the Gold a Sin asks, cheapest first (Pride's buyback pays you, so it is left out). */
const servicePrices = (sin: SinCurioScene): string =>
  sinServicesFor(sin, LATEST_CONQUEST_VERSION)
    .map((service) => service.price)
    .filter((price) => price > 0)
    .join(' / ') + ' Gold';

/** One line per Sin: its name, what it does and its prices. */
const sinServiceLines = (): string =>
  (Object.entries(SIN_SERVICE_SUMMARY) as [SinCurioScene, string][])
    .map(([sin, summary]) => `**${SIN_CURIO_NAMES[sin]}**: ${summary} (${servicePrices(sin)})`)
    .join('\n');

// --- LEGENDARY TOLLS ---
/** The drawbacks a Legendary gift can roll, one per line ("−1 max Energy for this run."). */
const tollLines = (): string =>
  LEGENDARY_GIFT_TOLLS.map((toll) => (toll === 'damage' ? '' : '−') + LEGENDARY_TOLL_TEXT[toll]).join('\n');

// --- ENTRIES ---
/** The Run tab, A to Z by name. */
export const RUN_MECHANICS: readonly StatusInfo[] = [
  {
    label: 'Equipment',
    description: 'Gear you find on the road. Tap it to read its stats.\n**Jewelry** lists its effects the same way the **Effects** panel does.',
  },
  {
    label: 'Legendary Toll',
    description: `Every **Legendary** card gift costs one drawback, rolled for your run:\n${tollLines()}\n**${SIN_LEGENDARY_TITLES.greed.finalMatch}** only weakens you for the next region.`,
  },
  {
    label: 'Sin Gifts',
    description: `Each Sin’s card gift is a random **Legendary** from its own decksets, under a Sin title such as **${SIN_LEGENDARY_TITLES.lust.redRefrain}**.\nPride goes by **${SIN_CURIO_NAMES.pride}**.`,
  },
  {
    label: 'Sin Services',
    description: `Beside their wares, Sins sell services. Menus list the cheapest first, and each service works once per visit.\n${sinServiceLines()}`,
  },
  {
    label: 'Spoils and Curios',
    description: 'Every run rolls its own **Spoils of War** and **Curio** rewards, so two runs on the same post find different loot. The map stays the same.',
  },
  {
    label: 'Starter Deck',
    description: `Every class starts the run with **${starterDeckSize(true)}** cards.`,
  },
];
