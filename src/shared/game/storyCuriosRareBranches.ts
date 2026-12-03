import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const RARE_BRANCH_CURIOS = [
  {
    id: "rare-glacier-march-cargo-without-waking", title: "Cargo Without Waking", rarity: 'Rare', since,
    region: "Glacier March", art: "snow",
    description: "The sled tilts over the last unbroken strip of ice.",
    siteName: "Frozen Crossing",
    speaker: {"name":"Runa Knots","opening":"Keep the top bundle level. I promised they'd sleep through the crossing."},
    choices: [
      {"label":"Haul the Sled","detail":"Keep the runners level over the crack.","cost":{"kind":"hp","amount":8},"effect":{"kind":"gold","amount":70},"outcome":"The rear runner clears the ice. Runa presses the fare into your numb hand."},
      {"label":"Let Runa Take It","detail":"She already has one hand on the rope.","effect":{"kind":"heal","amount":12},"outcome":"Runa leaves her warm flask on the post. Not one bundle wakes."},
    ],
  },
  {
    id: "rare-threefold-reach-the-unweighed-verdict", title: "The Unweighed Verdict", rarity: 'Rare', since,
    region: "Threefold Reach", art: "cathedral",
    description: "The mortar is dry. The marks keep sinking in.",
    choices: [
      {"label":"Break the Counterseal","detail":"The marks run from the bronze to your wrist.","curseFamily":"War","effect":{"kind":"gold","amount":90},"outcome":"The bronze falls. Someone has walled up the clerk's wages behind it."},
      {"label":"Wash the Wall","detail":"There is still clean water in the basin.","effect":{"kind":"heal","amount":10},"outcome":"The marks wash away. What remains in the basin is cool enough to quiet the ache."},
    ],
  },
  {
    id: "rare-dawnfire-basin-the-pilgrims-receipt", title: "The Pilgrim's Receipt", rarity: 'Rare', since,
    region: "Dawnfire Basin", art: "dunes",
    description: "Someone tied the last receipt to a stone so the wind couldn't call the debt paid.",
    choices: [
      {"label":"Crack the Clay Seal","detail":"The knot tightens before you touch it.","curseFamily":"Famine","effect":{"kind":"gold","amount":90},"outcome":"Coins tumble from the folded canvas. The clay leaves a dry mark on your hand."},
      {"label":"Weigh Down the Receipt","detail":"Set one more stone against the wind.","effect":{"kind":"heal","amount":11},"outcome":"The receipt lies still. Under the awning, the shade takes the sting out of your wounds."},
    ],
  },
  {
    id: "rare-twin-eclipse-range-the-stair-is-optional", title: "The Stair Is Optional", rarity: 'Rare', since,
    region: "Twin Eclipse Range", art: "summit",
    description: "The steps turn left. The hoofprints disagree.",
    choices: [
      {"label":"Follow the Hoofprints","detail":"The goat isn't using the handrail.","cost":{"kind":"hp","amount":8},"effect":{"kind":"gold","amount":75},"outcome":"Slate takes a strip of skin. A porter's purse is wedged where the goat stopped to look back."},
      {"label":"Take the Marked Stair","detail":"There is a landing just out of the wind.","effect":{"kind":"heal","amount":10},"outcome":"You sit on the last step until the tremor passes. The goat is already gone."},
    ],
  },
  {
    id: "rare-global-the-toll-of-names", title: "The Toll of Names", rarity: 'Rare', since,
    art: "roadside",
    description: "By the crossing, the stone will hold a name for no longer than a breath.",
    outsideFinale: true,
    choices: [
      {"label":"Carve a false name","detail":"The chisel has no handle.","cost":{"kind":"hp","amount":8},"effect":{"kind":"gold","amount":70},"outcome":"The false name goes under. What the last traveler left behind comes loose."},
      {"label":"Wash away the last name","detail":"Cup water over the shallow letters.","effect":{"kind":"heal","amount":10},"outcome":"The river carries the name off. Its cool water soothes the cracks in your hands."},
    ],
  },
  {
    id: "rare-global-secondhand-mercy", title: "Secondhand Mercy", rarity: 'Rare', since,
    art: "ruins",
    description: "A black bowl carries the mark of a hand, not the hand itself.",
    outsideFinale: true,
    choices: [
      {"label":"Set your palm inside","detail":"The mark is warm where the bowl is cold.","curseFamily":"War","effect":{"kind":"gold","amount":85},"outcome":"The bowl tips its offering into your hand. The mark comes with it."},
      {"label":"Set the bowl upright","detail":"Leave it where another traveler can reach it.","effect":{"kind":"heal","amount":12},"outcome":"The bowl sits square again. You rest a little while beside it."},
    ],
  },
  {
    id: "rare-global-a-forked-benediction", title: "A Forked Benediction", rarity: 'Rare', since,
    art: "forest",
    description: "One branch is touched smooth. The other is still sharp.",
    outsideFinale: true,
    choices: [
      {"label":"Grip the split branch","detail":"The smooth side is not as smooth as it looks.","cost":{"kind":"hp","amount":8},"effect":{"kind":"timedModifier","stat":"guardGained","percent":15,"duration":{"kind":"run"}},"outcome":"The branch draws blood, then holds steady. Your grip does not shake when you let go."},
      {"label":"Cut down the sharp branch","detail":"The edge points out from the shrine.","curseFamily":"Famine","effect":{"kind":"gold","amount":90},"outcome":"A buried offering rolls out beneath the cut. The leaves fold in against the light."},
    ],
  },
] as const satisfies readonly StoryCurio[];
