/** Extra authored lines for older Curio choices that shipped without subtext.
 * Keyed by scene and action label, so changing copy cannot change replay indices.
 * These lines describe what is visible before a choice, never the result.
 */
const CHOICE_FLAVOR: Readonly<Partial<Record<string, Readonly<Partial<Record<string, string>>>>>> = {
  "curio-the-grace-that-forgot-you": {
    "Break the stone seal": "The old stone hums beneath your hand."
  },
  "curio-the-lock-tenders-supper": {
    "Warm the Broth": "Hold the bowl over the last coals.",
    "Turn Out the Apron": "Check the flour-dusted pockets."
  },
  "curio-the-mittens-are-fighting": {
    "Separate the Mittens": "Pull gently where the wool is tangled."
  },
  "curio-the-eels-trial": {
    "Return the Stolen Spoon": "Set the spoon before the accused."
  },
  "uncommon-threefold-reach-the-third-witness": {
    "Swear on the Honest Chair": "Put your hand on the chair that never creaks.",
    "Let the Lying Chair Testify": "Give the other chair the floor."
  },
  "uncommon-threefold-reach-a-bench-for-the-unnamed": {
    "Sit in the Middle": "Take the seat no one has claimed.",
    "Check Under the Bench": "Feel along the underside of the slats."
  },
  "uncommon-astral-highlands-wool-on-the-north-wind": {
    "Wind the Wool About Your Hands": "Wrap your fingers before the next gust.",
    "Search the Fold": "Feel for whatever made the wool bunch."
  },
  "curio-a-glass-tongue": {
    "Turn It into the Wind": "Let the air draw a note from the glass."
  },
  "curio-the-ash-jar": {
    "Bank the Coals": "Bury the glow beneath the loose ash.",
    "Scatter the Ash": "Give the wind what remains in the jar."
  },
  "curio-the-peaks-loose-tooth": {
    "Tighten the Wedge": "Drive the wedge back into its groove.",
    "Let It Sing": "Wait for the gap to catch the wind."
  },
  "uncommon-gilded-lowlands-a-dry-square-of-earth": {
    "Wall Up the Gap": "Stack the loose stones against the rain.",
    "Search the Bedding": "Feel through the reeds where they lie dry."
  },
  "uncommon-gilded-lowlands-the-unmoored-toll": {
    "Fish Out the Toll": "Reach where the current has slackened.",
    "Break the Rust Seal": "Work the old latch loose."
  },
  "uncommon-gilded-lowlands-the-barge-oven": {
    "Warm Your Hands": "Hold your fingers near the oven mouth.",
    "Buy the Sealed Parcel": "Take the bundle without loosening the twine."
  },
  "uncommon-gilded-lowlands-sedge-under-glass": {
    "Hold It to the Sun": "Find an angle where the light reaches the reeds.",
    "Open the Frame": "Lift the catch without touching the glass."
  },
  "rare-astral-highlands-the-same-hill-twice": {
    "Climb the Mirrored Trail": "Trust the steps you can see twice.",
    "Take the Lower Path": "Keep to the ground that casts one shadow."
  },
  "epic-dawnfire-basin-the-stone-under-the-stone": {
    "Wake the Spring": "Clear the silt from the narrow seam.",
    "Plug the Leak": "Press a stone into the running water."
  },
  "epic-global-the-mercy-of-iron": {
    "Cut the Latch": "Slip an edge between latch and plate.",
    "Brace the Door": "Lean into the door until it stops shaking."
  },
  "epic-threefold-reach-forfeit-the-evidence": {
    "Set the Case on the Scale": "Let the case speak for its weight.",
    "Tip the Empty Scale": "See which way the bare pan falls."
  },
  "epic-dominion-escarpment-the-chain-that-owed-a-link": {
    "Hook Your Gear to the Chain": "Fasten a piece of equipment to the loose link.",
    "Shoulder the Weight": "Put your shoulder beneath the sagging chain."
  },
  "epic-dawnfire-basin-the-long-way-round": {
    "Slide Down the Glass Dune": "Risk the brittle slope on your way down.",
    "Take the Shaded Path": "Keep to the cool side of the ridge."
  },
  "epic-twin-eclipse-range-the-roost-ledger": {
    "Trade a Piece of Gear": "Put a piece of your own kit on the table.",
    "Patch the Harness": "Fasten the torn straps before you move on."
  },
  "support-veiled-wilds-ivens-spare-bottle": {
    "Keep the Bottle Sealed": "Carry it without breaking Iven's seal."
  },
  "epic-veiled-wilds-the-bottle-in-the-floor": {
    "Pull the Stopper": "Open it where the floorboards are dry.",
    "Give Back the Bottle": "Set the sealed glass back in Iven's hands.",
    "Drink the Kitchen Tonic": "Take the cup Iven leaves by the kettle."
  },
  "epic-threefold-reach-weights-of-the-uncondemned": {
    "Set Your Hand on the Pan": "Let the scale weigh you instead.",
    "Lay Down the Signet": "Put a prized piece of gear on the scale.",
    "Snap the Chain": "Break the scale free of its chain."
  },
  "curio-under-the-flour-chute": {
    "Patch Your Coat": "Use the cloth the flour kept dry."
  },
  "curio-the-white-sail": {
    "Fold the Sail": "Gather the sail before the wind takes it.",
    "Strip the Rigging": "Work the old knots free one by one."
  },
  "curio-the-door-for-hail": {
    "Press an Ear to the Door": "Listen for a change in the hail.",
    "Brace the Door": "Hold it fast until the beating lets up."
  },
  "curio-salt-down-the-crack": {
    "Drop a Pinch of Salt": "Watch what the black gap does with the grains."
  },
  "curio-the-bitter-basket": {
    "Sort the Pale Caps": "Separate the pale mushrooms by the stem.",
    "Crack the Wax": "Break the seal without opening the whole basket."
  },
  "curio-fungus-veil": {
    "Walk Beneath the Shelf": "Keep low under the fleshy overhang."
  },
  "curio-the-low-bell": {
    "Still the clapper": "Hold the iron tongue between your fingers.",
    "Set the rope to rights": "Straighten the frays before taking the weight."
  },
  "curio-a-door-worn-smooth": {
    "Push it open": "Test the smooth panel with your palm.",
    "Go around": "Follow the wall until the passage widens."
  },
  "curio-the-soft-hammer": {
    "Wrap the Grip": "Bind the handle where the wood has split.",
    "Sell the Head for Scrap": "Offer the loose iron at the next stall."
  },
  "curio-the-counterweights-shadow": {
    "Ease the chain into place": "Make room for the links to settle.",
    "Collect the fallen fitting": "Pick through the parts shaken loose."
  },
  "curio-cinders-in-a-tea-tin": {
    "Close the lid": "Keep the little heat from the wind."
  },
  "curio-glass-in-the-heather": {
    "Shade the Lens": "Cover the glass until the glare lets up.",
    "Wrap the Lens to Sell": "Wrap the glass so it cannot catch the sun."
  },
  "curio-the-chart-with-one-blank": {
    "Leave the Blank": "Leave the unmarked space as she drew it.",
    "Ask Her to Mark a Safe Crossing": "Wait while she studies the banks."
  },
  "curio-a-lens-for-the-weather": {
    "Turn the glass to windward": "See what the glass catches in the gust.",
    "Return the lens to the rack": "Set it beside the other weather instruments."
  },
  "curio-the-unnumbered-stone": {
    "Stand in its shadow": "Stand where the face of the stone blocks the light.",
    "Look for another mark": "Search the rock for a second inscription."
  },
  "curio-kiln-at-first-light": {
    "Warm Your Hands": "Hold your palms near the kiln mouth.",
    "Turn the Kiln Vent": "Ease the vent open a finger's width."
  },
  "curio-the-unanswered-trumpet": {
    "Turn the Bell Toward the Wind": "Let the air find its way into the brass.",
    "Take the Loose Mouthpiece": "Lift the part the wind cannot reach."
  },
  "curio-first-light-on-the-stair": {
    "Stand in the First Light": "Wait where the sun touches the tread.",
    "Carry Its Reflection": "Hold a bright surface against the beam."
  },
  "curio-an-unfinished-halo": {
    "Bridge the Seam": "Bring the two bright edges together.",
    "Let the Light Pass": "Leave room for the glow to slip through."
  },
  "curio-the-chalk-docket": {
    "Leave a Blank": "Set down the chalk before you fill the entries.",
    "Clear the Slate": "Wipe the old marks off the slate."
  },
  "curio-the-empty-niche": {
    "Brush the Ledge": "Sweep the dust away with your fingertips.",
    "Stand in the Glow": "Rest where the niche throws its light."
  },
  "curio-the-unsworn-bell": {
    "Ring it once": "Give the bell one short pull.",
    "Wrap the clapper": "Bundle the iron so it cannot ring."
  },
  "curio-the-cracked-censer": {
    "Breathe once": "Take a single breath of the lingering incense."
  },
  "curio-barley-under-glass": {
    "Tip the Glass Jar": "Pour the dry grains into your palm."
  },
  "curio-borrowed-heat": {
    "Slip Off the Sleeve": "Let the trapped warmth reach your skin.",
    "Carry the Heated Stone": "Keep the stone wrapped against the cold."
  },
  "curio-the-root-that-drinks-fire": {
    "Warm Your Blade at the Root": "Bring the edge close without touching the bark."
  },
  "curio-a-reluctant-wick": {
    "Cup the Flame": "Shield the little flame from the draft."
  },
  "curio-the-grain-ledger": {
    "Rub Out the Last Tally": "Brush away the last stroke of chalk."
  },
  "curio-the-crate-without-a-lid": {
    "Reach Through the Split": "Feel along the boards without splitting them farther."
  },
  "curio-the-roadward-bell": {
    "Ring the Roadward Bell": "Send a note down the empty road.",
    "Open the Warden\u2019s Drawer": "Try the drawer beneath the ward post."
  },
  "curio-one-star-missing": {
    "Redraw the Gap": "Mark the empty place on Sera's chart.",
    "Let the Gap Stand": "Let Sera take back the unmarked chart."
  },
  "curio-scree-bowl": {
    "Roll a Scale Downhill": "Watch the stone pick its way down the scree.",
    "Breathe Out With the Slope": "Steady your breathing as the rubble settles."
  },
  "plan-glacier-march-snow-blind": {
    "Take the Antler Slits": "Look through the slits carved in antler."
  },
  "plan-gilded-lowlands-scythe-in-the-thatch": {
    "Take Down the Blade": "Pull the edge free without tearing the thatch."
  },
  "plan-veiled-wilds-three-before-the-rain": {
    "Lift the Reed Pod": "Take the pod with the pale seam.",
    "Lift the Thorn Pod": "Take the pod that bristles at your touch.",
    "Lift the Clay Pod": "Take the pod cool as river mud."
  },
  "plan-dawnfire-basin-glasswing-flask": {
    "Pocket the Flask": "Lift the little glass bird from its ledge."
  },
  "plan-twin-eclipse-range-a-cold-farrier": {
    "Wrap the Tongs": "Wrap the handles before gripping the cold iron."
  },
  "plan-world-summit-white-ember": {
    "Lift the Ember": "Scoop up the white spark without touching it.",
    "Close the Grate": "Lower the iron over the last thread of light."
  },
  "curio-the-bridled-gust": {
    "Pull the Tether": "Take the strain while the wind pulls.",
    "Cut the Line": "Cut it clean before it snaps back."
  },
  "curio-a-scaled-measure": {
    "Lean into the Marker": "Put your weight against the carved marker.",
    "Watch the Pass": "Stay still and watch what crosses below."
  },
  "curio-the-lowest-rung": {
    "Raise Your Hand": "Reach toward the rung just above you.",
    "Watch the Sky": "Let your eyes follow the ladder upward."
  },
  "curio-global-a-pair-of-empty-sleeves": {
    "Wear the Coat Inside Out": "Slide your arms into the reversed coat.",
    "Fold It Over Your Arm": "Keep the empty sleeves from dragging."
  },
  "curio-the-last-seed-in-the-box": {
    "Press the Seed Into Mud": "Make a hollow just deep enough for the seed.",
    "Open the Smaller Wrapping": "Unfold the paper kept apart from the seed."
  },
  "plan-glacier-march-the-white-reservoir": {
    "Borrow the Hail": "Crack the door against the hail.",
    "Shut the Latch": "Push the latch home before the frost spreads."
  },
  "uncommon-veiled-wilds-do-not-drink-this": {
    "Ask for the Poison": "Ask Iven for the cup he warned you about.",
    "Buy the Wrapped Bundle": "Take the bundle with its label turned away."
  },
  "plan-astral-highlands-the-flock-of-one-star": {
    "Return the Bell to the Flock": "Set the bell where the flock can hear it.",
    "Frame the Light": "Hold the light between two clean edges."
  },
  "rare-dominion-escarpment-the-fourth-through-fire": {
    "Seal the Draft": "Close the gap at the edge of the fire."
  },
  "rare-world-summit-one-note-lower": {
    "Sound the Low Note": "Try the note the horn has not answered.",
    "Mute the Horn": "Wrap the bell of the horn so it cannot carry."
  },
  "plan-global-the-loose-rivet": {
    "Free the rivet": "Wiggle it loose without shaking the frame.",
    "Work the catch": "Press the spring until the catch moves."
  },
  "plan-global-the-hollow-spool": {
    "Wind the thread": "Turn the spool before the loose end tangles.",
    "Unpick the seam": "Undo the stitches one at a time."
  },
  "plan-global-the-peddlers-offcut": {
    "Pull the cloth free": "Work the cloth loose from the thorn."
  },
  "curio-the-rivers-second-blade": {
    "Brace the Winch": "Hold the winch before the river takes it.",
    "Pull the Drowned Chain": "Follow the wet links down to the water."
  },
  "curio-the-red-sail-wager": {
    "Fold It Before Dusk": "Take the sail down while you can still see the knots."
  },
  "curio-the-bell-beneath-the-planks": {
    "Wait for the Toll": "Stand still until the sound reaches the planks.",
    "Lift the Clapper": "Reach through the boards for the hanging iron."
  },
  "curio-the-ridge-replay": {
    "Follow the Frozen Footprints": "Place your boots in the tracks already cut.",
    "Cut Your Own Line": "Take a new path across the unbroken snow."
  },
  "curio-a-peg-for-the-mountain": {
    "Set the Peg Straight": "Push the crooked peg back into its notch.",
    "Sell the Spare Hardware": "Gather the pieces the mountain has shaken loose."
  },
  "curio-the-second-tongue": {
    "Quiet the Branch": "Hold the branch until it stops rubbing the bark.",
    "Shake the Tithe Cup": "Listen for what rattles inside the cup."
  },
  "curio-the-glass-quench": {
    "Cool Your Hands": "Hold your fingers above the quench water.",
    "Turn the Quench Wheel": "Turn the wheel against the weight of the water."
  },
  "curio-copper-wind": {
    "Brace Against the Gust": "Set a shoulder against the pressure of the gale.",
    "Unhook the Spare Clapper": "Reach for the little iron piece behind the bell."
  },
  "curio-a-lash-of-red-silk": {
    "Tie the Rag to Your Hilt": "Wrap the silk where your hand meets the grip.",
    "Bind the Cut": "Keep pressure on the cut a moment longer."
  },
  "curio-a-debt-to-the-flock": {
    "Leave Feed in the Trough": "Pour a little grain where the flock can reach it.",
    "Return the Unopened Sack": "Give the sack back with its cord intact."
  },
  "curio-coal-beneath-the-halo": {
    "Warm Your Hand": "Hold your palm just above the glow.",
    "Put the Coal to Rest": "Set the coal where the draft cannot find it."
  },
  "curio-the-soot-mask": {
    "Wear the mask": "Bring the blackened mask up to your face.",
    "Shake the soot loose": "Knock it gently against the side of your boot."
  },
  "uncommon-global-a-small-unkindness": {
    "Warm the Outer Seal": "Let your palm soften the exposed wax."
  },
  "uncommon-glacier-march-wolf-at-the-window": {
    "Seal the Window": "Close the gap where the frost comes in.",
    "Salvage the Snare": "Unhook the coil without pulling it tight."
  },
  "curio-the-mill-that-kept-count": {
    "Clear the Grain Chute": "Break apart what is blocking the chute."
  },
  "rare-glacier-march-the-couriers-last-knot": {
    "Cut the Inner Knot": "Find the smaller loop tucked inside the cord.",
    "Unthread the Harness": "Take the harness apart one strap at a time."
  },
  "rare-glacier-march-rime-on-the-standard": {
    "Plant It Upright": "Drive the shaft into the drift with both hands."
  },
  "rare-dominion-escarpment-a-hoist-without-a-bell": {
    "Brace the Counterweight": "Hold the weight before the rope goes slack.",
    "Buy the Spare Brake": "Take the brake hanging beside the hoist."
  },
  "rare-twin-eclipse-range-the-fledglings-tax": {
    "Buy Winter Feed": "Set a sack beside the hungry fledgling."
  },
  "rare-global-the-unwept-candle": {
    "Press in a Card": "Hold a card flat against the soft wax.",
    "Carry the Flame": "Shield the wick as you leave the shelter."
  },
  "rare-global-the-unbound-spine": {
    "Replace the Spine": "Set the loose pages against a sound binding.",
    "Read the Loose Leaves": "Read the sheets before the wind sorts them."
  },
  "rare-twin-eclipse-range-the-saddle-below-the-snow": {
    "Wrap the Leather Around Your Hands": "Use the leather where the cold bites hardest."
  },
  "rare-world-summit-the-light-misses-a-step": {
    "Step into the Shadow": "Cross where the light breaks off.",
    "Stay in the Beams": "Keep both feet in the strip of daylight."
  },
  "rare-glacier-march-the-hail-door": {
    "Cup the Meltwater": "Gather the water before it freezes again.",
    "Lift the Inner Latch": "Reach beyond the frost for the hidden catch."
  },
  "rare-veiled-wilds-a-place-for-bad-teeth": {
    "Cut Out a Barb": "Free the thorn without touching the rest of the tangle.",
    "Lay a Coin on the Raft": "Place it where the raft rides highest."
  },
  "rare-veiled-wilds-a-seed-behind-glass": {
    "Set the Case in Water": "Lower the case until the water meets the glass."
  },
  "plan-gilded-lowlands-the-unpaid-crossing": {
    "Burn the Receipt": "Hold the paper over the toll-cage candle.",
    "Return the Ledger": "Set the book before Pella without opening it."
  },
  "plan-gilded-lowlands-the-ledger-under-the-weir": {
    "Hand Pella the Receipt": "Slide the canceled slip across to Pella.",
    "Open the Toll Chest": "The iron clasp is dry, though the chest sits in the reeds."
  },
  "curio-coal-in-the-winged-bowl": {
    "Bear the Coal": "Take the weight of the ember from the bowl.",
    "Turn the Bowl Over": "Keep the rim clear of your fingers as it turns."
  },
  "curio-the-basalt-splice": {
    "Tie a Card Into the Chain": "Loop the card into the gap between two links.",
    "Gather the Tolls": "Pick over the loose change beside the chain."
  },
  "curio-a-shadow-with-teeth": {
    "Hold Your Ground": "Stand still as the shadow comes toward you.",
    "Follow the Sunline": "Walk where the light still touches the road."
  },
  "plan-dominion-escarpment-struck-once-too-often": {
    "Strike the Seam": "Aim for the line the last blow left behind."
  },
  "plan-dominion-escarpment-the-fourth-glove": {
    "Take the Hot Glove": "Take it by the cuff, away from the coals.",
    "Put Out the Brazier": "Smother the coals before they catch again."
  },
  "plan-twin-eclipse-range-cold-egg-warm-nest": {
    "Warm the Nest": "Cup the cold egg in its shallow bed.",
    "Carry It Into Shadow": "Keep the shell out of the direct light."
  },
  "plan-global-a-road-backward": {
    "Turn Back Here": "Face the road you already walked.",
    "Keep the Milestone at Your Back": "Go forward without looking at the stone again."
  },
  "plan-veiled-wilds-the-gill-altar": {
    "Wash the Blade": "Lower only the blade into the water.",
    "Hold Your Breath": "Wait beneath the surface as long as you can."
  },
  "dawnfire-a-sun-that-casts-no-shadow": {
    "Follow the Second Shadow": "Follow the shape the sun should not have cast."
  },
  "twin-eclipse-the-sun-that-must-stand": {
    "Take the Keeper\u2019s Burden": "Step closer to the lens the Keeper will not leave."
  },
  "plan-dawnfire-basin-the-second-basin": {
    "Fill the Deep Basin": "Guide the water into the deeper stone bowl.",
    "Open a Narrow Channel": "Cut a shallower path for the water to follow."
  },
  "plan-twin-eclipse-range-a-nest-for-the-dark-sun": {
    "Shelter the Nest": "Put something solid between the nest and the light.",
    "Watch the Shadow Pass": "Stay still while the shadow crosses the nest."
  },
  "plan-global-the-price-of-going-back": {
    "Carry the Mirror Shard": "Pick up the fragment by the blunt edge."
  },
  "kemor-fiery-corruption": {
    "Lift the Cold Stone": "The stone draws heat out of the fingers around it."
  },
  "kemor-warm-milestone": {
    "Follow the Carved Arrow": "The notch points away from the road, toward warmer ground."
  },
  "kemor-upstream-embers": {
    "Look Under the Span": "The current steams where it touches the underside."
  },
  "kemor-unburnt-wick": {
    "Cover the Flame": "The flame bends toward your palm, not the wind."
  },
  "kemor-ash-in-the-rain": {
    "Sweep the Stair": "Dry ash clings to the steps beneath the rain."
  },
  "kemor-winter-under-glass": {
    "Raise the Glass": "Frost stops at the edge of the pane."
  },
  "kemor-widows-kiln": {
    "Turn a Bowl Over": "Not a single bowl has collected dust."
  },
  "kemor-rootfire": {
    "Bare the Root": "The bark is cool, though the soil is warm."
  },
  "kemor-bell-of-no-noon": {
    "Catch the Clapper": "The iron tongue moves without a breeze."
  },
  "kemor-iron-sweat": {
    "Trace the Lock": "Drops run up the iron toward the keyhole."
  },
  "kemor-orbital-cinders": {
    "Stand Within the Ring": "The sparks make the same turn without slowing."
  },
  "kemor-feather-in-glass": {
    "Break the Frame": "The feather hangs where the glass reflects no sky."
  },
  "kemor-searline": {
    "Place Your Hand in the Hollow": "The hollow fits a hand too well."
  },
  "kemor-two-shadows": {
    "Step Into the Second Shadow": "The nearer shadow is still when the farther one moves."
  },
  "kemor-counterfeit-day": {
    "Reach into the Light": "The light falls against the angle of every other shadow."
  },
  "kemor-the-underseal": {
    "Lift the Threshold": "Put your weight behind the stone that does not quite fit."
  },
  "dawnfire-a-sun-that-casts-no-shadow-gate": {
    "Step Across the Threshold": "Walk where the noon shadows meet."
  },
  "dawnfire-a-sun-that-casts-no-shadow-ledger": {
    "Read Beneath the Seal": "Read the writing that lies beneath the wax."
  },
  "twin-eclipse-the-sun-that-must-stand-lens": {
    "Turn the Lens to Heaven": "Find the angle that points beyond the clouds.",
    "Shatter the Lens": "Strike the glass where it meets the mount."
  },
  "plan-dawnfire-basin-the-second-basin-filled": {
    "Drink with the Wellkeeper": "Take a seat beside the lip of the basin.",
    "Accept the Spare Volume": "Take the book without opening it at the well."
  },
  "plan-dawnfire-basin-the-second-basin-partial": {
    "Drink with the Wellkeeper": "Share another cup before taking the road."
  },
  "curio-dark-sun-sheltered-hatch": {
    "Lift the Hatchling": "Slide a hand beneath the little shape in the nest."
  },
  "curio-dark-sun-exposed-hatch": {
    "Carry Off the Shell": "Pick up the shell by the rim."
  },
  "curio-price-of-going-back-mirror-toll": {
    "Keep Only Your Strongest": "Choose the five reflections you will not leave behind.",
    "Break the Mirror's Frame": "Take hold of the frame where the wood is weakest."
  },
  "curio-astral-highlands-the-fallen-meridian-exposure": {
    "Catch the Falling End": "Catch the tip before it reaches the floor.",
    "Sight Along the Shard": "Put your eye to the edge and look down its length."
  }
};

export function storyCurioOptionFlavor(eventId: string, choice: { label: string; detail: string }): string {
  return choice.detail.trim() || CHOICE_FLAVOR[eventId]?.[choice.label] || '';
}
