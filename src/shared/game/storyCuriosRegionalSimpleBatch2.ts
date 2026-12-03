import type { StoryCurio } from './storyCurios.ts';

// --- REGIONAL SIMPLE SLATE ---
// Kept staged until the shared replay-version allowlist and catalog adopt v52.
export const REGIONAL_SIMPLE_BATCH2_VERSION = 52;

export const REGIONAL_SIMPLE_BATCH2_CURIOS = [
  {
    id: "curio-water-off-the-quench-stone",
    title: "Water Off the Quench Stone",
    region: "Dominion Escarpment",
    rarity: "Common",
    art: "highlands",
    description: "The smiths mark their drinking stones with two thumb-sized hollows.",
    since: REGIONAL_SIMPLE_BATCH2_VERSION,
    choices: [
      { label: "Drink from the smooth hollow", detail: "A thumbprint wears the stone smooth.", outcome: "The water is cool beneath the iron dust. You wipe your mouth on your sleeve.", effect: { kind: "heal", amount: 8 } },
    ],
  },
  {
    id: "curio-the-painted-bolt",
    title: "The Painted Bolt",
    region: "Dominion Escarpment",
    rarity: "Common",
    art: "highlands",
    description: "A streak of blue paint marks the bolt that belongs in the wheel.",
    since: REGIONAL_SIMPLE_BATCH2_VERSION,
    choices: [
      { label: "Seat the painted bolt", detail: "The painted end fits the empty hole.", outcome: "The bolt seats cleanly. A small purse drops from the back of the bracket.", effect: { kind: "gold", amount: 17 } },
    ],
  },
  {
    id: "curio-slate-warmed-through",
    title: "Slate Warmed Through",
    region: "Dominion Escarpment",
    rarity: "Common",
    art: "highlands",
    description: "The stone gives back a little of every day's heat after dark.",
    since: REGIONAL_SIMPLE_BATCH2_VERSION,
    choices: [
      { label: "Rest on the slate", detail: "The center of the slab is still warm.", outcome: "The heat through the slate eases the stiffness in your back.", effect: { kind: "heal", amount: 12 } },
    ],
  },
  {
    id: "curio-a-bowl-full-of-sky",
    title: "A Bowl Full of Sky",
    region: "Astral Highlands",
    rarity: "Common",
    art: "starfall",
    description: "Wind wrinkles the grass but leaves the water flat.",
    since: REGIONAL_SIMPLE_BATCH2_VERSION,
    choices: [
      { label: "Drink from the bowl", detail: "The bowl tilts without spilling.", outcome: "The water tastes of cold air. You set the bowl down a little steadier.", effect: { kind: "heal", amount: 8 } },
      { label: "Let the sky settle", detail: "A cloud has caught on the rim.", outcome: "You wait. The cloud drifts free, and the bowl goes still.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-the-clover-between-stars",
    title: "The Clover Between Stars",
    region: "Astral Highlands",
    rarity: "Common",
    art: "starfall",
    description: "The cold has silvered the rocks but passed over a single hem of clover.",
    since: REGIONAL_SIMPLE_BATCH2_VERSION,
    choices: [
      { label: "Rest in the pocket", detail: "The wind passes over the hollow.", outcome: "You rest with the clover at your shoulder. Up here, the silence is enough.", effect: { kind: "heal", amount: 10 } },
    ],
  },
  {
    id: "curio-the-dark-side-of-the-dome",
    title: "The Dark Side of the Dome",
    region: "Astral Highlands",
    rarity: "Common",
    art: "starfall",
    description: "Like a seashell, the dome carries a sound from a place you cannot see.",
    since: REGIONAL_SIMPLE_BATCH2_VERSION,
    choices: [
      { label: "Rest beneath the curve", detail: "The shadow beneath the curve stays cool.", outcome: "You settle beneath the dome. The ache fades as its shadow moves.", effect: { kind: "heal", amount: 12 } },
      { label: "Return the bell hook", detail: "The bell is hanging by one link.", outcome: "The hook takes the weight. A few coins shake free of the housing.", effect: { kind: "gold", amount: 12 } },
    ],
  },
  {
    id: "curio-the-cisterns-tip-jar",
    title: "The Cistern’s Tip Jar",
    region: "Dawnfire Basin",
    rarity: "Common",
    art: "dunes",
    description: "The bucket squeaks all the way down. The rope has barely moved.",
    since: REGIONAL_SIMPLE_BATCH2_VERSION,
    choices: [
      { label: "Drop a Pebble", detail: "A pebble rests on the well rim.", outcome: "The pebble strikes the bottom. A bright clink answers from the ledge.", effect: { kind: "gold", amount: 17 } },
    ],
  },
  {
    id: "curio-the-salt-stitches",
    title: "The Salt Stitches",
    region: "Dawnfire Basin",
    rarity: "Common",
    art: "dunes",
    description: "The last seam is held shut with a grain of salt.",
    since: REGIONAL_SIMPLE_BATCH2_VERSION,
    choices: [
      { label: "Mend the Sack", detail: "The worn seam is ready to split.", outcome: "The stitches hold. A few coins gather in the corner beneath the seam.", effect: { kind: "gold", amount: 14 } },
      { label: "Rinse the Cut", detail: "The rinse water has not yet warmed.", outcome: "The salt stings once, then lets go. The cut stops smarting.", effect: { kind: "heal", amount: 8 } },
    ],
  },
  {
    id: "curio-the-rock-coughs-water",
    title: "The Rock Coughs Water",
    region: "Dawnfire Basin",
    rarity: "Common",
    art: "dunes",
    description: "There is a dark spot on the rock where the sun never dries it.",
    since: REGIONAL_SIMPLE_BATCH2_VERSION,
    choices: [
      { label: "Cup the Water", detail: "The hollow is dark with a fresh trickle.", outcome: "The rock gives enough water for a swallow. You take it while it lasts.", effect: { kind: "heal", amount: 10 } },
      { label: "Plug the Crack", detail: "A loose chip fits the opening.", outcome: "The chip wedges tight. The dark spot begins to dry.", effect: { kind: "none" } },
    ],
  },
  {
    id: "curio-no-watch-tonight",
    title: "No Watch Tonight",
    region: "Twin Eclipse Range",
    rarity: "Common",
    art: "summit",
    description: "A pair of patrol boots hangs by the stove. One heel is worn clean through.",
    since: REGIONAL_SIMPLE_BATCH2_VERSION,
    choices: [
      { label: "Rest by the Stove", detail: "The stove has not gone cold.", outcome: "The stove settles with a sigh. You stay until the warmth reaches your heels.", effect: { kind: "heal", amount: 10 } },
      { label: "Check the Boot", detail: "One boot is heavier than the other.", outcome: "The boot tips. Coins rattle into the hearthstones.", effect: { kind: "gold", amount: 12 } },
    ],
  },
  {
    id: "curio-moth-steps",
    title: "Moth Steps",
    region: "Twin Eclipse Range",
    rarity: "Common",
    art: "summit",
    description: "The old path is dark. Moths cling to the stones that are still warm.",
    since: REGIONAL_SIMPLE_BATCH2_VERSION,
    choices: [
      { label: "Walk the Warm Stones", detail: "Moths keep to the stones that hold heat.", outcome: "You follow the moths across the warm stones. The cold finally leaves your feet.", effect: { kind: "heal", amount: 8 } },
      { label: "Pry at the Step", detail: "The edge of one stone lifts.", outcome: "The step turns over, exposing coins wedged in the dust.", effect: { kind: "gold", amount: 12 } },
    ],
  },
  {
    id: "curio-a-seat-above-the-weather",
    title: "A Seat Above the Weather",
    region: "Twin Eclipse Range",
    rarity: "Common",
    art: "summit",
    description: "Rain climbs up to the lip of the ledge, then goes no farther.",
    since: REGIONAL_SIMPLE_BATCH2_VERSION,
    choices: [
      { label: "Sit on the High Side", detail: "The ledge stays dry above the line of rain.", outcome: "You sit above the rain. Your shoulders loosen before the weather turns.", effect: { kind: "heal", amount: 11 } },
      { label: "Step Back", detail: "The lower path is still clear.", outcome: "You step back. The rain climbs no farther.", effect: { kind: "none" } },
    ],
  },
] as const satisfies readonly (Omit<StoryCurio, 'since'> & { since: typeof REGIONAL_SIMPLE_BATCH2_VERSION })[];
