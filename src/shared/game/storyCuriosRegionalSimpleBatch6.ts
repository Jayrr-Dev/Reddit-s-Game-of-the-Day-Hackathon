import type { StoryCurio } from './storyCurios.ts';

// --- REGIONAL SIMPLE SLATE ---
// Kept staged until the shared replay-version allowlist and catalog adopt v52.
export const REGIONAL_SIMPLE_BATCH6_VERSION = 53;

export const REGIONAL_SIMPLE_BATCH6_CURIOS = [
  {
    id: "curio-clean-sand",
    title: "Clean Sand",
    region: "Dawnfire Basin",
    rarity: "Common",
    art: "dunes",
    description: "Fresh sand has blown over the old kiln. It isn't fresh all the way down.",
    since: REGIONAL_SIMPLE_BATCH6_VERSION,
    choices: [
      { label: "Sift the Spoil", detail: "The new sand is loose around the kiln.", outcome: "You sift the spoil. Coins stick in the sieve when the sand runs out.", effect: { kind: "gold", amount: 12 } },
      { label: "Leave It Buried", detail: "The layer below is darker and still.", outcome: "You brush sand back across the kiln. The old ash stays buried.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-dead-lantern-line",
    title: "Dead Lantern Line",
    region: "Twin Eclipse Range",
    rarity: "Common",
    art: "summit",
    description: "Every lamp went out in the same direction.",
    since: REGIONAL_SIMPLE_BATCH6_VERSION,
    choices: [
      { label: "Follow the Soot", detail: "The soot trails all point downwind.", outcome: "The trail ends at a dull lamp. A few coins lie under its base.", effect: { kind: "gold", amount: 17 } },
      { label: "Shelter Below the Line", detail: "The stones below the lamps break the wind.", outcome: "You shelter below the line. The wind reaches the lamps but leaves you alone.", effect: { kind: "heal", amount: 8 } },
    ],
  },
  {
    id: "curio-two-cups-apart",
    title: "Two Cups Apart",
    rarity: "Uncommon",
    art: "roadside",
    description: "One cup tingles when the other touches stone.",
    since: REGIONAL_SIMPLE_BATCH6_VERSION,
    choices: [
      { label: "Drink from the warm cup", detail: "The warm cup is dry on the outside.", outcome: "The warmth stays with you after the last swallow.", effect: { kind: "heal", amount: 12 } },
      { label: "Turn over the cool cup", detail: "The cool cup sits a little off the stone.", outcome: "You turn the cup over. Coins scattered beneath it catch the light.", effect: { kind: "gold", amount: 24 } },
    ],
  },
] as const satisfies readonly (Omit<StoryCurio, 'since'> & { since: typeof REGIONAL_SIMPLE_BATCH6_VERSION })[];
