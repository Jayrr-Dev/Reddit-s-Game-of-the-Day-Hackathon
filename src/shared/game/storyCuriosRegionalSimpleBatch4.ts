import type { StoryCurio } from './storyCurios.ts';

// --- REGIONAL SIMPLE SLATE ---
// Kept staged until the shared replay-version allowlist and catalog adopt v52.
export const REGIONAL_SIMPLE_BATCH4_VERSION = 53;

export const REGIONAL_SIMPLE_BATCH4_CURIOS = [
  {
    id: "curio-the-weight-of-lead",
    title: "The Weight of Lead",
    region: "Threefold Reach",
    rarity: "Common",
    art: "roadside",
    description: "Every measuring weight has a maker’s stamp. This one has a thumbprint.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Set the scales level", detail: "The arm of the balance is caught on a link.", outcome: "The scales settle. A handful of coins shakes loose beneath the light pan.", effect: { kind: "gold", amount: 18 } },
      { label: "Listen to the chains", detail: "The links move without touching.", outcome: "You wait until the last link falls still. Nothing answers.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-the-seventh-seat",
    title: "The Seventh Seat",
    region: "Threefold Reach",
    rarity: "Common",
    art: "cathedral",
    description: "The sextons keep one empty spot at the end of the bench. No one will say for whom.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Sit in the empty place", detail: "Only the far end of the bench is empty.", outcome: "You sit in the empty place. The cold eases without anyone asking you to move.", effect: { kind: "heal", amount: 7 } },
    ],
  },
  {
    id: "curio-the-broken-processional-wheel",
    title: "The Broken Processional Wheel",
    region: "Threefold Reach",
    rarity: "Common",
    art: "cathedral",
    description: "The handcart has gone nowhere since someone pulled its pin.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Fit the pin back", detail: "The pin and the hole are both worn smooth.", outcome: "The pin holds. As the cart settles, a purse rolls out from beneath the boards.", effect: { kind: "gold", amount: 17 } },
    ],
  },
  {
    id: "curio-the-toll-of-light",
    title: "The Toll of Light",
    region: "World Summit",
    rarity: "Common",
    art: "cathedral",
    description: "Each block of the stair rings when dawn touches it. This one is half a note flat.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Touch the Dull Step", detail: "Only this stone is quiet to the touch.", outcome: "The step gives one low note. Its warmth rises into your hand.", effect: { kind: "heal", amount: 7 } },
      { label: "Brush the Grout", detail: "The mortar crumbles at the edge.", outcome: "Dust drops from the joint, then a few old coins follow.", effect: { kind: "gold", amount: 15 } },
    ],
  },
  {
    id: "curio-a-wick-for-nobody",
    title: "A Wick for Nobody",
    region: "World Summit",
    rarity: "Common",
    art: "cathedral",
    description: "The votive flame bows to the edge of the altar when the sky goes pale.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Shelter the Wick", detail: "The flame leans away from the open arch.", outcome: "You shelter the wick. The heat reaches your hands before the flame lifts again.", effect: { kind: "heal", amount: 8 } },
      { label: "Snuff the Wick", detail: "The wick is short enough to pinch.", outcome: "The flame goes out. A thread of smoke drifts over the altar.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-the-tongue-of-the-keyhole",
    title: "The Tongue of the Keyhole",
    rarity: "Common",
    art: "roadside",
    description: "The slot makes a small sound when the wind turns.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Listen close", detail: "The sound comes from behind the door.", outcome: "A thin whistle slips through the lock. The wind is turning toward rain.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-coins-under-the-sill",
    title: "Coins Under the Sill",
    rarity: "Common",
    art: "roadside",
    description: "A mouse keeps pushing the same round thing uphill.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Lift the sill", detail: "The sill has worked loose on one side.", outcome: "The sill comes away. Coins roll out past the mouse’s nest.", effect: { kind: "gold", amount: 18 } },
    ],
  },
  {
    id: "curio-a-sprig-of-bittergreen",
    title: "A Sprig of Bittergreen",
    rarity: "Common",
    art: "forest",
    description: "The leaf turns all its pale veins to the light.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Chew the sprig", detail: "Bruised leaves give off a sharp scent.", outcome: "The bitter taste fades. You breathe more easily than before.", effect: { kind: "heal", amount: 7 } },
    ],
  },
  {
    id: "curio-tin-saints-at-low-water",
    title: "Tin Saints at Low Water",
    region: "Gilded Lowlands",
    rarity: "Common",
    art: "roadside",
    description: "Only their shoulders show at high water.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Wade to the Plinth", detail: "The current is shallow beside the stone.", outcome: "You reach the plinth. Old offerings glint below its stone feet.", effect: { kind: "gold", amount: 12 } },
    ],
  },
  {
    id: "curio-silver-from-the-ice-mouth",
    title: "Silver from the Ice Mouth",
    region: "Glacier March",
    rarity: "Common",
    art: "snow",
    description: "The mountain breathes through a hole no wider than a fist.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Reach Into the Hollow", detail: "Cold air moves against your knuckles.", outcome: "You reach inside and find a few silver coins warm enough to unsettle you.", effect: { kind: "gold", amount: 18 } },
    ],
  },
  {
    id: "curio-the-net-in-the-canopy",
    title: "The Net in the Canopy",
    region: "Veiled Wilds",
    rarity: "Common",
    art: "forest",
    description: "Whoever owns this net was fishing for something that flies.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Pull the Net Down", detail: "The lowest knot is almost within reach.", outcome: "The net drops. A few coins spill out with a dry tangle of feathers.", effect: { kind: "gold", amount: 14 } },
      { label: "Leave the Knots Alone", detail: "The branches still hold the old knots.", outcome: "A dead leaf shakes free and flutters across the path.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-the-last-cart-lamp",
    title: "The Last Cart Lamp",
    region: "Dominion Escarpment",
    rarity: "Common",
    art: "highlands",
    description: "The lamp is still burning. Its cart has been unloaded down to the nails.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Refill the cart lamp", detail: "The reservoir is almost dry.", outcome: "The wick steadies. Coins clink in the lip of the lamp housing.", effect: { kind: "gold", amount: 15 } },
      { label: "Cup the flame", detail: "The flame gutters at the edge of the glass.", outcome: "You cup the flame until the draft passes. The axle creaks once.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-the-faintest-chime",
    title: "The Faintest Chime",
    region: "Astral Highlands",
    rarity: "Common",
    art: "starfall",
    description: "It still rings one note when a landslide shivers through the hill.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Free the chime", detail: "A loose flake of stone pins the wire.", outcome: "The chime lifts free. Coins drop from the little hollow behind it.", effect: { kind: "gold", amount: 15 } },
      { label: "Wait for a second note", detail: "The first note has not quite died.", outcome: "You wait. The hill stays still, and the chime says nothing more.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-the-weight-of-dust",
    title: "The Weight of Dust",
    region: "Dawnfire Basin",
    rarity: "Common",
    art: "dunes",
    description: "The left pan sinks although it looks empty.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Lift the Empty Pan", detail: "The chain on this side is stretched taut.", outcome: "You lift the empty pan. The false bottom slides and coins spill out.", effect: { kind: "gold", amount: 18 } },
      { label: "Balance the Scales", detail: "The beam is tilted just past its notch.", outcome: "The pans hang level. Dust drifts across them without a sound.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-the-pass-bells-clapper",
    title: "The Pass Bell's Clapper",
    region: "Twin Eclipse Range",
    rarity: "Common",
    art: "summit",
    description: "Wind rattles the empty bell. Its tongue is down among the rocks.",
    since: REGIONAL_SIMPLE_BATCH4_VERSION,
    choices: [
      { label: "Put Back the Clapper", detail: "The clapper is still hooked to a strip of leather.", outcome: "The bell finds its voice. Coins fall from the hollow above the hook.", effect: { kind: "gold", amount: 13 } },
      { label: "Still the Bell", detail: "The lip is just within reach.", outcome: "Your palm stills the bell. The wind keeps going.", effect: { kind: "none" } },
    ],
  },
] as const satisfies readonly (Omit<StoryCurio, 'since'> & { since: typeof REGIONAL_SIMPLE_BATCH4_VERSION })[];
