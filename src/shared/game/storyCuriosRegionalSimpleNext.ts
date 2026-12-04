import type { StoryCurio } from './storyCurios.ts';

// --- REGIONAL SIMPLE SLATE ---
// Kept staged until the shared replay-version allowlist and catalog adopt v52.
export const REGIONAL_SIMPLE_NEXT_VERSION = 53;

export const REGIONAL_SIMPLE_NEXT_CURIOS = [
  {
    id: "curio-the-crockery-accord",
    title: "The Crockery Accord",
    region: "Gilded Lowlands",
    rarity: "Common",
    art: "roadside",
    description: "Someone packed the smallest pot as if it were the most important.",
    since: REGIONAL_SIMPLE_NEXT_VERSION,
    choices: [
      { label: "Break the Cracked Pot", detail: "A hairline crack runs from rim to foot.", outcome: "The cracked pot gives way. Beside the shards, the smallest pot stays whole.", effect: { kind: "gold", amount: 16 } },
    ],
  },
  {
    id: "curio-the-second-loaf",
    title: "The Second Loaf",
    region: "Gilded Lowlands",
    rarity: "Common",
    art: "roadside",
    description: "The first loaf has turned to fur. The second is still warm.",
    since: REGIONAL_SIMPLE_NEXT_VERSION,
    choices: [
      { label: "Split the Warm Loaf", detail: "The crust gives a little under your thumb.", outcome: "Steam rises when you split the loaf. You sit long enough to finish your half.", effect: { kind: "heal", amount: 9 } },
      { label: "Open the Sealed Bin", detail: "The latch has swollen in its socket.", outcome: "Nothing but mold and the scent of wet flour.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-copper-in-the-sluice",
    title: "Copper in the Sluice",
    region: "Gilded Lowlands",
    rarity: "Common",
    art: "roadside",
    description: "The sluice coughs like it has swallowed a pin.",
    since: REGIONAL_SIMPLE_NEXT_VERSION,
    choices: [
      { label: "Hook the Copper", detail: "Something scrapes beneath the gate.", outcome: "The hook snags. The sluice spits the copper into your palm.", effect: { kind: "gold", amount: 17 } },
      { label: "Wait Out the Chatter", detail: "The water rattles against the wood.", outcome: "The rush slackens. The sluice finally goes quiet.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-cold-smoked-char",
    title: "Cold-Smoked Char",
    region: "Glacier March",
    rarity: "Common",
    art: "snow",
    description: "The hooks haven't moved, but the smoke still knows the way out.",
    since: REGIONAL_SIMPLE_NEXT_VERSION,
    choices: [
      { label: "Eat by the Rack", detail: "Smoke still clings to the planks.", outcome: "Salt and smoke warm your tongue. You eat the last bite before the wind finds you.", effect: { kind: "heal", amount: 10 } },
    ],
  },
  {
    id: "curio-the-white-chapels-eaves",
    title: "The White Chapel’s Eaves",
    region: "Glacier March",
    rarity: "Common",
    art: "snow",
    description: "Wind shakes every shutter but this one.",
    since: REGIONAL_SIMPLE_NEXT_VERSION,
    choices: [
      { label: "Rest Under the Eaves", detail: "A loose shutter blocks the wind.", outcome: "The shutter holds. Feeling slowly returns to your feet.", effect: { kind: "heal", amount: 7 } },
    ],
  },
  {
    id: "curio-the-dry-pouch",
    title: "The Dry Pouch",
    region: "Glacier March",
    rarity: "Common",
    art: "snow",
    description: "The strap's snapped, but the leather hasn't let the snow in.",
    since: REGIONAL_SIMPLE_NEXT_VERSION,
    choices: [
      { label: "Open the Pouch", detail: "The leather is still dry at the seam.", outcome: "The flap lifts. A few dry coins roll into your palm.", effect: { kind: "gold", amount: 12 } },
      { label: "Hang It on the Marker", detail: "The marker has a hook above the snow.", outcome: "The strap holds just long enough to be found by its owner.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-clear-water-under-black",
    title: "Clear Water Under Black",
    region: "Veiled Wilds",
    rarity: "Common",
    art: "forest",
    description: "One leaf lies on the surface. The rest are two arm-lengths down.",
    since: REGIONAL_SIMPLE_NEXT_VERSION,
    choices: [
      { label: "Wash Below the Leaf", detail: "Reach beneath the leaf, where the water clears.", outcome: "The water runs clear over your knuckles. You leave the leaf where it was.", effect: { kind: "heal", amount: 8 } },
    ],
  },
  {
    id: "curio-bellmouth-trap",
    title: "Bellmouth Trap",
    region: "Veiled Wilds",
    rarity: "Common",
    art: "forest",
    description: "The wicker mouth is waiting to be fed. It has forgotten what for.",
    since: REGIONAL_SIMPLE_NEXT_VERSION,
    choices: [
      { label: "Turn the Trap Upright", detail: "The wicker mouth is wedged against a root.", outcome: "You turn the wicker upright. A few coins tumble out between the reeds.", effect: { kind: "gold", amount: 17 } },
      { label: "Peer Down Its Throat", detail: "The wicker flexes when you lean close.", outcome: "A reed cork floats out. The rest is water.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-lantern-rinse",
    title: "Lantern Rinse",
    region: "Veiled Wilds",
    rarity: "Common",
    art: "forest",
    description: "A healer left this spring burning, though there is no wick to tend.",
    since: REGIONAL_SIMPLE_NEXT_VERSION,
    choices: [
      { label: "Bathe Your Hands", detail: "The stones around the spring are warm.", outcome: "You draw back your hands. Even the old aches have gone quiet.", effect: { kind: "heal", amount: 12 } },
    ],
  },
  {
    id: "curio-rain-in-the-cupped-stone",
    title: "Rain in the Cupped Stone",
    rarity: "Common",
    art: "roadside",
    description: "One drop holds through the whole storm.",
    since: REGIONAL_SIMPLE_NEXT_VERSION,
    choices: [
      { label: "Drink the drop", detail: "The stone cups the drop out of the wind.", outcome: "The drop is cold enough to bring you back to yourself.", effect: { kind: "heal", amount: 8 } },
    ],
  },
  {
    id: "curio-shelter-under-a-cart",
    title: "Shelter Under a Cart",
    rarity: "Common",
    art: "roadside",
    description: "A dry patch is just large enough for one.",
    since: REGIONAL_SIMPLE_NEXT_VERSION,
    choices: [
      { label: "Rest under the axle", detail: "There is room beneath the axle if you lie still.", outcome: "Rain drums on the cart boards. The ache eases before the rain does.", effect: { kind: "heal", amount: 10 } },
    ],
  },
  {
    id: "curio-wind-through-the-knot",
    title: "Wind Through the Knot",
    rarity: "Common",
    art: "roadside",
    description: "The rope goes taut where nothing is tied.",
    since: REGIONAL_SIMPLE_NEXT_VERSION,
    choices: [
      { label: "Pull the free end", detail: "The loose end is the only part that moves.", outcome: "The rope goes slack. A post creaks somewhere out of sight.", effect: { kind: "none" } },
    ],
  },
] as const satisfies readonly (Omit<StoryCurio, 'since'> & { since: typeof REGIONAL_SIMPLE_NEXT_VERSION })[];
