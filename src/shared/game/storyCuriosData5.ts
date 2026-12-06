import type { StoryCurio } from './storyCurios.ts';

export const STORY_CURIO_GROUP_5 = [
  {"id":"curio-a-pot-with-a-pulse","title":"A Pot with a Pulse","rarity":"Common","art":"ruins","description":"The smallest pot bumps against all the others.", choices: [
    {"label":"Lift the lid","detail":"The uneven rim catches against the lid.","effect":{"kind":"gold","amount":14},"outcome":"A little pile of coins slides out sideways."},
    {"label":"Press an ear to it","detail":"The pot is cool and finely ridged.","effect":{"kind":"heal","amount":7},"outcome":"You hear a heartbeat slower than your own."},
  ]},
  {"id":"curio-the-unmade-torch","title":"The Unmade Torch","rarity":"Uncommon","art":"ruins","description":"Charcoal and a straight stick lie beside a wall with no shadow.", choices: [
    {"label":"Bind the pieces","detail":"Charcoal smears into the cord.","effect":{"kind":"card","card":"emberTrap"},"outcome":"You strike one spark. It waits at the end of the stick.","cost":{"kind":"gold","amount":12}},
    {"label":"Hold the coal in your palms","detail":"A thin skin of ash dulls its surface.","effect":{"kind":"heal","amount":11},"outcome":"It warms you without burning."},
  ]},
  {"id":"curio-the-hounds-wager","title":"The Hound’s Wager","rarity":"Rare","art":"ruins","description":"Two bowls sit before a hound’s statue. Only yours is empty.", choices: [
    {"label":"Meet its gaze","detail":"The stone pupils are polished smooth.","effect":{"kind":"gold","amount":40},"outcome":"Its bowl slides over without a sound.","cost":{"kind":"hp","amount":10}},
    {"label":"Toss a coin in your bowl","detail":"The bowl has a hairline crack.","effect":{"kind":"heal","amount":19},"outcome":"The coin lands in warm water.","cost":{"kind":"gold","amount":10}},
  ]},
  {"id":"curio-the-relic-that-blinks","title":"The Relic That Blinks","rarity":"Epic","art":"ruins","description":"The stone eyelid closes whenever you look away.", choices: [
    {"label":"Cover the eye","detail":"The rough lid scrapes your palm.","effect":{"kind":"bless","amount":25},"outcome":"The light seeps through your fingers and doesn’t stop.","cost":{"kind":"hp","amount":6}},
    {"label":"Let it see you","detail":"The pupil is wider than your hand.","effect":{"kind":"gold","amount":48},"outcome":"The eyelid leaves a bruise in the shape of a coin.","cost":{"kind":"hp","amount":10}},
  ]},
  {"id":"curio-the-grace-that-forgot-you","title":"The Grace That Forgot You","rarity":"Legendary","art":"ruins","description":"There is an indent in the ash where no one has ever sat.", choices: [
    {"label":"Sit in the ash","detail":"Powder rises around the heel of your boot.","effect":{"kind":"heal","amount":38},"outcome":"The ash slips away from your knees without a sound."},
    {"label":"Trace the broken ring","detail":"The gap is a finger wide.","effect":{"kind":"card","card":"chapelSentinel"},"outcome":"The break closes around a small point of light.","cost":{"kind":"hp","amount":12}},
  ]},
  {"id":"curio-the-smelters-rain","title":"The Smelter’s Rain","rarity":"Uncommon","art":"dunes","description":"Rain hits the cold iron and runs uphill in bright beads.","region":"Twin Eclipse Range", choices: [
    {"label":"Gather the beads","detail":"They run in lines along the iron seams.","effect":{"kind":"gold","amount":24},"outcome":"Each one hardens just before it reaches your hand."},
    {"label":"Set the basin upright","detail":"Its rim is bent where it struck the ground.","effect":{"kind":"heal","amount":14},"outcome":"The only water that falls normally is clean."},
  ]},
  {"id":"curio-a-chest-with-no-bottom","title":"A Chest With No Bottom","rarity":"Rare","art":"dunes","description":"The open chest shows the ceiling of a room you haven’t entered.","region":"Twin Eclipse Range", choices: [
    {"label":"Lower a coin","detail":"The chest smells of a room shut for years.","effect":{"kind":"card","card":"bastionDraught"},"outcome":"Someone below ties a stoppered glass to its thread.","cost":{"kind":"gold","amount":19}},
    {"label":"Turn the chest over","detail":"The hinges drag across the sand.","effect":{"kind":"gold","amount":30},"outcome":"Something pours out in hard, round drops."},
  ]},
  {"id":"curio-the-page-that-eats-ink","title":"The Page That Eats Ink","rarity":"Epic","art":"dunes","description":"Every letter has a bite missing except your name.","region":"Twin Eclipse Range", choices: [
    {"label":"Tear out the margin","detail":"The paper pulls sharply at the binding.","effect":{"kind":"card","card":"cinderSutures"},"outcome":"The loose page closes over your thumb like a dressing.","cost":{"kind":"hp","amount":8}},
    {"label":"Fold the page shut","detail":"The crease is black at the edge.","effect":{"kind":"bless","amount":25},"outcome":"One last black stroke escapes through the fold."},
  ]},
  {"id":"curio-a-bed-of-river-stones","title":"A Bed of River Stones","rarity":"Common","art":"dunes","description":"The river leaves everything wet except the shape of a bed.","region":"Twin Eclipse Range", choices: [
    {"label":"Lie down on the stones","detail":"The flat stones fit close together.","effect":{"kind":"heal","amount":12},"outcome":"When you rise, the water fills the space behind you."},
    {"label":"Turn the pillow stone","detail":"Sand rasps beneath its rounded base.","effect":{"kind":"gold","amount":15},"outcome":"The river gives back something it couldn’t carry."},
  ]},
  {"id":"curio-the-graveside-roost","title":"The Graveside Roost","rarity":"Legendary","art":"dunes","description":"Little claws have worn a perch into the side of the headstone.","region":"Twin Eclipse Range", choices: [
    {"label":"Whistle into the hollow","detail":"The opening smells of wet feathers.","effect":{"kind":"card","card":"lanternWhelp"},"outcome":"A light answers from somewhere lower than the dirt.","cost":{"kind":"gold","amount":30}},
    {"label":"Shield the hollow from the rain","detail":"The first drops drum against the stone.","effect":{"kind":"heal","amount":33},"outcome":"The wind changes first. Then the rain moves on."},
  ]},
] satisfies readonly StoryCurio[];
