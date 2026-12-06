import type { StoryCurio } from './storyCurios.ts';

// --- REGIONAL SIMPLE SLATE ---
// Kept staged until the shared replay-version allowlist and catalog adopt v52.
export const REGIONAL_SIMPLE_BATCH5_VERSION = 53;

export const REGIONAL_SIMPLE_BATCH5_CURIOS = [
  {
    id: "curio-the-eaves-run-clear",
    title: "The Eaves Run Clear",
    region: "Gilded Lowlands",
    rarity: "Common",
    art: "roadside",
    description: "Beyond the gutter, the rain tastes like iron. Under it, nothing at all.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Drink from the Stone Spout", detail: "Clear water runs down the back of the stone.", outcome: "The water is cold and clean. The taste of iron leaves your mouth.", effect: { kind: "heal", amount: 7 } },
    ],
  },
  {
    id: "curio-the-flood-mark",
    title: "The Flood Mark",
    region: "Gilded Lowlands",
    rarity: "Common",
    art: "roadside",
    description: "The last notch is high enough that someone had to stand on a chair.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Lift the Skirting", detail: "The board bows beneath the highest notch.", outcome: "The board slips loose. Coins left behind by the flood collect at your feet.", effect: { kind: "gold", amount: 18 } },
    ],
  },
  {
    id: "curio-a-place-by-the-millwheel",
    title: "A Place by the Millwheel",
    region: "Gilded Lowlands",
    rarity: "Common",
    art: "roadside",
    description: "The sacks are stacked like someone meant to sleep here.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Lie Against the Sacks", detail: "The wind cannot reach this side of the sacks.", outcome: "You lie back against the sacks. The millwheel slows to a sound you can sleep beside.", effect: { kind: "heal", amount: 10 } },
    ],
  },
  {
    id: "curio-notches-in-the-pole",
    title: "Notches in the Pole",
    region: "Glacier March",
    rarity: "Common",
    art: "snow",
    description: "A new notch, clean through the rime. Someone made it across.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Follow the Pole Line", detail: "The next notch sits just above the drift.", outcome: "The marked poles bring you across. A purse hangs from the last one, above the snow.", effect: { kind: "gold", amount: 15 } },
    ],
  },
  {
    id: "curio-the-sled-brake",
    title: "The Sled Brake",
    region: "Glacier March",
    rarity: "Common",
    art: "snow",
    description: "No runner survived the landing. The brake barely bent.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Pull the Brake Free", detail: "Ice holds the brake against the broken runner.", outcome: "The brake comes free. Coins rattle out from beneath the splintered boards.", effect: { kind: "gold", amount: 13 } },
    ],
  },
  {
    id: "curio-shutter-of-vines",
    title: "Shutter of Vines",
    region: "Veiled Wilds",
    rarity: "Common",
    art: "forest",
    description: "The vines have grown themselves across the doorway. The slits are just wide enough to watch.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Pull Back One Braid", detail: "One braid has grown loose from the jamb.", outcome: "The doorway opens a finger’s breadth. Coins lie in the crack beneath the sill.", effect: { kind: "gold", amount: 12 } },
    ],
  },
  {
    id: "curio-the-ford-of-reed-hooks",
    title: "The Ford of Reed Hooks",
    region: "Veiled Wilds",
    rarity: "Common",
    art: "forest",
    description: "Someone marked the safe crossing with hooks, all facing home.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Follow the Hooks", detail: "The hooks mark the shallowest stones.", outcome: "You follow the hooks to the other bank. A small purse hangs from the last one.", effect: { kind: "gold", amount: 16 } },
    ],
  },
  {
    id: "curio-the-anvil-takes-a-break",
    title: "The Anvil Takes a Break",
    region: "Dominion Escarpment",
    rarity: "Common",
    art: "highlands",
    description: "Someone tucked in the anvil. Even the hammer is keeping its voice down.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Pull up a stool", detail: "A low stool waits on the warm side of the forge.", outcome: "You sit beside the banked fire. Your shoulders loosen in the quiet.", effect: { kind: "heal", amount: 9 } },
    ],
  },
  {
    id: "curio-the-coal-stitch",
    title: "The Coal Stitch",
    region: "Dominion Escarpment",
    rarity: "Common",
    art: "highlands",
    description: "A final stitch in soft copper keeps the coal sack from spilling down the cliff.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Mend the sack", detail: "The seam is opening along one edge.", outcome: "The seam holds. When you lift the sack, coins tumble out of the folded hem.", effect: { kind: "gold", amount: 16 } },
    ],
  },
  {
    id: "curio-the-sheep-that-count-you",
    title: "The Sheep That Count You",
    region: "Astral Highlands",
    rarity: "Common",
    art: "starfall",
    description: "The flock turns its heads, one by one. None of them is looking at the sky.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Stand still for the count", detail: "The flock turns to face you, one by one.", outcome: "The last sheep looks you over and settles. You stay until your breathing slows.", effect: { kind: "heal", amount: 11 } },
    ],
  },
  {
    id: "curio-the-shepherds-left-boot",
    title: "The Shepherd's Left Boot",
    region: "Astral Highlands",
    rarity: "Common",
    art: "starfall",
    description: "Someone tied the empty boot to a fence to stop it finding its mate.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Mend the fence tie", detail: "The old knot is slipping down the post.", outcome: "The knot holds. A few coins drop from the boot into the grass.", effect: { kind: "gold", amount: 14 } },
    ],
  },
  {
    id: "curio-the-salvagers-copper-thread",
    title: "The Salvager's Copper Thread",
    region: "Astral Highlands",
    rarity: "Common",
    art: "starfall",
    description: "A copper thread catches the first light before the grass does.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Wind up the thread", detail: "One end of the wire is caught under a stone.", outcome: "You wind the thread tight. The last turn frees coins trapped under the stone.", effect: { kind: "gold", amount: 18 } },
    ],
  },
  {
    id: "curio-the-unpaid-load",
    title: "The Unpaid Load",
    region: "Dawnfire Basin",
    rarity: "Common",
    art: "dunes",
    description: "A single pack lies where the mule turned back.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Lift the Pack", detail: "The straps are still looped around the handle.", outcome: "The pack shifts. A few coins slip from its open pocket.", effect: { kind: "gold", amount: 16 } },
      { label: "Wet Your Throat", detail: "The stopper is wedged tight.", outcome: "The water has stayed cool inside the flask. Your throat stops burning.", effect: { kind: "heal", amount: 7 } },
    ],
  },
  {
    id: "curio-the-shadow-is-early",
    title: "The Shadow Is Early",
    region: "Twin Eclipse Range",
    rarity: "Common",
    art: "summit",
    description: "The pass has already darkened. Above it, the sun is still halfway there.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Step on the Shadow", detail: "The dark edge is already across the path.", outcome: "You step into the shadow. The light catches coins at the very spot where it ends.", effect: { kind: "gold", amount: 15 } },
    ],
  },
  {
    id: "curio-a-penny-behind-the-ear",
    title: "A Penny Behind the Ear",
    rarity: "Common",
    art: "roadside",
    description: "Something taps the back of the stone head. The head sits loose on its plinth.",
    since: REGIONAL_SIMPLE_BATCH5_VERSION,
    choices: [
      { label: "Tip the head", detail: "The stone head is loose where it rests.", outcome: "Coins trickle from behind the ear. One last coin rolls after the rest.", effect: { kind: "gold", amount: 12 } },
    ],
  },
] as const satisfies readonly (Omit<StoryCurio, 'since'> & { since: typeof REGIONAL_SIMPLE_BATCH5_VERSION })[];
