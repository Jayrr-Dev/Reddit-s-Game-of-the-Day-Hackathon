import type { StoryCurio } from './storyCurios.ts';

// --- REGIONAL SIMPLE SLATE ---
// Kept staged until the shared replay-version allowlist and catalog adopt v52.
export const REGIONAL_SIMPLE_BATCH3_VERSION = 53;

export const REGIONAL_SIMPLE_BATCH3_CURIOS = [
  {
    id: "curio-the-wax-spill",
    title: "The Wax Spill",
    region: "Threefold Reach",
    rarity: "Common",
    art: "cathedral",
    description: "The church bells have rung twice. The wax is still warm.",
    since: REGIONAL_SIMPLE_BATCH3_VERSION,
    choices: [
      { label: "Save the brass tray", detail: "The wax has not reached the edge.", outcome: "You lift the tray clear. A small clerk’s purse clinks beneath it.", effect: { kind: "gold", amount: 16 } },
    ],
  },
  {
    id: "curio-cold-feet-at-vespers",
    title: "Cold Feet at Vespers",
    region: "Threefold Reach",
    rarity: "Common",
    art: "cathedral",
    description: "Someone has worn a hollow in the stone here, toe by toe.",
    since: REGIONAL_SIMPLE_BATCH3_VERSION,
    choices: [
      { label: "Warm your feet", detail: "The paving is warm beside the grate.", outcome: "The warmth reaches your toes at last. You wait for feeling to return.", effect: { kind: "heal", amount: 10 } },
    ],
  },
  {
    id: "curio-alms-under-stone",
    title: "Alms Under Stone",
    region: "Threefold Reach",
    rarity: "Common",
    art: "cathedral",
    description: "Pale mortar fills the cracks around every coin but one.",
    since: REGIONAL_SIMPLE_BATCH3_VERSION,
    choices: [
      { label: "Work the coin loose", detail: "The edge of the coin is still exposed.", outcome: "The coin comes away with a little grit.", effect: { kind: "gold", amount: 12 } },
      { label: "Press it deeper", detail: "The stone gives just enough.", outcome: "You press it deeper. Its edge disappears into the joint.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-a-choir-screen-with-no-choir",
    title: "A Choir Screen With No Choir",
    region: "Threefold Reach",
    rarity: "Common",
    art: "cathedral",
    description: "Dust moves through the lattice in time with a song you cannot hear.",
    since: REGIONAL_SIMPLE_BATCH3_VERSION,
    choices: [
      { label: "Rest beneath the screen", detail: "The stone beneath the screen is dry.", outcome: "You settle beneath the empty screen. The stillness eases your breathing.", effect: { kind: "heal", amount: 9 } },
    ],
  },
  {
    id: "curio-the-trumpet-that-took-a-breath",
    title: "The Trumpet That Took a Breath",
    region: "World Summit",
    rarity: "Common",
    art: "summit",
    description: "Frost rings the mouthpiece. The bell has just drawn a breath.",
    since: REGIONAL_SIMPLE_BATCH3_VERSION,
    choices: [
      { label: "Wait for the Note", detail: "Frost gathers around the mouthpiece.", outcome: "One note escapes the trumpet. You stand a little easier when it fades.", effect: { kind: "heal", amount: 11 } },
    ],
  },
  {
    id: "curio-borrowed-censer",
    title: "Borrowed Censer",
    region: "World Summit",
    rarity: "Common",
    art: "cathedral",
    description: "The chain is cold. It swings as though someone has just let go.",
    since: REGIONAL_SIMPLE_BATCH3_VERSION,
    choices: [
      { label: "Steady the Censer", detail: "The chain is cold enough to sting.", outcome: "You still the censer. Its warmth comes through the cold links.", effect: { kind: "heal", amount: 9 } },
      { label: "Reach under the Stand", detail: "The foot of the stand is barely raised.", outcome: "Your fingers find a coin beneath the stand. The chain keeps swinging.", effect: { kind: "gold", amount: 12 } },
    ],
  },
  {
    id: "curio-the-penitents-basin",
    title: "The Penitent's Basin",
    region: "World Summit",
    rarity: "Common",
    art: "cathedral",
    description: "Only the water holds the altar's reflection. The stone around it has worn blank.",
    since: REGIONAL_SIMPLE_BATCH3_VERSION,
    choices: [
      { label: "Wash Your Hands", detail: "The water holds the altar’s reflection.", outcome: "The water clears the dust from your hands. You wait for the reflection to settle.", effect: { kind: "heal", amount: 12 } },
      { label: "Lift the Votive Coin", detail: "The coin lies just beyond the worn rim.", outcome: "You lift the coin. The altar’s reflection breaks into rings.", effect: { kind: "gold", amount: 13 } },
    ],
  },
  {
    id: "curio-a-wake-of-feathers",
    title: "A Wake of Feathers",
    region: "World Summit",
    rarity: "Common",
    art: "summit",
    description: "The arch keeps catching feathers that the wind wants back.",
    since: REGIONAL_SIMPLE_BATCH3_VERSION,
    choices: [
      { label: "Secure the Catch Net", detail: "One corner strains against its tie.", outcome: "You draw the net taut. Coins shaken loose from its folds patter onto stone.", effect: { kind: "gold", amount: 16 } },
      { label: "Open the Net", detail: "The knots are loose enough to undo.", outcome: "You open the net. The feathers scatter down the face of the mountain.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-the-nail-in-the-road",
    title: "The Nail in the Road",
    rarity: "Common",
    art: "roadside",
    description: "It points uphill, even when you turn it.",
    since: REGIONAL_SIMPLE_BATCH3_VERSION,
    choices: [
      { label: "Pry it free", detail: "Only the nailhead stands clear of the dirt.", outcome: "The nail lets go. A buried purse comes up with it.", effect: { kind: "gold", amount: 14 } },
    ],
  },
  {
    id: "curio-a-button-for-the-dead",
    title: "A Button for the Dead",
    rarity: "Common",
    art: "ruins",
    description: "The grave has no name, but the button shines.",
    since: REGIONAL_SIMPLE_BATCH3_VERSION,
    choices: [
      { label: "Return the button", detail: "The grave’s stones have shifted.", outcome: "You set the button between the stones. A few old coins lie where the earth gave way.", effect: { kind: "gold", amount: 15 } },
    ],
  },
  {
    id: "curio-the-unopened-tap",
    title: "The Unopened Tap",
    rarity: "Common",
    art: "ruins",
    description: "The pipe has been sealed since the mortar was wet.",
    since: REGIONAL_SIMPLE_BATCH3_VERSION,
    choices: [
      { label: "Open the tap", detail: "The handle has not turned in years.", outcome: "The pipe sputters, then runs clear. You drink while it holds.", effect: { kind: "heal", amount: 9 } },
    ],
  },
  {
    id: "curio-bread-in-the-ash",
    title: "Bread in the Ash",
    rarity: "Common",
    art: "roadside",
    description: "A loaf waits where the coals have gone dull.",
    since: REGIONAL_SIMPLE_BATCH3_VERSION,
    choices: [
      { label: "Brush it clean", detail: "The crust is dusted with ash.", outcome: "You brush the loaf clean and eat it beside the cooling coals.", effect: { kind: "heal", amount: 11 } },
    ],
  },
] as const satisfies readonly (Omit<StoryCurio, 'since'> & { since: typeof REGIONAL_SIMPLE_BATCH3_VERSION })[];
