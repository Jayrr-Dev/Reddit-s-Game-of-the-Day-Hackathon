import { FILTERED_CURIO_REWARDS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

const HEALING_BUNDLE = {
  kind: 'filteredCard',
  group: 'commonSingleUseHealingUtility',
  hideIfUnavailable: true,
} as const;

export const OPTIONAL_HEALING_CURIOS = [
  {
    id: 'curio-dominion-escarpment-the-tinkers-tray',
    title: "The Tinker's Tray",
    region: 'Dominion Escarpment',
    rarity: 'Common',
    art: 'roadside',
    description: 'Rain has washed the ash from everything but the little tray.',
    since: FILTERED_CURIO_REWARDS_CONQUEST_VERSION,
    choices: [
      { label: 'Unwrap the Bundle', detail: 'The waxed cloth is still dry.', effect: HEALING_BUNDLE,
        outcome: 'The cloth comes away clean. Whoever wrapped it knew the rain would come.' },
      { label: 'Return the Tray to the Hook', detail: 'An empty hook hangs from the stand.', effect: { kind: 'gold', amount: 13 },
        outcome: 'The hook takes the weight. A few coins slide out from behind its iron plate.' },
    ],
  },
  {
    id: 'curio-astral-highlands-the-high-caravan-cache',
    title: 'The High Caravan Cache',
    region: 'Astral Highlands',
    rarity: 'Common',
    art: 'starfall',
    description: "The cairn's top stone is warm where someone turned it over.",
    since: FILTERED_CURIO_REWARDS_CONQUEST_VERSION,
    choices: [
      { label: 'Unlace the Pouch', detail: 'The knot has held through the snow.', effect: HEALING_BUNDLE,
        outcome: 'Under the last fold, the pouch is dry.' },
      { label: 'Cover It Back Up', detail: 'The loose stone still fits.', effect: { kind: 'none' },
        outcome: 'The stone settles into its old groove. From the trail, the cairn looks untouched.' },
    ],
  },
] satisfies readonly StoryCurio[];
