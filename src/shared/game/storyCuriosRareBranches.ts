import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import { BELL_OF_THE_UNBOUND } from './equipmentCatalog.ts';
import type { StoryCurio } from './storyCurios.ts';

export const RARE_BRANCH_CURIOS = [
  {
    id: "rare-glacier-march-cargo-without-waking", title: "Cargo Without Waking", rarity: 'Rare', since,
    region: "Glacier March", art: "snow",
    description: "The sled tilts over the last unbroken strip of ice.",
    // The v52 atlas calls the Frozen Crossing site Frozen Lake.
    siteName: "Frozen Lake",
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
  {
    id: 'rare-dawnfire-basin-the-pedestal-is-warm', title: 'The Pedestal Is Warm', rarity: 'Rare', since,
    region: 'Dawnfire Basin', art: 'dunes',
    description: 'Something has been keeping this stone warm long after sunset.',
    choices: [
      { label: 'Turn the Mirror', detail: 'The stone follows the last streak of light.',
        effect: { kind: 'timedModifier', stat: 'outgoingDamage', percent: 20, duration: { kind: 'fights', count: 1 } },
        outcome: 'The mirror catches. The warmth passes out of the stone and into your arms.' },
      { label: 'Pry Loose the Prism', detail: 'The setting is soft enough to bend.',
        effect: { kind: 'gold', amount: 65 },
        outcome: "The pedestal goes cold. The salt trader's salvage purse is tucked beneath the empty socket." },
    ],
  },
  {
    id: 'rare-gilded-lowlands-the-wardens-weights', title: "The Warden's Weights", rarity: 'Rare', since,
    region: 'Gilded Lowlands', art: 'ruins',
    description: 'One scale has never balanced, even in an empty room.',
    choices: [
      { label: 'Test the Beam', detail: 'The pan can keep what you put on it.',
        cost: { kind: 'gold', amount: 30 }, effect: { kind: 'goldWager', chance: 55, gross: 80,
          miss: 'The beam tips. The offering drops through a slit in the floor.' },
        outcome: 'The beam rises. A second pan rattles loose from the wall.' },
      { label: 'Lift the Brass Weight', detail: 'The warden cut a place for your thumb.',
        effect: { kind: 'timedModifier', stat: 'guardGained', percent: 15, duration: { kind: 'fights', count: 1 } },
        outcome: 'You find the balance point. The brass is heavier the moment you set it down.' },
    ],
  },
  {
    id: 'epic-gilded-lowlands-the-granary-door', title: 'The Granary Door', rarity: 'Epic', since,
    region: 'Gilded Lowlands', art: 'roadside',
    description: 'From the hill, the smoke could be a hundred suppers.',
    choices: [
      { label: 'Cut the Hoist Rope', detail: 'Once the rope parts, your stake goes down with it.',
        cost: { kind: 'gold', amount: 100 }, effect: { kind: 'goldWager', chance: 40, gross: 180,
          miss: 'The sack breaks. By the time it hits the mud, the stake has sunk with it.' },
        outcome: 'The hoist drops cleanly. Old hoard money spills out from the hollow counterweight.' },
      { label: 'Lower the Last Sack', detail: 'The rope will hold if you let it out slowly.',
        effect: { kind: 'openingGuard', amount: 40, fights: 2 },
        outcome: 'The last sack settles with a sigh. Your hands remember how not to give way.' },
    ],
  },
  {
    id: 'epic-world-summit-the-trumpeters-interval', title: "The Trumpeter's Interval", rarity: 'Epic', since,
    region: 'World Summit', art: 'cathedral',
    description: 'The note waits at the lip of the bell.',
    choices: [
      { label: 'Give the Note a Breath', detail: 'The bronze draws a little closer.',
        cost: { kind: 'hp', amount: 15 }, effect: { kind: 'openingGuard', amount: 50, fights: 3 },
        outcome: 'The note never sounds. Its weight settles around you instead.' },
      { label: 'Mute the Bell', detail: 'Cover its mouth before the cloud lifts.',
        effect: { kind: 'heal', amount: 24 },
        outcome: 'The bronze falls still. For the length of that silence, nothing aches.' },
    ],
  },
  {
    id: 'rare-world-summit-the-vigil-before-the-veil', title: 'The Vigil Before the Veil', rarity: 'Rare', since,
    region: 'World Summit', art: 'cathedral',
    description: 'The lamp leaves just enough light for one more set of knees.',
    choices: [
      { label: 'Kneel in the Light', detail: 'The stone here is smooth from the vigil.',
        effect: { kind: 'heal', amount: 12 },
        outcome: 'The light stays at your shoulder until the worst of the pain passes.' },
      { label: 'Carry a Coal', detail: 'The coal is white at its center.',
        effect: { kind: 'openingGuard', amount: 18, fights: 1 },
        outcome: "The ember doesn't singe your palm. It burns as steadily as the lamp did." },
    ],
  },
  {
    id: 'rare-astral-highlands-a-sundial-after-dark', title: 'A Sundial After Dark', rarity: 'Rare', since,
    region: 'Astral Highlands', art: 'starfall',
    description: 'The shadow points upward. No stone up here seems to mind.',
    choices: [
      { label: 'Turn the Dial to Dusk', detail: 'Lay a page beneath the moving edge.',
        destroyCopies: { count: 1, eligibility: 'nonstarter' },
        effect: { kind: 'gold', amount: 70 },
        outcome: 'The page comes away in threads. The dial turns far enough to open the old pay slot.' },
      { label: "Stand in the Needle's Shadow", detail: 'There is just room for one shadow inside it.',
        effect: { kind: 'openingGuard', amount: 20, fights: 1 },
        outcome: 'The wind stops at the edge of the shadow. You remember exactly where that edge was.' },
    ],
  },
  {
    id: 'epic-glacier-march-the-thaw-below', title: 'The Thaw Below', rarity: 'Epic', since,
    region: 'Glacier March', art: 'snow',
    description: 'Runa leans over the ferry. Something knocks below the waterline.',
    speaker: { name: 'Runa Knots', opening: "I'm not asking you to read the names. I'm asking you not to let them sink." },
    choices: [
      { label: 'Ferry the Lockbox', detail: 'Keep one hand on the rail when you reach.',
        cost: { kind: 'hp', amount: 15 }, effect: { kind: 'worldItem', item: 'hex-box', quantity: 1 },
        outcome: 'The cold runs up your arm. Runa pulls you in by the wrist. The box stays shut.' },
      { label: 'Tow the Skiff', detail: 'The spare line must come off the dock.',
        cost: { kind: 'gold', amount: 45 }, effect: { kind: 'openingGuard', amount: 50, fights: 3 },
        outcome: 'Runa ties the line herself. You bring the whole skiff in, including the water it took on.' },
    ],
  },
  {
    id: 'rare-astral-highlands-the-eclipse-bridle', title: 'The Eclipse Bridle', rarity: 'Rare', since,
    region: 'Astral Highlands', art: 'starfall',
    description: 'The leather has gone to dust. The clasp keeps tugging at an empty lead.',
    choices: [
      { label: 'Slip the Clasp Loose', detail: 'Turn the silver gently against the pull.',
        cost: {kind: 'gold', amount: 55}, effect: {kind: 'rareRingOffer'},
        outcome: 'The clasp goes slack. The ring you chose still turns toward the dark.' },
      { label: 'Follow Its Pull', detail: 'The lead is empty. It tugs anyway.',
        curseFamily: 'Famine', effect: {kind: 'gold', amount: 85},
        outcome: 'The empty lead takes you to a shepherd\'s hoard. Then it tightens around nothing again.' },
    ],
  },
  {
    id: 'rare-astral-highlands-the-same-hill-twice', title: 'The Same Hill Twice', rarity: 'Rare', since,
    region: 'Astral Highlands', art: 'starfall',
    description: 'The higher cairn has the same broken stone as the lower. The footprints disagree.',
    choices: [
      { label: 'Climb the Mirrored Trail', detail: '', cost: { kind: 'hp', amount: 8 },
        effect: { kind: 'openingRush', amount: 1, turns: 3 },
        outcome: 'Your legs burn at the summit. For a few steps, even the wind has trouble keeping up.' },
      { label: 'Take the Lower Path', detail: '', effect: { kind: 'gold', amount: 55 },
        outcome: 'The lower cairn has a stone loose at its foot. Something clinks when you lift it.' },
    ],
  },
  {
    id: 'epic-dawnfire-basin-the-stone-under-the-stone', title: 'The Stone Under the Stone', rarity: 'Epic', since,
    region: 'Dawnfire Basin', art: 'dunes',
    description: 'There is water on only one side of the hammer.',
    choices: [
      { label: 'Wake the Spring', detail: '', cost: { kind: 'hp', amount: 12 },
        effect: { kind: 'maxHpGrowth', percent: 20 },
        outcome: 'The seam opens. Water falls upward for a breath before it finds the dry basin.' },
      { label: 'Plug the Leak', detail: '', effect: { kind: 'heal', amount: 25 },
        outcome: 'The leak slows to a bead. You wet your lips before you press the last stone into place.' },
    ],
  },
  {
    id: 'epic-global-the-mercy-of-iron', title: 'The Mercy of Iron', rarity: 'Epic', since,
    art: 'roadside',
    description: 'The old cage is open. Someone inside is holding it closed.',
    choices: [
      { label: 'Cut the Latch', detail: '', cost: { kind: 'hp', amount: 15 },
        effect: { kind: 'fixedEquipment', id: BELL_OF_THE_UNBOUND },
        outcome: 'A bar opens your palm. The hand inside lets go of the cage at last.' },
      { label: 'Brace the Door', detail: '', effect: { kind: 'heal', amount: 23 },
        outcome: 'You drive a stone under the door. Nothing stirs until you have bound your hand.' },
    ],
  },
] as const satisfies readonly StoryCurio[];
