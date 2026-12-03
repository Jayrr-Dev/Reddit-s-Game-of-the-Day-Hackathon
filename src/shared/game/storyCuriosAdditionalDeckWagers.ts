import { CURIO_DECK_WAGERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

const nonstarter = { count: 1, eligibility: 'nonstarter' } as const;
const eligible = { count: 1, eligibility: 'eligible' } as const;

/** Approved one-copy wagers. Global entries have no region restriction. */
export const ADDITIONAL_DECK_WAGER_CURIOS: readonly StoryCurio[] = [
  {
    id: "uncommon-veiled-wilds-soot-on-the-waterline", title: "Soot on the Waterline", rarity: 'Uncommon', since, region: "Veiled Wilds", art: "forest",
    description: "The fire stopped at the water. The black line kept going.",
    choices: [
      { label: "Scour the Kiln", detail: "Strip the soot with a card.",
        outcome: "The black crust lets go. Something hard knocks against the bricks.", destroyCopies: nonstarter, effect: { kind: 'gold', amount: 30 } },
      { label: "Rest on the Brickwork", detail: "Sit where the bricks are still dry.",
        outcome: "The bricks hold a little of yesterday’s heat.", effect: { kind: 'heal', amount: 9 } },
    ],
  },
  {
    id: "curio-an-unserved-verdict", title: "An Unserved Verdict", rarity: 'Uncommon', since, region: "Threefold Reach", art: "cathedral",
    description: "The plaster is wet. The hand that marked it is long gone.",
    choices: [
      { label: "Wash the Wall", detail: "Rinse the marks away.",
        outcome: "The last mark slips into the basin. The water is warmer than the rain.", effect: { kind: 'heal', amount: 11 } },
      { label: "Press a Card into the Plaster", detail: "Offer one card to the wet wall.",
        outcome: "The wall draws it in. A clerk’s old seal crumbles under your thumb.", destroyCopies: eligible, effect: { kind: 'gold', amount: 23 } },
    ],
  },
  {
    id: "curio-counterfeit-clemency", title: "Counterfeit Clemency", rarity: 'Uncommon', since, region: "Threefold Reach", art: "cathedral",
    description: "The seal is real. The pardon isn't.",
    choices: [
      { label: "Crack the Counterseal", detail: "Split the wax at its seam.",
        outcome: "The wax breaks cleanly. It was hollow all along.", effect: { kind: 'gold', amount: 22 } },
      { label: "Burn the Forgery", detail: "Feed the candle with a card.",
        outcome: "The card curls around the pardon. The seal outlasts both.", destroyCopies: eligible, effect: { kind: 'none' } },
    ],
  },
  {
    id: "curio-the-debt-kiln", title: "The Debt Kiln", rarity: 'Uncommon', since, region: "Dawnfire Basin", art: "highlands",
    description: "Old promises burn blue here. The ash never blows away.",
    choices: [
      { label: "Feed the Kiln", detail: "Set one card in the flame.",
        outcome: "The card burns blue for a moment. The kiln spits something into the ash.", destroyCopies: eligible, effect: { kind: 'gold', amount: 28 } },
      { label: "Sweep the Cold Ash", detail: "Draw the broom through the grooves.",
        outcome: "The broom catches on something that never took to the fire.", effect: { kind: 'gold', amount: 12 } },
    ],
  },
  {
    id: "curio-shadow-melt-hook", title: "Shadow-Melt Hook", rarity: 'Uncommon', since, region: "Twin Eclipse Range", art: "summit",
    description: "Between the two shadows it’s warm enough to bend iron.",
    choices: [
      { label: "Melt One Card Down", detail: "Lower one card into the hot cleft.",
        outcome: "The card slips into the seam. The hook bends far enough to come loose.", destroyCopies: eligible, effect: { kind: 'gold', amount: 24 } },
      { label: "Lift the Spare Hook", detail: "Work the cold hook free.",
        outcome: "The spare hook gives without a fight.", effect: { kind: 'gold', amount: 16 } },
    ],
  },
  {
    id: "curio-the-form-after-the-end", title: "The Form After the End", rarity: 'Uncommon', since, region: "World Summit", art: "cathedral",
    description: "Fill the top box only. The lower one is for when you stop existing.",
    speaker: { name: "Istra Vale", opening: "No ink below the fold. That box is not under my jurisdiction." },
    choices: [
      { label: "File a Blank Docket", detail: "Leave the top box empty.",
        outcome: "No name, no claimant. Back wages, then. I’ll put them down to a rounding error.", effect: { kind: 'gold', amount: 29 } },
      { label: "File a Complaint", detail: "Submit one card to the seal.",
        outcome: "It’s gone, yes. That counts as an answer here.", destroyCopies: eligible, effect: { kind: 'none' } },
    ],
  },
  {
    id: "curio-absolution-in-wax", title: "Absolution in Wax", rarity: 'Uncommon', since, region: "World Summit", art: "cathedral",
    description: "The red wax is soft. It hasn’t seen a lamp in years.",
    choices: [
      { label: "Seal Away a Card", detail: "Lay one card under the winged seal.",
        outcome: "The wax closes like a lid. Nothing of the card remains above it.", destroyCopies: eligible, effect: { kind: 'none' } },
      { label: "Break the Cast", detail: "Pry the two halves apart.",
        outcome: "Pilgrim tokens rattle out of the cracked mold.", effect: { kind: 'gold', amount: 27 } },
    ],
  },
  {
    id: "curio-the-empty-peg", title: "The Empty Peg", rarity: 'Uncommon', since, outsideFinale: true, art: "roadside",
    description: "There are marks in the wood where a longer shadow used to hang.",
    choices: [
      { label: "Hang a card", detail: "Give the peg something to hold.",
        outcome: "The card’s shadow stretches down the wood. Then both are gone.", destroyCopies: eligible, effect: { kind: 'gold', amount: 28 } },
      { label: "Rub the old mark", detail: "Brush the dust from the wood.",
        outcome: "The worn grain feels warm under your knuckles.", effect: { kind: 'heal', amount: 11 } },
    ],
  },
  {
    id: "curio-the-empty-scabbard", title: "The Empty Scabbard", rarity: 'Uncommon', since, outsideFinale: true, art: "ruins",
    description: "Someone drew the blade, then stopped halfway through a prayer.",
    choices: [
      { label: "Slide a chosen card inside", detail: "Slip one card past the mouth.",
        outcome: "The card slides deeper than it should. The clasp snaps shut.", destroyCopies: eligible, effect: { kind: 'gold', amount: 30 } },
      { label: "Hang the scabbard back", detail: "Set it where its strap once rested.",
        outcome: "The leather settles against the stone. You let your shoulders drop.", effect: { kind: 'heal', amount: 10 } },
    ],
  },
];
